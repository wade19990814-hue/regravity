//go:build amd64

package app

import (
	"bytes"
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

const (
	cloudCodeDailyBaseURL = "https://daily-cloudcode-pa.googleapis.com"
	cloudCodeProdBaseURL  = "https://cloudcode-pa.googleapis.com"
	googleOAuthTokenURL   = "https://oauth2.googleapis.com/token"
	googleQuotaCacheTTL   = 60 * time.Second
	googleTokenRefreshLag = 2 * time.Minute
)

// GoogleQuotaWindow represents one quota bucket (e.g., Gemini 5h, Claude weekly).
type GoogleQuotaWindow struct {
	ID         string `json:"id"`
	Model      string `json:"model"`
	Period     string `json:"period"`
	Percentage int    `json:"percentage"`
	ResetTime  string `json:"resetTime,omitempty"`
	Exhausted  bool   `json:"exhausted"`
}

// GoogleAccountQuota holds the latest quota snapshot for one saved Google account.
type GoogleAccountQuota struct {
	AccountID  string              `json:"accountId"`
	Tier       string              `json:"tier,omitempty"`
	Windows    []GoogleQuotaWindow `json:"windows"`
	UpdatedAt  int64               `json:"updatedAt"`
	Stale      bool                `json:"stale,omitempty"`
	Forbidden  bool                `json:"forbidden,omitempty"`
	NeedsLogin bool                `json:"needsLogin,omitempty"`
	Error      string              `json:"error,omitempty"`
}

type cachedOAuthCandidates struct {
	path      string
	modUnix   int64
	size      int64
	clientIDs []string
	secrets   []string
}

type cachedAccessToken struct {
	access string
	expiry time.Time
}

var (
	googleQuotaMu          sync.Mutex
	googleQuotaMemCache    = map[string]GoogleAccountQuota{}
	googleQuotaCacheLoaded bool
	googleOAuthCache       cachedOAuthCandidates
	googleVerifiedSecrets  = map[string]string{}
	googleRefreshedTokens  = map[string]cachedAccessToken{}
)

var (
	oauthClientIDPattern     = regexp.MustCompile(`\d{10,15}-[a-z0-9]{20,40}\.apps\.googleusercontent\.com`)
	oauthClientSecretPattern = regexp.MustCompile(`GOCSPX-[A-Za-z0-9_-]{28}`)
)

func googleQuotaCachePath() (string, error) {
	cache, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(cache, "Regravity", "google-quota-cache-v2.json"), nil
}

func loadGoogleQuotaCacheLocked() {
	if googleQuotaCacheLoaded {
		return
	}
	googleQuotaCacheLoaded = true
	p, err := googleQuotaCachePath()
	if err != nil {
		return
	}
	raw, err := os.ReadFile(p)
	if err != nil {
		return
	}
	var disk map[string]GoogleAccountQuota
	if json.Unmarshal(raw, &disk) == nil && disk != nil {
		googleQuotaMemCache = disk
	}
}

func saveGoogleQuotaCacheLocked() {
	p, err := googleQuotaCachePath()
	if err != nil {
		return
	}
	if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
		return
	}
	encoded, err := json.Marshal(googleQuotaMemCache)
	if err != nil {
		return
	}
	if replacePrivateFile(p, encoded) == nil {
		// Remove legacy v1 cache once v2 is persisted.
		_ = os.Remove(filepath.Join(filepath.Dir(p), "google-quota-cache-v1.json"))
	}
}

func mergeGoogleQuotaResult(prev GoogleAccountQuota, hasPrev bool, fetched GoogleAccountQuota) GoogleAccountQuota {
	if fetched.Error != "" && len(fetched.Windows) == 0 && hasPrev && len(prev.Windows) > 0 {
		// If the live tier changed (e.g. ULTRA 5X downgraded to FREE),
		// do not keep misleading quota rings from the previous subscription tier.
		if fetched.Tier != "" && prev.Tier != "" && fetched.Tier != prev.Tier {
			return fetched
		}
		if fetched.Tier != "" {
			prev.Tier = fetched.Tier
		}
		prev.Stale = true
		prev.Error = fetched.Error
		prev.NeedsLogin = fetched.NeedsLogin
		prev.Forbidden = fetched.Forbidden
		return prev
	}
	return fetched
}

