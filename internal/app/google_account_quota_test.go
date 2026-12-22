//go:build windows && amd64

package app

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestExtractOAuthCandidatesFromBinaryAndRefresh(t *testing.T) {
	dir := t.TempDir()
	binDir := filepath.Join(dir, "resources", "bin")
	if err := os.MkdirAll(binDir, 0o755); err != nil {
		t.Fatal(err)
	}
	fakeID := "123456789012-abcdefghijklmnopqrstuvwx.apps.googleusercontent.com"
	wrongSecret := "GOCSPX-" + strings.Repeat("A", 28)
	rightSecret := "GOCSPX-" + strings.Repeat("B", 28)
	// Place candidates separated across >2MB boundary to exercise streaming overlap.
	blob := make([]byte, (2<<20)+512)
	copy(blob[100:], []byte(fakeID))
	copy(blob[(2<<20)-10:], []byte(wrongSecret))
	copy(blob[(2<<20)+100:], []byte(rightSecret))
	binPath := filepath.Join(binDir, "language_server.exe")
	if err := os.WriteFile(binPath, blob, 0o600); err != nil {
		t.Fatal(err)
	}

	ids, secrets, err := extractOAuthCandidatesFromBinary(binPath)
	if err != nil {
		t.Fatalf("extractOAuthCandidatesFromBinary: %v", err)
	}
	if len(ids) != 1 || ids[0] != fakeID {
		t.Fatalf("unexpected client IDs: %v", ids)
	}
	if len(secrets) != 2 || secrets[0] != wrongSecret || secrets[1] != rightSecret {
		t.Fatalf("unexpected secrets count/order: got %d", len(secrets))
	}

	// Verify refresh tries candidates, skips invalid_client, succeeds on rightSecret, and caches it.
	var attempts int
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		attempts++
		if err := r.ParseForm(); err != nil {
			t.Fatal(err)
		}
		if r.FormValue("client_secret") != rightSecret {
			w.WriteHeader(http.StatusUnauthorized)
			_ = json.NewEncoder(w).Encode(map[string]string{"error": "invalid_client"})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"access_token": "fresh-access-token",
			"expires_in":   3600,
		})
	}))
	defer srv.Close()

	tok, err := refreshGoogleAccessTokenAt(context.Background(), srv.Client(), srv.URL, dir, "", "refresh-1")
	if err != nil {
		t.Fatalf("refreshGoogleAccessTokenAt: %v", err)
	}
	if tok.access != "fresh-access-token" || attempts != 2 {
		t.Fatalf("expected fresh token on 2nd attempt, got %+v attempts=%d", tok, attempts)
	}

	// Second call should hit cached verified secret on the 1st attempt.
	attempts = 0
	tok2, err := refreshGoogleAccessTokenAt(context.Background(), srv.Client(), srv.URL, dir, "", "refresh-1")
	if err != nil || tok2.access != "fresh-access-token" || attempts != 1 {
		t.Fatalf("expected cached secret on 1st attempt, got tok=%+v err=%v attempts=%d", tok2, err, attempts)
	}
}

func TestQueryCloudCodeQuotaParsingAndRouting(t *testing.T) {
	dailyHit := false
	prodHit := false
	prodSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		prodHit = true
		if !strings.HasSuffix(r.URL.Path, "retrieveUserQuotaSummary") {
			t.Fatalf("unexpected prod path: %s", r.URL.Path)
		}
		_, _ = w.Write([]byte(`{
			"groups": [
				{
					"displayName": "Claude",
					"buckets": [
						{"bucketId": "3p-weekly", "window": "weekly", "remainingFraction": 0, "resetTime": "2026-12-05T00:00:00Z"},
						{"bucketId": "3p-5h", "window": "5h", "remainingFraction": 0.9, "resetTime": "2026-12-03T06:00:00Z"}
					]
				},
				{
					"displayName": "Gemini",
					"buckets": [
						{"bucketId": "gemini-5h", "window": "5h", "remainingFraction": 0.51, "resetTime": "2026-12-03T02:00:00Z"},
						{"bucketId": "gemini-weekly", "window": "weekly", "remainingFraction": 0.37, "resetTime": "2026-12-08T14:00:00Z"},
						{"bucketId": "gemini-argon-wtu-weekly", "window": "weekly", "remainingFraction": 0.8}
					]
				}
			]
		}`))
	}))
	defer prodSrv.Close()

	dailySrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		dailyHit = true
		if !strings.HasSuffix(r.URL.Path, "loadCodeAssist") {
			t.Fatalf("unexpected daily path: %s", r.URL.Path)
		}
		_, _ = w.Write([]byte(`{
			"cloudaicompanionProject": "proj-123",
			"paidTier": {"id": "g1-pro-tier"},
			"currentTier": {"id": "g1-pro-tier", "gcpManaged": true}
		}`))
	}))
	defer dailySrv.Close()

	q, status, errCode, err := queryCloudCodeQuotaAt(context.Background(), dailySrv.Client(), dailySrv.URL, prodSrv.URL, "token-xyz")
	if err != nil || status != http.StatusOK || errCode != "" {
		t.Fatalf("queryCloudCodeQuotaAt failed: status=%d code=%q err=%v", status, errCode, err)
	}
	if !dailyHit || !prodHit {
		t.Fatalf("expected daily loadCodeAssist + prod quota summary, daily=%v prod=%v", dailyHit, prodHit)
	}
	if q.Tier != "PRO" {
		t.Fatalf("expected PRO tier, got %q", q.Tier)
	}
	if len(q.Windows) != 4 {
		t.Fatalf("expected 4 windows (retired argon excluded), got %+v", q.Windows)
	}
	if q.Windows[0].ID != "gemini:5h" || q.Windows[0].Percentage != 51 ||
		q.Windows[1].ID != "gemini:weekly" || q.Windows[1].Percentage != 37 ||
		q.Windows[2].ID != "claude:5h" || q.Windows[3].ID != "claude:weekly" || !q.Windows[3].Exhausted {
		t.Fatalf("unexpected window ordering/values: %+v", q.Windows)
	}
}

