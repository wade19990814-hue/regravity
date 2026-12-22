package netcheck

import (
	"context"
	"crypto/tls"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/http/httptrace"
	"net/url"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
)

const (
	browserUA          = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36"
	maxBodyBytes       = 512 * 1024
	geminiMaxBodyBytes = 2 * 1024 * 1024
	probeTimeout       = 9 * time.Second
	maxConc            = 4
)

// Restricted ISO-2 country codes for Google Gemini / Antigravity / OpenAI.
var restrictedCountryCodes = map[string]bool{
	"CN": true, "HK": true, "MO": true, "RU": true, "BY": true,
	"IR": true, "KP": true, "SY": true, "CU": true,
}

// ISO-3 to ISO-2 mapping for common Gemini regions (from UnlockTests).
var iso3ToISO2 = map[string]string{
	"USA": "US", "JPN": "JP", "SGP": "SG", "TWN": "TW", "KOR": "KR",
	"GBR": "GB", "DEU": "DE", "FRA": "FR", "NLD": "NL", "CAN": "CA",
	"AUS": "AU", "IND": "IN", "HKG": "HK", "CHN": "CN", "MAC": "MO",
	"RUS": "RU", "MYS": "MY", "THA": "TH", "VNM": "VN", "PHL": "PH",
	"IDN": "ID", "BRA": "BR", "MEX": "MX", "ITA": "IT", "ESP": "ES",
	"SWE": "SE", "CHE": "CH", "POL": "PL", "TUR": "TR", "ARE": "AE",
	"ZAF": "ZA", "NZL": "NZ", "IRL": "IE", "FIN": "FI", "NOR": "NO",
	"DNK": "DK", "AUT": "AT", "BEL": "BE", "PRT": "PT", "CZE": "CZ",
	"ISR": "IL", "SAU": "SA", "ARG": "AR", "CHL": "CL", "COL": "CO",
	"UKR": "UA", "ROU": "RO", "HUN": "HU", "GRC": "GR",
}

var (
	reGeminiRegion   = regexp.MustCompile(`,2,1,200,"([A-Z]{3})"`)
	reNetflixCountry = regexp.MustCompile(`"(?:country|countryCode)"\s*:\s*"([A-Z]{2})"`)
	reNetflixReqCtry = regexp.MustCompile(`"requestCountry"\s*:\s*\{\s*"id"\s*:\s*"([A-Z]{2})"`)
	reYTCountry      = regexp.MustCompile(`"INNERTUBE_CONTEXT_GL"\s*:\s*"([A-Z]{2})"`)
	reYTCDN          = regexp.MustCompile(`=>\s*([a-z0-9-]+)`)
	reYTCDNAirport   = regexp.MustCompile(`([a-z]{3})\d`)
	reIPInfoOrg      = regexp.MustCompile(`(?i)^(AS\d+)\s*(.*)$`)
)

type probeEndpoints struct {
	IPv4Echo        string
	IPv6Echo        string
	GeoIPTemplate   string // e.g. "https://ipwho.is/%s"
	Google204       string
	GoogleOAuth     string
	AntigravityAPI  string
	GeminiWeb       string
	ChatGPTTrace    string
	OpenAIModels    string
	ChatGPTWeb      string
	ClaudeTrace     string
	AnthropicAPI    string
	GrokTrace       string
	GrokAPI         string
	MetaAIWeb       string
	PerplexityTrace string
	PerplexityAPI   string
	GitHubAPI       string
	YouTubePremium  string
	YouTubeCDN      string
	NetflixTitle1   string
	NetflixTitle2   string
	NetflixOrig     string
	DisneyPlus      string
	Spotify         string
	TikTok          string
	GoogleSearch    string
}

var defaultEndpoints = probeEndpoints{
	IPv4Echo:        "https://api4.ipify.org?format=json",
	IPv6Echo:        "https://api6.ipify.org?format=json",
	GeoIPTemplate:   "https://ipwho.is/%s",
	Google204:       "https://www.google.com/generate_204",
	GoogleOAuth:     "https://oauth2.googleapis.com/tokeninfo",
	AntigravityAPI:  "https://generativelanguage.googleapis.com/v1beta/models",
	GeminiWeb:       "https://gemini.google.com",
	ChatGPTTrace:    "https://chatgpt.com/cdn-cgi/trace",
	OpenAIModels:    "https://api.openai.com/v1/models",
	ChatGPTWeb:      "https://chatgpt.com",
	ClaudeTrace:     "https://claude.ai/cdn-cgi/trace",
	AnthropicAPI:    "https://api.anthropic.com/v1/models",
	GrokTrace:       "https://grok.com/cdn-cgi/trace",
	GrokAPI:         "https://api.x.ai/v1/models",
	MetaAIWeb:       "https://www.meta.ai/",
	PerplexityTrace: "https://www.perplexity.ai/cdn-cgi/trace",
	PerplexityAPI:   "https://api.perplexity.ai/chat/completions",
	GitHubAPI:       "https://api.github.com/zen",
	YouTubePremium:  "https://www.youtube.com/premium",
	YouTubeCDN:      "https://redirector.googlevideo.com/report_mapping",
	NetflixTitle1:   "https://www.netflix.com/title/70143836",
	NetflixTitle2:   "https://www.netflix.com/title/81280792",
	NetflixOrig:     "https://www.netflix.com/title/80018499",
	DisneyPlus:      "https://www.disneyplus.com",
	Spotify:         "https://open.spotify.com",
	TikTok:          "https://www.tiktok.com",
	GoogleSearch:    "https://www.google.com/search?q=regravity&hl=en",
}

// RunCheck executes a full or minimal diagnostic check.
func RunCheck(ctx context.Context, opts CheckOptions) (*CheckReport, error) {
	return runCheckWithEndpoints(ctx, opts, defaultEndpoints)
}

