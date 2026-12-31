package netcheck

import (
	"context"
	"crypto/rand"
	"encoding/binary"
	"fmt"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"slices"
	"strings"
	"sync"
	"time"
)

// Diagnostics holds passive routing/DNS/exit-consistency observations and
// optional user-triggered UDP/DNS leak-check results.
type Diagnostics struct {
	DNS         []DNSObservation  `json:"dns,omitempty"`
	Exits       []ExitObservation `json:"exits,omitempty"`
	Leak        LeakObservation   `json:"leak"`
	ReferenceMs int64             `json:"referenceMs,omitempty"`
	Route4      string            `json:"route4,omitempty"`
	Route6      string            `json:"route6,omitempty"`
	FakeIP      bool              `json:"fakeIp,omitempty"`
	Explicit    bool              `json:"explicit"`
	LocalMatch  bool              `json:"localMatch,omitempty"`
	samples     []exitSample
	ecsRaw      netip.Prefix
	udpRaw      netip.Addr
}

type DNSObservation struct {
	Host    string `json:"host"`
	Family  string `json:"family"`
	State   string `json:"state"`
	Ms      int64  `json:"ms"`
	Repeat  int64  `json:"repeat"`
	Route   string `json:"route,omitempty"`
	Virtual bool   `json:"virtual,omitempty"`
}

type ExitObservation struct {
	Name       string `json:"name"`
	IP         string `json:"ip,omitempty"`
	Label      string `json:"label,omitempty"`
	SameAsMain bool   `json:"sameAsMain,omitempty"`
	Family     string `json:"family,omitempty"`
	Region     string `json:"region,omitempty"`
	LatencyMs  int64  `json:"latencyMs,omitempty"`
	StatusCode int    `json:"statusCode,omitempty"`
	Error      string `json:"error,omitempty"`
}

type LeakObservation struct {
	State       string `json:"state"`
	UDPState    string `json:"udpState,omitempty"`
	UDPIP       string `json:"udpIp,omitempty"`
	UDPRegion   string `json:"udpRegion,omitempty"`
	DNSResolver string `json:"dnsResolver,omitempty"`
	DNSRegion   string `json:"dnsRegion,omitempty"`
	DNSIP       string `json:"dnsIp,omitempty"`
	ECSState    string `json:"ecsState,omitempty"`
	ECSPrefix   string `json:"ecsPrefix,omitempty"`
}

type exitSample struct {
	name, ip, region string
	latencyMs        int64
	statusCode       int
	err              string
}

func probeHTTPSEndpoint(ctx context.Context, id, name string, proxy *url.URL, target string) ProbeResult {
	res := ProbeResult{ID: id, Name: name, Category: CategoryCore, TargetURL: target}
	req, err := http.NewRequestWithContext(ctx, http.MethodHead, target, nil)
	if err != nil {
		res.Status, res.Detail = StatusError, "Invalid target"
		return res
	}
	resp, _, t, err := traceDo(ctx, newHTTPClient(proxy, "", probeTimeout, false), req)
	res.LatencyMs, res.Timing = t.TotalMs, &t
	if err != nil {
		res.Status, res.Detail = StatusError, compactNetError(err)
		return res
	}
	res.StatusCode = resp.StatusCode
	// The root need not implement HEAD. A 404/405 is evidence of HTTPS only.
	res.Status, res.Detail = StatusOK, "HTTPS reachable"
	if resp.StatusCode == 429 || resp.StatusCode >= 500 || resp.StatusCode == 403 || resp.StatusCode == 451 {
		res.Status, res.Detail = StatusWarn, fmt.Sprintf("HTTP %d", resp.StatusCode)
	}
	return res
}

func fetchTrace(ctx context.Context, proxy *url.URL, target, network string) exitSample {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return exitSample{}
	}
	resp, body, timing, err := traceDoWithBodyLimit(ctx, newHTTPClient(proxy, network, 6*time.Second, false), req, 8192)
	if err != nil {
		return exitSample{err: compactNetError(err)}
	}
	var sample exitSample
	if resp.StatusCode == http.StatusOK {
		sample = parseTrace(string(body))
	}
	sample.statusCode = resp.StatusCode
	sample.latencyMs = timing.TotalMs
	return sample
}

