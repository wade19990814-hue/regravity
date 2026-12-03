package core

import (
	"bytes"
	"context"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestRehydrateHookLifecycleAndPreservation(t *testing.T) {
	svc := newTestService(t)
	hooksConfigDir := t.TempDir()
	svc.HooksDir = hooksConfigDir
	hooksPath := filepath.Join(hooksConfigDir, "hooks.json")

	// Seed an unrelated user hook that must remain untouched across enable/disable.
	seed := `{
  "custom-lint-hook": {
    "PostToolUse": [
      {
        "matcher": "write_file",
        "hooks": [
          { "type": "command", "command": "echo lint" }
        ]
      }
    ]
  }
}
`
	if err := os.WriteFile(hooksPath, []byte(seed), 0o600); err != nil {
		t.Fatal(err)
	}

	initial, err := svc.GetRehydrateStatus()
	if err != nil {
		t.Fatalf("GetRehydrateStatus: %v", err)
	}
	if initial.Enabled {
		t.Fatalf("expected hook disabled initially")
	}

	enabled, err := svc.SetRehydrateEnabled(true)
	if err != nil {
		t.Fatalf("SetRehydrateEnabled(true): %v", err)
	}
	if !enabled.Enabled || enabled.Runtime == "" || enabled.ScriptPath == "" {
		t.Fatalf("unexpected enabled status: %+v", enabled)
	}
	if _, err := os.Stat(enabled.ScriptPath); err != nil {
		t.Fatalf("expected hook script to exist: %v", err)
	}

	// Verify both the managed hook and the third-party hook coexist in hooks.json.
	raw, err := os.ReadFile(hooksPath)
	if err != nil {
		t.Fatal(err)
	}
	var parsed map[string]json.RawMessage
	if err := json.Unmarshal(raw, &parsed); err != nil {
		t.Fatalf("invalid hooks.json after enable: %v", err)
	}
	if _, ok := parsed["custom-lint-hook"]; !ok {
		t.Fatal("third-party hook was lost on enable")
	}
	var managed struct {
		PreInvocation []struct {
			Type    string
			Command string
			Hooks   []json.RawMessage
		}
	}
	if err := json.Unmarshal(parsed[RehydrateHookName], &managed); err != nil {
		t.Fatal(err)
	}
	if handlers := managed.PreInvocation; len(handlers) != 1 || len(handlers[0].Hooks) != 0 ||
		handlers[0].Type != "command" || !strings.Contains(handlers[0].Command, filepath.Base(enabled.ScriptPath)) {
		t.Fatalf("managed hook must use the flat PreInvocation handler format: %s", parsed[RehydrateHookName])
	}

	// Disable and verify only the managed hook + script are removed.
	disabled, err := svc.SetRehydrateEnabled(false)
	if err != nil {
		t.Fatalf("SetRehydrateEnabled(false): %v", err)
	}
	if disabled.Enabled {
		t.Fatal("expected hook disabled after toggle off")
	}
	if _, err := os.Stat(enabled.ScriptPath); !os.IsNotExist(err) {
		t.Fatalf("expected managed script to be removed, err=%v", err)
	}
	rawAfter, err := os.ReadFile(hooksPath)
	if err != nil {
		t.Fatal(err)
	}
	var parsedAfter map[string]json.RawMessage
	if err := json.Unmarshal(rawAfter, &parsedAfter); err != nil {
		t.Fatalf("invalid hooks.json after disable: %v", err)
	}
	if _, ok := parsedAfter["custom-lint-hook"]; !ok {
		t.Fatal("third-party hook was lost on disable")
	}
	if _, ok := parsedAfter[RehydrateHookName]; ok {
		t.Fatal("regravity hook was not removed from hooks.json")
	}
}

func TestRehydrateHookUpgradesLegacyGroupedPreInvocation(t *testing.T) {
	svc := newTestService(t)
	hooksConfigDir := t.TempDir()
	svc.HooksDir = hooksConfigDir
	hooksPath := filepath.Join(hooksConfigDir, "hooks.json")

	legacy := `{
  "regravity-compact-rehydrate": {
    "enabled": true,
    "PreInvocation": [
      {
        "hooks": [
          { "type": "command", "command": "node hooks/regravity_compact_rehydrate.cjs", "timeout": 10 }
        ]
      }
    ]
  }
}
`
	if err := os.WriteFile(hooksPath, []byte(legacy), 0o600); err != nil {
		t.Fatal(err)
	}
	scriptDir := filepath.Join(hooksConfigDir, "hooks")
	if err := os.MkdirAll(scriptDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(scriptDir, "regravity_compact_rehydrate.cjs"), rehydrateNodeScript, 0o700); err != nil {
		t.Fatal(err)
	}

	st, err := svc.GetRehydrateStatus()
	if err != nil {
		t.Fatalf("GetRehydrateStatus: %v", err)
	}
	if st.Enabled {
		t.Fatalf("expected legacy grouped PreInvocation entry to report disabled so user can re-enable cleanly")
	}

	repaired, err := svc.SetRehydrateEnabled(true)
	if err != nil {
		t.Fatalf("SetRehydrateEnabled(true): %v", err)
	}
	if !repaired.Enabled {
		t.Fatalf("expected repaired status enabled, got %+v", repaired)
	}
	stAfter, err := svc.GetRehydrateStatus()
	if err != nil || !stAfter.Enabled {
		t.Fatalf("expected enabled after rewrite, got %+v err=%v", stAfter, err)
	}
}

func TestRehydrateHookRefusesCorruptConfig(t *testing.T) {
	svc := newTestService(t)
	hooksConfigDir := t.TempDir()
	svc.HooksDir = hooksConfigDir
	hooksPath := filepath.Join(hooksConfigDir, "hooks.json")
	if err := os.WriteFile(hooksPath, []byte("{corrupt json"), 0o600); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.SetRehydrateEnabled(true); err == nil {
		t.Fatal("expected error for corrupt hooks.json")
	}
	after, _ := os.ReadFile(hooksPath)
	if string(after) != "{corrupt json" {
		t.Fatalf("corrupt hooks.json should remain untouched, got %q", string(after))
	}
}

func runHookCommand(t *testing.T, runtimeName, scriptPath string, stdinPayload map[string]any) map[string]any {
	t.Helper()
	var bin string
	var args []string
	switch runtimeName {
	case "node":
		var err error
		bin, err = exec.LookPath("node")
		if err != nil {
			t.Skip("node not installed")
		}
		args = []string{scriptPath}
	case "python":
		for _, cand := range []string{"python3", "python"} {
			if probeExecutable(cand, "--version") {
				if found, err := exec.LookPath(cand); err == nil {
					bin = found
					args = []string{scriptPath}
					break
				}
			}
		}
		if bin == "" {
			t.Skip("python not installed")
		}
	case "powershell":
		for _, candidate := range []string{"pwsh", "powershell.exe"} {
			if found, err := exec.LookPath(candidate); err == nil {
				bin = found
				break
			}
		}
		if bin == "" {
			t.Skip("PowerShell not installed")
		}
		args = []string{"-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", scriptPath}
	default:
		t.Fatalf("unsupported test runtime %s", runtimeName)
	}
	input, err := json.Marshal(stdinPayload)
	if err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, bin, args...)
	hideWindow(cmd)
	cmd.Stdin = bytes.NewReader(input)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("hook (%s) failed: %v\n%s", runtimeName, err, out)
	}
	var decoded map[string]any
	if err := json.Unmarshal(bytes.TrimSpace(out), &decoded); err != nil {
		t.Fatalf("hook (%s) emitted invalid JSON: %v\n%s", runtimeName, err, out)
	}
	return decoded
}