func deleteGoogleQuotaCacheEntry(id string) {
	if id == "" {
		return
	}
	googleQuotaMu.Lock()
	defer googleQuotaMu.Unlock()
	loadGoogleQuotaCacheLocked()
	if _, ok := googleQuotaMemCache[id]; ok {
		delete(googleQuotaMemCache, id)
		saveGoogleQuotaCacheLocked()
	}
}

func getGoogleAccountQuotas(ctx context.Context, appDir, targetID string, forceRefresh bool) (map[string]any, error) {
	vault, err := googleAccountVault()
	if err != nil {
		return nil, err
	}
	accounts := loadSavedGoogleAccounts(vault)

	// Best-effort read of currently active native credentials so the active
	// account always gets the freshest token Antigravity has written.
	var liveSnap googleSnapshot
	if store, serr := defaultGoogleNativeStore(); serr == nil {
		if snap, rerr := store.read(); rerr == nil {
			liveSnap = snap
		}
	}

	knownIDs := make(map[string]struct{}, len(accounts))
	var targets []savedGoogleEntry
	for _, entry := range accounts {
		knownIDs[entry.id] = struct{}{}
		if targetID != "" && entry.id != targetID {
			continue
		}
		targets = append(targets, entry)
	}

	googleQuotaMu.Lock()
	loadGoogleQuotaCacheLocked()
	pruned := false
	for id := range googleQuotaMemCache {
		if _, ok := knownIDs[id]; !ok {
			delete(googleQuotaMemCache, id)
			pruned = true
		}
	}
	now := time.Now()
	results := make(map[string]GoogleAccountQuota, len(targets))
	var toFetch []savedGoogleEntry
	for _, entry := range targets {
		cached, ok := googleQuotaMemCache[entry.id]
		fresh := ok && cached.Error == "" && !cached.NeedsLogin && !cached.Forbidden && !cached.Stale &&
			now.Sub(time.Unix(cached.UpdatedAt, 0)) < googleQuotaCacheTTL
		if !forceRefresh && fresh {
			results[entry.id] = cached
		} else {
			toFetch = append(toFetch, entry)
		}
	}
	if pruned && len(toFetch) == 0 {
		saveGoogleQuotaCacheLocked()
	}
	googleQuotaMu.Unlock()

	if len(toFetch) > 0 {
		client := &http.Client{
			Timeout: 15 * time.Second,
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		}
		var wg sync.WaitGroup
		sem := make(chan struct{}, 4)
		var resMu sync.Mutex
		for _, entry := range toFetch {
			wg.Add(1)
			go func(item savedGoogleEntry) {
				defer wg.Done()
				sem <- struct{}{}
				defer func() { <-sem }()
				qCtx, cancel := context.WithTimeout(ctx, 18*time.Second)
				defer cancel()
				fetched := fetchSingleGoogleQuota(qCtx, client, appDir, item, liveSnap)
				resMu.Lock()
				results[item.id] = fetched
				resMu.Unlock()
			}(entry)
		}
		wg.Wait()

		googleQuotaMu.Lock()
		for id, q := range results {
			prev, hasPrev := googleQuotaMemCache[id]
			merged := mergeGoogleQuotaResult(prev, hasPrev, q)
			results[id] = merged
			googleQuotaMemCache[id] = merged
		}
		saveGoogleQuotaCacheLocked()
		googleQuotaMu.Unlock()
	}

	out := make(map[string]any, len(results))
	for id, q := range results {
		out[id] = q
	}
	return map[string]any{"quotas": out}, nil
}

type savedGoogleEntry struct {
	id      string
	account googleSavedAccount
}

