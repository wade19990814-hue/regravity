package netcheck

import (
	"context"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"time"
)

const (
	defaultDownloadChunkBytes = 1 * 1024 * 1024 // 1 MB per request (avoids Cloudflare large-chunk 403)
	defaultDownloadChunks     = 8               // up to 8 MB total
	defaultDownloadBudget     = 12 * time.Second
	defaultSpeedUploadBytes   = 4 * 1024 * 1024 // 4 MB
)

type speedEndpoints struct {
	PingURL            string
	DownloadURL        string
	UploadURL          string
	DownloadChunkBytes int64
	DownloadChunks     int
	DownloadBudget     time.Duration
	UploadBytes        int64
}

var defaultSpeedEndpoints = speedEndpoints{
	PingURL:            "https://speed.cloudflare.com/__down?bytes=0",
	DownloadURL:        fmt.Sprintf("https://speed.cloudflare.com/__down?bytes=%d", defaultDownloadChunkBytes),
	UploadURL:          "https://speed.cloudflare.com/__up",
	DownloadChunkBytes: defaultDownloadChunkBytes,
	DownloadChunks:     defaultDownloadChunks,
	DownloadBudget:     defaultDownloadBudget,
	UploadBytes:        defaultSpeedUploadBytes,
}

// RunSpeedTest measures latency/jitter, download throughput, and upload throughput on demand.
func RunSpeedTest(ctx context.Context, customProxy string, onProgress func(SpeedTestProgress)) (*SpeedTestResult, error) {
	return runSpeedTestWithEndpoints(ctx, customProxy, defaultSpeedEndpoints, onProgress)
}

