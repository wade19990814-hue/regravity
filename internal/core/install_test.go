package core

import (
	"bytes"
	"errors"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

func newTestService(t *testing.T) *Service {
	t.Helper()
	assets := os.DirFS("../..")
	store, err := NewLocaleStore(assets, assets, "assets/locales", "assets/patches")
	if err != nil {
		t.Fatal(err)
	}
	svc := NewService(store)
	svc.HooksDir = t.TempDir()
	svc.stopApp = func(*paths, bool, int) (bool, error) { return false, nil }
	svc.appRunning = func(*paths) (bool, error) { return false, nil }
	svc.recycleFiles = func(paths []string) error {
		for _, path := range paths {
			if err := os.Remove(path); err != nil {
				return err
			}
		}
		return nil
	}
	return svc
}

const syntheticAsar = "../../testdata/synthetic-app.asar"

func fixtureInstall(t *testing.T, archive string) *paths {
	t.Helper()
	appDir := t.TempDir()
	resources := filepath.Join(appDir, "resources")
	if err := os.Mkdir(resources, 0o755); err != nil {
		t.Fatal(err)
	}
	copyFixture(t, archive, filepath.Join(resources, "app.asar"))
	p, err := resolveAppPaths(appDir)
	if err != nil {
		t.Fatal(err)
	}
	return p
}

func copyFixture(t *testing.T, src, dest string) {
	t.Helper()
	data, err := os.ReadFile(src)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(dest, data, 0o644); err != nil {
		t.Fatal(err)
	}
}

func fileHash(t *testing.T, path string) string {
	t.Helper()
	sum, err := hashArchive(path)
	if err != nil {
		t.Fatal(err)
	}
	return sum
}

func TestApplySwitchAndRestore(t *testing.T) {
	for _, example := range []struct{ name, archive string }{
		{"synthetic", syntheticAsar},
		{"official", os.Getenv("ANTIGRAVITY_ASAR")},
	} {
		t.Run(example.name, func(t *testing.T) {
			if example.archive == "" {
				t.Skip("set ANTIGRAVITY_ASAR to a clean official archive")
			}
			p := fixtureInstall(t, example.archive)
			original, err := ReadArchive(p.AsarPath)
			if err != nil {
				t.Fatal(err)
			}
			identity := original.Identity()
			if identity == nil {
				t.Fatal("fixture has no identity")
			}
			main, err := original.ReadFile("dist/main.js")
			if err != nil {
				t.Fatal(err)
			}
			// A clean backup with the same version can still be a different build.
			stale := append(main, []byte("\n// earlier build of the same version\n")...)
			if err := WritePatched(p.AsarPath, p.CleanBackupPath, []Patch{{Path: "dist/main.js", Data: stale}}); err != nil {
				t.Fatal(err)
			}

			svc := newTestService(t)
			opts := Options{AppDir: p.AppDir, Locale: DefaultLocale}
			want := fileHash(t, p.AsarPath)
			if _, err := svc.ApplyLocale(opts); err != nil {
				t.Fatal(err)
			}
			if fileHash(t, p.CleanBackupPath) != want {
				t.Fatal("the same-version backup was not refreshed from the installed archive")
			}
			opts.Locale = "ja"
			opts.EffortSlider = new(true)
			opts.SessionMetrics = new(true)
			opts.FloatingHud = new(true)
			opts.MessagePins = new(true)
			opts.CursorStyle = new("gemini")
			if _, err := svc.ApplyLocale(opts); err != nil {
				t.Fatal(err)
			}
			status, err := svc.GetStatus(p.AppDir)
			if err != nil || status.CurrentLanguage != "ja" || status.AppVersion != identity.Version || !status.SessionMetrics || !status.EffortSlider || !status.FloatingHud || !status.MessagePins || status.CursorStyle != "gemini" {
				t.Fatalf("status after switching locale: %+v, %v", status, err)
			}
			patched, err := ReadArchive(p.AsarPath)
			if err != nil {
				t.Fatal(err)
			}
			mainJS, err := patched.ReadFile("dist/main.js")
			if err != nil || !strings.Contains(string(mainJS), "installFloatingHud") || !strings.Contains(string(mainJS), "installMessagePinsMain") {
				t.Fatalf("dist/main.js does not contain floating HUD and message pins when enabled: %v", err)
			}
			for _, rel := range []string{"dist/preload.js", "dist/ideInstall/wizardPreload.js", "dist/remote/sshPromptPreload.js"} {
				if original.lookup(rel) == nil {
					continue
				}
				preload, err := patched.ReadFile(rel)
				if err != nil || strings.Count(string(preload), "/* regravity:begin */") != 1 {
					t.Fatalf("%s does not contain exactly one engine after switching: %v", rel, err)
				}
				if strings.Contains(string(preload), effortSliderMarker) != (rel == "dist/preload.js") {
					t.Fatalf("unexpected effort slider state in %s", rel)
				}
				if strings.Contains(string(preload), sessionMetricsMarker) != (rel == "dist/preload.js") {
					t.Fatalf("unexpected session metrics state in %s", rel)
				}
				if strings.Contains(string(preload), floatingHudMarker) != (rel == "dist/preload.js") {
					t.Fatalf("unexpected floating HUD marker state in %s", rel)
				}
				if strings.Contains(string(preload), messagePinsMarker) != (rel == "dist/preload.js") {
					t.Fatalf("unexpected message pins marker state in %s", rel)
				}
				if strings.Contains(string(preload), cursorMarker+"gemini */") != (rel == "dist/preload.js") {
					t.Fatalf("unexpected cursor marker in %s", rel)
				}
				if rel == "dist/preload.js" {
					origPreload, err := original.ReadFile(rel)
					if err != nil {
						t.Fatal(err)
					}
					if strings.Contains(string(origPreload), showContextMenuLine) && !strings.Contains(string(preload), showContextMenuPatchedLine) {
						t.Fatalf("dist/preload.js does not wrap showContextMenu with translateContextMenuItems")
					}
				}
			}
			if original.lookup("dist/remote/sshPromptPreload.js") != nil {
				prompt, err := patched.ReadFile("dist/remote/sshPrompts.js")
				if err != nil || !strings.Contains(string(prompt), `<div id="message" translate="no"></div>`) {
					t.Fatalf("SSH prompt content is not protected: %v", err)
				}
			}
			first := fileHash(t, p.AsarPath)
			opts.EffortSlider = nil
			opts.SessionMetrics = nil
			opts.FloatingHud = nil
			opts.MessagePins = nil
			opts.CursorStyle = nil
			if repeated, err := svc.ApplyLocale(opts); err != nil || repeated.BackupPath != "" || fileHash(t, p.AsarPath) != first {
				t.Fatalf("re-applying the locale was not byte-stable: %v", err)
			}
			opts.Locale = EnglishLocale
			opts.EffortSlider = new(false)
			opts.SessionMetrics = new(true)
			opts.FloatingHud = new(false)
			opts.MessagePins = new(false)
			opts.CursorStyle = new("")
			if _, err := svc.ApplyLocale(opts); err != nil {
				t.Fatal(err)
			}
			status, err = svc.GetStatus(p.AppDir)
			if err != nil || status.CurrentLanguage != EnglishLocale || !status.SessionMetrics || status.EffortSlider || status.FloatingHud || status.MessagePins || status.CursorStyle != "" {
				t.Fatalf("status with metrics alone: %+v, %v", status, err)
			}
			english, err := ReadArchive(p.AsarPath)
			if err != nil {
				t.Fatal(err)
			}
			clean, err := ReadArchive(p.CleanBackupPath)
			if err != nil {
				t.Fatal(err)
			}
			for _, rel := range []string{"dist/menu.js", "dist/tray.js", "dist/updater.js", "dist/webviewPopupSecurity.js", "dist/ideInstall/wizardPreload.js", "dist/remote/sshPromptPreload.js", "dist/remote/sshPrompts.js"} {
				if clean.lookup(rel) == nil {
					continue
				}
				pristine, err := clean.ReadFile(rel)
				if err != nil {
					t.Fatal(err)
				}
				actual, err := english.ReadFile(rel)
				if err != nil || !bytes.Equal(pristine, actual) {
					t.Fatalf("metrics-only apply left a language patch in %s: %v", rel, err)
				}
			}
			if enPreload, err := english.ReadFile("dist/preload.js"); err != nil || strings.Contains(string(enPreload), showContextMenuPatchedLine) {
				t.Fatalf("metrics-only English dist/preload.js still wraps showContextMenu with translateContextMenuItems: %v", err)
			}
			opts.SessionMetrics = new(false)
			opts.EffortSlider = new(true)
			opts.FloatingHud = new(true)
			opts.MessagePins = new(true)
			if _, err := svc.ApplyLocale(opts); err != nil {
				t.Fatal(err)
			}
			status, err = svc.GetStatus(p.AppDir)
			if err != nil || status.CurrentLanguage != EnglishLocale || status.SessionMetrics || !status.EffortSlider || !status.FloatingHud || !status.MessagePins {
				t.Fatalf("status with only the slider, floating HUD, and message pins: %+v, %v", status, err)
			}
			opts.Locale = "ja"
			opts.EffortSlider = new(false)
			opts.FloatingHud = new(false)
			opts.MessagePins = new(false)
			if _, err := svc.ApplyLocale(opts); err != nil {
				t.Fatal(err)
			}
			status, err = svc.GetStatus(p.AppDir)
			if err != nil || status.SessionMetrics || status.EffortSlider || status.FloatingHud || status.MessagePins || status.CurrentLanguage != "ja" {
				t.Fatalf("status after disabling features: %+v, %v", status, err)
			}
			jaOnly, err := ReadArchive(p.AsarPath)
			if err != nil {
				t.Fatal(err)
			}
			if jaMain, err := jaOnly.ReadFile("dist/main.js"); err != nil || strings.Contains(string(jaMain), "installFloatingHud") || strings.Contains(string(jaMain), "installMessagePinsMain") {
				t.Fatalf("dist/main.js still contains floating HUD or message pins after disabling: %v", err)
			}
			if result, err := svc.RestoreOfficial(opts); err != nil || result.AlreadyEnglish || fileHash(t, p.AsarPath) != want {
				t.Fatalf("restoring Antigravity %s did not reproduce the official bytes: %v", identity.Version, err)
			}
			t.Logf("Antigravity %s restored byte-exactly", identity.Version)
		})
	}
}

func TestRestoreRecoversPristineBackup(t *testing.T) {
	p := fixtureInstall(t, syntheticAsar)
	want := fileHash(t, p.AsarPath)
	svc := newTestService(t)
	opts := Options{AppDir: p.AppDir}
	result, err := svc.ApplyLocale(opts)
	if err != nil {
		t.Fatal(err)
	}
	copyFixture(t, p.AsarPath, p.CleanBackupPath)
	writeOtherRelease(t, filepath.Join(p.ResourcesDir, "app.asar.bak-99991231-235959"))

	hidden := filepath.Join(p.ResourcesDir, "saved-original.asar")
	if err := os.Rename(result.BackupPath, hidden); err != nil {
		t.Fatal(err)
	}
	localized := fileHash(t, p.AsarPath)
	if _, err := svc.RestoreOfficial(opts); err == nil || fileHash(t, p.AsarPath) != localized {
		t.Fatal("restore used a patched backup or a different release")
	}
	if err := os.Rename(hidden, result.BackupPath); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.RestoreOfficial(opts); err != nil || fileHash(t, p.AsarPath) != want {
		t.Fatalf("restore failed to recover the original timestamped backup: %v", err)
	}
}

func writeOtherRelease(t *testing.T, dst string) {
	t.Helper()
	pkg := []byte(`{"name":"antigravity","version":"9.9.8"}`)
	if err := WritePatched(syntheticAsar, dst, []Patch{{Path: "package.json", Data: pkg}}); err != nil {
		t.Fatal(err)
	}
}

func TestOverlappingOperationsLeaveBackupIntact(t *testing.T) {
	p := fixtureInstall(t, syntheticAsar)
	want := fileHash(t, p.AsarPath)
	first, second := newTestService(t), newTestService(t)
	opts := Options{AppDir: p.AppDir}
	overlapped := false
	first.Progress = func(stage, _ string) {
		if stage != "正在写回 app.asar" {
			return
		}
		overlapped = true
		if _, err := second.ApplyLocale(Options{AppDir: p.AppDir, Locale: "ja"}); !errors.Is(err, errInstallBusy) {
			t.Fatalf("overlapping apply: %v", err)
		}
		if _, err := second.RestoreOfficial(opts); !errors.Is(err, errInstallBusy) {
			t.Fatalf("overlapping restore: %v", err)
		}
	}
	if _, err := first.ApplyLocale(opts); err != nil || !overlapped {
		t.Fatalf("could not exercise overlapping operations: %v", err)
	}
	if fileHash(t, p.CleanBackupPath) != want {
		t.Fatal("a rejected operation changed the clean backup")
	}
	if _, err := os.Stat(p.StatePath); err != nil {
		t.Fatal(err)
	}
	if _, err := second.RestoreOfficial(opts); err != nil || fileHash(t, p.AsarPath) != want {
		t.Fatalf("restore after the lock was released: %v", err)
	}
}

func TestOperationsPreserveConcurrentArchiveUpdate(t *testing.T) {
	for _, action := range []string{"apply", "restore"} {
		t.Run(action, func(t *testing.T) {
			p := fixtureInstall(t, syntheticAsar)
			svc := newTestService(t)
			opts := Options{AppDir: p.AppDir}
			if action == "restore" {
				if _, err := svc.ApplyLocale(opts); err != nil {
					t.Fatal(err)
				}
			}
			updated := filepath.Join(t.TempDir(), "updated.asar")
			writeOtherRelease(t, updated)
			svc.Progress = func(stage, _ string) {
				if stage == "正在写回 app.asar" {
					copyFixture(t, updated, p.AsarPath)
				}
			}
			var err error
			if action == "apply" {
				_, err = svc.ApplyLocale(opts)
			} else {
				_, err = svc.RestoreOfficial(opts)
			}
			if err == nil || fileHash(t, p.AsarPath) != fileHash(t, updated) {
				t.Fatalf("external archive replacement was not preserved: %v", err)
			}
		})
	}
}

func TestApplyDiscardsBackupOfConcurrentArchiveUpdate(t *testing.T) {
	p := fixtureInstall(t, syntheticAsar)
	svc := newTestService(t)
	updated := filepath.Join(t.TempDir(), "updated.asar")
	writeOtherRelease(t, updated)
	svc.Progress = func(stage, _ string) {
		if stage == "正在校验补丁内容" {
			copyFixture(t, updated, p.AsarPath)
		}
	}

	_, err := svc.ApplyLocale(Options{AppDir: p.AppDir})
	if !errors.Is(err, errArchiveChanged) || fileHash(t, p.AsarPath) != fileHash(t, updated) {
		t.Fatalf("apply did not preserve the updated archive: %v", err)
	}
	if backups, err := filepath.Glob(filepath.Join(p.ResourcesDir, "app.asar.bak-*")); err != nil || len(backups) != 0 {
		t.Fatalf("unexpected backups of the concurrent update: %v, %v", backups, err)
	}
}

func TestApplyRejectsModifiedStagingAndRollsBack(t *testing.T) {
	p := fixtureInstall(t, syntheticAsar)
	liveHash := fileHash(t, p.AsarPath)
	writeOtherRelease(t, p.CleanBackupPath)
	previousBackup := fileHash(t, p.CleanBackupPath)
	svc := newTestService(t)
	stagingPattern := filepath.Join(p.ResourcesDir, ".regravity-stage-*.asar")
	svc.Progress = func(stage, _ string) {
		if stage != "正在写回 app.asar" {
			return
		}
		files, err := filepath.Glob(stagingPattern)
		if err != nil || len(files) != 1 {
			t.Fatalf("expected one verified staged archive, got %v: %v", files, err)
		}
		if err := os.WriteFile(files[0], []byte("changed after verification"), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	_, err := svc.ApplyLocale(Options{AppDir: p.AppDir})
	var opErr *OpError
	if !errors.As(err, &opErr) || opErr.Op != "installing the patched archive" {
		t.Fatalf("staged archive change was not rejected at commit: %v", err)
	}
	if fileHash(t, p.AsarPath) != liveHash || fileHash(t, p.CleanBackupPath) != previousBackup {
		t.Fatal("the installed archive or previous clean backup changed after rollback")
	}
	if files, err := filepath.Glob(stagingPattern); err != nil || len(files) != 0 {
		t.Fatalf("staged files after rollback: %v, %v", files, err)
	}
}

func TestStatusRejectsInvalidArchive(t *testing.T) {
	svc := newTestService(t)
	t.Run("truncated archive", func(t *testing.T) {
		p := fixtureInstall(t, syntheticAsar)
		if err := os.Truncate(p.AsarPath, 10); err != nil {
			t.Fatal(err)
		}
		if status, err := svc.GetStatus(p.AppDir); err == nil {
			t.Fatalf("reported status for a truncated archive: %+v", status)
		}
	})
	t.Run("unrelated application", func(t *testing.T) {
		p := fixtureInstall(t, syntheticAsar)
		pkg := []byte(`{"name":"other-app","version":"1.0.0"}`)
		if err := WritePatched(syntheticAsar, p.AsarPath, []Patch{{Path: "package.json", Data: pkg}}); err != nil {
			t.Fatal(err)
		}
		if status, err := svc.GetStatus(p.AppDir); err == nil {
			t.Fatalf("reported status for another application: %+v", status)
		}
	})
}

func TestLegacyInstallationLock(t *testing.T) {
	p := fixtureInstall(t, syntheticAsar)
	file, err := os.OpenFile(filepath.Join(p.ResourcesDir, ".antigravity-i18n.lock"), os.O_CREATE|os.O_RDWR, 0600)
	if err != nil {
		t.Fatal(err)
	}
	defer file.Close()
	unlock, err := tryLockFile(file)
	if err != nil {
		t.Fatal(err)
	}
	defer unlock()
	svc := newTestService(t)
	opts := Options{AppDir: p.AppDir}
	if _, err := svc.ApplyLocale(opts); !errors.Is(err, errInstallBusy) {
		t.Fatalf("apply during old operation: %v", err)
	}
	if _, err := svc.RestoreOfficial(opts); !errors.Is(err, errInstallBusy) {
		t.Fatalf("restore during old operation: %v", err)
	}
}

func TestPruneSafetyBackups(t *testing.T) {
	p := fixtureInstall(t, syntheticAsar)
	svc := newTestService(t)
	var recycled []string
	svc.recycleFiles = func(paths []string) error {
		recycled = append(recycled, paths...)
		for _, path := range paths {
			if err := os.Remove(path); err != nil {
				return err
			}
		}
		return nil
	}

	// Pre-populate two older timestamped backups (including a restore snapshot)
	// so stamp ordering across both naming schemes is exercised alongside same-second
	// backups created below.
	oldApply := filepath.Join(p.ResourcesDir, "app.asar.bak-20260101-010101")
	oldRestore := filepath.Join(p.ResourcesDir, "app.asar.bak-before-restore-20260102-020202")
	manual := filepath.Join(p.ResourcesDir, "app.asar.bak-manual")
	manualStamp := filepath.Join(p.ResourcesDir, "app.asar.bak-20260101-010101-manual")
	for _, old := range []string{oldApply, oldRestore, manual, manualStamp} {
		if err := os.WriteFile(old, []byte("old"), 0o600); err != nil {
			t.Fatal(err)
		}
	}

	first, err := svc.ApplyLocale(Options{AppDir: p.AppDir, Locale: "zh-CN"})
	if err != nil {
		t.Fatal(err)
	}
	if len(recycled) != 0 {
		t.Fatalf("pruned before exceeding threshold: %v", recycled)
	}

	second, err := svc.ApplyLocale(Options{AppDir: p.AppDir, Locale: "ja"})
	if err != nil {
		t.Fatal(err)
	}
	restored, err := svc.RestoreOfficial(Options{AppDir: p.AppDir})
	if err != nil {
		t.Fatal(err)
	}

	if !slices.Contains(recycled, oldApply) || !slices.Contains(recycled, oldRestore) {
		t.Fatalf("expected older backups to be recycled, got %v", recycled)
	}
	remaining, err := filepath.Glob(filepath.Join(p.ResourcesDir, "app.asar.bak-*"))
	if err != nil || len(remaining) != keepSafetyBackups+2 {
		t.Fatalf("expected %d managed backups plus two manual copies, got %v (err=%v)", keepSafetyBackups, remaining, err)
	}
	for _, want := range []string{first.BackupPath, second.BackupPath, restored.BackupPath, p.CleanBackupPath, manual, manualStamp} {
		if !fileExists(want) {
			t.Fatalf("expected %s to remain on disk", want)
		}
	}

	// A Recycle Bin failure must surface as a warning note without failing apply.
	svc.recycleFiles = func([]string) error { return errors.New("recycle bin unavailable") }
	if _, err := svc.ApplyLocale(Options{AppDir: p.AppDir, Locale: "zh-CN"}); err != nil {
		t.Fatalf("apply failed when pruning could not recycle: %v", err)
	}
	notes := strings.Join(svc.Notes(), "\n")
	if !strings.Contains(notes, "Could not move") {
		t.Fatalf("expected warning note on recycle failure, got %q", notes)
	}
}

func TestCursorSelection(t *testing.T) {
	if installedCursor([]byte(orbitCursorMarker)) != "orbit" {
		t.Fatal("legacy Orbit marker not recognized")
	}
	store := newTestService(t).store
	for _, id := range strings.Fields("arc leaf dusk sail flare pearl wisp prism gemini orbit") {
		patch := patchFragments{preload: "/* regravity:begin */\n/* regravity:end */"}
		if err := store.addCursor(&patch, id); err != nil || installedCursor([]byte(patch.preload)) != id {
			t.Fatalf("round-trip cursor %q: %v", id, err)
		}
	}
	if err := store.addCursor(&patchFragments{}, "unknown"); err == nil {
		t.Fatal("unknown cursor accepted")
	}
}

func TestStatusDetectsUpdateAndFeatureReset(t *testing.T) {
	p := fixtureInstall(t, syntheticAsar)
	svc := newTestService(t)

	// 1. Stock English with optional features enabled: overwriting app.asar with an
	// unpatched archive must still flag StateIsStale and preserve PreviousSetup.
	if _, err := svc.ApplyLocale(Options{
		AppDir:         p.AppDir,
		Locale:         EnglishLocale,
		SessionMetrics: new(true),
		FloatingHud:    new(true),
		CursorStyle:    new("prism"),
	}); err != nil {
		t.Fatal(err)
	}
	st, err := svc.GetStatus(p.AppDir)
	if err != nil {
		t.Fatal(err)
	}
	if st.StateIsStale {
		t.Fatalf("expected fresh state immediately after apply, got %+v", st)
	}
	if st.PreviousSetup == nil || !st.PreviousSetup.HasFeatures || !st.PreviousSetup.SessionMetrics || !st.PreviousSetup.FloatingHud || st.PreviousSetup.EffortSlider {
		t.Fatalf("unexpected PreviousSetup after English feature apply: %+v", st.PreviousSetup)
	}

	// Simulate an Antigravity update replacing app.asar with a clean newer build.
	newerPkg := []byte(`{"name":"antigravity","version":"10.0.0"}`)
	if err := WritePatched(p.CleanBackupPath, p.AsarPath, []Patch{{Path: "package.json", Data: newerPkg}}); err != nil {
		t.Fatal(err)
	}
	afterUpdate, err := svc.GetStatus(p.AppDir)
	if err != nil {
		t.Fatal(err)
	}
	if !afterUpdate.StateIsStale {
		t.Fatalf("expected StateIsStale=true after update wiped English features: %+v", afterUpdate)
	}
	if afterUpdate.AppVersion != "10.0.0" || afterUpdate.CleanBackupStatus != cleanBackupVersionDiff {
		t.Fatalf("unexpected version/backup status after update: %+v", afterUpdate)
	}
	if afterUpdate.PreviousSetup == nil || afterUpdate.PreviousSetup.AppVersion == "" || afterUpdate.PreviousSetup.AppVersion == "10.0.0" || !afterUpdate.PreviousSetup.SessionMetrics || !afterUpdate.PreviousSetup.FloatingHud || afterUpdate.PreviousSetup.CursorStyle != "prism" {
		t.Fatalf("expected PreviousSetup to record pre-update setup, got %+v", afterUpdate.PreviousSetup)
	}

	// 2. Legacy state files without features/appVersion remain compatible.
	legacyState := `{"language":"en","patchedAt":"2026-10-01T00:00:00Z","toolVersion":"4.0.0"}` + "\n"
	if err := os.WriteFile(p.StatePath, []byte(legacyState), 0o644); err != nil {
		t.Fatal(err)
	}
	legacySt, err := svc.GetStatus(p.AppDir)
	if err != nil {
		t.Fatal(err)
	}
	if legacySt.StateIsStale {
		t.Fatalf("legacy state matching current language should not report stale: %+v", legacySt)
	}
	if legacySt.PreviousSetup == nil || legacySt.PreviousSetup.HasFeatures || legacySt.PreviousSetup.Language != EnglishLocale {
		t.Fatalf("unexpected legacy PreviousSetup: %+v", legacySt.PreviousSetup)
	}
}

func TestUserStateMirrorSurvivesWipedResourcesState(t *testing.T) {
	mirrorDir := t.TempDir()
	prevMirror := userStateMirrorRoot
	userStateMirrorRoot = func() string { return mirrorDir }
	t.Cleanup(func() { userStateMirrorRoot = prevMirror })

	p := fixtureInstall(t, syntheticAsar)
	svc := newTestService(t)

	if _, err := svc.ApplyLocale(Options{
		AppDir:         p.AppDir,
		Locale:         "zh-CN",
		SessionMetrics: new(true),
		EffortSlider:   new(true),
		FloatingHud:    new(false),
	}); err != nil {
		t.Fatal(err)
	}

	// Simulate an Antigravity installer update replacing app.asar AND deleting resources/regravity-state.json.
	newerPkg := []byte(`{"name":"antigravity","version":"11.0.0"}`)
	if err := WritePatched(p.CleanBackupPath, p.AsarPath, []Patch{{Path: "package.json", Data: newerPkg}}); err != nil {
		t.Fatal(err)
	}
	if err := os.Remove(p.StatePath); err != nil {
		t.Fatal(err)
	}

	afterWipe, err := svc.GetStatus(p.AppDir)
	if err != nil {
		t.Fatal(err)
	}
	if !afterWipe.StateIsStale {
		t.Fatalf("expected StateIsStale=true from user mirror after resources state wipe: %+v", afterWipe)
	}
	if afterWipe.PreviousSetup == nil || afterWipe.PreviousSetup.Language != "zh-CN" ||
		!afterWipe.PreviousSetup.HasFeatures || !afterWipe.PreviousSetup.SessionMetrics ||
		!afterWipe.PreviousSetup.EffortSlider || afterWipe.PreviousSetup.FloatingHud {
		t.Fatalf("expected user mirror to restore PreviousSetup after wipe, got %+v", afterWipe.PreviousSetup)
	}

	// Explicit restore to official English updates both markers so recovery banner does not re-trigger.
	if _, err := svc.RestoreOfficial(Options{AppDir: p.AppDir}); err != nil {
		t.Fatal(err)
	}
	_ = os.Remove(p.StatePath)
	afterRestore, err := svc.GetStatus(p.AppDir)
	if err != nil {
		t.Fatal(err)
	}
	if afterRestore.StateIsStale {
		t.Fatalf("expected fresh English state after explicit restore, got %+v", afterRestore)
	}
}

func TestPruneModelRuntimeDynamicOnDisableAndRestore(t *testing.T) {
	modelsDir := t.TempDir()
	prevModels := userModelsRoot
	userModelsRoot = func() string { return modelsDir }
	t.Cleanup(func() { userModelsRoot = prevModels })

	p := fixtureInstall(t, syntheticAsar)
	svc := newTestService(t)

	key := installCacheKey(p.AppDir)
	instModelDir := filepath.Join(modelsDir, key)
	runtimeDir := filepath.Join(instModelDir, "runtime-dynamic", "executor", "desktop")
	credsFile := filepath.Join(instModelDir, "chatgpt-accounts.json")

	seedRuntime := func() {
		if err := os.MkdirAll(runtimeDir, 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(runtimeDir, "language_server.exe"), []byte("patched"), 0o600); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(credsFile, []byte(`{"active":"acct-1"}`), 0o600); err != nil {
			t.Fatal(err)
		}
	}

	// Applying with AccountModels disabled prunes runtime-dynamic while keeping user credentials intact.
	seedRuntime()
	if _, err := svc.ApplyLocale(Options{AppDir: p.AppDir, Locale: "zh-CN", AccountModels: new(false)}); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(instModelDir, "runtime-dynamic")); !os.IsNotExist(err) {
		t.Fatalf("expected runtime-dynamic to be removed when AccountModels is disabled, stat err=%v", err)
	}
	if _, err := os.Stat(credsFile); err != nil {
		t.Fatalf("expected user credentials to remain intact, stat err=%v", err)
	}

	// Restoring official English also prunes runtime-dynamic while preserving user credentials.
	seedRuntime()
	if _, err := svc.RestoreOfficial(Options{AppDir: p.AppDir}); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(instModelDir, "runtime-dynamic")); !os.IsNotExist(err) {
		t.Fatalf("expected runtime-dynamic to be removed on restore, stat err=%v", err)
	}
	if _, err := os.Stat(credsFile); err != nil {
		t.Fatalf("expected user credentials to remain intact after restore, stat err=%v", err)
	}
}