func loadSavedGoogleAccounts(vault string) []savedGoogleEntry {
	entries, err := os.ReadDir(vault)
	if err != nil {
		return nil
	}
	out := make([]savedGoogleEntry, 0, len(entries))
	for _, entry := range entries {
		id, prefix := strings.CutPrefix(entry.Name(), "account-")
		id, suffix := strings.CutSuffix(id, ".dpapi")
		if entry.IsDir() || !prefix || !suffix || !googleAccountID.MatchString(id) {
			continue
		}
		var acct googleSavedAccount
		if readProtectedGoogle(filepath.Join(vault, entry.Name()), &acct) != nil || acct.Email == "" || savedGoogleID(acct.Email) != id {
			continue
		}
		out = append(out, savedGoogleEntry{id: id, account: acct})
	}
	return out
}

func extractGoogleTokenDetails(blob []byte, email string) (googleNativeToken, string, error) {
	return readGoogleTokenDetails(blob, email)
}

func preferNewerLiveToken(saved googleNativeToken, savedID string, liveBlob []byte, email string) (googleNativeToken, string) {
	if len(liveBlob) == 0 {
		return saved, savedID
	}
	liveTok, liveID, err := readGoogleTokenDetails(liveBlob, email)
	if err != nil || liveTok.Refresh != saved.Refresh || !liveTok.Expiry.After(saved.Expiry) {
		return saved, savedID
	}
	if liveID != "" {
		savedID = liveID
	}
	return liveTok, savedID
}

func extractAudienceFromIDToken(idToken string) string {
	claims, err := decodeGoogleJWTClaims(idToken)
	if err != nil {
		return ""
	}
	return strings.TrimSpace(claims.Aud)
}

func fetchSingleGoogleQuota(ctx context.Context, client *http.Client, appDir string, entry savedGoogleEntry, liveSnap googleSnapshot) GoogleAccountQuota {
	now := time.Now()
	base := GoogleAccountQuota{
		AccountID: entry.id,
		Windows:   []GoogleQuotaWindow{},
		UpdatedAt: now.Unix(),
	}

	tok, idToken, err := extractGoogleTokenDetails(entry.account.Credentials.active(), entry.account.Email)
	if err != nil {
		base.NeedsLogin = true
		base.Error = "unreadable_token"
		return base
	}

	// If the live native credential store currently holds this exact account's
	// authorization (matching refresh_token) with a newer access token, prefer
	// it so we avoid unnecessary OAuth refreshes without ever leaking the active
	// account's token onto other saved accounts.
	tok, idToken = preferNewerLiveToken(tok, idToken, liveSnap.active(), entry.account.Email)

	// Reuse an in-memory refreshed token if still fresh.
	googleQuotaMu.Lock()
	if cached, ok := googleRefreshedTokens[entry.id]; ok && cached.expiry.After(tok.Expiry) {
		tok.Access = cached.access
		tok.Expiry = cached.expiry
	}
	googleQuotaMu.Unlock()

	if time.Until(tok.Expiry) < googleTokenRefreshLag {
		if entry.account.Credentials.Unified {
			// Unified Session tokens use a PKCE OAuth client that cannot be
			// refreshed via the legacy client_secret endpoint; avoid marking the
			// account as signed out while Antigravity still owns the session.
			base.Error = "unified_quota_unavailable"
			return base
		}
		refreshed, refreshErr := refreshGoogleAccessToken(ctx, client, appDir, idToken, tok.Refresh)
		if refreshErr != nil {
			if errors.Is(refreshErr, errGoogleRejected) {
				base.NeedsLogin = true
				base.Error = "token_expired"
			} else {
				base.Error = refreshErr.Error()
			}
			return base
		}
		tok.Access = refreshed.access
		tok.Expiry = refreshed.expiry
		googleQuotaMu.Lock()
		googleRefreshedTokens[entry.id] = refreshed
		googleQuotaMu.Unlock()
	}

	q, statusCode, errCode, err := queryCloudCodeQuota(ctx, client, tok.Access)
	if statusCode == http.StatusUnauthorized && !entry.account.Credentials.Unified && tok.Refresh != "" {
		// Retry once after forcing a token refresh.
		if refreshed, rErr := refreshGoogleAccessToken(ctx, client, appDir, idToken, tok.Refresh); rErr == nil {
			googleQuotaMu.Lock()
			googleRefreshedTokens[entry.id] = refreshed
			googleQuotaMu.Unlock()
			q, statusCode, errCode, err = queryCloudCodeQuota(ctx, client, refreshed.access)
		}
	}
	if err != nil {
		if q.Tier != "" {
			base.Tier = q.Tier
		}
		if statusCode == http.StatusUnauthorized {
			if entry.account.Credentials.Unified {
				base.Error = "unified_quota_unavailable"
			} else {
				base.NeedsLogin = true
				base.Error = "token_expired"
			}
		} else if statusCode == http.StatusForbidden {
			base.Forbidden = true
			base.Error = cmp.Or(errCode, "forbidden")
		} else {
			base.Error = err.Error()
		}
		return base
	}
	q.AccountID = entry.id
	q.UpdatedAt = time.Now().Unix()
	return q
}

