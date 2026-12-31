package netcheck

import (
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync"
	"syscall"
	"testing"
	"time"
)

func TestNormalizeAndParseProxyURL(t *testing.T) {
	cases := []struct {
		raw     string
		want    string
		wantErr bool
	}{
		{"", "", false},
		{"127.0.0.1:7892", "http://127.0.0.1:7892", false},
		{"http=127.0.0.1:7890;https=127.0.0.1:7891", "http://127.0.0.1:7891", false},
		{"http=127.0.0.1:7890;socks=127.0.0.1:7891", "http://127.0.0.1:7890", false},
		{"https://proxy.local:8443", "https://proxy.local:8443", false},
		{"socks5://127.0.0.1:1080", "socks5://127.0.0.1:1080", false},
		{"ftp://127.0.0.1:21", "", true},
		{"http://", "", true},
	}
	for _, tc := range cases {
		u, err := ParseProxyURL(tc.raw)
		if tc.wantErr {
			if err == nil {
				t.Fatalf("ParseProxyURL(%q): expected error, got %v", tc.raw, u)
			}
			continue
		}
		if err != nil {
			t.Fatalf("ParseProxyURL(%q): unexpected error: %v", tc.raw, err)
		}
		got := ""
		if u != nil {
			got = u.String()
		}
		if got != tc.want {
			t.Fatalf("ParseProxyURL(%q) = %q, want %q", tc.raw, got, tc.want)
		}
	}
}

func TestParseGeminiResponse(t *testing.T) {
	status, region, _, _ := parseGeminiResponse(200, `...45631641,null,true...,2,1,200,"USA"...`)
	if status != StatusOK || region != "US" {
		t.Fatalf("got (%s, %s), want (ok, US)", status, region)
	}

	status, region, _, hint := parseGeminiResponse(200, `...45631641,null,true...,2,1,200,"HKG"...`)
	if status != StatusOK || region != "HK" || hint != "" {
		t.Fatalf("HKG got (%s, %s, %s), want no restriction inferred from HK alone", status, region, hint)
	}

	status, _, _, _ = parseGeminiResponse(200, `Sorry, Gemini is not available in your country`)
	if status != StatusBlocked {
		t.Fatalf("unsupported country got %s, want blocked", status)
	}
}