func parseTrace(body string) exitSample {
	s := exitSample{region: parseCloudflareTraceLoc(body)}
	for _, line := range strings.Split(body, "\n") {
		if value, ok := strings.CutPrefix(line, "ip="); ok {
			if addr, ok := publicIP(value); ok {
				s.ip = addr.String()
			}
		}
	}
	return s
}

func publicIP(raw string) (netip.Addr, bool) {
	a, err := netip.ParseAddr(strings.TrimSpace(raw))
	if err != nil {
		return netip.Addr{}, false
	}
	a = a.Unmap()
	return a, a.Zone() == "" && a.IsGlobalUnicast() && !virtualAddress(a) && !netip.MustParsePrefix("100.64.0.0/10").Contains(a)
}

func virtualAddress(a netip.Addr) bool {
	return netip.MustParsePrefix("198.18.0.0/15").Contains(a) ||
		netip.MustParsePrefix("2001:2::/48").Contains(a) ||
		a.IsPrivate() || a.IsLoopback() || a.IsLinkLocalUnicast()
}

func localPublicAddresses() []netip.Addr {
	var out []netip.Addr
	addrs, _ := net.InterfaceAddrs()
	for _, a := range addrs {
		ip, _, _ := strings.Cut(a.String(), "/")
		if v, ok := publicIP(ip); ok {
			out = append(out, v)
		}
	}
	return out
}

func (d *Diagnostics) finish(r *CheckReport) {
	var all []exitSample
	for i := range r.Probes {
		p := &r.Probes[i]
		switch p.ID {
		case "chatgpt", "claude":
			p.web.name = strings.Split(p.Name, " /")[0]
			all = append(all, p.web)
			p.web = exitSample{}
		}
	}
	all = append(all, d.samples...)
	d.samples = nil

	for _, row := range d.DNS {
		if row.Virtual {
			d.FakeIP = true
			break
		}
	}

	// Seed label assignment with primary exits so A/B labels match the hero exit card.
	labels := map[netip.Addr]string{}
	var mainIPs []netip.Addr
	local := localPublicAddresses()
	for _, exit := range []ExitInfo{r.IPv4, r.IPv6} {
		if a, ok := publicIP(exit.IP); ok {
			mainIPs = append(mainIPs, a)
			if labels[a] == "" {
				labels[a] = string(rune('A' + len(labels)))
			}
			if !d.Explicit && r.Env.TunActive && slices.Contains(local, a) {
				d.LocalMatch = true
			}
		}
	}

	for _, s := range all {
		o := ExitObservation{
			Name:       s.name,
			Region:     s.region,
			LatencyMs:  s.latencyMs,
			StatusCode: s.statusCode,
			Error:      s.err,
		}
		if a, ok := publicIP(s.ip); ok {
			if labels[a] == "" {
				labels[a] = string(rune('A' + len(labels)))
			}
			o.IP = a.String()
			o.Label = labels[a]
			o.SameAsMain = slices.Contains(mainIPs, a)
			o.Family = "IPv4"
			if a.Is6() {
				o.Family = "IPv6"
			}
			if !d.Explicit && r.Env.TunActive && slices.Contains(local, a) {
				d.LocalMatch = true
			}
		}
		d.Exits = append(d.Exits, o)
	}

	// Evaluate active leak-check results against the observed main exits.
	if d.Leak.State == "checked" {
		if d.udpRaw.IsValid() {
			d.Leak.UDPIP = d.udpRaw.String()
			switch {
			case r.Env.TunActive && slices.Contains(local, d.udpRaw):
				d.Leak.UDPState = "local_leak"
				d.LocalMatch = true
			case slices.Contains(mainIPs, d.udpRaw):
				d.Leak.UDPState = "match"
				if r.IPv4.Available && d.udpRaw.Is4() {
					d.Leak.UDPRegion = r.IPv4.CountryCode
				} else if r.IPv6.Available && d.udpRaw.Is6() {
					d.Leak.UDPRegion = r.IPv6.CountryCode
				}
			case slices.ContainsFunc(mainIPs, func(a netip.Addr) bool { return a.Is4() == d.udpRaw.Is4() }):
				// A different UDP address may be a direct public exit. Keep it local.
				d.Leak.UDPState = "different"
			default:
				d.Leak.UDPState = "unknown"
			}
		}

		if d.ecsRaw.IsValid() {
			d.Leak.ECSPrefix = d.ecsRaw.String()
			if !slices.ContainsFunc(mainIPs, func(a netip.Addr) bool { return a.Is4() == d.ecsRaw.Addr().Is4() }) {
				d.Leak.ECSState = "unknown"
			} else if slices.ContainsFunc(mainIPs, d.ecsRaw.Contains) {
				d.Leak.ECSState = "match"
			} else {
				d.Leak.ECSState = "different"
			}
		} else if d.Leak.DNSIP != "" {
			d.Leak.ECSState = "none"
		} else {
			d.Leak.ECSState = "unknown"
		}
	}
}