func resolveLanguageServerBinary(appDir string) string {
	candidates := []string{
		filepath.Join(appDir, "resources", "bin", "language_server.exe"),
		filepath.Join(appDir, "resources", "bin", "language_server_windows_x64.exe"),
	}
	for _, p := range candidates {
		if info, err := os.Stat(p); err == nil && !info.IsDir() {
			return p
		}
	}
	return ""
}

// extractOAuthCandidatesFromBinary streams a binary in chunks and extracts
// unique Google OAuth desktop client IDs and 35-byte GOCSPX secrets without
// hardcoding credentials in source code.
func extractOAuthCandidatesFromBinary(binaryPath string) (clientIDs, secrets []string, err error) {
	info, err := os.Stat(binaryPath)
	if err != nil {
		return nil, nil, err
	}
	googleQuotaMu.Lock()
	if googleOAuthCache.path == binaryPath &&
		googleOAuthCache.modUnix == info.ModTime().UnixNano() &&
		googleOAuthCache.size == info.Size() &&
		len(googleOAuthCache.secrets) > 0 {
		ids := append([]string(nil), googleOAuthCache.clientIDs...)
		secs := append([]string(nil), googleOAuthCache.secrets...)
		googleQuotaMu.Unlock()
		return ids, secs, nil
	}
	googleQuotaMu.Unlock()

	f, err := os.Open(binaryPath)
	if err != nil {
		return nil, nil, err
	}
	defer f.Close()

	const chunkSize = 2 << 20
	const overlap = 128
	buf := make([]byte, chunkSize+overlap)
	carry := 0
	seenIDs := map[string]struct{}{}
	seenSecrets := map[string]struct{}{}

	for {
		n, readErr := f.Read(buf[carry:])
		total := carry + n
		if total > 0 {
			window := buf[:total]
			if bytes.Contains(window, []byte(".apps.googleusercontent.com")) {
				for _, m := range oauthClientIDPattern.FindAll(window, -1) {
					s := string(m)
					if _, ok := seenIDs[s]; !ok {
						seenIDs[s] = struct{}{}
						clientIDs = append(clientIDs, s)
					}
				}
			}
			if bytes.Contains(window, []byte("GOCSPX-")) {
				for _, m := range oauthClientSecretPattern.FindAll(window, -1) {
					s := string(m)
					if _, ok := seenSecrets[s]; !ok {
						seenSecrets[s] = struct{}{}
						secrets = append(secrets, s)
					}
				}
			}
		}
		if readErr == io.EOF {
			break
		}
		if readErr != nil {
			return nil, nil, readErr
		}
		if total >= overlap {
			copy(buf[:overlap], buf[total-overlap:total])
			carry = overlap
		} else {
			carry = total
		}
	}

	googleQuotaMu.Lock()
	googleOAuthCache = cachedOAuthCandidates{
		path:      binaryPath,
		modUnix:   info.ModTime().UnixNano(),
		size:      info.Size(),
		clientIDs: append([]string(nil), clientIDs...),
		secrets:   append([]string(nil), secrets...),
	}
	googleQuotaMu.Unlock()
	return clientIDs, secrets, nil
}