func runSpeedTestWithEndpoints(ctx context.Context, customProxy string, ep speedEndpoints, onProgress func(SpeedTestProgress)) (*SpeedTestResult, error) {
	started := time.Now()
	env := DetectProxyEnv()
	proxyURL, _, proxyUsed, err := resolveProxy(customProxy, env)
	if err != nil {
		return nil, err
	}

	emit := func(p SpeedTestProgress) {
		if onProgress != nil {
			onProgress(p)
		}
	}

	result := &SpeedTestResult{
		ProxyUsed: proxyUsed,
	}

	// Stage 1: Latency & jitter (6 samples on a reused keep-alive connection;
	// sample 0 warms up TCP+TLS so steady-state RTT and jitter are not inflated by cold handshake)
	emit(SpeedTestProgress{Stage: "latency", Percent: 5})
	pingClient := newSpeedHTTPClient(proxyURL, 8*time.Second)
	if tr, ok := pingClient.Transport.(*http.Transport); ok {
		defer tr.CloseIdleConnections()
	}
	var samples []int64
	for i := 0; i < 6; i++ {
		if err := ctx.Err(); err != nil {
			result.Canceled = true
			result.DurationMs = time.Since(started).Milliseconds()
			emit(SpeedTestProgress{Stage: "canceled", Percent: 0})
			return result, nil
		}
		t0 := time.Now()
		req, _ := http.NewRequestWithContext(ctx, http.MethodGet, ep.PingURL, nil)
		req.Header.Set("User-Agent", browserUA)
		resp, err := pingClient.Do(req)
		if err == nil {
			_, _ = io.Copy(io.Discard, resp.Body)
			resp.Body.Close()
			if resp.StatusCode >= http.StatusOK && resp.StatusCode < http.StatusBadRequest {
				samples = append(samples, time.Since(t0).Milliseconds())
			}
		}
		emit(SpeedTestProgress{Stage: "latency", Percent: 5 + (i+1)*2})
	}
	if len(samples) > 0 {
		warm := samples
		if len(warm) > 2 {
			warm = warm[1:]
		}
		result.LatencyMs, result.JitterMs = calcLatencyStats(warm)
	}

	// Stage 2: Download throughput (chunked requests with time budget)
	emit(SpeedTestProgress{
		Stage:     "download",
		Percent:   18,
		LatencyMs: result.LatencyMs,
		JitterMs:  result.JitterMs,
	})
	chunks := ep.DownloadChunks
	if chunks <= 0 {
		chunks = 1
	}
	budget := ep.DownloadBudget
	if budget <= 0 {
		budget = defaultDownloadBudget
	}
	expectedTotal := ep.DownloadChunkBytes * int64(chunks)
	dlClient := newSpeedHTTPClient(proxyURL, 20*time.Second)
	if tr, ok := dlClient.Transport.(*http.Transport); ok {
		defer tr.CloseIdleConnections()
	}
	buf := make([]byte, 32*1024)
	var dlRead int64
	dlStart := time.Now()
	lastEmit := time.Now()

	for c := 0; c < chunks; c++ {
		if c > 0 && time.Since(dlStart) >= budget {
			break
		}
		if err := ctx.Err(); err != nil {
			result.Canceled = true
			result.DownloadBytes = dlRead
			result.DownloadMbps = calcMbps(dlRead, time.Since(dlStart))
			result.DurationMs = time.Since(started).Milliseconds()
			emit(SpeedTestProgress{Stage: "canceled", Percent: 0})
			return result, nil
		}

		dlReq, reqErr := http.NewRequestWithContext(ctx, http.MethodGet, ep.DownloadURL, nil)
		if reqErr != nil {
			result.Error = reqErr.Error()
			return result, nil
		}
		dlReq.Header.Set("User-Agent", browserUA)
		dlResp, doErr := dlClient.Do(dlReq)
		if doErr != nil && isTransientReset(doErr) && ctx.Err() == nil {
			retryReq, _ := http.NewRequestWithContext(ctx, http.MethodGet, ep.DownloadURL, nil)
			retryReq.Header.Set("User-Agent", browserUA)
			dlResp, doErr = dlClient.Do(retryReq)
		}
		if doErr == nil && (dlResp.StatusCode == http.StatusForbidden || dlResp.StatusCode == http.StatusTooManyRequests) &&
			ep.DownloadURL == defaultSpeedEndpoints.DownloadURL {
			_, _ = io.Copy(io.Discard, dlResp.Body)
			dlResp.Body.Close()
			fallbackURL := "https://speed.cloudflare.com/__down?bytes=524288"
			fbReq, _ := http.NewRequestWithContext(ctx, http.MethodGet, fallbackURL, nil)
			fbReq.Header.Set("User-Agent", browserUA)
			dlResp, doErr = dlClient.Do(fbReq)
		}
		if doErr != nil {
			if errors.Is(doErr, context.Canceled) || ctx.Err() != nil {
				result.Canceled = true
				result.DownloadBytes = dlRead
				result.DownloadMbps = calcMbps(dlRead, time.Since(dlStart))
				result.DurationMs = time.Since(started).Milliseconds()
				emit(SpeedTestProgress{Stage: "canceled", Percent: 0})
				return result, nil
			}
			if dlRead > 0 {
				break
			}
			result.Error = compactNetError(doErr)
			result.DurationMs = time.Since(started).Milliseconds()
			emit(SpeedTestProgress{Stage: "error", Percent: 100})
			return result, nil
		}

		if dlResp.StatusCode != http.StatusOK {
			_, _ = io.Copy(io.Discard, dlResp.Body)
			dlResp.Body.Close()
			if dlRead > 0 {
				break
			}
			result.Error = fmt.Sprintf("Download failed (HTTP %d)", dlResp.StatusCode)
			result.DurationMs = time.Since(started).Milliseconds()
			emit(SpeedTestProgress{Stage: "error", Percent: 100})
			return result, nil
		}

		for {
			n, rerr := dlResp.Body.Read(buf)
			if n > 0 {
				dlRead += int64(n)
				if time.Since(lastEmit) >= 180*time.Millisecond {
					mbps := calcMbps(dlRead, time.Since(dlStart))
					pct := 18
					if expectedTotal > 0 {
						pct = 18 + int(math.Min(1, float64(dlRead)/float64(expectedTotal))*44)
					}
					emit(SpeedTestProgress{
						Stage:        "download",
						Percent:      pct,
						DownloadMbps: mbps,
						LatencyMs:    result.LatencyMs,
						JitterMs:     result.JitterMs,
					})
					lastEmit = time.Now()
				}
			}
			if rerr == io.EOF {
				break
			}
			if rerr != nil {
				dlResp.Body.Close()
				if errors.Is(rerr, context.Canceled) || ctx.Err() != nil {
					result.Canceled = true
					result.DownloadBytes = dlRead
					result.DownloadMbps = calcMbps(dlRead, time.Since(dlStart))
					result.DurationMs = time.Since(started).Milliseconds()
					emit(SpeedTestProgress{Stage: "canceled", Percent: 0})
					return result, nil
				}
				if dlRead > 0 {
					goto downloadDone
				}
				result.Error = compactNetError(rerr)
				result.DurationMs = time.Since(started).Milliseconds()
				emit(SpeedTestProgress{Stage: "error", Percent: 100})
				return result, nil
			}
		}
		dlResp.Body.Close()
	}

downloadDone:
	result.DownloadBytes = dlRead
	result.DownloadMbps = calcMbps(dlRead, time.Since(dlStart))

	// Stage 3: Upload throughput
	emit(SpeedTestProgress{
		Stage:        "upload",
		Percent:      65,
		DownloadMbps: result.DownloadMbps,
		LatencyMs:    result.LatencyMs,
		JitterMs:     result.JitterMs,
	})
	ulStart := time.Now()
	ulReader := &zeroProgressReader{
		total:    ep.UploadBytes,
		lastEmit: time.Now(),
		onRead: func(sent int64) {
			mbps := calcMbps(sent, time.Since(ulStart))
			pct := 65
			if ep.UploadBytes > 0 {
				pct = 65 + int(math.Min(1, float64(sent)/float64(ep.UploadBytes))*32)
			}
			emit(SpeedTestProgress{
				Stage:        "upload",
				Percent:      pct,
				DownloadMbps: result.DownloadMbps,
				UploadMbps:   mbps,
				LatencyMs:    result.LatencyMs,
				JitterMs:     result.JitterMs,
			})
		},
	}
	ulReq, err := http.NewRequestWithContext(ctx, http.MethodPost, ep.UploadURL, ulReader)
	if err != nil {
		result.Error = err.Error()
		return result, nil
	}
	ulReq.ContentLength = ep.UploadBytes
	ulReq.Header.Set("Content-Type", "application/octet-stream")
	ulReq.Header.Set("User-Agent", browserUA)

	ulClient := newSpeedHTTPClient(proxyURL, 25*time.Second)
	if tr, ok := ulClient.Transport.(*http.Transport); ok {
		defer tr.CloseIdleConnections()
	}
	ulResp, err := ulClient.Do(ulReq)
	if err != nil {
		if errors.Is(err, context.Canceled) || ctx.Err() != nil {
			result.Canceled = true
			result.UploadBytes = ulReader.sent
			result.UploadMbps = calcMbps(ulReader.sent, time.Since(ulStart))
			result.DurationMs = time.Since(started).Milliseconds()
			emit(SpeedTestProgress{Stage: "canceled", Percent: 0})
			return result, nil
		}
		result.Error = compactNetError(err)
		result.DurationMs = time.Since(started).Milliseconds()
		emit(SpeedTestProgress{Stage: "error", Percent: 100})
		return result, nil
	}
	_, _ = io.Copy(io.Discard, ulResp.Body)
	ulResp.Body.Close()
	if ulResp.StatusCode < http.StatusOK || ulResp.StatusCode >= http.StatusMultipleChoices {
		result.Error = fmt.Sprintf("Upload failed (HTTP %d)", ulResp.StatusCode)
		result.DurationMs = time.Since(started).Milliseconds()
		emit(SpeedTestProgress{Stage: "error", Percent: 100})
		return result, nil
	}

	result.UploadBytes = ulReader.sent
	result.UploadMbps = calcMbps(ulReader.sent, time.Since(ulStart))
	result.DurationMs = time.Since(started).Milliseconds()

	emit(SpeedTestProgress{
		Stage:        "done",
		Percent:      100,
		DownloadMbps: result.DownloadMbps,
		UploadMbps:   result.UploadMbps,
		LatencyMs:    result.LatencyMs,
		JitterMs:     result.JitterMs,
	})
	return result, nil
}

type zeroProgressReader struct {
	total    int64
	sent     int64
	lastEmit time.Time
	onRead   func(sent int64)
}

func (r *zeroProgressReader) Read(p []byte) (int, error) {
	rem := r.total - r.sent
	if rem <= 0 {
		return 0, io.EOF
	}
	n := int64(len(p))
	if n > rem {
		n = rem
	}
	clear(p[:n])
	r.sent += n
	if r.onRead != nil && time.Since(r.lastEmit) >= 180*time.Millisecond {
		r.onRead(r.sent)
		r.lastEmit = time.Now()
	}
	return int(n), nil
}

func newSpeedHTTPClient(proxyURL *url.URL, timeout time.Duration) *http.Client {
	client := newHTTPClient(proxyURL, "", timeout, true)
	if tr, ok := client.Transport.(*http.Transport); ok {
		tr.DisableKeepAlives = false
	}
	return client
}

func calcMbps(bytes int64, d time.Duration) float64 {
	if bytes <= 0 || d <= 0 {
		return 0
	}
	mbps := (float64(bytes) * 8.0) / d.Seconds() / 1_000_000.0
	return math.Round(mbps*100) / 100
}
