package netcheck

import (
	"context"
	"crypto/tls"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

var tunAdapterKeywords = []string{
	"wintun", "sing-box", "singbox", "clash", "mihomo", "flclash", "verge",
	"nekoray", "v2ray", "xray", "meow", "tailscale", "wireguard", "tunnel", "tun", "utun", "tap",
}

// DetectProxyEnv inspects environment variables, OS proxy settings, and active TUN adapters.
func DetectProxyEnv() ProxyEnvInfo {
	info := ProxyEnvInfo{
		EnvHTTPProxy:  firstNonEmptyEnv("HTTP_PROXY", "http_proxy"),
		EnvHTTPSProxy: firstNonEmptyEnv("HTTPS_PROXY", "https_proxy"),
		EnvAllProxy:   firstNonEmptyEnv("ALL_PROXY", "all_proxy"),
	}
	sysEnabled, sysServer, sysOverride := readSystemProxy()
	info.SystemProxyEnabled = sysEnabled
	info.SystemProxyServer = sysServer
	info.SystemProxyOverride = sysOverride
	info.TunAdapters = detectTunAdapters()
	info.TunActive = len(info.TunAdapters) > 0

	switch {
	case info.EnvHTTPSProxy != "":
		info.EffectiveMode = "env"
		info.EffectiveProxy = normalizeProxyString(info.EnvHTTPSProxy)
	case info.EnvHTTPProxy != "":
		info.EffectiveMode = "env"
		info.EffectiveProxy = normalizeProxyString(info.EnvHTTPProxy)
	case info.EnvAllProxy != "":
		info.EffectiveMode = "env"
		info.EffectiveProxy = normalizeProxyString(info.EnvAllProxy)
	case info.SystemProxyEnabled && info.SystemProxyServer != "":
		info.EffectiveMode = "system"
		info.EffectiveProxy = normalizeProxyString(info.SystemProxyServer)
	case info.TunActive:
		info.EffectiveMode = "tun"
	default:
		info.EffectiveMode = "direct"
	}
	return info
}

func firstNonEmptyEnv(keys ...string) string {
	for _, k := range keys {
		if v := strings.TrimSpace(os.Getenv(k)); v != "" {
			return v
		}
	}
	return ""
}

func detectTunAdapters() []string {
	ifaces, err := net.Interfaces()
	if err != nil {
		return nil
	}
	var found []string
	for _, iface := range ifaces {
		if iface.Flags&net.FlagUp == 0 || iface.Flags&net.FlagLoopback != 0 {
			continue
		}
		matched := false
		lower := strings.ToLower(iface.Name)
		for _, kw := range tunAdapterKeywords {
			if strings.Contains(lower, kw) {
				matched = true
				break
			}
		}
		if !matched && hasTunIPRange(iface) {
			matched = true
		}
		if matched {
			found = append(found, iface.Name)
		}
	}
	return found
}

// hasTunIPRange detects proxy TUN adapters by common fake-IP / TUN subnets
// (198.18.0.0/15 used by Clash/Mihomo/sing-box/V2RayN, 172.18-19.0.x used by sing-box/Mihomo).
func hasTunIPRange(iface net.Interface) bool {
	addrs, err := iface.Addrs()
	if err != nil {
		return false
	}
	for _, a := range addrs {
		ipNet, ok := a.(*net.IPNet)
		if !ok {
			continue
		}
		ip4 := ipNet.IP.To4()
		if ip4 == nil {
			continue
		}
		if ip4[0] == 198 && (ip4[1] == 18 || ip4[1] == 19) {
			return true
		}
		if ip4[0] == 172 && (ip4[1] == 18 || ip4[1] == 19) && ip4[2] == 0 {
			return true
		}
	}
	return false
}

// normalizeProxyString converts Windows ProxyServer values such as
// "127.0.0.1:7892" or "http=127.0.0.1:7892;https=127.0.0.1:7892" into a URL string.
func normalizeProxyString(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "" {
		return ""
	}
	if strings.Contains(s, "=") && !strings.Contains(s, "://") {
		var fallback string
		for _, part := range strings.Split(s, ";") {
			part = strings.TrimSpace(part)
			kv := strings.SplitN(part, "=", 2)
			if len(kv) != 2 {
				continue
			}
			scheme := strings.ToLower(strings.TrimSpace(kv[0]))
			addr := strings.TrimSpace(kv[1])
			if addr == "" {
				continue
			}
			if scheme == "https" {
				return ensureScheme(addr, "http")
			}
			if scheme == "http" && fallback == "" {
				fallback = ensureScheme(addr, "http")
			}
			if scheme == "socks" && fallback == "" {
				fallback = ensureScheme(addr, "socks5")
			}
		}
		if fallback != "" {
			return fallback
		}
	}
	return ensureScheme(s, "http")
}

func ensureScheme(addr, defaultScheme string) string {
	if strings.Contains(addr, "://") {
		return addr
	}
	return defaultScheme + "://" + addr
}

// ParseProxyURL validates a user-supplied or system proxy URL.
func ParseProxyURL(raw string) (*url.URL, error) {
	s := normalizeProxyString(raw)
	if s == "" {
		return nil, nil
	}
	u, err := url.Parse(s)
	if err != nil {
		return nil, fmt.Errorf("invalid proxy URL: %w", err)
	}
	scheme := strings.ToLower(u.Scheme)
	switch scheme {
	case "http", "https", "socks5", "socks5h":
	default:
		return nil, fmt.Errorf("unsupported proxy scheme %q", u.Scheme)
	}
	if u.Host == "" {
		return nil, fmt.Errorf("proxy URL is missing host")
	}
	return u, nil
}

// resolveProxy picks the effective proxy URL for a check run.
func resolveProxy(customProxy string, env ProxyEnvInfo) (*url.URL, string, string, error) {
	if strings.TrimSpace(customProxy) != "" {
		u, err := ParseProxyURL(customProxy)
		if err != nil {
			return nil, "custom", "", err
		}
		return u, "custom", u.String(), nil
	}
	if env.EffectiveProxy != "" {
		u, err := ParseProxyURL(env.EffectiveProxy)
		if err == nil && u != nil {
			return u, "auto", u.String(), nil
		}
	}
	return nil, "auto", "", nil
}

func newHTTPClient(proxyURL *url.URL, dialNetwork string, timeout time.Duration, followRedirects bool) *http.Client {
	dialTimeout := 8 * time.Second
	tlsTimeout := 10 * time.Second
	if timeout > 0 && timeout < dialTimeout {
		dialTimeout = timeout
	}
	if timeout > 0 && timeout < tlsTimeout {
		tlsTimeout = timeout
	}
	dialer := &net.Dialer{
		Timeout:   dialTimeout,
		KeepAlive: 15 * time.Second,
	}
	tr := &http.Transport{
		TLSHandshakeTimeout:   tlsTimeout,
		ResponseHeaderTimeout: timeout,
		DisableKeepAlives:     true,
		ForceAttemptHTTP2:     true,
		TLSClientConfig: &tls.Config{
			MinVersion: tls.VersionTLS12,
		},
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			if dialNetwork != "" && proxyURL == nil {
				host, _, splitErr := net.SplitHostPort(addr)
				if splitErr != nil || !isOppositeLiteralIP(host, dialNetwork) {
					network = dialNetwork
				}
			}
			return dialer.DialContext(ctx, network, addr)
		},
	}
	if proxyURL != nil {
		tr.Proxy = func(req *http.Request) (*url.URL, error) {
			if isLoopbackHost(req.URL.Hostname()) {
				return nil, nil
			}
			return proxyURL, nil
		}
	} else {
		tr.Proxy = nil
	}
	client := &http.Client{
		Transport: tr,
		Timeout:   timeout,
	}
	if !followRedirects {
		client.CheckRedirect = func(req *http.Request, via []*http.Request) error {
			return http.ErrUseLastResponse
		}
	}
	return client
}

func isLoopbackHost(host string) bool {
	if strings.EqualFold(host, "localhost") {
		return true
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}

func isOppositeLiteralIP(host, dialNetwork string) bool {
	ip := net.ParseIP(host)
	if ip == nil {
		return false
	}
	if dialNetwork == "tcp6" && ip.To4() != nil {
		return true
	}
	if dialNetwork == "tcp4" && ip.To4() == nil {
		return true
	}
	return false
}