func refreshGoogleAccessToken(ctx context.Context, client *http.Client, appDir, idToken, refreshToken string) (cachedAccessToken, error) {
	return refreshGoogleAccessTokenAt(ctx, client, googleOAuthTokenURL, appDir, idToken, refreshToken)
}

func refreshGoogleAccessTokenAt(ctx context.Context, client *http.Client, tokenURL, appDir, idToken, refreshToken string) (cachedAccessToken, error) {
	if strings.TrimSpace(refreshToken) == "" {
		return cachedAccessToken{}, errGoogleRejected
	}
	binPath := resolveLanguageServerBinary(appDir)
	if binPath == "" {
		return cachedAccessToken{}, errors.New("oauth_client_unavailable")
	}
	binIDs, binSecrets, err := extractOAuthCandidatesFromBinary(binPath)
	if err != nil || len(binSecrets) == 0 {
		return cachedAccessToken{}, errors.New("oauth_client_unavailable")
	}

	var clientIDs []string
	if aud := extractAudienceFromIDToken(idToken); aud != "" {
		clientIDs = append(clientIDs, aud)
	}
	for _, id := range binIDs {
		if len(clientIDs) == 0 || clientIDs[0] != id {
			clientIDs = append(clientIDs, id)
		}
	}
	if len(clientIDs) == 0 {
		return cachedAccessToken{}, errors.New("oauth_client_unavailable")
	}

	var lastErr error
	for _, cid := range clientIDs {
		var secretOrder []string
		googleQuotaMu.Lock()
		if known, ok := googleVerifiedSecrets[cid]; ok {
			secretOrder = append(secretOrder, known)
		}
		googleQuotaMu.Unlock()
		for _, sec := range binSecrets {
			if len(secretOrder) == 0 || secretOrder[0] != sec {
				secretOrder = append(secretOrder, sec)
			}
		}

		for _, sec := range secretOrder {
			tok, invalidClient, reqErr := exchangeGoogleRefreshToken(ctx, client, tokenURL, cid, sec, refreshToken)
			if reqErr == nil {
				googleQuotaMu.Lock()
				googleVerifiedSecrets[cid] = sec
				googleQuotaMu.Unlock()
				return tok, nil
			}
			if errors.Is(reqErr, errGoogleRejected) {
				return cachedAccessToken{}, errGoogleRejected
			}
			lastErr = reqErr
			if !invalidClient {
				return cachedAccessToken{}, reqErr
			}
		}
	}
	if lastErr == nil {
		lastErr = errors.New("oauth_refresh_failed")
	}
	return cachedAccessToken{}, lastErr
}

func exchangeGoogleRefreshToken(ctx context.Context, client *http.Client, tokenURL, clientID, clientSecret, refreshToken string) (cachedAccessToken, bool, error) {
	form := url.Values{
		"client_id":     {clientID},
		"client_secret": {clientSecret},
		"refresh_token": {refreshToken},
		"grant_type":    {"refresh_token"},
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, tokenURL, strings.NewReader(form.Encode()))
	if err != nil {
		return cachedAccessToken{}, false, err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("User-Agent", "vscode/1.X.X (Antigravity/4.3.0)")
	resp, err := client.Do(req)
	if err != nil {
		return cachedAccessToken{}, false, errors.New("network_error")
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 32<<10))
	if resp.StatusCode == http.StatusOK {
		var parsed struct {
			AccessToken string `json:"access_token"`
			ExpiresIn   int64  `json:"expires_in"`
		}
		if json.Unmarshal(body, &parsed) != nil || parsed.AccessToken == "" {
			return cachedAccessToken{}, false, errors.New("invalid_token_response")
		}
		ttl := time.Duration(parsed.ExpiresIn) * time.Second
		if ttl <= 0 {
			ttl = time.Hour
		}
		return cachedAccessToken{
			access: parsed.AccessToken,
			expiry: time.Now().Add(ttl),
		}, false, nil
	}
	var errBody struct {
		Error string `json:"error"`
	}
	_ = json.Unmarshal(body, &errBody)
	switch errBody.Error {
	case "invalid_grant":
		return cachedAccessToken{}, false, errGoogleRejected
	case "invalid_client", "unauthorized_client":
		return cachedAccessToken{}, true, errors.New("invalid_client")
	default:
		if resp.StatusCode == http.StatusUnauthorized {
			return cachedAccessToken{}, true, errors.New("invalid_client")
		}
		return cachedAccessToken{}, false, fmt.Errorf("oauth_http_%d", resp.StatusCode)
	}
}