func TestPreferNewerLiveTokenRequiresMatchingRefreshToken(t *testing.T) {
	saved := googleNativeToken{
		Access:  "saved-account-2-access",
		Refresh: "refresh-account-2",
		Expiry:  mustParseTime(t, "2026-12-03T01:00:00Z"),
	}
	// Live credential belongs to account 1 (different refresh_token, no id_token).
	otherLiveBlob := []byte(`{"token":{"access_token":"live-account-1-access","refresh_token":"refresh-account-1","expiry":"2026-12-03T02:00:00Z"}}`)
	got, _ := preferNewerLiveToken(saved, "", otherLiveBlob, "second@example.test")
	if got.Access != saved.Access {
		t.Fatalf("must not apply another account's live token, got %+v", got)
	}

	// Same refresh_token with newer expiry SHOULD be adopted.
	sameLiveBlob := []byte(`{"token":{"access_token":"live-account-2-fresh","refresh_token":"refresh-account-2","expiry":"2026-12-03T02:00:00Z"}}`)
	got2, _ := preferNewerLiveToken(saved, "", sameLiveBlob, "second@example.test")
	if got2.Access != "live-account-2-fresh" {
		t.Fatalf("expected newer live token for matching refresh_token, got %+v", got2)
	}
}

func mustParseTime(t *testing.T, v string) (out time.Time) {
	t.Helper()
	var err error
	if out, err = time.Parse(time.RFC3339, v); err != nil {
		t.Fatal(err)
	}
	return out
}

