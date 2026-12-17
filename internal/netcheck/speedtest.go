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
	defaultLatencyPerReqTimeout = 2500 * time.Millisecond
	defaultLatencyBudget        = 12 * time.Second
	defaultDownloadChunkBytes   = 1 * 1024 * 1024 // 1 MB per request (avoids Cloudflare large-chunk 403)
	defaultDownloadChunks       = 6               // up to 6 MB total (parity with standalone plugin)
	defaultDownloadBudget       = 10 * time.Second
	defaultDownloadPerReq       = 12 * time.Second
	defaultSpeedUploadBytes     = 2 * 1024 * 1024 // 2 MB (fast & accurate across weak and fast links)
	defaultUploadPerReq         = 16 * time.Second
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

	// Reuse a single keep-alive HTTP transport across latency -> download -> upload
	// so download/upload do not pay another cold TCP+TLS handshake over slow TUN nodes.
	speedClient := newSpeedHTTPClient(proxyURL, 0)
	if tr, ok := speedClient.Transport.(*http.Transport); ok {
		defer tr.CloseIdleConnections()
	}

	// Stage 1: Latency & jitter (up to 6 steady samples on a reused keep-alive connection;
	// keep per-ping timeout short so a blackholed cold TLS handshake over TUN fails fast and reconnects).
	emit(SpeedTestProgress{Stage: "latency", Percent: 5})
	var samples []int64
	var lastPingErr error
	consecutiveFails := 0
	latStart := time.Now()
	for attempt := 0; attempt < 8 && len(samples) < 6; attempt++ {
		if err := ctx.Err(); err != nil {
			result.Canceled = true
			result.DurationMs = time.Since(started).Milliseconds()
			emit(SpeedTestProgress{Stage: "canceled", Percent: 0})
			return result, nil
		}
		if attempt > 0 && time.Since(latStart) >= defaultLatencyBudget {
			break
		}
		remaining := defaultLatencyBudget - time.Since(latStart)
		if remaining < 2*time.Second {
			remaining = 2 * time.Second
		}
		perReq := min(defaultLatencyPerReqTimeout, remaining)
		t0 := time.Now()
		reqCtx, cancel := context.WithTimeout(ctx, perReq)
		req, _ := http.NewRequestWithContext(reqCtx, http.MethodGet, ep.PingURL, nil)
		req.Header.Set("User-Agent", browserUA)
		resp, err := speedClient.Do(req)
		if err == nil {
			_, _ = io.Copy(io.Discard, resp.Body)
			resp.Body.Close()
			if resp.StatusCode >= http.StatusOK && resp.StatusCode < http.StatusBadRequest {
				samples = append(samples, time.Since(t0).Milliseconds())
				consecutiveFails = 0
			} else {
				lastPingErr = fmt.Errorf("HTTP %d", resp.StatusCode)
				consecutiveFails++
				if tr, ok := speedClient.Transport.(*http.Transport); ok {
					tr.CloseIdleConnections()
				}
			}
		} else {
			lastPingErr = err
			consecutiveFails++
			if tr, ok := speedClient.Transport.(*http.Transport); ok {
				tr.CloseIdleConnections()
			}
		}
		cancel()
		emit(SpeedTestProgress{Stage: "latency", Percent: min(17, 5+len(samples)*2)})
		if consecutiveFails >= 4 && len(samples) == 0 {
			break
		}
	}
	if len(samples) > 0 {
		warm := samples
		if len(warm) >= 2 {
			warm = warm[1:]
		}
		result.LatencyMs, result.JitterMs = calcLatencyStats(warm)
	} else if lastPingErr != nil {
		if tr, ok := speedClient.Transport.(*http.Transport); ok {
			tr.CloseIdleConnections()
		}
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
	dlClient := &http.Client{Transport: speedClient.Transport, Timeout: defaultDownloadPerReq}
	buf := make([]byte, 32*1024)
	var dlRead int64
	var dlTransferDur time.Duration
	dlStart := time.Now()
	lastEmit := time.Now()
	chunkURL := ep.DownloadURL

	for c := 0; c < chunks; c++ {
		if c > 0 && time.Since(dlStart) >= budget {
			break
		}
		if err := ctx.Err(); err != nil {
			result.Canceled = true
			result.DownloadBytes = dlRead
			result.DownloadMbps = calcMbps(dlRead, dlTransferDur)
			result.DurationMs = time.Since(started).Milliseconds()
			emit(SpeedTestProgress{Stage: "canceled", Percent: 0})
			return result, nil
		}

		dlReq, reqErr := http.NewRequestWithContext(ctx, http.MethodGet, chunkURL, nil)
		if reqErr != nil {
			result.Error = reqErr.Error()
			return result, nil
		}
		dlReq.Header.Set("User-Agent", browserUA)
		dlResp, doErr := dlClient.Do(dlReq)
		if doErr != nil && ctx.Err() == nil && (isTransientReset(doErr) || (dlRead == 0 && c == 0 && time.Since(dlStart) < budget)) {
			if tr, ok := speedClient.Transport.(*http.Transport); ok {
				tr.CloseIdleConnections()
			}
			retryReq, _ := http.NewRequestWithContext(ctx, http.MethodGet, chunkURL, nil)
			retryReq.Header.Set("User-Agent", browserUA)
			dlResp, doErr = dlClient.Do(retryReq)
		}
		if doErr == nil && (dlResp.StatusCode == http.StatusForbidden || dlResp.StatusCode == http.StatusTooManyRequests) &&
			chunkURL == defaultSpeedEndpoints.DownloadURL {
			_, _ = io.Copy(io.Discard, dlResp.Body)
			dlResp.Body.Close()
			chunkURL = "https://speed.cloudflare.com/__down?bytes=524288"
			fbReq, _ := http.NewRequestWithContext(ctx, http.MethodGet, chunkURL, nil)
			fbReq.Header.Set("User-Agent", browserUA)
			dlResp, doErr = dlClient.Do(fbReq)
		}
		if doErr != nil {
			if errors.Is(doErr, context.Canceled) || ctx.Err() != nil {
				result.Canceled = true
				result.DownloadBytes = dlRead
				result.DownloadMbps = calcMbps(dlRead, dlTransferDur)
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

		// Measure pure transfer time after headers arrive so cold handshakes / retries never distort throughput.
		chunkStart := time.Now()
		for {
			n, rerr := dlResp.Body.Read(buf)
			if n > 0 {
				dlRead += int64(n)
				if time.Since(lastEmit) >= 180*time.Millisecond {
					mbps := calcMbps(dlRead, dlTransferDur+time.Since(chunkStart))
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
				dlTransferDur += time.Since(chunkStart)
				break
			}
			if rerr != nil {
				dlTransferDur += time.Since(chunkStart)
				dlResp.Body.Close()
				if errors.Is(rerr, context.Canceled) || ctx.Err() != nil {
					result.Canceled = true
					result.DownloadBytes = dlRead
					result.DownloadMbps = calcMbps(dlRead, dlTransferDur)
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
	if dlTransferDur <= 0 && dlRead > 0 {
		dlTransferDur = time.Since(dlStart)
	}
	result.DownloadMbps = calcMbps(dlRead, dlTransferDur)

	// Stage 3: Upload throughput (measure from first body read after TLS handshake to response completion)
	emit(SpeedTestProgress{
		Stage:        "upload",
		Percent:      65,
		DownloadMbps: result.DownloadMbps,
		LatencyMs:    result.LatencyMs,
		JitterMs:     result.JitterMs,
	})
	ulStart := time.Now()
	ulClient := &http.Client{Transport: speedClient.Transport, Timeout: defaultUploadPerReq}
	makeUploadReq := func() (*http.Request, *zeroProgressReader, error) {
		reader := &zeroProgressReader{
			total:    ep.UploadBytes,
			lastEmit: time.Now(),
		}
		reader.onRead = func(sent int64) {
			elapsed := time.Since(reader.startedAt)
			mbps := calcMbps(sent, elapsed)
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
		}
		req, reqErr := http.NewRequestWithContext(ctx, http.MethodPost, ep.UploadURL, reader)
		if reqErr != nil {
			return nil, nil, reqErr
		}
		req.ContentLength = ep.UploadBytes
		req.Header.Set("Content-Type", "application/octet-stream")
		req.Header.Set("User-Agent", browserUA)
		return req, reader, nil
	}

	ulReq, ulReader, err := makeUploadReq()
	if err != nil {
		result.Error = err.Error()
		return result, nil
	}
	ulResp, err := ulClient.Do(ulReq)
	if err != nil && ctx.Err() == nil && time.Since(ulStart) < 12*time.Second {
		if tr, ok := speedClient.Transport.(*http.Transport); ok {
			tr.CloseIdleConnections()
		}
		if retryReq, retryReader, rErr := makeUploadReq(); rErr == nil {
			ulReader = retryReader
			ulResp, err = ulClient.Do(retryReq)
		}
	}
	if err != nil {
		if errors.Is(err, context.Canceled) || ctx.Err() != nil {
			result.Canceled = true
			result.UploadBytes = ulReader.sent
			ulDur := time.Since(ulStart)
			if !ulReader.startedAt.IsZero() {
				ulDur = time.Since(ulReader.startedAt)
			}
			result.UploadMbps = calcMbps(ulReader.sent, ulDur)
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

	ulDur := time.Since(ulStart)
	if !ulReader.startedAt.IsZero() {
		ulDur = time.Since(ulReader.startedAt)
	}
	result.UploadBytes = ulReader.sent
	result.UploadMbps = calcMbps(ulReader.sent, ulDur)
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
	total     int64
	sent      int64
	startedAt time.Time
	lastEmit  time.Time
	onRead    func(sent int64)
}

func (r *zeroProgressReader) Read(p []byte) (int, error) {
	if r.startedAt.IsZero() {
		r.startedAt = time.Now()
	}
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
	if bytes <= 0 {
		return 0
	}
	if d < time.Millisecond {
		d = time.Millisecond
	}
	mbps := (float64(bytes) * 8.0) / d.Seconds() / 1_000_000.0
	return math.Round(mbps*100) / 100
}