type cloudCodeProjectMeta struct {
	projectID string
	tier      string
	isGcpTos  bool
}

func queryCloudCodeQuota(ctx context.Context, client *http.Client, accessToken string) (GoogleAccountQuota, int, string, error) {
	return queryCloudCodeQuotaAt(ctx, client, cloudCodeDailyBaseURL, cloudCodeProdBaseURL, accessToken)
}

func queryCloudCodeQuotaAt(ctx context.Context, client *http.Client, dailyBase, prodBase, accessToken string) (GoogleAccountQuota, int, string, error) {
	meta, status, errCode, err := fetchCloudCodeProjectMeta(ctx, client, dailyBase, accessToken)
	if err != nil {
		return GoogleAccountQuota{}, status, errCode, err
	}
	summaryBase := dailyBase
	if meta.isGcpTos && meta.projectID != "" && prodBase != "" {
		summaryBase = prodBase
	}
	tier := normalizeSubscriptionTier(meta.tier)
	windows, status, errCode, err := fetchCloudCodeQuotaSummary(ctx, client, summaryBase, accessToken, meta.projectID)
	if err != nil {
		return GoogleAccountQuota{Tier: tier}, status, errCode, err
	}
	return GoogleAccountQuota{
		Tier:    tier,
		Windows: windows,
	}, http.StatusOK, "", nil
}

func postCloudCodeJSON(ctx context.Context, client *http.Client, endpoint, accessToken, userAgent string, payload any) ([]byte, int, string, error) {
	encoded, _ := json.Marshal(payload)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(encoded))
	if err != nil {
		return nil, 0, "", err
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", userAgent)
	resp, err := client.Do(req)
	if err != nil {
		return nil, 0, "", errors.New("network_error")
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 256<<10))
	if resp.StatusCode != http.StatusOK {
		return body, resp.StatusCode, classifyCloudCodeError(resp.StatusCode, body), fmt.Errorf("quota_http_%d", resp.StatusCode)
	}
	return body, http.StatusOK, "", nil
}

func classifyCloudCodeError(statusCode int, body []byte) string {
	if statusCode != http.StatusForbidden {
		return ""
	}
	var parsed struct {
		Error struct {
			Message string `json:"message"`
			Details []struct {
				Reason   string            `json:"reason"`
				Metadata map[string]string `json:"metadata"`
			} `json:"details"`
		} `json:"error"`
	}
	_ = json.Unmarshal(body, &parsed)

	var reasons []string
	hasValidationURL := false
	for _, d := range parsed.Error.Details {
		if r := strings.ToUpper(strings.TrimSpace(d.Reason)); r != "" {
			reasons = append(reasons, r)
		}
		if d.Metadata != nil && strings.TrimSpace(d.Metadata["validation_url"]) != "" {
			hasValidationURL = true
		}
	}
	combined := strings.ToLower(cmp.Or(parsed.Error.Message, string(body)))

	for _, r := range reasons {
		if r == "TOS_VIOLATION" || r == "TERMS_OF_SERVICE" {
			return "tos_violation"
		}
	}
	if strings.Contains(combined, "terms of service") || strings.Contains(combined, "service has been disabled") {
		return "tos_violation"
	}
	for _, r := range reasons {
		if r == "VALIDATION_REQUIRED" {
			return "verification_required"
		}
	}
	if hasValidationURL || strings.Contains(combined, "verify your account") || strings.Contains(combined, "validation_required") {
		return "verification_required"
	}
	if strings.Contains(combined, "valid license") {
		return "no_license"
	}
	return "forbidden"
}