func TestNormalizeSubscriptionTierVariants(t *testing.T) {
	cases := []struct {
		in, want string
	}{
		{"g1-ultra-lite-tier", "ULTRA 5X"},
		{"G1_ULTRA_LITE_TIER", "ULTRA 5X"},
		{"Google AI Ultra 5x", "ULTRA 5X"},
		{"g1-ultra-tier", "ULTRA 20X"},
		{"G1_ULTRA_TIER", "ULTRA 20X"},
		{"Google AI Ultra 20x", "ULTRA 20X"},
		{"gcp-ge-ultra-tier", "ULTRA"},
		{"g1-pro-tier", "PRO"},
		{"free-tier", "FREE"},
		{"unknown", ""},
		{"  ", ""},
	}
	for _, tc := range cases {
		if got := normalizeSubscriptionTier(tc.in); got != tc.want {
			t.Fatalf("normalizeSubscriptionTier(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestClassifyCloudCodeForbiddenReasons(t *testing.T) {
	tosBody := []byte(`{"error":{"message":"This service has been disabled in this account for violation of Terms of Service."}}`)
	if got := classifyCloudCodeError(http.StatusForbidden, tosBody); got != "tos_violation" {
		t.Fatalf("expected tos_violation, got %q", got)
	}
	verifyBody := []byte(`{"error":{"message":"Verify your account to continue","details":[{"reason":"VALIDATION_REQUIRED","metadata":{"validation_url":"https://accounts.google.com/verify"}}]}}`)
	if got := classifyCloudCodeError(http.StatusForbidden, verifyBody); got != "verification_required" {
		t.Fatalf("expected verification_required, got %q", got)
	}
	genericBody := []byte(`{"error":{"message":"Permission denied"}}`)
	if got := classifyCloudCodeError(http.StatusForbidden, genericBody); got != "forbidden" {
		t.Fatalf("expected forbidden, got %q", got)
	}
	if got := classifyCloudCodeError(http.StatusInternalServerError, tosBody); got != "" {
		t.Fatalf("non-403 should return empty code, got %q", got)
	}
}

func TestMergeGoogleQuotaResultPreservesForbidden(t *testing.T) {
	prev := GoogleAccountQuota{
		AccountID: "acct-1",
		Tier:      "PRO",
		Windows:   []GoogleQuotaWindow{{ID: "gemini:5h", Percentage: 80}},
		UpdatedAt: 1000,
	}
	fetched := GoogleAccountQuota{
		AccountID: "acct-1",
		Forbidden: true,
		Error:     "tos_violation",
		UpdatedAt: 2000,
	}
	merged := mergeGoogleQuotaResult(prev, true, fetched)
	if !merged.Stale || !merged.Forbidden || merged.Error != "tos_violation" || len(merged.Windows) != 1 {
		t.Fatalf("expected stale fallback to retain windows and copy Forbidden, got %+v", merged)
	}
}

func TestMergeGoogleQuotaResultDropsStaleOnTierDowngrade(t *testing.T) {
	prev := GoogleAccountQuota{
		AccountID: "acct-2",
		Tier:      "ULTRA 5X",
		Windows:   []GoogleQuotaWindow{{ID: "gemini:5h", Percentage: 76}},
		UpdatedAt: 1000,
	}
	fetched := GoogleAccountQuota{
		AccountID: "acct-2",
		Tier:      "FREE",
		Forbidden: true,
		Error:     "no_license",
		UpdatedAt: 2000,
	}
	merged := mergeGoogleQuotaResult(prev, true, fetched)
	if merged.Tier != "FREE" || merged.Stale || !merged.Forbidden || merged.Error != "no_license" || len(merged.Windows) != 0 {
		t.Fatalf("expected tier downgrade to replace stale paid windows with FREE/no_license, got %+v", merged)
	}
	if got := classifyCloudCodeError(http.StatusForbidden, []byte(`{"error":{"code":403,"message":"You do not have a valid license of this product."}}`)); got != "no_license" {
		t.Fatalf("expected no_license classification, got %q", got)
	}
}

func TestFetchSingleGoogleQuotaSkipsLegacyRefreshForExpiredUnifiedAccount(t *testing.T) {
	expired := time.Now().Add(-10 * time.Minute)
	acct := fakeUnifiedGoogleAccount("unified-quota", false, expired)
	entry := savedGoogleEntry{id: savedGoogleID(acct.Email), account: acct}
	got := fetchSingleGoogleQuota(t.Context(), &http.Client{Timeout: time.Second}, t.TempDir(), entry, googleSnapshot{})
	if got.NeedsLogin {
		t.Fatalf("expired unified account must not be flagged NeedsLogin: %+v", got)
	}
	if got.Error != "unified_quota_unavailable" {
		t.Fatalf("expected unified_quota_unavailable error, got %+v", got)
	}
}

func TestSaveGoogleQuotaCacheRemovesLegacyV1(t *testing.T) {
	cacheRoot := t.TempDir()
	t.Setenv("LOCALAPPDATA", cacheRoot)
	regravityDir := filepath.Join(cacheRoot, "Regravity")
	if err := os.MkdirAll(regravityDir, 0o700); err != nil {
		t.Fatal(err)
	}
	legacyV1 := filepath.Join(regravityDir, "google-quota-cache-v1.json")
	if err := os.WriteFile(legacyV1, []byte(`{"old":true}`), 0o600); err != nil {
		t.Fatal(err)
	}

	googleQuotaMu.Lock()
	prevCache := googleQuotaMemCache
	prevLoaded := googleQuotaCacheLoaded
	googleQuotaMemCache = map[string]GoogleAccountQuota{
		"acct-1": {AccountID: "acct-1", Tier: "PRO", UpdatedAt: 12345},
	}
	googleQuotaCacheLoaded = true
	saveGoogleQuotaCacheLocked()
	googleQuotaMemCache = prevCache
	googleQuotaCacheLoaded = prevLoaded
	googleQuotaMu.Unlock()

	if _, err := os.Stat(filepath.Join(regravityDir, "google-quota-cache-v2.json")); err != nil {
		t.Fatalf("expected v2 quota cache to be written: %v", err)
	}
	if _, err := os.Stat(legacyV1); !os.IsNotExist(err) {
		t.Fatalf("expected legacy v1 quota cache to be removed after v2 write, stat err=%v", err)
	}
}

func TestEnsureWebView2BrowserArgs(t *testing.T) {
	t.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "")
	ensureWebView2BrowserArgs()
	if got := os.Getenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"); got != "--disable-component-update" {
		t.Fatalf("unexpected empty-env args: %q", got)
	}

	t.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--proxy-server=http://127.0.0.1:7890")
	ensureWebView2BrowserArgs()
	if got := os.Getenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"); got != "--proxy-server=http://127.0.0.1:7890 --disable-component-update" {
		t.Fatalf("unexpected appended args: %q", got)
	}

	// Idempotent when already present.
	ensureWebView2BrowserArgs()
	if got := os.Getenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"); got != "--proxy-server=http://127.0.0.1:7890 --disable-component-update" {
		t.Fatalf("flag should not be duplicated: %q", got)
	}
}
