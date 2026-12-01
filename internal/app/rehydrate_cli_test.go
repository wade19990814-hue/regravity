package app

import (
	"testing"

	"regravity/internal/core"
)

func TestParseArgsRehydrate(t *testing.T) {
	parsed, err := parseArgs([]string{"rehydrate", "--enable"})
	if err != nil {
		t.Fatalf("parseArgs rehydrate --enable: %v", err)
	}
	if parsed.cmd != "rehydrate" || parsed.rehydrate == nil || !*parsed.rehydrate {
		t.Fatalf("unexpected parsed result: %+v", parsed)
	}

	parsedDisable, err := parseArgs([]string{"rehydrate", "--disable"})
	if err != nil {
		t.Fatalf("parseArgs rehydrate --disable: %v", err)
	}
	if parsedDisable.cmd != "rehydrate" || parsedDisable.rehydrate == nil || *parsedDisable.rehydrate {
		t.Fatalf("unexpected parsed disable result: %+v", parsedDisable)
	}

	parsedStatus, err := parseArgs([]string{"rehydrate"})
	if err != nil {
		t.Fatalf("parseArgs rehydrate: %v", err)
	}
	if parsedStatus.cmd != "rehydrate" || parsedStatus.rehydrate != nil {
		t.Fatalf("unexpected parsed status result: %+v", parsedStatus)
	}

	if _, err := parseArgs([]string{"apply", "--enable"}); err == nil {
		t.Fatal("expected error when passing --enable to apply")
	}
}

func TestCLIRehydrateLifecycle(t *testing.T) {
	svc := core.NewService(nil)
	svc.HooksDir = t.TempDir()

	if code := RunCLI(svc, []string{"rehydrate"}); code != 0 {
		t.Fatalf("rehydrate status returned %d", code)
	}
	if code := RunCLI(svc, []string{"rehydrate", "--enable"}); code != 0 {
		t.Fatalf("rehydrate --enable returned %d", code)
	}
	st, err := svc.GetRehydrateStatus()
	if err != nil || !st.Enabled {
		t.Fatalf("expected enabled status after CLI enable, got %+v err=%v", st, err)
	}
	if code := RunCLI(svc, []string{"rehydrate", "--disable"}); code != 0 {
		t.Fatalf("rehydrate --disable returned %d", code)
	}
	stAfter, err := svc.GetRehydrateStatus()
	if err != nil || stAfter.Enabled {
		t.Fatalf("expected disabled status after CLI disable, got %+v err=%v", stAfter, err)
	}
}

func TestAppCompactRehydrateBindings(t *testing.T) {
	svc := core.NewService(nil)
	svc.HooksDir = t.TempDir()
	app := NewApp(svc, "")

	st, err := app.GetCompactRehydrate()
	if err != nil || st.Enabled {
		t.Fatalf("expected disabled initially, got %+v err=%v", st, err)
	}
	enabled, err := app.SetCompactRehydrate(true)
	if err != nil || !enabled.Enabled {
		t.Fatalf("SetCompactRehydrate(true) failed: %+v err=%v", enabled, err)
	}
	disabled, err := app.SetCompactRehydrate(false)
	if err != nil || disabled.Enabled {
		t.Fatalf("SetCompactRehydrate(false) failed: %+v err=%v", disabled, err)
	}
}