const cloudCodeClientVersion = "2.42.0"

func fetchCloudCodeProjectMeta(ctx context.Context, client *http.Client, baseURL, accessToken string) (cloudCodeProjectMeta, int, string, error) {
	payload := map[string]any{
		"metadata": map[string]any{
			"ideName":       "antigravity",
			"ideType":       "ANTIGRAVITY",
			"ideVersion":    cloudCodeClientVersion,
			"platform":      "WINDOWS_AMD64",
			"updateChannel": "stable",
			"pluginType":    "GEMINI",
		},
	}
	body, status, errCode, err := postCloudCodeJSON(ctx, client, strings.TrimRight(baseURL, "/")+"/v1internal:loadCodeAssist", accessToken,
		"antigravity/"+cloudCodeClientVersion+" windows/amd64 google-api-nodejs-client/10.3.0", payload)
	if err != nil {
		return cloudCodeProjectMeta{}, status, errCode, err
	}
	return parseLoadCodeAssistResponse(body), status, "", nil
}

func parseLoadCodeAssistResponse(body []byte) cloudCodeProjectMeta {
	var raw struct {
		Project  any `json:"cloudaicompanionProject"`
		PaidTier *struct {
			ID   string `json:"id"`
			Name string `json:"name"`
		} `json:"paidTier"`
		CurrentTier *struct {
			ID         string `json:"id"`
			Name       string `json:"name"`
			GcpManaged bool   `json:"gcpManaged"`
			UserProj   bool   `json:"userDefinedCloudaicompanionProject"`
		} `json:"currentTier"`
	}
	if json.Unmarshal(body, &raw) != nil {
		return cloudCodeProjectMeta{}
	}
	var out cloudCodeProjectMeta
	var proj string
	switch v := raw.Project.(type) {
	case string:
		proj = strings.TrimSpace(v)
	case map[string]any:
		if id, ok := v["id"].(string); ok {
			proj = strings.TrimSpace(id)
		}
	}
	if proj != "" && proj != "aicode-consumers" {
		out.projectID = proj
	}
	if raw.PaidTier != nil {
		out.tier = cmp.Or(strings.TrimSpace(raw.PaidTier.ID), strings.TrimSpace(raw.PaidTier.Name))
	}
	if raw.CurrentTier != nil {
		if out.tier == "" {
			out.tier = cmp.Or(strings.TrimSpace(raw.CurrentTier.ID), strings.TrimSpace(raw.CurrentTier.Name))
		}
		out.isGcpTos = raw.CurrentTier.GcpManaged || raw.CurrentTier.UserProj
	}
	return out
}

func normalizeSubscriptionTier(raw string) string {
	trimmed := strings.TrimSpace(raw)
	lower := strings.ToLower(trimmed)
	if lower == "" || lower == "unknown" {
		return ""
	}
	slug := strings.NewReplacer("_", "-", " ", "-").Replace(lower)
	switch {
	case strings.Contains(slug, "ultra-lite") || strings.Contains(slug, "ultra-5x"):
		return "ULTRA 5X"
	case slug == "g1-ultra-tier" || strings.Contains(slug, "ultra-20x"):
		return "ULTRA 20X"
	case strings.Contains(slug, "ultra"):
		return "ULTRA"
	case strings.Contains(slug, "pro"):
		return "PRO"
	case strings.Contains(slug, "free"), strings.Contains(slug, "standard"):
		return "FREE"
	default:
		return strings.ToUpper(trimmed)
	}
}

