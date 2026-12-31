package netcheck

const (
	ModeMinimal = "minimal"
	ModeFull    = "full"
	ModePrivacy = "privacy"

	StatusOK      = "ok"
	StatusWarn    = "warn"
	StatusBlocked = "blocked"
	StatusError   = "error"

	CategoryCore      = "core"
	CategoryAI        = "ai"
	CategoryCustom    = "custom"
	CategoryReference = "reference"
)

// ProxyEnvInfo describes the detected local proxy and TUN environment.
type ProxyEnvInfo struct {
	SystemProxyEnabled  bool     `json:"systemProxyEnabled"`
	SystemProxyServer   string   `json:"systemProxyServer,omitempty"`
	SystemProxyOverride string   `json:"systemProxyOverride,omitempty"`
	EnvHTTPProxy        string   `json:"envHttpProxy,omitempty"`
	EnvHTTPSProxy       string   `json:"envHttpsProxy,omitempty"`
	EnvAllProxy         string   `json:"envAllProxy,omitempty"`
	TunActive           bool     `json:"tunActive"`
	TunAdapters         []string `json:"tunAdapters,omitempty"`
	EffectiveMode       string   `json:"effectiveMode"`
	EffectiveProxy      string   `json:"effectiveProxy,omitempty"`
	rawEffectiveProxy   string
}

// ExitInfo holds public IP and geolocation data for one IP family.
type ExitInfo struct {
	Available   bool   `json:"available"`
	IP          string `json:"ip,omitempty"`
	CountryCode string `json:"countryCode,omitempty"`
	Country     string `json:"country,omitempty"`
	City        string `json:"city,omitempty"`
	ASN         string `json:"asn,omitempty"`
	ISP         string `json:"isp,omitempty"`
	LatencyMs   int64  `json:"latencyMs,omitempty"`
	Error       string `json:"error,omitempty"`
}

// StageTiming captures 4-stage HTTP request latencies in milliseconds.
type StageTiming struct {
	DNSMs   int64 `json:"dnsMs"`
	TCPMs   int64 `json:"tcpMs"`
	TLSMs   int64 `json:"tlsMs"`
	TTFBMs  int64 `json:"ttfbMs"`
	TotalMs int64 `json:"totalMs"`
}

// ProbeResult is the outcome of a single service connectivity or unlock probe.
type ProbeResult struct {
	ID         string       `json:"id"`
	Name       string       `json:"name"`
	Category   string       `json:"category"`
	Status     string       `json:"status"`
	StatusCode int          `json:"statusCode,omitempty"`
	Region     string       `json:"region,omitempty"`
	Detail     string       `json:"detail,omitempty"`
	HintKey    string       `json:"hintKey,omitempty"`
	LatencyMs  int64        `json:"latencyMs,omitempty"`
	JitterMs   int64        `json:"jitterMs,omitempty"`
	Timing     *StageTiming `json:"timing,omitempty"`
	web        exitSample
	TargetURL  string `json:"targetUrl,omitempty"`
}

// CustomServiceTarget describes an enabled custom OpenAI-compatible service to probe.
type CustomServiceTarget struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	BaseURL string `json:"baseUrl"`
}

// CheckOptions configures a network diagnostic run.
type CheckOptions struct {
	Mode           string                `json:"mode"`
	ProxyURL       string                `json:"proxyUrl,omitempty"`
	CustomServices []CustomServiceTarget `json:"customServices,omitempty"`
}

// CheckReport aggregates environment detection, dual-stack exit info, and probes.
type CheckReport struct {
	Diagnostics       Diagnostics   `json:"diagnostics"`
	Mode              string        `json:"mode"`
	ProxyMode         string        `json:"proxyMode"`
	ProxyUsed         string        `json:"proxyUsed,omitempty"`
	Env               ProxyEnvInfo  `json:"env"`
	IPv4              ExitInfo      `json:"ipv4"`
	IPv6              ExitInfo      `json:"ipv6"`
	DualStackMismatch bool          `json:"dualStackMismatch"`
	RestrictedRegion  bool          `json:"restrictedRegion"`
	Warnings          []string      `json:"warnings,omitempty"`
	Probes            []ProbeResult `json:"probes"`
	CheckedAt         int64         `json:"checkedAt"`
	DurationMs        int64         `json:"durationMs"`
}

// SpeedTestProgress is emitted during an active speed test.
type SpeedTestProgress struct {
	Stage        string  `json:"stage"`
	Percent      int     `json:"percent"`
	DownloadMbps float64 `json:"downloadMbps"`
	UploadMbps   float64 `json:"uploadMbps"`
	LatencyMs    int64   `json:"latencyMs"`
	JitterMs     int64   `json:"jitterMs"`
}

// SpeedTestResult is returned when a speed test completes or is canceled.
type SpeedTestResult struct {
	DownloadMbps  float64 `json:"downloadMbps"`
	UploadMbps    float64 `json:"uploadMbps"`
	DownloadBytes int64   `json:"downloadBytes"`
	UploadBytes   int64   `json:"uploadBytes"`
	LatencyMs     int64   `json:"latencyMs"`
	JitterMs      int64   `json:"jitterMs"`
	DurationMs    int64   `json:"durationMs"`
	ProxyUsed     string  `json:"proxyUsed,omitempty"`
	Canceled      bool    `json:"canceled,omitempty"`
	Error         string  `json:"error,omitempty"`
}