func runCheckWithEndpoints(ctx context.Context, opts CheckOptions, ep probeEndpoints) (*CheckReport, error) {
	started := time.Now()
	mode := opts.Mode
	if mode != ModeMinimal {
		mode = ModeFull
	}

	env := DetectProxyEnv()
	proxyURL, proxyMode, proxyUsed, err := resolveProxy(opts.ProxyURL, env)
	if err != nil {
		return nil, err
	}

	probeIDs := minimalProbeIDs()
	if mode == ModeFull {
		probeIDs = append(probeIDs, streamingProbeIDs()...)
	}

	totalProbes := len(probeIDs) + len(opts.CustomServices)
	results := make([]ProbeResult, totalProbes)

	var ipv4, ipv6 ExitInfo
	var wg sync.WaitGroup
	sem := make(chan struct{}, maxConc)
	acquire := func() { sem <- struct{}{} }
	release := func() { <-sem }

	// Dual-stack exits in parallel (outside probe semaphore so they start immediately)
	wg.Add(2)
	go func() {
		defer wg.Done()
		ipv4 = probeExit(ctx, proxyURL, "tcp4", ep.IPv4Echo, ep.GeoIPTemplate)
	}()
	go func() {
		defer wg.Done()
		ipv6 = probeExit(ctx, proxyURL, "tcp6", ep.IPv6Echo, ep.GeoIPTemplate)
	}()

	// Built-in probes with bounded concurrency to avoid saturating slow proxy tunnels
	for i, id := range probeIDs {
		wg.Add(1)
		go func(idx int, pid string) {
			defer wg.Done()
			acquire()
			defer release()
			results[idx] = runBuiltinProbe(ctx, pid, proxyURL, ep)
		}(i, id)
	}

	// Enabled custom services with bounded concurrency
	for i, svc := range opts.CustomServices {
		wg.Add(1)
		go func(idx int, target CustomServiceTarget) {
			defer wg.Done()
			acquire()
			defer release()
			results[idx] = probeCustomService(ctx, proxyURL, target)
		}(len(probeIDs)+i, svc)
	}

	wg.Wait()

	report := &CheckReport{
		Mode:       mode,
		ProxyMode:  proxyMode,
		ProxyUsed:  proxyUsed,
		Env:        env,
		IPv4:       ipv4,
		IPv6:       ipv6,
		Probes:     results,
		CheckedAt:  time.Now().UnixMilli(),
		DurationMs: time.Since(started).Milliseconds(),
	}
	evaluateExitWarnings(report)
	return report, nil
}

// RunSingleProbe re-runs one probe by ID.
func RunSingleProbe(ctx context.Context, probeID, customProxy string, customServices []CustomServiceTarget) (*ProbeResult, error) {
	return runSingleProbeWithEndpoints(ctx, probeID, customProxy, customServices, defaultEndpoints)
}

func runSingleProbeWithEndpoints(ctx context.Context, probeID, customProxy string, customServices []CustomServiceTarget, ep probeEndpoints) (*ProbeResult, error) {
	env := DetectProxyEnv()
	proxyURL, _, _, err := resolveProxy(customProxy, env)
	if err != nil {
		return nil, err
	}
	if strings.HasPrefix(probeID, "custom:") {
		id := strings.TrimPrefix(probeID, "custom:")
		for _, svc := range customServices {
			if svc.ID == id {
				res := probeCustomService(ctx, proxyURL, svc)
				return &res, nil
			}
		}
		return nil, fmt.Errorf("custom service %q not found", id)
	}
	res := runBuiltinProbe(ctx, probeID, proxyURL, ep)
	return &res, nil
}

func minimalProbeIDs() []string {
	return []string{
		"google_204",
		"google_oauth",
		"antigravity_api",
		"gemini",
		"chatgpt",
		"claude",
		"grok",
		"meta_ai",
		"perplexity",
		"github_api",
	}
}

func streamingProbeIDs() []string {
	return []string{
		"youtube",
		"netflix",
		"disney",
		"spotify",
		"tiktok",
		"google_search",
	}
}

func evaluateExitWarnings(report *CheckReport) {
	v4CC := strings.ToUpper(strings.TrimSpace(report.IPv4.CountryCode))
	v6CC := strings.ToUpper(strings.TrimSpace(report.IPv6.CountryCode))

	if !report.IPv4.Available {
		report.Warnings = append(report.Warnings, "no_ipv4_exit")
	}
	if report.IPv4.Available && report.IPv6.Available && v4CC != "" && v6CC != "" && v4CC != v6CC {
		report.DualStackMismatch = true
		report.Warnings = append(report.Warnings, "dual_stack_mismatch")
	}
	if v4CC != "" && restrictedCountryCodes[v4CC] {
		report.RestrictedRegion = true
		report.Warnings = append(report.Warnings, "restricted_region_v4")
	}
	if v6CC != "" && restrictedCountryCodes[v6CC] {
		report.RestrictedRegion = true
		report.Warnings = append(report.Warnings, "restricted_region_v6")
	}
	if report.RestrictedRegion {
		for i := range report.Probes {
			if report.Probes[i].ID == "antigravity_api" && report.Probes[i].Status == StatusOK {
				report.Probes[i].Status = StatusWarn
				report.Probes[i].Detail = "API reachable (exit restricted)"
				report.Probes[i].HintKey = "hint_exit_restricted_unlock"
			}
		}
	}
}