func routeFor(a netip.Addr, env ProxyEnvInfo) string {
	name := routeInterface(a)
	if name == "" {
		return "unknown"
	}
	if slices.Contains(env.TunAdapters, name) {
		return "tun"
	}
	return "other"
}

func systemLookup(ctx context.Context, host, network string, env ProxyEnvInfo) DNSObservation {
	row := DNSObservation{Host: host, Family: network, Repeat: -1}
	start := time.Now()
	ips, err := net.DefaultResolver.LookupIP(ctx, network, host)
	row.Ms = time.Since(start).Milliseconds()
	if err != nil || len(ips) == 0 {
		row.State = "failed"
		if de, ok := err.(*net.DNSError); ok && de.IsNotFound {
			row.State = "empty"
		}
		if ctx.Err() != nil {
			row.State = "timeout"
		}
		return row
	}
	row.State = "ok"
	for _, ip := range ips {
		a, ok := netip.AddrFromSlice(ip)
		if !ok {
			continue
		}
		a = a.Unmap()
		row.Virtual = row.Virtual || virtualAddress(a)
		route := routeFor(a, env)
		if row.Route == "" {
			row.Route = route
		} else if row.Route != route {
			row.Route = "mixed"
		}
	}
	return row
}

func sampleDNS(ctx context.Context, env ProxyEnvInfo) []DNSObservation {
	ctx, cancel := context.WithTimeout(ctx, 16*time.Second)
	defer cancel()
	var rows []DNSObservation
	for _, host := range []string{"www.google.com", "claude.ai", "www.baidu.com"} {
		for _, family := range []string{"ip", "ip4", "ip6"} {
			rows = append(rows, DNSObservation{Host: host, Family: family})
		}
	}
	var wg sync.WaitGroup
	for i, row := range rows {
		wg.Go(func() {
			sample := systemLookup(ctx, row.Host, row.Family, env)
			if sample.State == "ok" && ctx.Err() == nil {
				next := systemLookup(ctx, row.Host, row.Family, env)
				if next.State == "ok" {
					sample.Repeat = next.Ms
				}
			}
			rows[i] = sample
		})
	}
	wg.Wait()
	return rows
}

func collectDiagnostics(ctx context.Context, env ProxyEnvInfo, proxy *url.URL, geoTemplate string, checkLeak bool) Diagnostics {
	d := Diagnostics{Explicit: proxy != nil, Leak: LeakObservation{State: "idle"}}
	var wg sync.WaitGroup

	d.Route4, d.Route6 = referenceRoutes(env)
	// Only HTTPS requests can follow the configured proxy. Never send
	// diagnostic DNS queries or UDP packets outside it, even for a stale UI.
	if proxy != nil {
		d.Leak.State = "skipped"
	} else {
		wg.Go(func() { d.DNS = sampleDNS(ctx, env) })
		wg.Go(func() {
			req, _ := http.NewRequestWithContext(ctx, http.MethodGet, "https://www.baidu.com/", nil)
			resp, _, timing, err := traceDoWithBodyLimit(ctx, newHTTPClient(nil, "", 6*time.Second, false), req, 4096)
			if err == nil && resp.StatusCode < 400 {
				d.ReferenceMs = max(1, timing.TotalMs)
			}
		})
		if checkLeak {
			wg.Go(func() {
				leak, udpAddr, ecsPrefix := runLeakCheck(ctx, geoTemplate)
				d.Leak = leak
				d.udpRaw = udpAddr
				d.ecsRaw = ecsPrefix
			})
		}
	}
	wg.Go(func() {
		s := fetchTrace(ctx, proxy, "https://www.cloudflare.com/cdn-cgi/trace", "")
		s.name = "Cloudflare"
		d.samples = append(d.samples, s)
	})
	wg.Wait()
	return d
}