func TestRunCheckMinimalAndFullWithMockServer(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.URL.Path == "/v4":
			_, _ = w.Write([]byte(`{"ip":"203.0.113.10"}`))
		case r.URL.Path == "/v6":
			_, _ = w.Write([]byte(`{"ip":"2001:db8::1"}`))
		case strings.HasPrefix(r.URL.Path, "/geo/203.0.113.10"):
			_, _ = w.Write([]byte(`{"success":true,"country":"United States","country_code":"US","city":"San Jose","connection":{"asn":15169,"isp":"Example ISP"}}`))
		case strings.HasPrefix(r.URL.Path, "/geo/2001:db8::1"):
			_, _ = w.Write([]byte(`{"success":true,"country":"Hong Kong","country_code":"HK","city":"Hong Kong","connection":{"asn":45102,"isp":"HK ISP"}}`))
		case r.URL.Path == "/204":
			w.WriteHeader(http.StatusNoContent)
		case r.URL.Path == "/oauth":
			w.WriteHeader(http.StatusBadRequest)
		case r.URL.Path == "/agapi":
			w.WriteHeader(http.StatusForbidden)
			_, _ = w.Write([]byte(`{"error":{"message":"Method doesn't allow unregistered callers (callers without established identity). Please use API Key"}}`))
		case r.URL.Path == "/gemini":
			_, _ = w.Write([]byte(`<html>45631641,null,true ,2,1,200,"USA"</html>`))
		case r.URL.Path == "/cgpt-trace":
			_, _ = w.Write([]byte("fl=123\nloc=US\nip=203.0.113.10\n"))
		case r.URL.Path == "/openai-models":
			w.WriteHeader(http.StatusUnauthorized)
			_, _ = w.Write([]byte(`{"error":{"code":"invalid_api_key"}}`))
		case r.URL.Path == "/claude-trace":
			_, _ = w.Write([]byte("loc=US\nip=2001:db8::21\n"))
		case r.URL.Path == "/anthropic-models":
			w.WriteHeader(http.StatusUnauthorized)
		case r.URL.Path == "/github" || r.URL.Path == "/releases":
			_, _ = w.Write([]byte("Design for failure."))
		case r.URL.Path == "/custom/v1/models":
			w.WriteHeader(http.StatusUnauthorized)
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer srv.Close()

	ep := probeEndpoints{
		IPv4Echo:       srv.URL + "/v4",
		IPv6Echo:       srv.URL + "/v6",
		GeoIPTemplate:  srv.URL + "/geo/%s",
		Google204:      srv.URL + "/204",
		GoogleOAuth:    srv.URL + "/oauth",
		AntigravityAPI: srv.URL + "/agapi",
		CloudDaily:     srv.URL + "/daily",
		CloudProd:      srv.URL + "/prod",
		AICode:         srv.URL + "/aicode",
		GeminiWeb:      srv.URL + "/gemini",
		ChatGPTTrace:   srv.URL + "/cgpt-trace",
		OpenAIModels:   srv.URL + "/openai-models",
		ClaudeTrace:    srv.URL + "/claude-trace",
		AnthropicAPI:   srv.URL + "/anthropic-models",
		GitHubAPI:      srv.URL + "/github",
		Releases:       srv.URL + "/releases",
	}

	customSvcs := []CustomServiceTarget{
		{ID: "svc1", Name: "My Proxy API", BaseURL: srv.URL + "/custom/v1"},
	}

	// Test Minimal mode
	minReport, err := runCheckWithEndpoints(context.Background(), CheckOptions{
		Mode:           ModeMinimal,
		CustomServices: customSvcs,
	}, ep)
	if err != nil {
		t.Fatalf("runCheckWithEndpoints minimal: %v", err)
	}
	samples := minReport.Diagnostics.Exits
	if len(samples) != 2 || samples[0].StatusCode != 200 || samples[0].Region != "US" || samples[0].Label != "A" || !samples[0].SameAsMain || samples[0].IP != "203.0.113.10" || samples[1].Label != "C" || samples[1].SameAsMain || samples[1].Family != "IPv6" {
		t.Fatalf("bad exit grouping: %+v", samples)
	}
	if !minReport.DualStackMismatch {
		t.Fatalf("expected DualStackMismatch=true (US vs HK)")
	}
	if !minReport.RestrictedRegion {
		t.Fatalf("expected RestrictedRegion=true (HK on IPv6)")
	}
	if len(minReport.Probes) != 9 {
		t.Fatalf("minimal mode probes = %d, want 9 (8 builtin + 1 custom)", len(minReport.Probes))
	}
	for _, p := range minReport.Probes {
		if p.Status != StatusOK {
			t.Fatalf("probe %s status = %s (%s), want ok", p.ID, p.Status, p.Detail)
		}
		if p.Timing == nil {
			t.Fatalf("probe %s missing stage timing", p.ID)
		}
	}

	// Test Full mode (also the default when Mode is omitted)
	// The Claude web trace can be denied while its API responds normally.
	ep.ClaudeTrace = srv.URL + "/agapi"
	fullReport, err := runCheckWithEndpoints(context.Background(), CheckOptions{}, ep)
	if err != nil {
		t.Fatalf("runCheckWithEndpoints full: %v", err)
	}
	if len(fullReport.Probes) != 11 {
		t.Fatalf("full mode probes = %d, want 11", len(fullReport.Probes))
	}
	byID := map[string]ProbeResult{}
	for _, p := range fullReport.Probes {
		byID[p.ID] = p
	}
	if web := fullReport.Diagnostics.Exits[1]; web.StatusCode != 403 || web.Label != "" || byID["claude"].Status != StatusOK || byID["chatgpt"].Region != "" {
		t.Fatalf("web and API results must be independent: %+v", web)
	}
	for _, id := range []string{"google_204", "github_api", "releases"} {
		if p := byID[id]; p.Category != CategoryReference || p.Status != StatusOK {
			t.Fatalf("reference %s = %+v", id, p)
		}
	}

	// Test Single probe retest
	single, err := runSingleProbeWithEndpoints(context.Background(), "gemini", "", nil, ep)
	if err != nil || single.Status != StatusOK || single.Region != "US" {
		t.Fatalf("single probe gemini = %+v, err=%v", single, err)
	}
}

func TestCustomProbeStopsAfterDefaultResponseSample(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Length", "1048576")
		_, _ = w.Write(make([]byte, 512*1024))
		w.(http.Flusher).Flush()
		// The remaining bytes need not arrive for the service to be reachable.
		<-r.Context().Done()
	}))
	defer srv.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	res := probeCustomService(ctx, nil, CustomServiceTarget{ID: "local", BaseURL: srv.URL})
	if res.Status != StatusOK || res.StatusCode != http.StatusOK {
		t.Fatalf("custom probe = %+v, want reachable (HTTP 200)", res)
	}
}