func runBuiltinProbe(ctx context.Context, id string, proxyURL *url.URL, ep probeEndpoints) ProbeResult {
	switch id {
	case "google_204":
		return probeGoogle204(ctx, proxyURL, ep.Google204)
	case "google_oauth":
		return probeGoogleOAuth(ctx, proxyURL, ep.GoogleOAuth)
	case "antigravity_api":
		return probeAntigravityAPI(ctx, proxyURL, ep.AntigravityAPI)
	case "gemini":
		return probeGemini(ctx, proxyURL, ep.GeminiWeb)
	case "chatgpt":
		return probeChatGPT(ctx, proxyURL, ep)
	case "claude":
		return probeClaude(ctx, proxyURL, ep)
	case "grok":
		return probeGrok(ctx, proxyURL, ep)
	case "meta_ai":
		return probeMetaAI(ctx, proxyURL, ep.MetaAIWeb)
	case "perplexity":
		return probePerplexity(ctx, proxyURL, ep)
	case "github_api":
		return probeGitHubAPI(ctx, proxyURL, ep.GitHubAPI)
	case "youtube":
		return probeYouTube(ctx, proxyURL, ep)
	case "netflix":
		return probeNetflix(ctx, proxyURL, ep)
	case "disney":
		return probeDisney(ctx, proxyURL, ep.DisneyPlus)
	case "spotify":
		return probeSpotify(ctx, proxyURL, ep.Spotify)
	case "tiktok":
		return probeTikTok(ctx, proxyURL, ep.TikTok)
	case "google_search":
		return probeGoogleSearch(ctx, proxyURL, ep.GoogleSearch)
	default:
		return ProbeResult{
			ID:     id,
			Name:   id,
			Status: StatusError,
			Detail: "unknown probe",
		}
	}
}

// traceDo performs an HTTP request while recording DNS, TCP, TLS, TTFB, and Total timings.
func traceDo(ctx context.Context, client *http.Client, req *http.Request) (*http.Response, []byte, StageTiming, error) {
	return traceDoWithBodyLimit(ctx, client, req, maxBodyBytes)
}

func traceDoWithBodyLimit(ctx context.Context, client *http.Client, req *http.Request, limit int64) (*http.Response, []byte, StageTiming, error) {
	var (
		start     = time.Now()
		dnsStart  time.Time
		connStart time.Time
		tlsStart  time.Time
		reqStart  time.Time
		timing    StageTiming
	)

	trace := &httptrace.ClientTrace{
		DNSStart: func(_ httptrace.DNSStartInfo) {
			dnsStart = time.Now()
		},
		DNSDone: func(_ httptrace.DNSDoneInfo) {
			if !dnsStart.IsZero() {
				timing.DNSMs = time.Since(dnsStart).Milliseconds()
			}
		},
		ConnectStart: func(_, _ string) {
			connStart = time.Now()
		},
		ConnectDone: func(_, _ string, _ error) {
			if !connStart.IsZero() {
				timing.TCPMs = time.Since(connStart).Milliseconds()
			}
		},
		TLSHandshakeStart: func() {
			tlsStart = time.Now()
		},
		TLSHandshakeDone: func(_ tls.ConnectionState, _ error) {
			if !tlsStart.IsZero() {
				timing.TLSMs = time.Since(tlsStart).Milliseconds()
			}
		},
		WroteRequest: func(_ httptrace.WroteRequestInfo) {
			reqStart = time.Now()
		},
		GotFirstResponseByte: func() {
			if !reqStart.IsZero() {
				timing.TTFBMs = time.Since(reqStart).Milliseconds()
			} else {
				timing.TTFBMs = time.Since(start).Milliseconds()
			}
		},
	}

	req = req.WithContext(httptrace.WithClientTrace(ctx, trace))
	if req.Header.Get("User-Agent") == "" {
		req.Header.Set("User-Agent", browserUA)
	}
	if req.Header.Get("Accept-Language") == "" {
		req.Header.Set("Accept-Language", "en-US,en;q=0.9")
	}

	resp, err := client.Do(req)
	if err != nil && isTransientReset(err) && ctx.Err() == nil && req.Body == nil {
		// Retry once on transient proxy/TUN connection reset or EOF.
		retryReq := req.Clone(httptrace.WithClientTrace(ctx, trace))
		resp, err = client.Do(retryReq)
	}
	if err != nil {
		timing.TotalMs = time.Since(start).Milliseconds()
		return nil, nil, timing, err
	}
	defer resp.Body.Close()

	body, readErr := io.ReadAll(io.LimitReader(resp.Body, limit))
	timing.TotalMs = time.Since(start).Milliseconds()
	if timing.TTFBMs == 0 {
		timing.TTFBMs = timing.TotalMs
	}
	return resp, body, timing, readErr
}

func probeExit(ctx context.Context, proxyURL *url.URL, network, echoURL, geoTemplate string) ExitInfo {
	echoTimeout := 6 * time.Second
	geoTimeout := 5 * time.Second
	if network == "tcp6" {
		// Fail fast on IPv4-only networks/proxies so dual-stack probing never stalls the check.
		echoTimeout = 2500 * time.Millisecond
		geoTimeout = 2500 * time.Millisecond
	}
	pctx, cancel := context.WithTimeout(ctx, echoTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, network, echoTimeout, true)
	req, err := http.NewRequestWithContext(pctx, http.MethodGet, echoURL, nil)
	if err != nil {
		return ExitInfo{Error: err.Error()}
	}
	resp, body, timing, err := traceDo(pctx, client, req)
	if err != nil {
		return ExitInfo{Error: compactNetError(err)}
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return ExitInfo{Error: fmt.Sprintf("HTTP %d", resp.StatusCode)}
	}

	ip := parseEchoIP(body)
	if ip == "" {
		return ExitInfo{Error: "empty IP response"}
	}
	if network == "tcp6" && !strings.Contains(ip, ":") {
		return ExitInfo{Error: "no IPv6 exit"}
	}

	info := ExitInfo{
		Available: true,
		IP:        ip,
		LatencyMs: timing.TotalMs,
	}

	if geoTemplate != "" {
		geoTemplates := []string{geoTemplate}
		if geoTemplate == defaultEndpoints.GeoIPTemplate {
			geoTemplates = append(geoTemplates, "https://ipinfo.io/%s/json")
		}
		for _, tmpl := range geoTemplates {
			gctx, gcancel := context.WithTimeout(ctx, geoTimeout)
			geoURL := fmt.Sprintf(tmpl, url.PathEscape(ip))
			greq, gerr := http.NewRequestWithContext(gctx, http.MethodGet, geoURL, nil)
			if gerr == nil {
				geoClient := newHTTPClient(proxyURL, "", geoTimeout, true)
				gresp, gbody, _, gdoErr := traceDo(gctx, geoClient, greq)
				if gdoErr == nil && gresp != nil && gresp.StatusCode == http.StatusOK {
					populateGeoIP(&info, gbody)
				}
			}
			gcancel()
			if info.CountryCode != "" {
				break
			}
		}
	}
	return info
}

