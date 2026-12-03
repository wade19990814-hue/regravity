package core

import (
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

func TestAccountModelsRoundTrip(t *testing.T) {
	src, ls := os.Getenv("ANTIGRAVITY_ASAR"), os.Getenv("ANTIGRAVITY_TEST_SERVER")
	if src == "" || ls == "" {
		t.Skip("requires matching Antigravity installation fixtures")
	}
	origHash := fileHash(t, src)
	p := fixtureInstall(t, src)
	b := filepath.Join(p.ResourcesDir, "bin")
	if err := os.Mkdir(b, 0755); err != nil {
		t.Fatal(err)
	}
	copyFixture(t, ls, filepath.Join(b, "language_server.exe"))
	svc := newTestService(t)
	// Enabling providers from their settings page preserves the original
	// English UI and leaves metrics and the slider off on a fresh install.
	providersOnly := Options{AppDir: p.AppDir, PreserveLanguage: true, AccountModels: new(true)}
	if _, err := svc.ApplyLocale(providersOnly); err != nil {
		t.Fatal(err)
	}
	status, err := svc.GetStatus(p.AppDir)
	if err != nil || status.CurrentLanguage != EnglishLocale || !status.AccountModels || !status.AccountModelsSupported || status.SessionMetrics || status.EffortSlider || status.FloatingHud {
		t.Fatalf("incorrect providers-only status: %+v, %v", status, err)
	}
	providersOnly.AccountModels = new(false)
	if _, err := svc.ApplyLocale(providersOnly); err != nil {
		t.Fatal(err)
	}
	if fileHash(t, p.AsarPath) != origHash {
		t.Fatal("disabling the only feature did not restore the original archive")
	}
	opts := Options{AppDir: p.AppDir, Locale: DefaultLocale, SessionMetrics: new(true), EffortSlider: new(true), FloatingHud: new(true), AccountModels: new(true)}
	for i := 0; i < 3; i++ {
		if i == 1 {
			// Only the timestamped pristine archive survives this reapply.
			if err := os.Remove(p.CleanBackupPath); err != nil {
				t.Fatal(err)
			}
			opts.Locale = "en"
			opts.AccountModels = nil
		}
		if i == 2 {
			opts.AccountModels = new(false)
		}
		if _, err := svc.ApplyLocale(opts); err != nil {
			t.Fatal(err)
		}
		st, err := svc.GetStatus(p.AppDir)
		if err != nil {
			t.Fatal(err)
		}
		if st.AccountModels != (i != 2) || !st.AccountModelsSupported || !st.SessionMetrics || !st.EffortSlider || !st.FloatingHud || st.CurrentLanguage != opts.Locale {
			t.Fatalf("incorrect settings: %+v", st)
		}
		arc, err := ReadArchive(p.AsarPath)
		if err != nil {
			t.Fatal(err)
		}
		for _, rel := range []string{"dist/lsDefaults.js", "dist/languageServer.js"} {
			content, err := arc.ReadFile(rel)
			if err != nil {
				t.Fatal(err)
			}
			if strings.Contains(string(content), "regravityModels") != (i != 2) {
				t.Fatalf("stale or missing module in %s", rel)
			}
			if rel == "dist/lsDefaults.js" && i != 2 && !strings.Contains(string(content), "setAppLocale("+strconv.Quote(opts.Locale)+")") {
				t.Fatalf("provider runtime did not receive the applied locale %q", opts.Locale)
			}
			if rel == "dist/languageServer.js" && strings.Contains(string(content), "'--gemini_dir'") {
				t.Fatal("switching Google accounts must use the native workspace")
			}
		}
		if utils, err := arc.ReadFile("dist/utils.js"); err == nil && strings.Contains(string(utils), "regravityModels") {
			t.Fatal("dist/utils.js should remain unmodified while Google account switching is disabled")
		}
		paths, err := arc.ReadFile("dist/paths.js")
		if err != nil || strings.Contains(string(paths), "regravityModels") {
			t.Fatal("Electron must resolve the original workspace independently of the account")
		}
	}
	if _, err := svc.RestoreOfficial(Options{AppDir: p.AppDir}); err != nil {
		t.Fatal(err)
	}
	if fileHash(t, p.AsarPath) != origHash || fileHash(t, p.CleanBackupPath) != origHash {
		t.Fatal("official archive mismatch")
	}
}
