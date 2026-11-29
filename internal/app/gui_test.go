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