func TestRehydrateHookScriptsExecution(t *testing.T) {
	scripts := []struct {
		runtime string
		name    string
		body    []byte
	}{
		{"node", "regravity_compact_rehydrate.cjs", rehydrateNodeScript},
		{"python", "regravity_compact_rehydrate.py", rehydratePythonScript},
		{"powershell", "regravity_compact_rehydrate.ps1", rehydratePowerShellScript},
	}

	for _, tc := range scripts {
		t.Run(tc.runtime, func(t *testing.T) {
			dir := t.TempDir()
			scriptPath := filepath.Join(dir, tc.name)
			if err := os.WriteFile(scriptPath, tc.body, 0o700); err != nil {
				t.Fatal(err)
			}

			// Case 1: Normal transcript with no compaction -> empty object {}.
			normalDir := filepath.Join(dir, "normal")
			_ = os.MkdirAll(normalDir, 0o755)
			normalTr := filepath.Join(normalDir, "transcript.jsonl")
			_ = os.WriteFile(normalTr, []byte(`{"step_index":0,"type":"USER_INPUT","content":"<USER_REQUEST>Build feature X</USER_REQUEST>"}`+"\n"), 0o600)
			res := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": normalTr})
			if len(res) != 0 {
				t.Fatalf("expected {} when no compaction occurred, got %v", res)
			}

			// Case 2: Compaction with secrets -> injects redacted recovery summary, then stays idempotent.
			compactDir := filepath.Join(dir, "compact")
			_ = os.MkdirAll(compactDir, 0o755)
			compactTr := filepath.Join(compactDir, "transcript.jsonl")
			transcriptLines := strings.Join([]string{
				`{"step_index":0,"type":"USER_INPUT","content":"<USER_REQUEST>修复认证流程 🚀 Fix auth with Bearer secret_token_1234567890 and AIzaSyD123456789012345678901234, using {\"password\": \"fictional spaced password\", \"client_secret\": \"quote\\\"followed by private text\"} and passwd=short</USER_REQUEST>"}`,
				`{"step_index":1,"type":"PLANNER_RESPONSE","tool_calls":[{"name":"read_file","args":{"Path":"\"D:/repo/config.go\""}},{"name":"edit_file","args":{"Path":"\"D:/repo/auth.go\""}},{"name":"run_command","args":{"toolSummary":"\"Run auth tests\""}}]}`,
				`{"step_index":2,"type":"CHECKPOINT","created_at":"2026-12-01T10:00:00Z"}`,
			}, "\n") + "\n"
			_ = os.WriteFile(compactTr, []byte(transcriptLines), 0o600)

			first := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": compactTr})
			steps, ok := first["injectSteps"].([]any)
			if !ok || len(steps) != 1 {
				t.Fatalf("expected 1 injected step after compaction, got %v", first)
			}
			msg := steps[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			if !strings.Contains(msg, "[Regravity Context Recovery]") {
				t.Fatalf("missing header in recovery message: %s", msg)
			}
			if !strings.Contains(msg, "修复认证流程 🚀") || !strings.Contains(msg, "Fix auth with Bearer [REDACTED]") || !strings.Contains(msg, "D:/repo/auth.go") {
				t.Fatalf("expected the whole request (including UTF-8 CJK/emoji) and edited file in recovery message: %s", msg)
			}
			if tc.runtime != "powershell" && !strings.Contains(msg, "D:/repo/config.go") {
				t.Fatalf("expected the read file in recovery message: %s", msg)
			}
			for _, secret := range []string{"secret_token_1234567890", "AIzaSyD123456789012345678901234", "fictional spaced password", "private text", "passwd=short"} {
				if strings.Contains(msg, secret) {
					t.Fatalf("secret was not redacted: %s", msg)
				}
			}
			if !strings.Contains(msg, "[REDACTED]") {
				t.Fatalf("expected [REDACTED] placeholder in message: %s", msg)
			}

			// Second call on same compaction must return {}.
			second := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": compactTr})
			if len(second) != 0 {
				t.Fatalf("expected idempotent {} on repeat call, got %v", second)
			}

			// Case 3: Cold-start guard skips old compaction > 12 steps ago.
			coldDir := filepath.Join(dir, "cold")
			_ = os.MkdirAll(coldDir, 0o755)
			coldTr := filepath.Join(coldDir, "transcript.jsonl")
			var coldLines []string
			coldLines = append(coldLines, `{"step_index":0,"type":"USER_INPUT","content":"Old task"}`)
			coldLines = append(coldLines, `{"step_index":1,"type":"CHECKPOINT","created_at":"2026-11-01T10:00:00Z"}`)
			for i := 2; i < 20; i++ {
				coldLines = append(coldLines, `{"step_index":2,"type":"PLANNER_RESPONSE","content":"later step"}`)
			}
			_ = os.WriteFile(coldTr, []byte(strings.Join(coldLines, "\n")+"\n"), 0o600)
			coldRes := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": coldTr})
			if len(coldRes) != 0 {
				t.Fatalf("expected cold-start guard to skip old compaction, got %v", coldRes)
			}

			// Case 4: Filters bare /compact, preserves true turn numbers when >8 prompts,
			// excludes brain/scratch & .system_generated paths, and deduplicates Windows path variants.
			filterDir := filepath.Join(dir, "filter")
			_ = os.MkdirAll(filterDir, 0o755)
			filterTr := filepath.Join(filterDir, "transcript.jsonl")
			filterLines := []string{
				`{"step_index":0,"type":"USER_INPUT","content":"<USER_REQUEST>Initial goal</USER_REQUEST>"}`,
				`{"step_index":1,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 2</USER_REQUEST>"}`,
				`{"step_index":2,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 3</USER_REQUEST>"}`,
				`{"step_index":3,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 4</USER_REQUEST>"}`,
				`{"step_index":4,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 5</USER_REQUEST>"}`,
				`{"step_index":5,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 6</USER_REQUEST>"}`,
				`{"step_index":6,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 7</USER_REQUEST>"}`,
				`{"step_index":7,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 8</USER_REQUEST>"}`,
				`{"step_index":8,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 9</USER_REQUEST>"}`,
				`{"step_index":9,"type":"USER_INPUT","content":"<USER_REQUEST>Turn 10</USER_REQUEST>"}`,
				`{"step_index":10,"type":"USER_INPUT","content":"<USER_REQUEST>/compact</USER_REQUEST>"}`,
				`{"step_index":11,"type":"PLANNER_RESPONSE","tool_calls":[{"name":"write_file","args":{"Path":"\"C:\\\\Users\\\\wade\\\\.gemini\\\\antigravity\\\\brain\\\\abc12345\\\\scratch\\\\temp.mjs\""}},{"name":"read_file","args":{"Path":"\"C:\\\\Users\\\\wade\\\\.gemini\\\\antigravity\\\\brain\\\\abc12345\\\\.system_generated\\\\logs\\\\transcript.jsonl\""}},{"name":"write_file","args":{"Path":"\"C:\\\\Users\\\\wade\\\\.gemini\\\\antigravity\\\\brain\\\\abc12345\\\\implementation_plan.md\""}},{"name":"read_file","args":{"Path":"\"d:\\\\repo\\\\App.go\""}},{"name":"edit_file","args":{"Path":"\"D:/repo/app.go\""}}]}`,
				`{"step_index":12,"type":"CHECKPOINT","created_at":"2026-12-03T01:25:00Z"}`,
			}
			_ = os.WriteFile(filterTr, []byte(strings.Join(filterLines, "\n")+"\n"), 0o600)
			filterRes := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": filterTr})
			fSteps, ok := filterRes["injectSteps"].([]any)
			if !ok || len(fSteps) != 1 {
				t.Fatalf("expected 1 injected step in filter case, got %v", filterRes)
			}
			fMsg := fSteps[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			if strings.Contains(fMsg, "/compact") {
				t.Fatalf("bare /compact command should be excluded: %s", fMsg)
			}
			if !strings.Contains(fMsg, "- (Initial) Initial goal") || !strings.Contains(fMsg, "- (#4) Turn 4") || !strings.Contains(fMsg, "- (#10) Turn 10") {
				t.Fatalf("expected Initial and true turn numbers (#4..#10), got: %s", fMsg)
			}
			if strings.Contains(fMsg, "(#2) Turn 4") {
				t.Fatalf("turn numbers should not be renumbered from #2: %s", fMsg)
			}
			if strings.Contains(fMsg, "scratch\\temp.mjs") || strings.Contains(fMsg, ".system_generated") {
				t.Fatalf("ephemeral scratch/.system_generated paths should be excluded: %s", fMsg)
			}
			if !strings.Contains(fMsg, "implementation_plan.md") {
				t.Fatalf("persistent brain artifact should be kept: %s", fMsg)
			}
			if strings.Contains(fMsg, "### Recently Inspected Files") {
				t.Fatalf("read path matching edited path case/slash-insensitively should be deduplicated out of inspected list: %s", fMsg)
			}
		})
	}
}

func TestAuditUIExtractorStructuralScan(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed")
	}
	scriptPath := filepath.Join("..", "..", "scripts", "audit-ui-extract.cjs")
	bundle := filepath.Join(t.TempDir(), "sample-main.js")
	sampleJS := `
const ui = {
  title: "Workspace Settings",
  "aria-label": "Toggle sidebar",
  description: ` + "`" + `Loaded ${count} plugins in ${ms}ms` + "`" + `,
  className: "flex items-center gap-2 bg-secondary text-sm",
  url: "https://example.com/docs",
};
function render() {
  return React.createElement("button", { label: "Save Changes" }, "Continue anyway");
}
dialog.showErrorBox("Update failed", "Please try again.");
const protocol=/https?:\/\//;const first={label:"Visible after pattern"};const division=total/2;const second={label:"Visible after division"};
if (enabled) /[/]/.test(value);const nested={description: ` + "`" + `Matched ${/[}]/.test(value)} patterns` + "`" + `};
`
	if err := os.WriteFile(bundle, []byte(sampleJS), 0o600); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, node, scriptPath, "--bundle", bundle, "--no-asar")
	hideWindow(cmd)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("audit-ui-extract.cjs failed: %v\n%s", err, out)
	}
	var payload struct {
		Items []struct {
			Text       string `json:"text"`
			Kind       string `json:"kind"`
			IsTemplate bool   `json:"isTemplate"`
		} `json:"items"`
	}
	if err := json.Unmarshal(out, &payload); err != nil {
		t.Fatalf("invalid extractor JSON: %v\n%s", err, out)
	}
	byText := map[string]struct {
		kind       string
		isTemplate bool
	}{}
	for _, item := range payload.Items {
		byText[item.Text] = struct {
			kind       string
			isTemplate bool
		}{item.Kind, item.IsTemplate}
	}
	if got, ok := byText["Workspace Settings"]; !ok || got.kind != "title" {
		t.Fatalf("expected Workspace Settings as title, got %+v", got)
	}
	if got, ok := byText["Toggle sidebar"]; !ok || got.kind != "aria-label" {
		t.Fatalf("expected Toggle sidebar as aria-label, got %+v", got)
	}
	if got, ok := byText["Loaded {0} plugins in {1}ms"]; !ok || !got.isTemplate {
		t.Fatalf("expected normalized template literal, got %+v (all=%v)", got, byText)
	}
	if got, ok := byText["Continue anyway"]; !ok || got.kind != "element" {
		t.Fatalf("expected createElement child text, got %+v", got)
	}
	for _, label := range []string{"Visible after pattern", "Visible after division"} {
		if byText[label].kind != "label" {
			t.Fatalf("scanner skipped the label %q", label)
		}
	}
	if !byText["Matched {0} patterns"].isTemplate {
		t.Fatal("regex in a template expression disrupted the template")
	}
	if got, ok := byText["Update failed"]; !ok || got.kind != "dialog" {
		t.Fatalf("expected dialog title, got %+v", got)
	}
	if _, leaked := byText["flex items-center gap-2 bg-secondary text-sm"]; leaked {
		t.Fatal("tailwind class string should have been filtered out")
	}
	if _, leaked := byText["https://example.com/docs"]; leaked {
		t.Fatal("URL string should have been filtered out")
	}
}
