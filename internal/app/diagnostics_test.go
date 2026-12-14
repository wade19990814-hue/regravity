package app

import (
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"regravity/internal/core"
)

func TestDiagnosticsFindProviderEventsWithDamagedArchive(t *testing.T) {
	install := t.TempDir()
	resources := filepath.Join(install, "resources")
	if err := os.Mkdir(resources, 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(resources, "app.asar"), []byte("broken archive"), 0600); err != nil {
		t.Fatal(err)
	}
	t.Setenv("ANTIGRAVITY_APP_DIR", install)
	cache := t.TempDir()
	t.Setenv("LOCALAPPDATA", cache)
	t.Setenv("XDG_CACHE_HOME", cache)
	t.Setenv("HOME", cache)
	canonical, err := filepath.EvalSymlinks(install)
	if err != nil {
		t.Fatal(err)
	}
	root, err := providerDirectory(canonical)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(root, 0700); err != nil {
		t.Fatal(err)
	}
	event := `{"time":"2026-01-01T00:00:00Z","event":"request-failed","count":429}`
	if err := os.WriteFile(filepath.Join(root, "events.jsonl"), []byte(event), 0600); err != nil {
		t.Fatal(err)
	}
	for _, dir := range []string{"", install} {
		var report struct {
			Archive string
			Runtime string
			Events  []diagnosticEvent
		}
		svc := core.NewService(nil)
		svc.HooksDir = t.TempDir()
		data := diagnostics(t.Context(), svc, dir)
		if err := json.Unmarshal([]byte(data), &report); err != nil {
			t.Fatal(err)
		}
		if report.Archive != "unavailable" || report.Runtime != "offline" || len(report.Events) != 1 ||
			report.Events[0].HTTPStatus == nil || *report.Events[0].HTTPStatus != 429 {
			t.Fatalf("unexpected diagnostics: %s", data)
		}
	}
}

func TestDiagnosticsOnlyExposeSafeRuntimeFields(t *testing.T) {
	const private = "private.example"
	report := providerSummary(map[string]any{
		"disabledProviders": []any{private}, "selectedModels": []any{private}, "runningModels": []any{private},
		"warning": private, "accounts": []any{map[string]any{"subject": private}},
		"runningExecutor": false, "runningCustomExecutor": true,
		"customServices": []any{map[string]any{"id": private, "protocol": "responses", "baseUrl": private, "name": private}},
	})
	encoded, err := json.Marshal(report)
	if err != nil || strings.Contains(string(encoded), private) || report["registeredModels"] != 1 || report["warning"] != true ||
		report["runningExecutor"] != false || report["runningCustomExecutor"] != true {
		t.Fatalf("unexpected diagnostic summary: %s, %v", encoded, err)
	}
	if _, found := report["bridgeReady"]; found {
		t.Fatal("old runtime with no bridge flag must remain unknown")
	}
	if report["customServices"].([]map[string]any)[0]["enabled"] != false {
		t.Fatal("disabled service reported as enabled")
	}
}

func TestDiagnosticEventTailAcrossRotation(t *testing.T) {
	dir := t.TempDir()
	var log strings.Builder
	for i := 0; i < 42; i++ {
		fmt.Fprintf(&log, `{"time":"2026-01-01T00:00:00Z","event":"tool-results","count":%d,"model":"private.example"}`+"\n", i)
	}
	if err := os.WriteFile(filepath.Join(dir, "events.jsonl.1"), []byte(log.String()), 0600); err != nil {
		t.Fatal(err)
	}
	latest := `{"time":"2026-01-01T00:00:01Z","event":"unexpected private.example"}
{"time":"2026-01-01T00:00:02Z","event":"private.example-ERR_CONNECTION_CLOSED","token":"private.example"}
broken`
	if err := os.WriteFile(filepath.Join(dir, "events.jsonl"), []byte(latest), 0600); err != nil {
		t.Fatal(err)
	}
	events := recentProviderEvents(dir)
	if len(events) != 40 || *events[0].Count != 3 || events[39].Event != "ERR_CONNECTION_CLOSED" {
		t.Fatalf("unexpected tail: %+v", events)
	}
	data, _ := json.Marshal(events)
	if strings.Contains(string(data), "private.example") {
		t.Fatal("raw event leaked")
	}
}