func parseEchoIP(body []byte) string {
	var parsed struct {
		IP string `json:"ip"`
	}
	if err := json.Unmarshal(body, &parsed); err == nil && strings.TrimSpace(parsed.IP) != "" {
		return strings.TrimSpace(parsed.IP)
	}
	return strings.TrimSpace(string(body))
}

func populateGeoIP(info *ExitInfo, body []byte) {
	var who struct {
		Success     *bool  `json:"success"`
		Country     string `json:"country"`
		CountryCode string `json:"country_code"`
		City        string `json:"city"`
		Connection  struct {
			ASN int    `json:"asn"`
			ISP string `json:"isp"`
			Org string `json:"org"`
		} `json:"connection"`
		// Fallback fields for ipinfo-style JSON
		Org string `json:"org"`
	}
	if err := json.Unmarshal(body, &who); err != nil {
		return
	}
	if who.Success != nil && !*who.Success {
		return
	}
	if who.CountryCode != "" {
		info.CountryCode = strings.ToUpper(strings.TrimSpace(who.CountryCode))
	} else if len(who.Country) == 2 {
		// ipinfo.io puts the 2-letter ISO code in "country"
		info.CountryCode = strings.ToUpper(strings.TrimSpace(who.Country))
	}
	if who.Country != "" && len(who.Country) > 2 {
		info.Country = strings.TrimSpace(who.Country)
	}
	if who.City != "" {
		info.City = strings.TrimSpace(who.City)
	}
	if who.Connection.ASN > 0 {
		info.ASN = fmt.Sprintf("AS%d", who.Connection.ASN)
	}
	if who.Connection.ISP != "" {
		info.ISP = strings.TrimSpace(who.Connection.ISP)
	} else if who.Connection.Org != "" {
		info.ISP = strings.TrimSpace(who.Connection.Org)
	} else if org := strings.TrimSpace(who.Org); org != "" {
		if m := reIPInfoOrg.FindStringSubmatch(org); len(m) == 3 {
			if info.ASN == "" {
				info.ASN = strings.ToUpper(m[1])
			}
			info.ISP = strings.TrimSpace(m[2])
		} else {
			info.ISP = org
		}
	}
}

func probeGoogle204(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "google_204",
		Name:      "Google 204",
		Category:  CategoryCore,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", 5*time.Second, false)
	if tr, ok := client.Transport.(*http.Transport); ok {
		tr.DisableKeepAlives = false
		defer tr.CloseIdleConnections()
	}
	var latencies []int64
	var firstTiming *StageTiming

	for i := 0; i < 3; i++ {
		req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
		resp, _, timing, err := traceDo(pctx, client, req)
		if err != nil {
			if i == 0 {
				res.Status = StatusError
				res.Detail = compactNetError(err)
				res.HintKey = "hint_proxy_unreachable"
				return res
			}
			break
		}
		if i == 0 {
			t := timing
			firstTiming = &t
			res.StatusCode = resp.StatusCode
		}
		if resp.StatusCode == http.StatusNoContent || resp.StatusCode == http.StatusOK {
			latencies = append(latencies, timing.TotalMs)
		}
	}

	if len(latencies) == 0 {
		res.Status = StatusBlocked
		res.Detail = fmt.Sprintf("HTTP %d", res.StatusCode)
		res.HintKey = "hint_proxy_unreachable"
		return res
	}

	warm := latencies
	if len(warm) > 2 {
		warm = warm[1:]
	}
	avg, jitter := calcLatencyStats(warm)
	res.Status = StatusOK
	res.LatencyMs = avg
	res.JitterMs = jitter
	res.Timing = firstTiming
	res.Detail = "HTTP 204"
	if avg > 800 || jitter > 150 {
		res.Status = StatusWarn
		res.HintKey = "hint_high_latency"
	}
	return res
}

func probeGoogleOAuth(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "google_oauth",
		Name:      "Google OAuth",
		Category:  CategoryCore,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	resp, _, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_google_auth"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	// tokeninfo without query returns 400 invalid_token when reachable
	if resp.StatusCode == http.StatusBadRequest || resp.StatusCode == http.StatusOK || resp.StatusCode == http.StatusMethodNotAllowed {
		res.Status = StatusOK
		res.Detail = "Reachable"
		return res
	}
	res.Status = StatusBlocked
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	res.HintKey = "hint_google_auth"
	return res
}

func probeAntigravityAPI(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "antigravity_api",
		Name:      "Antigravity / Gemini API",
		Category:  CategoryCore,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	resp, body, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_antigravity_api"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	lower := strings.ToLower(string(body))
	if strings.Contains(lower, "user location is not supported") || resp.StatusCode == http.StatusUnavailableForLegalReasons {
		res.Status = StatusBlocked
		res.Detail = "Location not supported"
		res.HintKey = "hint_region_blocked"
		return res
	}
	// Anonymous GET returns 403/401/400 asking for API key or permission_denied
	// when the endpoint is reachable and not geo-blocked.
	if resp.StatusCode == http.StatusOK || resp.StatusCode == http.StatusUnauthorized ||
		resp.StatusCode == http.StatusBadRequest ||
		(resp.StatusCode == http.StatusForbidden && (strings.Contains(lower, "api key") ||
			strings.Contains(lower, "unregistered callers") ||
			strings.Contains(lower, "permission_denied") ||
			strings.Contains(lower, "googleapis.com"))) {
		res.Status = StatusOK
		res.Detail = "API reachable"
		return res
	}
	res.Status = StatusBlocked
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	res.HintKey = "hint_antigravity_api"
	return res
}

