package core

import (
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"testing/fstest"
)

func samplePluginFS(mcpBody, skillBody, hooksBody string) fstest.MapFS {
	return fstest.MapFS{
		"plugins/regravity/plugin.json":               &fstest.MapFile{Data: []byte(`{"name":"regravity","version":"1.0.0"}` + "\n")},
		"plugins/regravity/hooks.json":                &fstest.MapFile{Data: []byte(hooksBody)},
		"plugins/regravity/server/mcp.mjs":            &fstest.MapFile{Data: []byte(mcpBody)},
		"plugins/regravity/skills/regravity/SKILL.md": &fstest.MapFile{Data: []byte(skillBody)},
	}
}

func TestCompanionPluginOptInAndLocalEditProtection(t *testing.T) {
	hooksV1 := "{\n  \"regravity-compact-rehydrate\": {\n    \"enabled\": true,\n    \"PreInvocation\": [{\"type\":\"command\",\"command\":\"node ./scripts/rehydrate.cjs\"}]\n  }\n}\n"
	hooksV2 := "{\n  \"regravity-compact-rehydrate\": {\n    \"enabled\": true,\n    \"PreInvocation\": [{\"type\":\"command\",\"command\":\"node ./scripts/rehydrate.cjs\",\"timeout\":10}]\n  }\n}\n"

	svc := newTestService(t)
	svc.HooksDir = t.TempDir()
	svc.PluginFS = samplePluginFS("// mcp v1\n", "# Skill v1\n", hooksV1)
	svc.PluginRoot = "plugins/regravity"

	var recycled []string
	svc.recycleFiles = func(paths []string) error {
		recycled = append(recycled, paths...)
		for _, p := range paths {
			if err := os.RemoveAll(p); err != nil {
				return err
			}
		}
		return nil
	}

	// 1. Read-only status never creates directories or files on disk.
	st0, err := svc.GetCompanionPluginStatus()
	if err != nil {
		t.Fatalf("GetCompanionPluginStatus: %v", err)
	}
	if !st0.Available || st0.Installed {
		t.Fatalf("expected available & not installed, got %+v", st0)
	}
	if _, err := os.Stat(st0.InstallDir); !os.IsNotExist(err) {
		t.Fatalf("read-only status must not create installDir, err=%v", err)
	}

	// 2. Explicit install writes files and manifest; second install refuses to clobber.
	st1, err := svc.InstallCompanionPlugin()
	if err != nil {
		t.Fatalf("InstallCompanionPlugin: %v", err)
	}
	if !st1.Installed || !st1.UpToDate || st1.HasLocalEdits || st1.UpdateAvailable {
		t.Fatalf("expected clean installed state, got %+v", st1)
	}
	if _, err := svc.InstallCompanionPlugin(); err == nil {
		t.Fatal("expected second InstallCompanionPlugin to fail instead of overwriting")
	}

	// 3. Toggling enabled=false in hooks.json is NOT treated as a local edit.
	hooksPath := filepath.Join(st1.InstallDir, "hooks.json")
	toggledHooks := strings.Replace(hooksV1, `"enabled": true`, `"enabled": false`, 1)
	if err := os.WriteFile(hooksPath, []byte(toggledHooks), 0o644); err != nil {
		t.Fatal(err)
	}
	stToggle, err := svc.GetCompanionPluginStatus()
	if err != nil {
		t.Fatalf("status after hooks toggle: %v", err)
	}
	if stToggle.HasLocalEdits || !stToggle.UpToDate {
		t.Fatalf("toggling hooks.json enabled flag must not mark local edits: %+v", stToggle)
	}

	// 4. User customizes SKILL.md while Regravity ships a newer mcp.mjs and hooks.json.
	skillPath := filepath.Join(st1.InstallDir, "skills", "regravity", "SKILL.md")
	customSkill := "# My Custom Skill Rules\n"
	if err := os.WriteFile(skillPath, []byte(customSkill), 0o644); err != nil {
		t.Fatal(err)
	}
	svc.PluginFS = samplePluginFS("// mcp v2\n", "# Skill v2\n", hooksV2)

	st2, err := svc.GetCompanionPluginStatus()
	if err != nil {
		t.Fatalf("status with local edit + bundle update: %v", err)
	}
	if !st2.HasLocalEdits || !slices.Equal(st2.ModifiedFiles, []string{"skills/regravity/SKILL.md"}) {
		t.Fatalf("expected only SKILL.md in ModifiedFiles, got %+v", st2.ModifiedFiles)
	}
	if !st2.UpdateAvailable || !slices.Equal(st2.OutdatedFiles, []string{"hooks.json", "server/mcp.mjs"}) {
		t.Fatalf("expected hooks.json and server/mcp.mjs in OutdatedFiles, got %+v", st2.OutdatedFiles)
	}

	// 5. Update unmodified (overwriteModified=false) updates mcp.mjs & hooks.json (preserving enabled=false)
	// while keeping the user's customized SKILL.md completely untouched.
	st3, err := svc.UpdateCompanionPlugin(false)
	if err != nil {
		t.Fatalf("UpdateCompanionPlugin(false): %v", err)
	}
	if !st3.HasLocalEdits || st3.UpdateAvailable || !slices.Equal(st3.ModifiedFiles, []string{"skills/regravity/SKILL.md"}) {
		t.Fatalf("expected only SKILL.md still modified after clean update, got %+v", st3)
	}
	gotSkill, _ := os.ReadFile(skillPath)
	if string(gotSkill) != customSkill {
		t.Fatalf("user SKILL.md was clobbered: %q", gotSkill)
	}
	gotMcp, _ := os.ReadFile(filepath.Join(st1.InstallDir, "server", "mcp.mjs"))
	if string(gotMcp) != "// mcp v2\n" {
		t.Fatalf("expected mcp.mjs to update to v2, got %q", gotMcp)
	}
	gotHooks, _ := os.ReadFile(hooksPath)
	if !strings.Contains(string(gotHooks), `"enabled": false`) || !strings.Contains(string(gotHooks), `"timeout": 10`) {
		t.Fatalf("expected hooks.json update to preserve enabled=false and apply new timeout, got:\n%s", gotHooks)
	}

	// 6. Explicit overwrite backs up modified file to Recycle Bin first, then updates cleanly.
	recycled = nil
	st4, err := svc.UpdateCompanionPlugin(true)
	if err != nil {
		t.Fatalf("UpdateCompanionPlugin(true): %v", err)
	}
	if !st4.UpToDate || st4.HasLocalEdits || st4.UpdateAvailable {
		t.Fatalf("expected clean up-to-date state after overwrite, got %+v", st4)
	}
	if len(recycled) != 1 || filepath.Clean(recycled[0]) != filepath.Clean(skillPath) {
		t.Fatalf("expected modified SKILL.md to be backed up to Recycle Bin first, got %v", recycled)
	}
	gotSkillAfter, _ := os.ReadFile(skillPath)
	if string(gotSkillAfter) != "# Skill v2\n" {
		t.Fatalf("expected SKILL.md v2 after overwrite, got %q", gotSkillAfter)
	}

	// 7. Remove moves plugin directory to Recycle Bin without touching sibling config.
	recycled = nil
	st5, err := svc.RemoveCompanionPlugin()
	if err != nil {
		t.Fatalf("RemoveCompanionPlugin: %v", err)
	}
	if st5.Installed {
		t.Fatalf("expected not installed after remove, got %+v", st5)
	}
	if len(recycled) != 1 || filepath.Clean(recycled[0]) != filepath.Clean(st1.InstallDir) {
		t.Fatalf("expected plugin directory to move to Recycle Bin, got %v", recycled)
	}
}