func referenceRoutes(env ProxyEnvInfo) (string, string) {
	return routeFor(netip.MustParseAddr("1.1.1.1"), env), routeFor(netip.MustParseAddr("2606:4700:4700::1111"), env)
}

// runLeakCheck executes lightweight, cross-platform UDP STUN and OS DNS TXT echo checks.
func runLeakCheck(ctx context.Context, geoTemplate string) (LeakObservation, netip.Addr, netip.Prefix) {
	obs := LeakObservation{State: "checked"}
	var udpAddr netip.Addr
	var dnsIP netip.Addr
	var ecsPrefix netip.Prefix
	var wg sync.WaitGroup

	wg.Go(func() {
		if a, ok := probeSTUN(ctx, []string{"stun.cloudflare.com:3478", "stun.l.google.com:19302"}); ok {
			udpAddr = a
		} else {
			obs.UDPState = "unknown"
		}
	})

	wg.Go(func() {
		dnsIP, ecsPrefix = probeUpstreamDNS(ctx)
		if dnsIP.IsValid() {
			obs.DNSIP = dnsIP.String()
			if geoTemplate != "" {
				geo := lookupGeoIP(ctx, nil, dnsIP.String(), geoTemplate, 3*time.Second)
				obs.DNSRegion = geo.CountryCode
				switch {
				case geo.ISP != "" && geo.ASN != "":
					obs.DNSResolver = fmt.Sprintf("%s (%s)", geo.ISP, geo.ASN)
				case geo.ISP != "":
					obs.DNSResolver = geo.ISP
				case geo.ASN != "":
					obs.DNSResolver = geo.ASN
				}
			}
		}
	})

	wg.Wait()
	return obs, udpAddr, ecsPrefix
}

const stunMagicCookie = uint32(0x2112A442)

// probeSTUN sends an RFC 5389 Binding Request over UDP and returns the reflexive public IP.
func probeSTUN(ctx context.Context, servers []string) (netip.Addr, bool) {
	for _, server := range servers {
		if ctx.Err() != nil {
			return netip.Addr{}, false
		}
		if addr, ok := stunBinding(ctx, server); ok {
			return addr, true
		}
	}
	return netip.Addr{}, false
}

func stunBinding(ctx context.Context, server string) (netip.Addr, bool) {
	dctx, cancel := context.WithTimeout(ctx, 2500*time.Millisecond)
	defer cancel()

	var d net.Dialer
	conn, err := d.DialContext(dctx, "udp4", server)
	if err != nil {
		return netip.Addr{}, false
	}
	defer conn.Close()

	if dl, ok := dctx.Deadline(); ok {
		_ = conn.SetDeadline(dl)
	}

	var req [20]byte
	binary.BigEndian.PutUint16(req[0:2], 0x0001) // Binding Request
	binary.BigEndian.PutUint16(req[2:4], 0)      // Length 0
	binary.BigEndian.PutUint32(req[4:8], stunMagicCookie)
	if _, err := rand.Read(req[8:20]); err != nil {
		return netip.Addr{}, false
	}
	if _, err := conn.Write(req[:]); err != nil {
		return netip.Addr{}, false
	}

	buf := make([]byte, 512)
	n, err := conn.Read(buf)
	if err != nil || n < 20 {
		return netip.Addr{}, false
	}
	return parseSTUNResponse(buf[:n], req[8:20])
}

func parseSTUNResponse(pkt []byte, txID []byte) (netip.Addr, bool) {
	if len(pkt) < 20 || len(txID) != 12 {
		return netip.Addr{}, false
	}
	if binary.BigEndian.Uint16(pkt[0:2]) != 0x0101 { // Binding Success Response
		return netip.Addr{}, false
	}
	if binary.BigEndian.Uint32(pkt[4:8]) != stunMagicCookie {
		return netip.Addr{}, false
	}
	if string(pkt[8:20]) != string(txID) {
		return netip.Addr{}, false
	}
	msgLen := int(binary.BigEndian.Uint16(pkt[2:4]))
	end := min(len(pkt), 20+msgLen)

	var fallback netip.Addr
	for pos := 20; pos+4 <= end; {
		attrType := binary.BigEndian.Uint16(pkt[pos : pos+2])
		attrLen := int(binary.BigEndian.Uint16(pkt[pos+2 : pos+4]))
		pos += 4
		if pos+attrLen > end {
			break
		}
		val := pkt[pos : pos+attrLen]
		pos += (attrLen + 3) &^ 3

		switch attrType {
		case 0x0020: // XOR-MAPPED-ADDRESS
			if addr, ok := parseSTUNAddr(val, true, txID); ok {
				return addr, true
			}
		case 0x0001: // MAPPED-ADDRESS
			if addr, ok := parseSTUNAddr(val, false, txID); ok {
				fallback = addr
			}
		}
	}
	if fallback.IsValid() {
		return fallback, true
	}
	return netip.Addr{}, false
}