func TestProviderSummaryCustomServiceProtocols(t *testing.T) {
	const private = "private.example"
	report := providerSummary(map[string]any{
		"customServices": []any{
			map[string]any{"id": "svc-chat", "protocol": "chat", "baseUrl": private},
			map[string]any{"id": "svc-resp", "protocol": "responses", "baseUrl": private},
			map[string]any{"id": "svc-anth", "protocol": "anthropic", "baseUrl": private},
			map[string]any{"id": "svc-other", "protocol": private, "baseUrl": private},
		},
	})
	encoded, err := json.Marshal(report)
	if err != nil || strings.Contains(string(encoded), private) {
		t.Fatalf("protocol summary leaked private data: %s, %v", encoded, err)
	}
	services := report["customServices"].([]map[string]any)
	want := []string{"chat", "responses", "anthropic", "unknown"}
	if len(services) != len(want) {
		t.Fatalf("expected %d services, got %d", len(want), len(services))
	}
	for i, proto := range want {
		if got := services[i]["protocol"]; got != proto {
			t.Fatalf("service[%d] protocol = %q, want %q", i, got, proto)
		}
	}
}

func TestSafeEventAllowsRoutingEventsWithoutPII(t *testing.T) {
	dir := t.TempDir()
	const private = "user@private.example"
	lines := strings.Join([]string{
		`{"time":"2026-01-01T00:00:01Z","event":"routing-saved","model":"` + private + `"}`,
		`{"time":"2026-01-01T00:00:02Z","event":"smart-route","model":"` + private + `"}`,
		`{"time":"2026-01-01T00:00:03Z","event":"fallback","model":"` + private + `","email":"` + private + `"}`,
		`{"time":"2026-01-01T00:00:04Z","event":"unlisted-routing-event"}`,
	}, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(dir, "events.jsonl"), []byte(lines), 0600); err != nil {
		t.Fatal(err)
	}
	events := recentProviderEvents(dir)
	want := []string{"routing-saved", "smart-route", "fallback"}
	if len(events) != len(want) {
		t.Fatalf("expected %d events, got %+v", len(want), events)
	}
	for i, name := range want {
		if events[i].Event != name {
			t.Fatalf("event[%d] = %q, want %q", i, events[i].Event, name)
		}
	}
	encoded, err := json.Marshal(events)
	if err != nil || strings.Contains(string(encoded), private) {
		t.Fatalf("routing events leaked private data: %s, %v", encoded, err)
	}
}

func TestModelAccountActionAllowlist(t *testing.T) {
	cache := t.TempDir()
	t.Setenv("LOCALAPPDATA", cache)
	t.Setenv("XDG_CACHE_HOME", cache)
	t.Setenv("HOME", cache)

	install := t.TempDir()
	root, err := providerDirectory(install)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(root, 0700); err != nil {
		t.Fatal(err)
	}

	const key = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
	var seen []struct {
		Action string `json:"action"`
		Value  string `json:"value"`
	}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/accounts" || r.Header.Get("Authorization") != "Bearer "+key {
			http.Error(w, `{"error":"unauthorized"}`, http.StatusUnauthorized)
			return
		}
		var req struct {
			Action string `json:"action"`
			Value  string `json:"value"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"bad json"}`, http.StatusBadRequest)
			return
		}
		seen = append(seen, req)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"ok": true, "action": req.Action})
	}))
	defer srv.Close()

	port := srv.Listener.Addr().(*net.TCPAddr).Port
	control, err := json.Marshal(map[string]any{"port": port, "key": key})
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(root, "control.json"), control, 0600); err != nil {
		t.Fatal(err)
	}

	cases := []struct {
		action string
		value  string
	}{
		{action: "service-detect-local", value: ""},
		{action: "routing-save", value: `{"fallbackEnabled":true}`},
	}
	for _, tc := range cases {
		res, err := modelAccountAction(t.Context(), install, tc.action, tc.value)
		if err != nil {
			t.Fatalf("modelAccountAction(%q) failed: %v", tc.action, err)
		}
		if res["ok"] != true || res["action"] != tc.action {
			t.Fatalf("modelAccountAction(%q) returned %#v", tc.action, res)
		}
	}
	if len(seen) != len(cases) {
		t.Fatalf("expected %d forwarded requests, got %d", len(cases), len(seen))
	}
	for i, tc := range cases {
		if seen[i].Action != tc.action || seen[i].Value != tc.value {
			t.Fatalf("request[%d] = %+v, want action=%q value=%q", i, seen[i], tc.action, tc.value)
		}
	}

	for _, bad := range []string{"unknown-action", "", "routing-delete", "service-unknown"} {
		before := len(seen)
		if _, err := modelAccountAction(t.Context(), install, bad, ""); err == nil || err.Error() != "未知的账号操作。" {
			t.Fatalf("modelAccountAction(%q) error = %v, want 未知的账号操作。", bad, err)
		}
		if len(seen) != before {
			t.Fatalf("rejected action %q must not contact control server", bad)
		}
	}
}
