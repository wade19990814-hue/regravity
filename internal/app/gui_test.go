package app

import (
	"context"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"regravity/internal/core"
)

func TestInitialDetectionKeepsChosenInstallation(t *testing.T) {
	archive, err := os.ReadFile("../../testdata/synthetic-app.asar")
	if err != nil {
		t.Fatal(err)
	}
	detected, selected := t.TempDir(), t.TempDir()
	for _, dir := range []string{detected, selected} {
		if err := os.WriteFile(filepath.Join(dir, "app.asar"), archive, 0o600); err != nil {
			t.Fatal(err)
		}
	}
	t.Chdir(filepath.Dir(detected))
	t.Setenv("ANTIGRAVITY_APP_DIR", filepath.Base(detected))
	// Windows can give TempDir an alias that resolves to a different path string.
	wantDetected, err := filepath.EvalSymlinks(detected)
	if err != nil {
		t.Fatal(err)
	}
	wantSelected, err := filepath.EvalSymlinks(selected)
	if err != nil {
		t.Fatal(err)
	}
	app := NewApp(core.NewService(nil), "")
	if _, err := app.GetStatus(); err != nil || app.currentDir() != wantDetected {
		t.Fatalf("initial detection selected %q instead of %q: %v", app.currentDir(), wantDetected, err)
	}
	if _, err := app.SetAppDir(selected); err != nil {
		t.Fatal(err)
	}
	// Finish an automatic detection after a manual selection has committed.
	status, err := app.detectInitialStatus()
	if err != nil || status.AppDir != wantDetected {
		t.Fatalf("delayed detection returned %+v: %v", status, err)
	}
	if got := app.operationOptions(false).AppDir; got != wantSelected {
		t.Fatalf("operation would target %q instead of %q", got, wantSelected)
	}
}

func TestFormatAppErrorForWails(t *testing.T) {
	if got := formatAppError(core.ErrAntigravityNotFound); got != "antigravity_not_found" {
		t.Fatalf("missing installation must travel as tagged text, got %#v", got)
	}
	app := &App{appDir: "selected installation"}
	_, err := app.ModelAccountAction("other installation", "status", "")
	tagged, ok := formatAppError(err).(string)
	body, okPrefix := strings.CutPrefix(tagged, "regravity:diagnostic:")
	var payload struct {
		Diagnostic struct{ Key string }
		Message    string
	}
	if !ok || !okPrefix || json.Unmarshal([]byte(body), &payload) != nil || payload.Diagnostic.Key != "installation_changed" || payload.Message == "" {
		t.Fatalf("lost account diagnostic crossing the Wails boundary: %q", tagged)
	}

	running := core.ErrAntigravityRunning
	if got := formatAppError(running); got != "antigravity_running: "+running.Error() {
		t.Fatalf("running app must travel as tagged text, got %#v", got)
	}

	rollback := &core.RollbackError{
		Op:           "restoring",
		Cause:        running,
		RollbackErrs: []error{errors.New("rollback failed")},
	}
	if got := formatAppError(rollback); got != rollback.Error() {
		t.Fatalf("rollback errors should report their details, got %#v", got)
	}
}

func TestWindowCloseWaitsForArchiveOperation(t *testing.T) {
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	app := &App{cancelWindow: cancel}
	app.opMu.Lock()
	if !app.beforeClose(ctx) || ctx.Err() != nil {
		t.Fatal("closing the window interrupted an active archive operation")
	}
	app.opMu.Unlock()
	if app.beforeClose(ctx) || ctx.Err() == nil {
		t.Fatal("the window did not close after the operation finished")
	}
	if app.opMu.TryLock() {
		t.Fatal("another archive operation could start while the window was closing")
	}
}

func TestWindowStatePersistence(t *testing.T) {
	statePath := filepath.Join(t.TempDir(), "window-state.json")

	// Missing file falls back to defaults.
	if got := loadWindowState(statePath); got != (windowState{Width: defaultWindowWidth, Height: defaultWindowHeight}) {
		t.Fatalf("unexpected default window state: %+v", got)
	}

	// Corrupt JSON falls back to defaults.
	if err := os.WriteFile(statePath, []byte("{bad json"), 0o600); err != nil {
		t.Fatal(err)
	}
	if got := loadWindowState(statePath); got != (windowState{Width: defaultWindowWidth, Height: defaultWindowHeight}) {
		t.Fatalf("corrupt state did not fall back to defaults: %+v", got)
	}

	// Out-of-bounds values fall back to defaults.
	if err := os.WriteFile(statePath, []byte(`{"width":100,"height":99999}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if got := loadWindowState(statePath); got != (windowState{Width: defaultWindowWidth, Height: defaultWindowHeight}) {
		t.Fatalf("out-of-bounds state was not sanitized: %+v", got)
	}

	// Normal resize saves and reloads cleanly.
	normal, ok := nextWindowState(defaultWindowState(), 1360, 840, false, false)
	if !ok || normal != (windowState{Width: 1360, Height: 840, Maximized: false}) {
		t.Fatalf("unexpected normal state: %+v ok=%v", normal, ok)
	}
	if err := saveWindowState(statePath, normal); err != nil {
		t.Fatal(err)
	}
	if got := loadWindowState(statePath); got != normal {
		t.Fatalf("reloaded state mismatch: got %+v want %+v", got, normal)
	}

	// Closing while minimized does not overwrite the saved size.
	if _, ok := nextWindowState(normal, 160, 32, false, true); ok {
		t.Fatal("minimized state should not be persisted")
	}

	// Closing while maximized preserves normal restore dimensions.
	maxed, ok := nextWindowState(normal, 1920, 1080, true, false)
	if !ok || maxed != (windowState{Width: 1360, Height: 840, Maximized: true}) {
		t.Fatalf("maximized state did not preserve normal dimensions: %+v ok=%v", maxed, ok)
	}

	// beforeClose persists window size when closing is allowed.
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	app := &App{
		cancelWindow:    cancel,
		windowStatePath: statePath,
		windowState:     normal,
		readWindowMetrics: func(context.Context) (int, int, bool, bool) {
			return 1440, 900, false, false
		},
	}
	if app.beforeClose(ctx) {
		t.Fatal("expected beforeClose to allow closing")
	}
	if got := loadWindowState(statePath); got != (windowState{Width: 1440, Height: 900, Maximized: false}) {
		t.Fatalf("beforeClose did not persist window size: got %+v", got)
	}
}