func TestCompanionPluginUnmanagedInstallConservative(t *testing.T) {
	hooksV1 := `{"regravity-compact-rehydrate":{"enabled":true}}` + "\n"
	svc := newTestService(t)
	svc.HooksDir = t.TempDir()
	svc.PluginFS = samplePluginFS("// mcp v2\n", "# Skill v2\n", hooksV1)
	svc.PluginRoot = "plugins/regravity"

	// Simulate a user who manually copied plugins/regravity without .regravity-managed.json.
	dir := filepath.Join(svc.HooksDir, "plugins", "regravity")
	if err := os.MkdirAll(filepath.Join(dir, "skills", "regravity"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "plugin.json"), []byte(`{"name":"regravity","version":"1.0.0"}`+"\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "hooks.json"), []byte(hooksV1), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "skills", "regravity", "SKILL.md"), []byte("# Handcrafted Skill\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	st, err := svc.GetCompanionPluginStatus()
	if err != nil {
		t.Fatalf("GetCompanionPluginStatus: %v", err)
	}
	if !st.Installed || !st.UnmanagedInstall || !st.HasLocalEdits {
		t.Fatalf("expected unmanaged install with local edits, got %+v", st)
	}
	if !slices.Equal(st.ModifiedFiles, []string{"skills/regravity/SKILL.md"}) {
		t.Fatalf("expected differing SKILL.md in ModifiedFiles, got %v", st.ModifiedFiles)
	}
	if !slices.Equal(st.OutdatedFiles, []string{"server/mcp.mjs"}) {
		t.Fatalf("expected missing server/mcp.mjs in OutdatedFiles, got %v", st.OutdatedFiles)
	}

	// Clean update adds missing mcp.mjs and still never overwrites handcrafted SKILL.md.
	stAfter, err := svc.UpdateCompanionPlugin(false)
	if err != nil {
		t.Fatalf("UpdateCompanionPlugin(false): %v", err)
	}
	if !stAfter.HasLocalEdits || stAfter.UpdateAvailable {
		t.Fatalf("expected handcrafted SKILL.md preserved and still flagged as local edit, got %+v", stAfter)
	}
	gotSkill, _ := os.ReadFile(filepath.Join(dir, "skills", "regravity", "SKILL.md"))
	if string(gotSkill) != "# Handcrafted Skill\n" {
		t.Fatalf("handcrafted SKILL.md was overwritten: %q", gotSkill)
	}
}

func TestCompanionPluginSameFileUpdateConflict(t *testing.T) {
	dir := t.TempDir()
	files := map[string]string{
		companionPluginJSONName: "{}",
		"guide.txt":             "local edit",
		companionManifestName:   `{"autoUpdate":true,"files":{"guide.txt":"` + recordedHashForFile("guide.txt", []byte("original")) + `"}}`,
	}
	for name, content := range files {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
	}

	for _, tc := range []struct {
		bundled          string
		edited, conflict bool
	}{
		{"original", true, false},    // local edit only
		{"new package", true, true},  // both changed the same file
		{"local edit", false, false}, // both converged on the same content
	} {
		bundle := map[string][]byte{companionPluginJSONName: []byte("{}"), "guide.txt": []byte(tc.bundled)}
		st := inspectCompanionPlugin(dir, bundle)
		if st.HasLocalEdits != tc.edited || st.UpdateConflict != tc.conflict || st.UpdateAvailable {
			t.Errorf("bundle %q: edits=%t, conflict=%t, pending clean update=%t", tc.bundled, st.HasLocalEdits, st.UpdateConflict, st.UpdateAvailable)
		}
	}
}

func TestCompanionPluginAutoSyncAndLegacyMigration(t *testing.T) {
	hooksV1 := "{\n  \"regravity-compact-rehydrate\": {\n    \"enabled\": true,\n    \"PreInvocation\": [{\"type\":\"command\",\"command\":\"node ./scripts/rehydrate.cjs\"}]\n  }\n}\n"
	hooksV2 := "{\n  \"regravity-compact-rehydrate\": {\n    \"enabled\": true,\n    \"PreInvocation\": [{\"type\":\"command\",\"command\":\"node ./scripts/rehydrate.cjs\",\"timeout\":10}]\n  }\n}\n"
	hooksV3 := "{\n  \"regravity-compact-rehydrate\": {\n    \"enabled\": true,\n    \"PreInvocation\": [{\"type\":\"command\",\"command\":\"node ./scripts/rehydrate.cjs\",\"timeout\":15}]\n  }\n}\n"

	svc := newTestService(t)
	svc.HooksDir = t.TempDir()
	svc.PluginFS = samplePluginFS("// mcp v1\n", "# Skill v1\n", hooksV1)
	svc.PluginRoot = "plugins/regravity"

	st1, err := svc.InstallCompanionPlugin()
	if err != nil {
		t.Fatalf("InstallCompanionPlugin: %v", err)
	}
	if !st1.AutoUpdate {
		t.Fatalf("expected AutoUpdate to default on for fresh install, got %+v", st1)
	}
	// Simulate a legacy pre-5.13.1 installation whose manifest persisted autoUpdate: false.
	if stOff0, err := svc.SetCompanionPluginAutoUpdate(false); err != nil || stOff0.AutoUpdate {
		t.Fatalf("SetCompanionPluginAutoUpdate(false): st=%+v err=%v", stOff0, err)
	}

	// 1. Clean managed install (no local edits): even if the legacy manifest had
	// autoUpdate=false, unmodified files sync automatically while preserving hooks enabled=false.
	hooksPath := filepath.Join(st1.InstallDir, "hooks.json")
	if err := os.WriteFile(hooksPath, []byte(strings.Replace(hooksV1, `"enabled": true`, `"enabled": false`, 1)), 0o644); err != nil {
		t.Fatal(err)
	}
	svc.PluginFS = samplePluginFS("// mcp v2\n", "# Skill v2\n", hooksV2)
	stSynced, err := svc.RefreshCompanionPluginIfAutoUpdate()
	if err != nil {
		t.Fatalf("RefreshCompanionPluginIfAutoUpdate (legacy autoUpdate=false): %v", err)
	}
	if !stSynced.AutoUpdate || !stSynced.UpToDate || stSynced.UpdateAvailable || stSynced.HasLocalEdits {
		t.Fatalf("expected legacy managed install to auto-sync cleanly to v2, got %+v", stSynced)
	}
	if got, _ := os.ReadFile(filepath.Join(st1.InstallDir, "server", "mcp.mjs")); string(got) != "// mcp v2\n" {
		t.Fatalf("expected mcp.mjs updated to v2, got %q", got)
	}
	if got, _ := os.ReadFile(hooksPath); !strings.Contains(string(got), `"enabled": false`) || !strings.Contains(string(got), `"timeout": 10`) {
		t.Fatalf("expected hooks.json updated to v2 while preserving enabled=false, got:\n%s", got)
	}

	// 2. When the user later edits SKILL.md locally and Regravity ships v3,
	// RefreshCompanionPluginIfAutoUpdate must NOT silently overwrite — it leaves
	// disk untouched and reports HasLocalEdits so the GUI can prompt for confirmation.
	skillPath := filepath.Join(st1.InstallDir, "skills", "regravity", "SKILL.md")
	customSkill := "# User Custom Skill\n"
	if err := os.WriteFile(skillPath, []byte(customSkill), 0o644); err != nil {
		t.Fatal(err)
	}
	svc.PluginFS = samplePluginFS("// mcp v3\n", "# Skill v3\n", hooksV3)
	stPrompt, err := svc.RefreshCompanionPluginIfAutoUpdate()
	if err != nil {
		t.Fatalf("RefreshCompanionPluginIfAutoUpdate (v3 with local edit): %v", err)
	}
	if !stPrompt.AutoUpdate || !stPrompt.HasLocalEdits || !stPrompt.UpdateAvailable {
		t.Fatalf("expected auto-update to pause for user confirmation when local edits exist, got %+v", stPrompt)
	}
	if got, _ := os.ReadFile(skillPath); string(got) != customSkill {
		t.Fatalf("custom SKILL.md must not be silently overwritten, got %q", got)
	}
	if got, _ := os.ReadFile(filepath.Join(st1.InstallDir, "server", "mcp.mjs")); string(got) != "// mcp v2\n" {
		t.Fatalf("mcp.mjs should remain at v2 until user confirms full overwrite, got %q", got)
	}

	// 3. Unmanaged installations (no .regravity-managed.json) are never auto-overwritten.
	if err := os.Remove(filepath.Join(st1.InstallDir, companionManifestName)); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(skillPath, []byte("# Skill v3\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	stUnmanaged, err := svc.RefreshCompanionPluginIfAutoUpdate()
	if err != nil {
		t.Fatalf("RefreshCompanionPluginIfAutoUpdate (unmanaged): %v", err)
	}
	if !stUnmanaged.UnmanagedInstall {
		t.Fatalf("expected UnmanagedInstall=true, got %+v", stUnmanaged)
	}
	if got, _ := os.ReadFile(filepath.Join(st1.InstallDir, "server", "mcp.mjs")); string(got) != "// mcp v2\n" {
		t.Fatalf("unmanaged install must not be auto-overwritten, got %q", got)
	}
}

func TestCompanionPluginUpdateRecoversPartialDirMissingPluginJSON(t *testing.T) {
	hooksV1 := `{"regravity-compact-rehydrate":{"enabled":true}}` + "\n"
	svc := newTestService(t)
	svc.HooksDir = t.TempDir()
	svc.PluginFS = samplePluginFS("// mcp v1\n", "# Skill v1\n", hooksV1)
	svc.PluginRoot = "plugins/regravity"

	// Simulate an interrupted install where SKILL.md exists but plugin.json was never written.
	dir := filepath.Join(svc.HooksDir, "plugins", "regravity")
	if err := os.MkdirAll(filepath.Join(dir, "skills", "regravity"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "skills", "regravity", "SKILL.md"), []byte("# Partial Custom Skill\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	st, err := svc.UpdateCompanionPlugin(false)
	if err != nil {
		t.Fatalf("UpdateCompanionPlugin(false) on partial dir: %v", err)
	}
	if !st.Installed || !st.HasLocalEdits {
		t.Fatalf("expected recovered install preserving modified SKILL.md, got %+v", st)
	}
	gotSkill, _ := os.ReadFile(filepath.Join(dir, "skills", "regravity", "SKILL.md"))
	if string(gotSkill) != "# Partial Custom Skill\n" {
		t.Fatalf("partial custom SKILL.md was clobbered: %q", gotSkill)
	}
}

func TestCompanionPluginRefreshRetiredFiles(t *testing.T) {
	for _, edited := range []bool{false, true} {
		svc := newTestService(t)
		svc.HooksDir, svc.PluginRoot = t.TempDir(), "plugins/regravity"
		bundle := samplePluginFS("mcp", "skill", "{}")
		const rel = "themes/old.json"
		bundle[svc.PluginRoot+"/"+rel] = &fstest.MapFile{Data: []byte("old")}
		svc.PluginFS = bundle
		st, err := svc.InstallCompanionPlugin()
		if err != nil {
			t.Fatal(err)
		}
		file := filepath.Join(st.InstallDir, rel)
		delete(bundle, svc.PluginRoot+"/"+rel)
		if edited {
			if err := os.WriteFile(file, []byte("custom"), 0600); err != nil {
				t.Fatal(err)
			}
			svc.PluginFS = samplePluginFS("new mcp", "skill", "{}")
		}
		var recycled []string
		svc.recycleFiles = func(paths []string) error {
			recycled = append(recycled, paths...)
			for _, p := range paths {
				if err := os.Remove(p); err != nil {
					return err
				}
			}
			return nil
		}
		st, err = svc.RefreshCompanionPluginIfAutoUpdate()
		if err != nil {
			t.Fatal(err)
		}
		if edited {
			if !st.UpdateConflict || !slices.Equal(st.ModifiedFiles, []string{rel}) || len(recycled) != 0 {
				t.Fatalf("missing retirement conflict: %+v, recycled %v", st, recycled)
			}
			st, err = svc.UpdateCompanionPlugin(false)
			if err != nil || !st.HasLocalEdits || len(recycled) != 0 {
				t.Fatalf("non-overwrite lost conflict: %+v, %v", st, err)
			}
			st, err = svc.UpdateCompanionPlugin(true)
		}
		if err != nil || !st.UpToDate || !slices.Equal(recycled, []string{file}) {
			t.Fatalf("retirement: %+v, %v, recycled %v", st, err, recycled)
		}
	}
}

func TestCompanionPluginPrunesRetiredManagedFiles(t *testing.T) {
	hooks := `{"regravity-compact-rehydrate":{"enabled":true}}` + "\n"
	fsV1 := samplePluginFS("// mcp v1\n", "# Skill v1\n", hooks)
	fsV1["plugins/regravity/scripts/task_notify.cjs"] = &fstest.MapFile{Data: []byte("// retired\n")}
	fsV2 := samplePluginFS("// mcp v2\n", "# Skill v2\n", hooks)

	svc := newTestService(t)
	svc.HooksDir = t.TempDir()
	svc.PluginFS = fsV1
	svc.PluginRoot = "plugins/regravity"
	var recycled []string
	svc.recycleFiles = func(paths []string) error {
		for _, p := range paths {
			recycled = append(recycled, filepath.Base(p))
			if err := os.Remove(p); err != nil {
				return err
			}
		}
		return nil
	}

	st1, err := svc.InstallCompanionPlugin()
	if err != nil {
		t.Fatalf("InstallCompanionPlugin: %v", err)
	}
	retiredPath := filepath.Join(st1.InstallDir, "scripts", "task_notify.cjs")
	if _, err := os.Stat(retiredPath); err != nil {
		t.Fatalf("expected v1 retired file installed: %v", err)
	}

	svc.PluginFS = fsV2
	st2, err := svc.UpdateCompanionPlugin(false)
	if err != nil {
		t.Fatalf("UpdateCompanionPlugin: %v", err)
	}
	if !st2.UpToDate {
		t.Fatalf("expected UpToDate after v2 update, got %+v", st2)
	}
	if _, err := os.Stat(retiredPath); !os.IsNotExist(err) {
		t.Fatalf("expected retired managed file to be removed, stat err=%v", err)
	}
	if !slices.Equal(recycled, []string{"task_notify.cjs"}) {
		t.Fatalf("expected task_notify.cjs recycled, got %v", recycled)
	}
}

func TestCompanionPluginRetiredCleanupFailurePropagatesAndRetries(t *testing.T) {
	hooks := `{"regravity-compact-rehydrate":{"enabled":true}}` + "\n"
	fsV1 := samplePluginFS("// mcp v1\n", "# Skill v1\n", hooks)
	fsV1["plugins/regravity/scripts/task_notify.cjs"] = &fstest.MapFile{Data: []byte("// retired\n")}
	fsV2 := samplePluginFS("// mcp v2\n", "# Skill v2\n", hooks)

	svc := newTestService(t)
	svc.HooksDir = t.TempDir()
	svc.PluginFS = fsV1
	svc.PluginRoot = "plugins/regravity"
	failRecycle := true
	svc.recycleFiles = func(paths []string) error {
		if failRecycle {
			return os.ErrPermission
		}
		for _, p := range paths {
			if err := os.Remove(p); err != nil {
				return err
			}
		}
		return nil
	}

	st1, err := svc.InstallCompanionPlugin()
	if err != nil {
		t.Fatalf("InstallCompanionPlugin: %v", err)
	}
	retiredPath := filepath.Join(st1.InstallDir, "scripts", "task_notify.cjs")

	svc.PluginFS = fsV2
	if _, err := svc.UpdateCompanionPlugin(false); err == nil {
		t.Fatalf("expected UpdateCompanionPlugin to return error when retired cleanup fails")
	}
	if _, err := os.Stat(retiredPath); err != nil {
		t.Fatalf("expected retired file to still exist after failed cleanup: %v", err)
	}

	// Retry after lock/permission clears: retired file must still be tracked and pruned.
	failRecycle = false
	st2, err := svc.UpdateCompanionPlugin(false)
	if err != nil {
		t.Fatalf("retry UpdateCompanionPlugin: %v", err)
	}
	if !st2.UpToDate {
		t.Fatalf("expected UpToDate after retry, got %+v", st2)
	}
	if _, err := os.Stat(retiredPath); !os.IsNotExist(err) {
		t.Fatalf("expected retired file removed on retry, stat err=%v", err)
	}
}

func TestCompanionPluginPreservesGlobalHooks(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not installed")
	}
	hooks := `{"regravity-compact-rehydrate":{"enabled":true},"regravity-safety-guard":{"enabled":true}}`
	svc := &Service{
		HooksDir:   t.TempDir(),
		PluginFS:   samplePluginFS("// mcp", "# skill", hooks),
		PluginRoot: "plugins/regravity",
	}
	global := filepath.Join(svc.HooksDir, "hooks.json")
	if err := os.WriteFile(global, []byte(`{"custom-user-hook":{"enabled":true}}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.SetRehydrateEnabled(true); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.SetHookExtras(HookExtrasConfig{GuardSensitiveFiles: true}); err != nil {
		t.Fatal(err)
	}
	before, err := os.ReadFile(global)
	if err != nil {
		t.Fatal(err)
	}
	st, err := svc.InstallCompanionPlugin()
	if err != nil {
		t.Fatal(err)
	}
	svc.PluginFS = samplePluginFS("// updated", "# skill", hooks)
	if _, err := svc.UpdateCompanionPlugin(false); err != nil {
		t.Fatal(err)
	}
	if after, err := os.ReadFile(global); err != nil || string(after) != string(before) {
		t.Fatalf("install/update changed global hooks: %s, %v", after, err)
	}
	if err := os.WriteFile(filepath.Join(st.InstallDir, "plugin.json"), []byte(`{"name":"regravity","disabled":true}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if refreshed, err := svc.RefreshRehydrateIfEnabled(); err != nil || !refreshed.Enabled {
		t.Fatalf("refresh with disabled plugin: %+v, %v", refreshed, err)
	}
	if _, err := svc.SetRehydrateEnabled(true); err != nil {
		t.Fatal(err)
	}
	if after, err := os.ReadFile(filepath.Join(st.InstallDir, "hooks.json")); err != nil || string(after) != hooks {
		t.Fatalf("enabling desktop hook changed plugin preferences: %s, %v", after, err)
	}
}

func TestPluginDefersOnlyMatchingDesktopHooks(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not installed")
	}
	home := t.TempDir()
	t.Setenv("USERPROFILE", home)
	t.Setenv("HOME", home)
	t.Setenv("LOCALAPPDATA", home)
	t.Setenv("XDG_CACHE_HOME", home)
	t.Setenv("REGRAVITY_BOOKMARKS_PATH", "")
	t.Setenv("PLUGIN_DATA", home)
	svc := &Service{HooksDir: filepath.Join(home, ".gemini", "config")}
	if _, err := svc.SetRehydrateEnabled(true); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.SetHookExtras(HookExtrasConfig{GuardSensitiveFiles: true}); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(home, "settings.json"), []byte(`{"guardDangerousCommands":true,"guardSensitiveFiles":true}`), 0o600); err != nil {
		t.Fatal(err)
	}
	scripts := filepath.Join("..", "..", "plugins", "regravity", "scripts")
	guard := func(name, key, value string) any {
		return runHookCommand(t, "node", filepath.Join(scripts, "safety_guard.cjs"), map[string]any{
			"toolCall": map[string]any{"name": name, "args": map[string]string{key: value}},
		})["decision"]
	}
	if got := guard("run_command", "CommandLine", "git reset --hard"); got != "force_ask" {
		t.Fatalf("desktop only guards files, plugin must guard commands: %v", got)
	}
	if got := guard("view_file", "AbsolutePath", "/repo/.env"); got != "allow" {
		t.Fatalf("expected desktop to handle sensitive files: %v", got)
	}
	tr := filepath.Join(home, "transcript.jsonl")
	if err := os.WriteFile(tr, []byte("{\"type\":\"USER_INPUT\",\"content\":\"review this\"}\n{\"type\":\"CHECKPOINT\"}\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	recap := func() map[string]any {
		return runHookCommand(t, "node", filepath.Join(scripts, "rehydrate.cjs"), map[string]any{"transcriptPath": tr})
	}
	if got := recap(); len(got) != 0 {
		t.Fatalf("plugin should defer recovery to desktop: %v", got)
	}
	if _, err := svc.SetRehydrateEnabled(false); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(svc.HooksDir, "hooks", safetyGuardScriptName), []byte("// old guard"), 0o600); err != nil {
		t.Fatal(err)
	}
	if got := guard("view_file", "AbsolutePath", "/repo/.env"); got != "force_ask" {
		t.Fatalf("outdated desktop script must not disable plugin protection: %v", got)
	}
	if got := recap(); got["injectSteps"] == nil {
		t.Fatalf("plugin recovery should resume after desktop disable: %v", got)
	}
}
