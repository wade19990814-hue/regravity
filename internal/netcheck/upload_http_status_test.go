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
