package netcheck

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

var tunAdapterKeywords = []string{
	"wintun", "sing-box", "singbox", "clash", "mihomo", "flclash", "verge",
	"nekoray", "v2ray", "xray", "meow", "tailscale", "wireguard", "tunnel", "tun", "utun", "tap",
}

// DetectProxyEnv inspects environment variables, OS proxy settings, and active TUN adapters.
func DetectProxyEnv() ProxyEnvInfo {
	rawHTTP := firstNonEmptyEnv("HTTP_PROXY", "http_proxy")
	rawHTTPS := firstNonEmptyEnv("HTTPS_PROXY", "https_proxy")
	rawAll := firstNonEmptyEnv("ALL_PROXY", "all_proxy")
	sysEnabled, rawSysServer, sysOverride := readSystemProxy()

	info := ProxyEnvInfo{
		EnvHTTPProxy:        redactProxyString(rawHTTP),
		EnvHTTPSProxy:       redactProxyString(rawHTTPS),
		EnvAllProxy:         redactProxyString(rawAll),
		SystemProxyEnabled:  sysEnabled,
		SystemProxyServer:   redactProxyString(rawSysServer),
		SystemProxyOverride: sysOverride,
		TunAdapters:         detectTunAdapters(),
	}
	info.TunActive = len(info.TunAdapters) > 0

	switch {
	case rawHTTPS != "":
		info.EffectiveMode = "env"
		info.rawEffectiveProxy = normalizeProxyString(rawHTTPS)
	case rawHTTP != "":
		info.EffectiveMode = "env"
		info.rawEffectiveProxy = normalizeProxyString(rawHTTP)
	case rawAll != "":
		info.EffectiveMode = "env"
		info.rawEffectiveProxy = normalizeProxyString(rawAll)
	case info.SystemProxyEnabled:
		info.EffectiveMode = "system"
		info.rawEffectiveProxy = normalizeProxyString(rawSysServer)
	case info.TunActive:
		info.EffectiveMode = "tun"
	default:
		info.EffectiveMode = "direct"
	}
	info.EffectiveProxy = redactProxyString(info.rawEffectiveProxy)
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

func isProxyList(raw string) bool {
	key, _, ok := strings.Cut(raw, "=")
	if !ok {
		return false
	}
	switch strings.ToLower(strings.TrimSpace(key)) {
	case "http", "https", "socks", "ftp":
		return true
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
	if isProxyList(s) {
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
		return nil, fmt.Errorf("invalid proxy URL")
	}
	scheme := strings.ToLower(u.Scheme)
	switch scheme {
	case "http", "https", "socks5", "socks5h":
	default:
		return nil, fmt.Errorf("unsupported proxy scheme %q", u.Scheme)
	}
	if port := u.Port(); port != "" {
		if n, err := strconv.ParseUint(port, 10, 16); err != nil || n == 0 {
			return nil, fmt.Errorf("invalid proxy port")
		}
	}
	if u.Hostname() == "" || strings.ContainsAny(u.Host, ";=") || strings.HasSuffix(u.Host, ":") {
		return nil, fmt.Errorf("proxy URL is missing host")
	}
	return u, nil
}

// redactProxyURL strips userinfo, query, and fragment from a parsed proxy URL.
func redactProxyURL(u *url.URL) string {
	if u == nil {
		return ""
	}
	return fmt.Sprintf("%s://%s", strings.ToLower(u.Scheme), u.Host)
}

// redactProxyString strips credentials from a raw proxy URL or Windows ProxyServer string.
func redactProxyString(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "" {
		return ""
	}
	if isProxyList(s) {
		parts := strings.Split(s, ";")
		out := make([]string, 0, len(parts))
		for _, part := range parts {
			part = strings.TrimSpace(part)
			if part == "" {
				continue
			}
			kv := strings.SplitN(part, "=", 2)
			if len(kv) != 2 {
				out = append(out, "[invalid]")
				continue
			}
			if isProxyList(part) {
				out = append(out, strings.TrimSpace(kv[0])+"="+stripProxyCredentialsFallback(strings.TrimSpace(kv[1])))
			}
		}
		return strings.Join(out, ";")
	}
	if u, err := ParseProxyURL(s); err == nil && u != nil {
		return redactProxyURL(u)
	}
	return stripProxyCredentialsFallback(s)
}

func stripProxyCredentialsFallback(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "" {
		return ""
	}
	if u, err := url.Parse(ensureScheme(s, "http")); err == nil && u.Host != "" {
		if strings.Contains(s, "://") {
			return fmt.Sprintf("%s://%s", strings.ToLower(u.Scheme), u.Host)
		}
		return u.Host
	}
	return "[invalid]"
}

// resolveProxy picks the effective proxy URL for a check run.
func resolveProxy(customProxy string, env ProxyEnvInfo) (*url.URL, string, string, error) {
	if strings.TrimSpace(customProxy) != "" {
		u, err := ParseProxyURL(customProxy)
		if err != nil {
			return nil, "custom", "", fmt.Errorf("invalid proxy configuration")
		}
		return u, "custom", redactProxyURL(u), nil
	}
	effective := env.rawEffectiveProxy
	if effective == "" {
		effective = env.EffectiveProxy
	}
	if effective != "" {
		u, err := ParseProxyURL(effective)
		if err != nil || u == nil {
			return nil, "auto", "", fmt.Errorf("invalid proxy configuration")
		}
		return u, "auto", redactProxyURL(u), nil
	}
	if env.EffectiveMode == "system" || env.EffectiveMode == "env" {
		return nil, "auto", "", fmt.Errorf("invalid proxy configuration")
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
		DialContext: newDialContextFunc(proxyURL, dialNetwork, dialer.DialContext),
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

const ipv6FallbackTimeout = 2500 * time.Millisecond

type contextDialFunc func(ctx context.Context, network, addr string) (net.Conn, error)

func newDialContextFunc(proxyURL *url.URL, dialNetwork string, dialFn contextDialFunc) contextDialFunc {
	return func(ctx context.Context, network, addr string) (net.Conn, error) {
		if proxyURL == nil {
			host, _, splitErr := net.SplitHostPort(addr)
			if dialNetwork != "" {
				if splitErr != nil || !isOppositeLiteralIP(host, dialNetwork) {
					network = dialNetwork
				}
			} else if splitErr == nil && net.ParseIP(host) == nil && !isLoopbackHost(host) {
				// Prefer IPv4 first on direct/TUN connections so Windows GetAddrInfoW does not
				// stall ~11s waiting on dead site-local IPv6 DNS (fec0:0:0:ffff::1) for AAAA records.
				conn, err := dialFn(ctx, "tcp4", addr)
				if err == nil {
					return conn, nil
				}
				if ctx.Err() != nil {
					return nil, err
				}
				var dnsErr *net.DNSError
				if errors.As(err, &dnsErr) && dnsErr.IsNotFound {
					return dialFn(ctx, "tcp6", addr)
				}
				// IPv4 A record existed or IPv4 connection failed: give IPv6 a bounded fallback
				// budget so dual-stack hosts recover without stalling IPv4-only hosts.
				fbCtx, cancel := context.WithTimeout(ctx, ipv6FallbackTimeout)
				defer cancel()
				if v6Conn, v6Err := dialFn(fbCtx, "tcp6", addr); v6Err == nil {
					return v6Conn, nil
				}
				return nil, err
			}
		}
		return dialFn(ctx, network, addr)
	}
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
