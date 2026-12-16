package app

import (
	"testing"
	"testing/fstest"

	"regravity/internal/core"
)

func TestParseArgsPlugin(t *testing.T) {
	parsed, err := parseArgs([]string{"plugin", "--install"})
	if err != nil {
		t.Fatalf("parseArgs plugin --install: %v", err)
	}
	if parsed.cmd != "plugin" || parsed.pluginAction != "install" {
		t.Fatalf("unexpected parsed args: %+v", parsed)
	}
	if _, err := parseArgs([]string{"plugin", "--install", "--remove"}); err == nil {
		t.Fatal("expected error combining --install and --remove")
	}
	if _, err := parseArgs([]string{"status", "--install"}); err == nil {
		t.Fatal("expected error using --install outside plugin command")
	}
}

func TestCLIPluginLifecycle(t *testing.T) {
	svc := core.NewService(nil)
	svc.HooksDir = t.TempDir()
	svc.PluginFS = fstest.MapFS{
		"plugins/regravity/plugin.json":               &fstest.MapFile{Data: []byte(`{"name":"regravity","version":"1.0.0"}` + "\n")},
		"plugins/regravity/skills/regravity/SKILL.md": &fstest.MapFile{Data: []byte("# Skill\n")},
	}
	svc.PluginRoot = "plugins/regravity"

	if code := RunCLI(svc, []string{"plugin"}); code != 0 {
		t.Fatalf("plugin status returned %d", code)
	}
	if code := RunCLI(svc, []string{"plugin", "--install"}); code != 0 {
		t.Fatalf("plugin --install returned %d", code)
	}
	if code := RunCLI(svc, []string{"plugin", "--update"}); code != 0 {
		t.Fatalf("plugin --update returned %d", code)
	}
	if code := RunCLI(svc, []string{"plugin", "--remove"}); code != 0 {
		t.Fatalf("plugin --remove returned %d", code)
	}
}