func TestProbeGeminiLargeHTMLResponse(t *testing.T) {
	// Google's gemini.google.com HTML exceeds 512 KB with the region marker near ~813 KB.
	padding := strings.Repeat("x", 900*1024)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("<html><title>Gemini</title>" + padding + `,2,1,200,"SGP"</html>`))
	}))
	defer srv.Close()

	res := probeGemini(context.Background(), nil, srv.URL)
	if res.Status != StatusOK || res.Region != "SG" {
		t.Fatalf("large Gemini HTML probe = %+v, want status=ok region=SG", res)
	}
}

func TestSpeedTestAndCancel(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/ping":
			w.WriteHeader(http.StatusOK)
		case "/down":
			chunk := make([]byte, 64*1024)
			for i := 0; i < 8; i++ { // 512 KB
				_, _ = w.Write(chunk)
			}
		case "/up":
			_, _ = io.Copy(io.Discard, r.Body)
			w.WriteHeader(http.StatusOK)
		case "/slow":
			time.Sleep(3 * time.Second)
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer srv.Close()

	ep := speedEndpoints{
		PingURL:            srv.URL + "/ping",
		DownloadURL:        srv.URL + "/down",
		UploadURL:          srv.URL + "/up",
		DownloadChunkBytes: 512 * 1024,
		DownloadChunks:     1,
		DownloadBudget:     5 * time.Second,
		UploadBytes:        256 * 1024,
	}

	var mu sync.Mutex
	var stages []string
	res, err := runSpeedTestWithEndpoints(context.Background(), "", ep, func(p SpeedTestProgress) {
		mu.Lock()
		stages = append(stages, fmt.Sprintf("%s:%d", p.Stage, p.Percent))
		mu.Unlock()
	})
	if err != nil {
		t.Fatalf("speedtest error: %v", err)
	}
	if res.Error != "" || res.Canceled {
		t.Fatalf("unexpected speedtest failure: %+v", res)
	}
	if res.DownloadBytes != 512*1024 || res.UploadBytes != 256*1024 {
		t.Fatalf("bytes = (%d, %d), want (524288, 262144)", res.DownloadBytes, res.UploadBytes)
	}
	if len(stages) < 3 {
		t.Fatalf("expected progress events, got %v", stages)
	}

	// Test cancellation
	ctx, cancel := context.WithTimeout(context.Background(), 120*time.Millisecond)
	defer cancel()
	slowEP := ep
	slowEP.DownloadURL = srv.URL + "/slow"
	canceledRes, err := runSpeedTestWithEndpoints(ctx, "", slowEP, nil)
	if err != nil {
		t.Fatalf("canceled speedtest returned err: %v", err)
	}
	if !canceledRes.Canceled {
		t.Fatalf("expected Canceled=true, got %+v", canceledRes)
	}
}