func fetchCloudCodeQuotaSummary(ctx context.Context, client *http.Client, baseURL, accessToken, projectID string) ([]GoogleQuotaWindow, int, string, error) {
	payload := map[string]any{}
	if projectID != "" {
		payload["project"] = projectID
	}
	body, status, errCode, err := postCloudCodeJSON(ctx, client, strings.TrimRight(baseURL, "/")+"/v1internal:retrieveUserQuotaSummary", accessToken,
		"antigravity/"+cloudCodeClientVersion+" (aidev_client; os_type=windows; arch=amd64; cl=1003475615)", payload)
	if err != nil {
		return nil, status, errCode, err
	}
	return parseQuotaSummaryResponse(body), status, "", nil
}

func parseQuotaSummaryResponse(body []byte) []GoogleQuotaWindow {
	var raw struct {
		Groups []struct {
			DisplayName string `json:"displayName"`
			Buckets     []struct {
				BucketID          string   `json:"bucketId"`
				Window            string   `json:"window"`
				RemainingFraction *float64 `json:"remainingFraction"`
				ResetTime         string   `json:"resetTime"`
			} `json:"buckets"`
		} `json:"groups"`
	}
	if json.Unmarshal(body, &raw) != nil {
		return []GoogleQuotaWindow{}
	}
	seen := map[string]bool{}
	windows := make([]GoogleQuotaWindow, 0, 4)
	for _, group := range raw.Groups {
		for _, bucket := range group.Buckets {
			id := strings.TrimSpace(bucket.BucketID)
			if id == "" || bucket.RemainingFraction == nil || isRetiredArgonBucket(id) {
				continue
			}
			period := strings.ToLower(strings.TrimSpace(bucket.Window))
			lowerID := strings.ToLower(id)
			if period == "" {
				if strings.HasSuffix(lowerID, "weekly") {
					period = "weekly"
				} else if strings.HasSuffix(lowerID, "5h") {
					period = "5h"
				}
			}
			canonicalID, modelName := canonicalizeQuotaBucket(lowerID, period, group.DisplayName)
			if seen[canonicalID] {
				continue
			}
			seen[canonicalID] = true
			frac := *bucket.RemainingFraction
			pct := int(frac * 100.0)
			if pct < 0 {
				pct = 0
			}
			if pct > 100 {
				pct = 100
			}
			windows = append(windows, GoogleQuotaWindow{
				ID:         canonicalID,
				Model:      modelName,
				Period:     period,
				Percentage: pct,
				ResetTime:  strings.TrimSpace(bucket.ResetTime),
				Exhausted:  frac <= 0,
			})
		}
	}
	sort.Slice(windows, func(i, j int) bool {
		return quotaWindowRank(windows[i].ID) < quotaWindowRank(windows[j].ID)
	})
	return windows
}

func isRetiredArgonBucket(id string) bool {
	lower := strings.ToLower(strings.TrimSpace(id))
	return lower == "argon:weekly" || lower == "argon:5h" ||
		(strings.HasPrefix(lower, "gemini-argon-") && (strings.HasSuffix(lower, "-weekly") || strings.HasSuffix(lower, "-5h")))
}

func canonicalizeQuotaBucket(lowerID, period, groupName string) (canonicalID, modelName string) {
	key := strings.TrimRight(strings.TrimSuffix(lowerID, period), ":-")
	switch key {
	case "3p", "claude":
		modelName = "Claude"
		key = "claude"
	case "gemini":
		modelName = "Gemini"
	case "gemini-carbon-wtu", "gemini-carbon", "carbon":
		modelName = "Gemini 4 Carbon"
		key = "carbon"
	default:
		if strings.TrimSpace(groupName) != "" {
			modelName = strings.TrimSpace(groupName)
		} else {
			modelName = key
		}
	}
	if period != "" {
		return key + ":" + period, modelName
	}
	return lowerID, modelName
}

func quotaWindowRank(id string) int {
	switch id {
	case "gemini:5h":
		return 0
	case "gemini:weekly":
		return 1
	case "claude:5h":
		return 2
	case "claude:weekly":
		return 3
	case "carbon:weekly":
		return 4
	default:
		return 100
	}
}
