package app

import (
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"regravity/internal/core"
)

func TestCLIApplyStockEnglishDoesNotReportFailedRestart(t *testing.T) {
	assets := os.DirFS("../..")
	store, err := core.NewLocaleStore(assets, assets, "assets/locales", "assets/patches")
	if err != nil {
		t.Fatal(err)
	}
	svc := core.NewService(store)
	svc.HooksDir = t.TempDir()
	appDir := t.TempDir()
	res := filepath.Join(appDir, "resources")
	if err := os.Mkdir(res, 0700); err != nil {
		t.Fatal(err)
	}
	archive, err := os.ReadFile("../../testdata/synthetic-app.asar")
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(res, "app.asar"), archive, 0600); err != nil {
		t.Fatal(err)
	}

	r, w, err := os.Pipe()
	if err != nil {
		t.Fatal(err)
	}
	defer r.Close()
	old := os.Stdout
	t.Cleanup(func() { os.Stdout = old; _ = w.Close() })
	os.Stdout = w
	code := RunCLI(svc, []string{"apply", "--app-dir", appDir, "--locale", "en", "--yes"})
	os.Stdout = old
	_ = w.Close()
	output, err := io.ReadAll(r)
	if err != nil {
		t.Fatal(err)
	}
	if code != 0 || !strings.Contains(string(output), "already using the official English archive") ||
		strings.Contains(string(output), "Could not relaunch Antigravity") {
		t.Fatalf("code=%d, output=%s", code, output)
	}
}
