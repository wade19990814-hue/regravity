package app

import (
	"encoding/json"
	"fmt"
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
		data := diagnostics(t.Context(), core.NewService(nil), dir)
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