func probeGemini(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "gemini",
		Name:      "Gemini",
		Category:  CategoryAI,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	resp, body, timing, err := traceDoWithBodyLimit(pctx, client, req, geminiMaxBodyBytes)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_region_blocked"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	status, region, detail, hint := parseGeminiResponse(resp.StatusCode, string(body))
	res.Status = status
	res.Region = region
	res.Detail = detail
	res.HintKey = hint
	return res
}

func parseGeminiResponse(statusCode int, body string) (status, region, detail, hint string) {
	if m := reGeminiRegion.FindStringSubmatch(body); len(m) > 1 {
		code3 := m[1]
		if iso2, ok := iso3ToISO2[code3]; ok {
			region = iso2
		} else {
			region = code3
		}
	}

	hasOKFlag := strings.Contains(body, "45631641,null,true") || strings.Contains(body, "45617354,null,true")
	if statusCode == http.StatusOK && hasOKFlag {
		if region != "" && restrictedCountryCodes[region] {
			return StatusBlocked, region, "Region restricted", "hint_region_blocked"
		}
		return StatusOK, region, "Supported", ""
	}

	lower := strings.ToLower(body)
	if strings.Contains(lower, "not available in your country") ||
		strings.Contains(lower, "unsupported") ||
		(region != "" && restrictedCountryCodes[region]) {
		return StatusBlocked, region, "Region not supported", "hint_region_blocked"
	}

	if statusCode == http.StatusOK && (strings.Contains(lower, "gemini") || strings.Contains(lower, "bard")) {
		if region != "" {
			return StatusOK, region, "Reachable", ""
		}
		return StatusWarn, region, "Page loaded (region unverified)", "hint_gemini_unverified"
	}

	return StatusBlocked, region, fmt.Sprintf("HTTP %d", statusCode), "hint_region_blocked"
}

func probeChatGPT(ctx context.Context, proxyURL *url.URL, ep probeEndpoints) ProbeResult {
	res := ProbeResult{
		ID:        "chatgpt",
		Name:      "ChatGPT / OpenAI",
		Category:  CategoryAI,
		TargetURL: ep.OpenAIModels,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)

	// Run Cloudflare trace (for region) and OpenAI API models endpoint in parallel.
	var (
		traceRegion string
		resp        *http.Response
		body        []byte
		timing      StageTiming
		err         error
		wg          sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		if treq, rerr := http.NewRequestWithContext(pctx, http.MethodGet, ep.ChatGPTTrace, nil); rerr == nil {
			tclient := newHTTPClient(proxyURL, "", probeTimeout, true)
			if tresp, tbody, _, terr := traceDo(pctx, tclient, treq); terr == nil && tresp.StatusCode == http.StatusOK {
				traceRegion = parseCloudflareTraceLoc(string(tbody))
			}
		}
	}()
	go func() {
		defer wg.Done()
		req, _ := http.NewRequestWithContext(pctx, http.MethodGet, ep.OpenAIModels, nil)
		resp, body, timing, err = traceDo(pctx, client, req)
	}()
	wg.Wait()
	res.Region = traceRegion
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_openai_blocked"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	lower := strings.ToLower(string(body))
	if strings.Contains(lower, "unsupported_country_region_territory") ||
		(traceRegion != "" && restrictedCountryCodes[traceRegion]) {
		res.Status = StatusBlocked
		res.Detail = "Region unsupported"
		res.HintKey = "hint_region_blocked"
		return res
	}
	if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Detail = "API & Web reachable"
		return res
	}
	if resp.StatusCode == http.StatusForbidden {
		res.Status = StatusBlocked
		res.Detail = "Blocked (HTTP 403)"
		res.HintKey = "hint_openai_blocked"
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	res.HintKey = "hint_openai_blocked"
	return res
}

func probeClaude(ctx context.Context, proxyURL *url.URL, ep probeEndpoints) ProbeResult {
	res := ProbeResult{
		ID:        "claude",
		Name:      "Claude",
		Category:  CategoryAI,
		TargetURL: ep.AnthropicAPI,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)

	var (
		traceRegion string
		resp        *http.Response
		body        []byte
		timing      StageTiming
		err         error
		wg          sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		if treq, rerr := http.NewRequestWithContext(pctx, http.MethodGet, ep.ClaudeTrace, nil); rerr == nil {
			tclient := newHTTPClient(proxyURL, "", probeTimeout, true)
			if tresp, tbody, _, terr := traceDo(pctx, tclient, treq); terr == nil && tresp.StatusCode == http.StatusOK {
				traceRegion = parseCloudflareTraceLoc(string(tbody))
			}
		}
	}()
	go func() {
		defer wg.Done()
		req, _ := http.NewRequestWithContext(pctx, http.MethodGet, ep.AnthropicAPI, nil)
		req.Header.Set("anthropic-version", "2023-06-01")
		resp, body, timing, err = traceDo(pctx, client, req)
	}()
	wg.Wait()
	res.Region = traceRegion
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_region_blocked"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	lower := strings.ToLower(string(body))
	if resp.StatusCode == http.StatusUnavailableForLegalReasons ||
		strings.Contains(lower, "not available in your region") ||
		(traceRegion != "" && restrictedCountryCodes[traceRegion]) {
		res.Status = StatusBlocked
		res.Detail = "Region unsupported"
		res.HintKey = "hint_region_blocked"
		return res
	}
	if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Detail = "Reachable"
		return res
	}
	if resp.StatusCode == http.StatusForbidden {
		res.Status = StatusBlocked
		res.Detail = "Blocked (HTTP 403)"
		res.HintKey = "hint_region_blocked"
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	return res
}

