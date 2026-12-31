package app

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"time"

	"regravity/internal/netcheck"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// GetNetworkEnv inspects local proxy environment variables, Windows system proxy,
// and active TUN adapters without making external network requests.
func (a *App) GetNetworkEnv() (*netcheck.ProxyEnvInfo, error) {
	info := netcheck.DetectProxyEnv()
	return &info, nil
}

// RunNetworkCheck runs an on-demand network diagnostic with UDP/DNS leak checks in privacy mode.
func (a *App) RunNetworkCheck(mode, proxyURL string) (*netcheck.CheckReport, error) {
	base := a.ctx
	if base == nil {
		base = context.Background()
	}
	ctx, cancel := context.WithTimeout(base, 45*time.Second)

	a.mu.Lock()
	if a.cancelNetcheck != nil {
		a.cancelNetcheck()
	}
	a.cancelNetcheck = cancel
	a.mu.Unlock()

	defer func() {
		cancel()
		a.mu.Lock()
		a.cancelNetcheck = nil
		a.mu.Unlock()
	}()

	opts := netcheck.CheckOptions{
		Mode:           mode,
		ProxyURL:       strings.TrimSpace(proxyURL),
		CustomServices: a.loadEnabledCustomServices(),
	}
	return netcheck.RunCheck(ctx, opts)
}

// RunSingleNetworkProbe re-tests a single probe card by ID.
func (a *App) RunSingleNetworkProbe(probeID, proxyURL string) (*netcheck.ProbeResult, error) {
	base := a.ctx
	if base == nil {
		base = context.Background()
	}
	ctx, cancel := context.WithTimeout(base, 12*time.Second)
	defer cancel()
	return netcheck.RunSingleProbe(ctx, probeID, strings.TrimSpace(proxyURL), a.loadEnabledCustomServices())
}

// StartSpeedTest runs an on-demand Cloudflare bandwidth and jitter test,
// emitting progress updates on the "netcheck:speed" Wails event channel.
func (a *App) StartSpeedTest(proxyURL string) (*netcheck.SpeedTestResult, error) {
	base := a.ctx
	if base == nil {
		base = context.Background()
	}
	ctx, cancel := context.WithTimeout(base, 90*time.Second)

	a.mu.Lock()
	if a.cancelSpeedTest != nil {
		a.cancelSpeedTest()
	}
	a.cancelSpeedTest = cancel
	a.mu.Unlock()

	defer func() {
		cancel()
		a.mu.Lock()
		a.cancelSpeedTest = nil
		a.mu.Unlock()
	}()

	return netcheck.RunSpeedTest(ctx, strings.TrimSpace(proxyURL), func(p netcheck.SpeedTestProgress) {
		if a.ctx != nil {
			wailsRuntime.EventsEmit(a.ctx, "netcheck:speed", p)
		}
	})
}

// CancelSpeedTest cancels an in-progress bandwidth speed test.
func (a *App) CancelSpeedTest() {
	a.mu.Lock()
	cancel := a.cancelSpeedTest
	a.mu.Unlock()
	if cancel != nil {
		cancel()
	}
}

// loadEnabledCustomServices reads enabled custom service metadata (id, name, baseUrl)
// from the selected installation's provider folder without reading or exposing credentials.
func (a *App) loadEnabledCustomServices() []netcheck.CustomServiceTarget {
	dir := a.currentDir()
	if dir == "" {
		return nil
	}
	pdir, err := providerDirectory(dir)
	if err != nil {
		return nil
	}
	data, err := os.ReadFile(filepath.Join(pdir, "custom-services.json"))
	if err != nil {
		return nil
	}
	var rows []struct {
		ID      string `json:"id"`
		Name    string `json:"name"`
		BaseURL string `json:"baseUrl"`
		Enabled bool   `json:"enabled"`
	}
	if err := json.Unmarshal(data, &rows); err != nil {
		return nil
	}
	var targets []netcheck.CustomServiceTarget
	for _, r := range rows {
		if !r.Enabled || strings.TrimSpace(r.BaseURL) == "" {
			continue
		}
		targets = append(targets, netcheck.CustomServiceTarget{
			ID:      r.ID,
			Name:    r.Name,
			BaseURL: r.BaseURL,
		})
	}
	return targets
}