func parseSTUNAddr(val []byte, xor bool, txID []byte) (netip.Addr, bool) {
	if len(val) < 8 {
		return netip.Addr{}, false
	}
	switch val[1] {
	case 0x01: // IPv4
		var b [4]byte
		copy(b[:], val[4:8])
		if xor {
			var cookie [4]byte
			binary.BigEndian.PutUint32(cookie[:], stunMagicCookie)
			for i := range 4 {
				b[i] ^= cookie[i]
			}
		}
		a := netip.AddrFrom4(b)
		return publicIP(a.String())
	case 0x02: // IPv6
		if len(val) < 20 {
			return netip.Addr{}, false
		}
		var b [16]byte
		copy(b[:], val[4:20])
		if xor {
			var mask [16]byte
			binary.BigEndian.PutUint32(mask[0:4], stunMagicCookie)
			copy(mask[4:16], txID)
			for i := range 16 {
				b[i] ^= mask[i]
			}
		}
		a := netip.AddrFrom16(b)
		return publicIP(a.String())
	}
	return netip.Addr{}, false
}

// probeUpstreamDNS queries public DNS TXT echo records through the OS resolver to
// observe the actual recursive resolver IP and optional EDNS Client Subnet prefix.
func probeUpstreamDNS(ctx context.Context) (netip.Addr, netip.Prefix) {
	for _, host := range []string{"whoami.ds.akahelp.net", "o-o.myaddr.l.google.com"} {
		qctx, cancel := context.WithTimeout(ctx, 3500*time.Millisecond)
		txts, err := net.DefaultResolver.LookupTXT(qctx, host)
		cancel()
		if err != nil || len(txts) == 0 {
			continue
		}
		ip, ecs := parseDNSEchoTXT(txts)
		if ip.IsValid() || ecs.IsValid() {
			return ip, ecs
		}
	}
	return netip.Addr{}, netip.Prefix{}
}

func parseDNSEchoTXT(records []string) (netip.Addr, netip.Prefix) {
	var resolverIP netip.Addr
	var ecsPrefix netip.Prefix
	for _, raw := range records {
		rec := strings.TrimSpace(raw)
		if rec == "" {
			continue
		}
		lower := strings.ToLower(rec)
		switch {
		case strings.HasPrefix(lower, "ns"):
			candidate := strings.TrimSpace(rec[2:])
			if a, ok := publicIP(candidate); ok && !resolverIP.IsValid() {
				resolverIP = a
			}
		case strings.HasPrefix(lower, "ecs"):
			candidate := strings.TrimSpace(rec[3:])
			if p, ok := parseECSPrefix(candidate); ok && !ecsPrefix.IsValid() {
				ecsPrefix = p
			}
		case strings.HasPrefix(lower, "edns0-client-subnet"):
			candidate := strings.TrimSpace(rec[len("edns0-client-subnet"):])
			if p, ok := parseECSPrefix(candidate); ok && !ecsPrefix.IsValid() {
				ecsPrefix = p
			}
		default:
			if a, ok := publicIP(rec); ok && !resolverIP.IsValid() {
				resolverIP = a
			}
		}
	}
	return resolverIP, ecsPrefix
}

// parseECSPrefix parses formats like "125.103.212.96/27/24" (Akamai) or "125.103.212.0/24" (Google).
func parseECSPrefix(raw string) (netip.Prefix, bool) {
	s := strings.TrimSpace(raw)
	if parts := strings.Split(s, "/"); len(parts) >= 2 {
		s = parts[0] + "/" + parts[1]
	}
	p, err := netip.ParsePrefix(s)
	if err != nil || p.Bits() == 0 {
		return netip.Prefix{}, false
	}
	return p.Masked(), true
}