func probeGrok(ctx context.Context, proxyURL *url.URL, ep probeEndpoints) ProbeResult {
	res := ProbeResult{
		ID:        "grok",
		Name:      "Grok (xAI)",
		Category:  CategoryAI,
		TargetURL: ep.GrokAPI,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	var (
		traceRegion string
		resp        *http.Response
		timing      StageTiming
		err         error
		wg          sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		if treq, rerr := http.NewRequestWithContext(pctx, http.MethodGet, ep.GrokTrace, nil); rerr == nil {
			tclient := newHTTPClient(proxyURL, "", probeTimeout, true)
			if tresp, tbody, _, terr := traceDo(pctx, tclient, treq); terr == nil && tresp.StatusCode == http.StatusOK {
				traceRegion = parseCloudflareTraceLoc(string(tbody))
			}
		}
	}()
	go func() {
		defer wg.Done()
		req, _ := http.NewRequestWithContext(pctx, http.MethodGet, ep.GrokAPI, nil)
		resp, _, timing, err = traceDo(pctx, client, req)
	}()
	wg.Wait()
	res.Region = traceRegion
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_region_blocked"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	if resp.StatusCode == http.StatusUnavailableForLegalReasons || (traceRegion != "" && restrictedCountryCodes[traceRegion]) {
		res.Status = StatusBlocked
		res.Detail = "Region unsupported"
		res.HintKey = "hint_region_blocked"
		return res
	}
	if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Detail = "API & Web reachable"
		return res
	}
	if resp.StatusCode == http.StatusForbidden {
		res.Status = StatusBlocked
		res.Detail = "Blocked (HTTP 403)"
		res.HintKey = "hint_region_blocked"
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	return res
}

func probeMetaAI(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "meta_ai",
		Name:      "Meta AI",
		Category:  CategoryAI,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	req.Header.Set("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
	req.Header.Set("Sec-Fetch-Mode", "navigate")
	req.Header.Set("Sec-Fetch-Site", "none")
	req.Header.Set("Sec-Fetch-Dest", "document")
	resp, body, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_region_blocked"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	text := string(body)
	switch {
	case resp.StatusCode == http.StatusUnavailableForLegalReasons || strings.Contains(text, "GeoBlockedErrorRoot"):
		res.Status = StatusBlocked
		res.Detail = "Region unavailable"
		res.HintKey = "hint_region_blocked"
	case resp.StatusCode == http.StatusTooManyRequests || strings.Contains(text, "AbraRateLimitedErrorRoot"):
		res.Status = StatusWarn
		res.Detail = fmt.Sprintf("Rate limited (HTTP %d)", resp.StatusCode)
	case strings.Contains(text, "__rd_verify_") && strings.Contains(text, "executeChallenge"):
		res.Status = StatusWarn
		res.Detail = "CAPTCHA / risk challenge"
	case resp.StatusCode == http.StatusOK &&
		(strings.Contains(text, "AbraHomeRoot") || strings.Contains(text, "KadabraRootContainer") || strings.Contains(strings.ToLower(text), "meta ai")):
		res.Status = StatusOK
		res.Detail = "Available"
	case resp.StatusCode == http.StatusForbidden:
		res.Status = StatusBlocked
		res.Detail = "Blocked (HTTP 403)"
		res.HintKey = "hint_region_blocked"
	default:
		res.Status = StatusWarn
		res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	}
	return res
}

func probePerplexity(ctx context.Context, proxyURL *url.URL, ep probeEndpoints) ProbeResult {
	res := ProbeResult{
		ID:        "perplexity",
		Name:      "Perplexity",
		Category:  CategoryAI,
		TargetURL: ep.PerplexityAPI,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	var (
		traceRegion string
		resp        *http.Response
		timing      StageTiming
		err         error
		wg          sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		if treq, rerr := http.NewRequestWithContext(pctx, http.MethodGet, ep.PerplexityTrace, nil); rerr == nil {
			tclient := newHTTPClient(proxyURL, "", probeTimeout, true)
			if tresp, tbody, _, terr := traceDo(pctx, tclient, treq); terr == nil && tresp.StatusCode == http.StatusOK {
				traceRegion = parseCloudflareTraceLoc(string(tbody))
			}
		}
	}()
	go func() {
		defer wg.Done()
		req, _ := http.NewRequestWithContext(pctx, http.MethodGet, ep.PerplexityAPI, nil)
		resp, _, timing, err = traceDo(pctx, client, req)
	}()
	wg.Wait()
	res.Region = traceRegion
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_region_blocked"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	if resp.StatusCode == http.StatusUnavailableForLegalReasons || (traceRegion != "" && restrictedCountryCodes[traceRegion]) {
		res.Status = StatusBlocked
		res.Detail = "Region unsupported"
		res.HintKey = "hint_region_blocked"
		return res
	}
	if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusMethodNotAllowed || resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Detail = "API & Web reachable"
		return res
	}
	if resp.StatusCode == http.StatusForbidden {
		res.Status = StatusBlocked
		res.Detail = "Blocked (HTTP 403)"
		res.HintKey = "hint_region_blocked"
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	return res
}

func probeGitHubAPI(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "github_api",
		Name:      "GitHub API",
		Category:  CategoryCore,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	resp, _, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_github_api"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	if resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Detail = "Reachable"
		return res
	}
	if resp.StatusCode == http.StatusForbidden {
		res.Status = StatusWarn
		res.Detail = "Rate limited (HTTP 403)"
		res.HintKey = "hint_github_ratelimit"
		return res
	}
	res.Status = StatusError
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	res.HintKey = "hint_github_api"
	return res
}

func sanitizeTargetURL(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "" {
		return ""
	}
	u, err := url.Parse(s)
	if err != nil || u.Scheme == "" || u.Host == "" {
		if i := strings.IndexAny(s, "?#"); i >= 0 {
			s = s[:i]
		}
		return stripProxyCredentialsFallback(s)
	}
	u.User = nil
	u.RawQuery = ""
	u.Fragment = ""
	return u.String()
}