func TestGeoIPFallbackAndIPv6Validation(t *testing.T) {
	for err, want := range map[error]string{
		context.DeadlineExceeded: "Timeout",
		syscall.ENETUNREACH:      "No route",
		syscall.EAFNOSUPPORT:     "Address family unsupported",
	} {
		if got := compactNetError(&net.OpError{Op: "dial", Net: "tcp6", Err: err}); got != want {
			t.Fatalf("%v classified as %q, want %q", err, got, want)
		}
	}
	var info ExitInfo
	populateGeoIP(&info, []byte(`{"country":"JP","city":"Tokyo","org":"AS13335 Cloudflare, Inc."}`))
	if info.CountryCode != "JP" || info.ASN != "AS13335" || info.ISP != "Cloudflare, Inc." {
		t.Fatalf("populateGeoIP ipinfo fallback = %+v", info)
	}

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{"ip":"203.0.113.55"}`))
	}))
	defer srv.Close()

	v6 := probeExit(context.Background(), nil, "tcp6", srv.URL, "")
	if v6.Available || v6.Error != "no IPv6 exit" {
		t.Fatalf("probeExit tcp6 with IPv4 echo = %+v, want unavailable/no IPv6 exit", v6)
	}

	med, jit := calcLatencyStats([]int64{42, 40, 44, 200, 41})
	if med != 42 || jit <= 0 {
		t.Fatalf("calcLatencyStats = (%d, %d), want median 42", med, jit)
	}
}

func TestProxyCredentialAndTargetURLRedaction(t *testing.T) {
	t.Setenv("HTTPS_PROXY", "http://alice:super-secret@proxy.example.com:8080")
	t.Setenv("HTTP_PROXY", "http://bob:pw123@proxy2.example.com:8081")
	t.Setenv("ALL_PROXY", "socks5://carol:pw456@proxy3.example.com:1080")

	env := DetectProxyEnv()
	for name, val := range map[string]string{
		"EnvHTTPSProxy":  env.EnvHTTPSProxy,
		"EnvHTTPProxy":   env.EnvHTTPProxy,
		"EnvAllProxy":    env.EnvAllProxy,
		"EffectiveProxy": env.EffectiveProxy,
	} {
		if strings.Contains(val, "secret") || strings.Contains(val, "pw123") || strings.Contains(val, "pw456") || strings.Contains(val, "@") {
			t.Fatalf("%s leaked credentials: %q", name, val)
		}
	}
	if env.EffectiveProxy != "http://proxy.example.com:8080" {
		t.Fatalf("EffectiveProxy = %q, want http://proxy.example.com:8080", env.EffectiveProxy)
	}

	u, mode, proxyUsed, err := resolveProxy("", env)
	if err != nil {
		t.Fatalf("resolveProxy(env) err: %v", err)
	}
	if mode != "auto" || proxyUsed != "http://proxy.example.com:8080" {
		t.Fatalf("resolveProxy(env) = (%q, %q), want (auto, http://proxy.example.com:8080)", mode, proxyUsed)
	}
	if u == nil || u.User == nil || u.User.Username() != "alice" {
		t.Fatalf("resolveProxy(env) dropped transport credentials: %v", u)
	}

	uCustom, modeCustom, usedCustom, err := resolveProxy("http://dave:topsecret@custom.local:7890", env)
	if err != nil {
		t.Fatalf("resolveProxy(custom) err: %v", err)
	}
	if modeCustom != "custom" || usedCustom != "http://custom.local:7890" {
		t.Fatalf("resolveProxy(custom) = (%q, %q)", modeCustom, usedCustom)
	}
	if uCustom == nil || uCustom.User == nil || uCustom.User.Username() != "dave" {
		t.Fatalf("resolveProxy(custom) dropped transport credentials: %v", uCustom)
	}

	if got := redactProxyString("http=u:p@127.0.0.1:7890;https=u:p@127.0.0.1:7891"); got != "http=127.0.0.1:7890;https=127.0.0.1:7891" {
		t.Fatalf("redactProxyString(win) = %q", got)
	}
	if got := sanitizeTargetURL("https://user:pass@api.example.com/v1/models?api_key=sk-1234567890#frag"); got != "https://api.example.com/v1/models" {
		t.Fatalf("sanitizeTargetURL = %q", got)
	}
}

func TestBuildCustomProbeURL(t *testing.T) {
	cases := []struct {
		in   string
		want string
	}{
		{"https://api.example.com/v1", "https://api.example.com/v1/models"},
		{"https://api.example.com/v1/", "https://api.example.com/v1/models"},
		{"https://api.example.com/v1/models", "https://api.example.com/v1/models"},
		{"https://api.example.com/v1?api-version=2024-06-01#top", "https://api.example.com/v1/models?api-version=2024-06-01"},
		{"https://api.example.com/v1/models/?key=abc", "https://api.example.com/v1/models?key=abc"},
	}
	for _, tc := range cases {
		if got := buildCustomProbeURL(tc.in); got != tc.want {
			t.Fatalf("buildCustomProbeURL(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestDialContextIPv4PreferenceAndIPv6Fallback(t *testing.T) {
	t.Run("prefers tcp4 without dialing tcp6 when tcp4 succeeds", func(t *testing.T) {
		var nets []string
		c1, c2 := net.Pipe()
		defer c1.Close()
		defer c2.Close()
		dial := newDialContextFunc(nil, "", func(_ context.Context, network, _ string) (net.Conn, error) {
			nets = append(nets, network)
			return c1, nil
		})
		conn, err := dial(context.Background(), "tcp", "example.com:443")
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if conn != c1 {
			t.Fatalf("expected conn c1")
		}
		if len(nets) != 1 || nets[0] != "tcp4" {
			t.Fatalf("dialed networks = %v, want [tcp4]", nets)
		}
	})

	t.Run("falls back to tcp6 with bounded deadline when tcp4 connection fails", func(t *testing.T) {
		var nets []string
		var v6HasDeadline bool
		c1, c2 := net.Pipe()
		defer c1.Close()
		defer c2.Close()
		dial := newDialContextFunc(nil, "", func(ctx context.Context, network, _ string) (net.Conn, error) {
			nets = append(nets, network)
			if network == "tcp4" {
				return nil, errors.New("connectex: connection refused")
			}
			_, v6HasDeadline = ctx.Deadline()
			return c1, nil
		})
		conn, err := dial(context.Background(), "tcp", "dualstack.example:443")
		if err != nil {
			t.Fatalf("expected tcp6 fallback to succeed, got %v", err)
		}
		if conn != c1 {
			t.Fatalf("expected tcp6 conn")
		}
		if !v6HasDeadline {
			t.Fatalf("expected bounded deadline on non-DNS tcp6 fallback")
		}
		if len(nets) != 2 || nets[0] != "tcp4" || nets[1] != "tcp6" {
			t.Fatalf("dialed networks = %v, want [tcp4 tcp6]", nets)
		}
	})

	t.Run("preserves original tcp4 error when tcp6 fallback also fails", func(t *testing.T) {
		v4Err := errors.New("tcp4: connection refused")
		v6Err := errors.New("tcp6: no such host")
		dial := newDialContextFunc(nil, "", func(_ context.Context, network, _ string) (net.Conn, error) {
			if network == "tcp4" {
				return nil, v4Err
			}
			return nil, v6Err
		})
		_, err := dial(context.Background(), "tcp", "broken.example:443")
		if !errors.Is(err, v4Err) {
			t.Fatalf("got err = %v, want original tcp4 error %v", err, v4Err)
		}
	})

	t.Run("falls back to tcp6 on DNS IsNotFound", func(t *testing.T) {
		var nets []string
		c1, c2 := net.Pipe()
		defer c1.Close()
		defer c2.Close()
		dial := newDialContextFunc(nil, "", func(_ context.Context, network, _ string) (net.Conn, error) {
			nets = append(nets, network)
			if network == "tcp4" {
				return nil, &net.DNSError{Err: "no such host", Name: "v6only.example", IsNotFound: true}
			}
			return c1, nil
		})
		conn, err := dial(context.Background(), "tcp", "v6only.example:443")
		if err != nil || conn != c1 {
			t.Fatalf("got (%v, %v), want tcp6 conn", conn, err)
		}
		if len(nets) != 2 || nets[0] != "tcp4" || nets[1] != "tcp6" {
			t.Fatalf("dialed networks = %v, want [tcp4 tcp6]", nets)
		}
	})

	t.Run("does not fall back when caller context is canceled", func(t *testing.T) {
		var nets []string
		ctx, cancel := context.WithCancel(context.Background())
		v4Err := errors.New("aborted")
		dial := newDialContextFunc(nil, "", func(_ context.Context, network, _ string) (net.Conn, error) {
			nets = append(nets, network)
			cancel()
			return nil, v4Err
		})
		_, err := dial(ctx, "tcp", "example.com:443")
		if !errors.Is(err, v4Err) {
			t.Fatalf("got err = %v, want %v", err, v4Err)
		}
		if len(nets) != 1 || nets[0] != "tcp4" {
			t.Fatalf("dialed networks = %v, want [tcp4]", nets)
		}
	})

	t.Run("skips ipv4 preference for literal IPs and loopback", func(t *testing.T) {
		var nets []string
		dial := newDialContextFunc(nil, "", func(_ context.Context, network, _ string) (net.Conn, error) {
			nets = append(nets, network)
			return nil, errors.New("refused")
		})
		_, _ = dial(context.Background(), "tcp", "203.0.113.10:443")
		_, _ = dial(context.Background(), "tcp", "[2001:db8::1]:443")
		_, _ = dial(context.Background(), "tcp", "localhost:443")
		if len(nets) != 3 || nets[0] != "tcp" || nets[1] != "tcp" || nets[2] != "tcp" {
			t.Fatalf("dialed networks = %v, want [tcp tcp tcp]", nets)
		}
	})
}

func TestDiagnosticProbeBoundaries(t *testing.T) {
	// Cancel before collection so even a regression cannot send a public probe.
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	proxy, _ := url.Parse("http://127.0.0.1:7890")
	for _, active := range []bool{false, true} {
		d := collectDiagnostics(ctx, ProxyEnvInfo{TunActive: true}, proxy, "", active)
		if !d.Explicit || len(d.DNS) != 0 || d.Leak.State != "skipped" {
			t.Fatalf("unexpected system probes with proxy (active=%t): %+v", active, d)
		}
	}

	leak, udp, ecs := runLeakCheck(ctx, "")
	d := Diagnostics{Leak: leak, udpRaw: udp, ecsRaw: ecs}
	d.finish(&CheckReport{})
	if d.Leak.UDPState != "unknown" || d.Leak.ECSState != "unknown" {
		t.Fatalf("missing observations must stay unknown: %+v", d.Leak)
	}
}

func TestDiagnosticEvidence(t *testing.T) {
	if strings.Contains(redactProxyString("https=http://user:pass@proxy:81;http=http://user:pass@proxy:82"), "pass") {
		t.Fatal("proxy list leaks user info")
	}
	for _, raw := range []string{"ftp://proxy", "http://bad:99999", "http://abc:secret@%"} {
		if _, _, _, err := resolveProxy("", ProxyEnvInfo{rawEffectiveProxy: raw}); err == nil || strings.Contains(err.Error(), "secret") {
			t.Fatal("unsafe auto proxy fallback")
		}
	}
	if _, _, _, err := resolveProxy("", ProxyEnvInfo{EffectiveMode: "system"}); err == nil {
		t.Fatal("empty system proxy accepted")
	}

	// STUN XOR-MAPPED-ADDRESS IPv4 parsing and transaction-ID verification.
	txID := []byte{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12}
	pkt := make([]byte, 32)
	binary.BigEndian.PutUint16(pkt[0:2], 0x0101)
	binary.BigEndian.PutUint16(pkt[2:4], 12)
	binary.BigEndian.PutUint32(pkt[4:8], stunMagicCookie)
	copy(pkt[8:20], txID)
	binary.BigEndian.PutUint16(pkt[20:22], 0x0020) // XOR-MAPPED-ADDRESS
	binary.BigEndian.PutUint16(pkt[22:24], 8)
	pkt[25] = 0x01 // IPv4
	binary.BigEndian.PutUint32(pkt[28:32], binary.BigEndian.Uint32([]byte{203, 0, 113, 42})^stunMagicCookie)
	if addr, ok := parseSTUNResponse(pkt, txID); !ok || addr.String() != "203.0.113.42" {
		t.Fatalf("parseSTUNResponse = (%v, %v), want 203.0.113.42", addr, ok)
	}
	if _, ok := parseSTUNResponse(pkt, []byte{0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0}); ok {
		t.Fatal("parseSTUNResponse accepted mismatched transaction ID")
	}

	// DNS TXT echo parsing (Akamai concatenated and Google o-o formats).
	ip, ecs := parseDNSEchoTXT([]string{"ip203.0.113.99", "ns2400:cb00:1009:1024::ac40:d665", "ecs203.0.113.96/27/24"})
	if ip.String() != "2400:cb00:1009:1024::ac40:d665" || ecs.String() != "203.0.113.96/27" {
		t.Fatalf("parseDNSEchoTXT(akamai) = (%v, %v)", ip, ecs)
	}
	ip, ecs = parseDNSEchoTXT([]string{"74.125.18.130", "edns0-client-subnet 203.0.113.0/24"})
	if ip.String() != "74.125.18.130" || ecs.String() != "203.0.113.0/24" {
		t.Fatalf("parseDNSEchoTXT(google) = (%v, %v)", ip, ecs)
	}

	// Gemini API anonymous 403 PERMISSION_DENIED should be treated as reachable, not a warning.
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/trace":
			io.WriteString(w, "loc=HK\nip=203.0.113.8")
		case "/gemini-denied":
			w.WriteHeader(http.StatusForbidden)
			io.WriteString(w, `{"error":{"code":403,"message":"Permission denied on the service.","status":"PERMISSION_DENIED"}}`)
		case "/region":
			w.WriteHeader(http.StatusForbidden)
			io.WriteString(w, "not available in your region")
		default:
			w.WriteHeader(http.StatusForbidden)
		}
	}))
	defer srv.Close()

	if g := probeAntigravityAPI(context.Background(), nil, srv.URL+"/gemini-denied"); g.Status != StatusOK {
		t.Fatalf("Gemini API PERMISSION_DENIED got %+v, want StatusOK", g)
	}
	for _, path := range []string{"/denied", "/region"} {
		p := probeAI(context.Background(), "claude", "Claude", nil, srv.URL+path, srv.URL+"/trace")
		if (p.HintKey == "hint_region_blocked") != (path == "/region") {
			t.Fatalf("wrong diagnosis: %+v", p)
		}
	}
}
