package netcheck

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestSpeedTestRejectedUploadDoesNotReportSuccess(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/ping":
			w.WriteHeader(http.StatusOK)
		case "/download":
			_, _ = io.WriteString(w, strings.Repeat("0", 4096))
		case "/upload":
			_, _ = io.Copy(io.Discard, r.Body)
			w.WriteHeader(http.StatusServiceUnavailable)
		default:
			http.NotFound(w, r)
		}
	}))
	defer srv.Close()
	ep := speedEndpoints{
		PingURL: srv.URL + "/ping", DownloadURL: srv.URL + "/download", UploadURL: srv.URL + "/upload",
		DownloadChunkBytes: 4096, DownloadChunks: 1, DownloadBudget: time.Second, UploadBytes: 4096,
	}
	var stages []string
	result, err := runSpeedTestWithEndpoints(context.Background(), "", ep, func(p SpeedTestProgress) {
		stages = append(stages, p.Stage)
	})
	if err != nil {
		t.Fatal(err)
	}
	if result.Error != "Upload failed (HTTP 503)" || result.UploadMbps != 0 || result.DownloadMbps <= 0 || stages[len(stages)-1] != "error" {
		t.Fatalf("want upload failure, no upload throughput and a preserved download result; got %+v; stages %v", result, stages)
	}
}

func TestSpeedTestIgnoresErrorPingStatusCodes(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/ping":
			time.Sleep(15 * time.Millisecond)
			w.WriteHeader(http.StatusBadGateway)
		case "/download":
			_, _ = io.WriteString(w, strings.Repeat("0", 4096))
		case "/upload":
			_, _ = io.Copy(io.Discard, r.Body)
			w.WriteHeader(http.StatusOK)
		default:
			http.NotFound(w, r)
		}
	}))
	defer srv.Close()
	ep := speedEndpoints{
		PingURL: srv.URL + "/ping", DownloadURL: srv.URL + "/download", UploadURL: srv.URL + "/upload",
		DownloadChunkBytes: 4096, DownloadChunks: 1, DownloadBudget: time.Second, UploadBytes: 0,
	}
	result, err := runSpeedTestWithEndpoints(context.Background(), "", ep, nil)
	if err != nil {
		t.Fatal(err)
	}
	if result.LatencyMs != 0 || result.JitterMs != 0 {
		t.Fatalf("expected HTTP 502 ping samples to be ignored, got latency=%d jitter=%d", result.LatencyMs, result.JitterMs)
	}
}

func TestCalcLatencyStatsFiltersReconnectSpike(t *testing.T) {
	med, jit := calcLatencyStats([]int64{60, 62, 58, 950, 61})
	if med != 61 || jit > 5 {
		t.Fatalf("expected reconnect spike 950ms filtered out, got median=%d jitter=%d", med, jit)
	}
	// Two samples still compute without dropping everything.
	med2, jit2 := calcLatencyStats([]int64{60, 66})
	if med2 != 66 || jit2 != 6 {
		t.Fatalf("calcLatencyStats([60,66]) = (%d,%d), want (66,6)", med2, jit2)
	}
}