func buildCustomProbeURL(baseURL string) string {
	trimmed := strings.TrimSpace(baseURL)
	if trimmed == "" {
		return ""
	}
	u, err := url.Parse(trimmed)
	if err != nil || u.Scheme == "" || u.Host == "" {
		base := strings.TrimRight(trimmed, "/")
		if base != "" && !strings.HasSuffix(base, "/models") {
			return base + "/models"
		}
		return base
	}
	u.Fragment = ""
	path := strings.TrimRight(u.Path, "/")
	if !strings.HasSuffix(path, "/models") {
		path += "/models"
	}
	u.Path = path
	return u.String()
}

func probeCustomService(ctx context.Context, proxyURL *url.URL, target CustomServiceTarget) ProbeResult {
	probeURL := buildCustomProbeURL(target.BaseURL)
	res := ProbeResult{
		ID:        "custom:" + target.ID,
		Name:      target.Name,
		Category:  CategoryCustom,
		TargetURL: sanitizeTargetURL(probeURL),
	}
	if probeURL == "" {
		res.Status = StatusError
		res.Detail = "Missing Base URL"
		return res
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, err := http.NewRequestWithContext(pctx, http.MethodGet, probeURL, nil)
	if err != nil {
		res.Status = StatusError
		res.Detail = err.Error()
		return res
	}
	resp, _, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		res.HintKey = "hint_custom_service"
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	// Anonymous probe without API key: 200/401/403/404/405 proves TLS + endpoint reachability.
	if resp.StatusCode < 500 {
		res.Status = StatusOK
		res.Detail = fmt.Sprintf("Reachable (HTTP %d)", resp.StatusCode)
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("Server error (HTTP %d)", resp.StatusCode)
	res.HintKey = "hint_custom_service"
	return res
}

func probeYouTube(ctx context.Context, proxyURL *url.URL, ep probeEndpoints) ProbeResult {
	res := ProbeResult{
		ID:        "youtube",
		Name:      "YouTube",
		Category:  CategoryStreaming,
		TargetURL: ep.YouTubePremium,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	var (
		resp    *http.Response
		body    []byte
		timing  StageTiming
		err     error
		cdnCode string
		wg      sync.WaitGroup
	)
	wg.Add(1)
	go func() {
		defer wg.Done()
		req, _ := http.NewRequestWithContext(pctx, http.MethodGet, ep.YouTubePremium, nil)
		req.Header.Set("Cookie", "CONSENT=YES+cb.20230531-04-p0.en+FX+908")
		resp, body, timing, err = traceDo(pctx, client, req)
	}()
	if ep.YouTubeCDN != "" {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if creq, cerr := http.NewRequestWithContext(pctx, http.MethodGet, ep.YouTubeCDN, nil); cerr == nil {
				cclient := newHTTPClient(proxyURL, "", probeTimeout, true)
				if cresp, cbody, _, cdoErr := traceDo(pctx, cclient, creq); cdoErr == nil && cresp.StatusCode == http.StatusOK {
					cdnCode = parseYouTubeCDN(string(cbody))
				}
			}
		}()
	}
	wg.Wait()
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	status, region, detail := parseYouTubePremium(resp.StatusCode, string(body))
	if cdnCode != "" {
		detail = detail + " · CDN " + cdnCode
	}

	res.Status = status
	res.Region = region
	res.Detail = detail
	return res
}

func parseYouTubePremium(statusCode int, body string) (status, region, detail string) {
	if m := reYTCountry.FindStringSubmatch(body); len(m) > 1 {
		region = m[1]
	}
	if statusCode != http.StatusOK {
		return StatusBlocked, region, fmt.Sprintf("HTTP %d", statusCode)
	}
	if strings.Contains(body, "Premium is not available in your country") {
		return StatusWarn, region, "Premium unavailable"
	}
	if strings.Contains(body, "YouTube Premium") || region != "" {
		return StatusOK, region, "Premium available"
	}
	return StatusWarn, region, "Reachable"
}

func parseYouTubeCDN(body string) string {
	if m := reYTCDN.FindStringSubmatch(strings.ToLower(body)); len(m) > 1 {
		if ap := reYTCDNAirport.FindStringSubmatch(m[1]); len(ap) > 1 {
			return strings.ToUpper(ap[1])
		}
	}
	return ""
}

func probeNetflix(ctx context.Context, proxyURL *url.URL, ep probeEndpoints) ProbeResult {
	res := ProbeResult{
		ID:        "netflix",
		Name:      "Netflix",
		Category:  CategoryStreaming,
		TargetURL: ep.NetflixTitle1,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, ep.NetflixTitle1, nil)
	resp, body, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	region := parseNetflixRegion(string(body))
	if resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Region = region
		res.Detail = "Full unlock"
		return res
	}
	if resp.StatusCode == http.StatusForbidden {
		res.Status = StatusBlocked
		res.Detail = "IP banned (HTTP 403)"
		return res
	}

	// Fallback: check Originals-only title
	if ep.NetflixOrig != "" {
		oreq, _ := http.NewRequestWithContext(pctx, http.MethodGet, ep.NetflixOrig, nil)
		if oresp, obody, _, oerr := traceDo(pctx, client, oreq); oerr == nil && oresp.StatusCode == http.StatusOK {
			if region == "" {
				region = parseNetflixRegion(string(obody))
			}
			res.Status = StatusWarn
			res.Region = region
			res.Detail = "Originals only"
			return res
		}
	}

	res.Status = StatusBlocked
	res.Region = region
	res.Detail = fmt.Sprintf("Unavailable (HTTP %d)", resp.StatusCode)
	return res
}

func parseNetflixRegion(body string) string {
	if m := reNetflixReqCtry.FindStringSubmatch(body); len(m) > 1 {
		return m[1]
	}
	if m := reNetflixCountry.FindStringSubmatch(body); len(m) > 1 {
		return m[1]
	}
	return ""
}

func probeDisney(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "disney",
		Name:      "Disney+",
		Category:  CategoryStreaming,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	resp, body, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	lower := strings.ToLower(string(body))
	finalURL := ""
	if resp.Request != nil && resp.Request.URL != nil {
		finalURL = strings.ToLower(resp.Request.URL.String())
	}
	if strings.Contains(finalURL, "unavailable") || strings.Contains(lower, "not available in your region") || resp.StatusCode == http.StatusForbidden {
		res.Status = StatusBlocked
		res.Detail = "Region unavailable"
		return res
	}
	if resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Detail = "Available"
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	return res
}

func probeSpotify(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "spotify",
		Name:      "Spotify",
		Category:  CategoryStreaming,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	resp, body, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	lower := strings.ToLower(string(body))
	if resp.StatusCode == http.StatusForbidden || strings.Contains(lower, "not available in your country") {
		res.Status = StatusBlocked
		res.Detail = "Region unavailable"
		return res
	}
	if resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Detail = "Available"
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	return res
}

func probeTikTok(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "tiktok",
		Name:      "TikTok",
		Category:  CategoryStreaming,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, true)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	resp, body, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	if resp.StatusCode == http.StatusForbidden || resp.StatusCode == http.StatusUnavailableForLegalReasons {
		res.Status = StatusBlocked
		res.Detail = fmt.Sprintf("Blocked (HTTP %d)", resp.StatusCode)
		return res
	}
	reRegion := regexp.MustCompile(`"region"\s*:\s*"([A-Z]{2})"`)
	if m := reRegion.FindStringSubmatch(string(body)); len(m) > 1 {
		res.Region = m[1]
	}
	if resp.StatusCode == http.StatusOK {
		res.Status = StatusOK
		res.Detail = "Available"
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	return res
}

func probeGoogleSearch(ctx context.Context, proxyURL *url.URL, target string) ProbeResult {
	res := ProbeResult{
		ID:        "google_search",
		Name:      "Google Search",
		Category:  CategoryStreaming,
		TargetURL: target,
	}
	pctx, cancel := context.WithTimeout(ctx, probeTimeout)
	defer cancel()

	client := newHTTPClient(proxyURL, "", probeTimeout, false)
	req, _ := http.NewRequestWithContext(pctx, http.MethodGet, target, nil)
	resp, _, timing, err := traceDo(pctx, client, req)
	if err != nil {
		res.Status = StatusError
		res.Detail = compactNetError(err)
		return res
	}
	res.StatusCode = resp.StatusCode
	res.LatencyMs = timing.TotalMs
	res.Timing = &timing

	loc := strings.ToLower(resp.Header.Get("Location"))
	if resp.StatusCode == http.StatusTooManyRequests || strings.Contains(loc, "/sorry/") {
		res.Status = StatusWarn
		res.Detail = "CAPTCHA / risk challenge"
		res.HintKey = "hint_google_captcha"
		return res
	}
	if strings.Contains(loc, "google.cn") {
		res.Status = StatusBlocked
		res.Detail = "Redirected to CN"
		res.HintKey = "hint_region_blocked"
		return res
	}
	if resp.StatusCode >= 200 && resp.StatusCode < 400 {
		res.Status = StatusOK
		res.Detail = "Clean (no CAPTCHA)"
		return res
	}
	res.Status = StatusWarn
	res.Detail = fmt.Sprintf("HTTP %d", resp.StatusCode)
	return res
}

func parseCloudflareTraceLoc(body string) string {
	for _, line := range strings.Split(body, "\n") {
		if strings.HasPrefix(line, "loc=") {
			return strings.ToUpper(strings.TrimSpace(strings.TrimPrefix(line, "loc=")))
		}
	}
	return ""
}

func calcLatencyStats(samples []int64) (medianMs, jitterMs int64) {
	if len(samples) == 0 {
		return 0, 0
	}
	sorted := slices.Clone(samples)
	slices.Sort(sorted)
	medianMs = sorted[len(sorted)/2]
	if len(samples) < 2 {
		return medianMs, 0
	}
	// Filter extreme reconnect spikes (> max(500ms, 4x median)) when at least 2 steady samples remain.
	cutoff := max(int64(500), medianMs*4)
	filtered := make([]int64, 0, len(samples))
	for _, s := range samples {
		if s <= cutoff {
			filtered = append(filtered, s)
		}
	}
	active := samples
	if len(filtered) >= 2 && len(filtered) < len(samples) {
		active = filtered
		fsorted := slices.Clone(active)
		slices.Sort(fsorted)
		medianMs = fsorted[len(fsorted)/2]
	}
	var diffSum float64
	for i := 1; i < len(active); i++ {
		diffSum += math.Abs(float64(active[i] - active[i-1]))
	}
	jitterMs = int64(math.Round(diffSum / float64(len(active)-1)))
	return medianMs, jitterMs
}

func isTransientReset(err error) bool {
	if err == nil {
		return false
	}
	msg := err.Error()
	return strings.Contains(msg, "EOF") ||
		strings.Contains(msg, "connection reset") ||
		strings.Contains(msg, "aborted") ||
		strings.Contains(msg, "forcibly closed")
}

func compactNetError(err error) string {
	if err == nil {
		return ""
	}
	if errors.Is(err, context.DeadlineExceeded) {
		return "Timeout"
	}
	if errors.Is(err, context.Canceled) {
		return "Canceled"
	}
	msg := err.Error()
	if strings.Contains(msg, "TLS handshake timeout") {
		return "TLS handshake timeout"
	}
	if strings.Contains(msg, "Client.Timeout") || strings.Contains(msg, "i/o timeout") {
		return "Timeout"
	}
	if strings.Contains(msg, "connection refused") || strings.Contains(msg, "actively refused") {
		return "Connection refused"
	}
	if strings.Contains(msg, "no such host") {
		return "DNS lookup failed"
	}
	if strings.Contains(msg, "EOF") || strings.Contains(msg, "connection reset") || strings.Contains(msg, "aborted") {
		return "Connection reset"
	}
	if len(msg) > 96 {
		return msg[:96] + "…"
	}
	return msg
}
