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

func TestRehydrateRefreshOutdatedScript(t *testing.T) {
	svc := newTestService(t)
	hooksConfigDir := t.TempDir()
	svc.HooksDir = hooksConfigDir

	st, err := svc.SetRehydrateEnabled(true)
	if err != nil {
		t.Fatalf("SetRehydrateEnabled(true): %v", err)
	}
	staleBody := []byte("// outdated hook script v0\n")
	if err := os.WriteFile(st.ScriptPath, staleBody, 0o700); err != nil {
		t.Fatal(err)
	}

	// GetRehydrateStatus must remain strictly read-only.
	readSt, err := svc.GetRehydrateStatus()
	if err != nil || !readSt.Enabled {
		t.Fatalf("GetRehydrateStatus: %+v err=%v", readSt, err)
	}
	gotReadOnly, err := os.ReadFile(st.ScriptPath)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(gotReadOnly, staleBody) {
		t.Fatalf("GetRehydrateStatus should not modify disk script")
	}

	// RefreshRehydrateIfEnabled atomically upgrades the enabled script to match embedded bytes.
	refreshed, err := svc.RefreshRehydrateIfEnabled()
	if err != nil || !refreshed.Enabled {
		t.Fatalf("RefreshRehydrateIfEnabled: %+v err=%v", refreshed, err)
	}
	gotRefreshed, err := os.ReadFile(st.ScriptPath)
	if err != nil {
		t.Fatal(err)
	}
	if bytes.Equal(gotRefreshed, staleBody) || len(gotRefreshed) < 512 {
		t.Fatalf("expected outdated script to be refreshed, got %d bytes", len(gotRefreshed))
	}

	// English with no archive features takes the restore path during apply.
	if err := os.WriteFile(st.ScriptPath, staleBody, 0o700); err != nil {
		t.Fatal(err)
	}
	p := fixtureInstall(t, syntheticAsar)
	if _, err := svc.ApplyLocale(Options{AppDir: p.AppDir, Locale: EnglishLocale}); err != nil {
		t.Fatal(err)
	}
	if got, err := os.ReadFile(st.ScriptPath); err != nil || !bytes.Equal(got, gotRefreshed) {
		t.Fatalf("English apply did not upgrade the enabled hook: %v", err)
	}

	// When disabled in hooks.json, RefreshRehydrateIfEnabled must leave disk files untouched.
	hooksPath := filepath.Join(hooksConfigDir, "hooks.json")
	disabledJSON := `{
  "regravity-compact-rehydrate": {
    "enabled": false,
    "PreInvocation": [
      { "type": "command", "command": "node hooks/regravity_compact_rehydrate.cjs", "timeout": 10 }
    ]
  }
}
`
	if err := os.WriteFile(hooksPath, []byte(disabledJSON), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(st.ScriptPath, staleBody, 0o700); err != nil {
		t.Fatal(err)
	}
	disabledSt, err := svc.RefreshRehydrateIfEnabled()
	if err != nil || disabledSt.Enabled {
		t.Fatalf("expected disabled status, got %+v err=%v", disabledSt, err)
	}
	afterDisabled, err := os.ReadFile(st.ScriptPath)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(afterDisabled, staleBody) {
		t.Fatalf("disabled hook script should not be overwritten")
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
			if !strings.Contains(msg, "D:/repo/config.go") {
				t.Fatalf("expected the read file in recovery message (%s): %s", tc.runtime, msg)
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

			// Case 3b: Already-tracked conversation (prevState exists from pre-compaction turns)
			// must NOT treat its first mid-turn compaction + >12 parallel tool outputs as a cold start.
			trackedDir := filepath.Join(dir, "tracked-midturn")
			_ = os.MkdirAll(trackedDir, 0o755)
			trackedTr := filepath.Join(trackedDir, "transcript.jsonl")
			initialLine := `{"step_index":0,"type":"USER_INPUT","content":"<USER_REQUEST>Keep tracking across parallel tools</USER_REQUEST>"}` + "\n"
			_ = os.WriteFile(trackedTr, []byte(initialLine), 0o600)
			if pre := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": trackedTr}); len(pre) != 0 {
				t.Fatalf("expected {} on pre-compaction turn, got %v", pre)
			}
			midLines := []string{
				strings.TrimSpace(initialLine),
				`{"step_index":1,"type":"CHECKPOINT","created_at":"2026-12-12T02:30:00Z"}`,
			}
			for i := 2; i < 18; i++ {
				midLines = append(midLines, `{"step_index":2,"type":"GENERIC","status":"DONE","content":"OK"}`)
			}
			_ = os.WriteFile(trackedTr, []byte(strings.Join(midLines, "\n")+"\n"), 0o600)
			midRes := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": trackedTr})
			if midSteps, ok := midRes["injectSteps"].([]any); !ok || len(midSteps) != 1 {
				t.Fatalf("expected tracked conversation to inject after mid-turn compaction with >12 parallel tool steps (%s), got %v", tc.runtime, midRes)
			}

			// Case 4: Filters bare /compact, retains recent turns within budget with explicit
			// omission marker + superseding note, pins anchor docs against eviction, excludes
			// brain/scratch & .system_generated, and deduplicates Windows path variants.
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
				`{"step_index":11,"type":"PLANNER_RESPONSE","tool_calls":[{"name":"read_file","args":{"Path":"\"D:/repo/AGENTS.md\""}},{"name":"read_file","args":{"Path":"\"D:/repo/.agents/skills/release/SKILL.md\""}},{"name":"write_file","args":{"Path":"\"C:\\\\Users\\\\wade\\\\.gemini\\\\antigravity\\\\brain\\\\abc12345\\\\scratch\\\\temp.mjs\""}},{"name":"read_file","args":{"Path":"\"C:\\\\Users\\\\wade\\\\.gemini\\\\antigravity\\\\brain\\\\abc12345\\\\.system_generated\\\\logs\\\\transcript.jsonl\""}},{"name":"write_file","args":{"Path":"\"C:\\\\Users\\\\wade\\\\.gemini\\\\antigravity\\\\brain\\\\abc12345\\\\implementation_plan.md\""}},{"name":"read_file","args":{"Path":"\"d:\\\\repo\\\\App.go\""}},{"name":"edit_file","args":{"Path":"\"D:/repo/app.go\""}}]}`,
				`{"step_index":12,"type":"PLANNER_RESPONSE","tool_calls":[{"name":"read_file","args":{"Path":"\"D:/repo/f1.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f2.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f3.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f4.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f5.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f6.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f7.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f8.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f9.go\""}},{"name":"read_file","args":{"Path":"\"D:/repo/f10.go\""}}]}`,
				`{"step_index":13,"type":"CHECKPOINT","created_at":"2026-12-03T01:25:00Z"}`,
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
			for _, want := range []string{
				"later explicit instructions supersede earlier ones",
				"- (#1, Initial) Initial goal",
				"- (… #2–#3 omitted …)",
				"- (#4) Turn 4",
				"- (#9) Turn 9",
				"- (#10) Turn 10",
			} {
				if !strings.Contains(fMsg, want) {
					t.Fatalf("expected %q in filtered prompt list (%s), got:\n%s", want, tc.runtime, fMsg)
				}
			}
			if strings.Contains(fMsg, "(#2)") || strings.Contains(fMsg, "(#3)") {
				t.Fatalf("oldest overflow middle turns (#2, #3) should be omitted in favor of #1 + recent 7 turns: %s", fMsg)
			}
			if strings.Contains(fMsg, "scratch\\temp.mjs") || strings.Contains(fMsg, ".system_generated") {
				t.Fatalf("ephemeral scratch/.system_generated paths should be excluded: %s", fMsg)
			}
			if !strings.Contains(fMsg, "implementation_plan.md") {
				t.Fatalf("persistent brain artifact should be kept: %s", fMsg)
			}
			if !strings.Contains(fMsg, "### Pinned Reference Docs") || !strings.Contains(fMsg, "D:/repo/AGENTS.md") || !strings.Contains(fMsg, "SKILL.md") {
				t.Fatalf("expected AGENTS.md and SKILL.md to survive 10 subsequent file reads in Pinned Reference Docs: %s", fMsg)
			}
			if strings.Contains(fMsg, "d:\\repo\\App.go") {
				t.Fatalf("read path matching edited path case/slash-insensitively should be deduplicated out of inspected list: %s", fMsg)
			}

			// Case 4b: Mid-conversation pivot is preserved chronologically even with trailing short acks.
			pivotDir := filepath.Join(dir, "pivot")
			_ = os.MkdirAll(pivotDir, 0o755)
			pivotTr := filepath.Join(pivotDir, "transcript.jsonl")
			pivotLines := []string{
				`{"step_index":0,"type":"USER_INPUT","content":"<USER_REQUEST>发布 A</USER_REQUEST>"}`,
				`{"step_index":1,"type":"USER_INPUT","content":"<USER_REQUEST>改做 B，不要发布 A</USER_REQUEST>"}`,
				`{"step_index":2,"type":"USER_INPUT","content":"<USER_REQUEST>核对数字</USER_REQUEST>"}`,
				`{"step_index":3,"type":"USER_INPUT","content":"<USER_REQUEST>修改标签</USER_REQUEST>"}`,
				`{"step_index":4,"type":"USER_INPUT","content":"<USER_REQUEST>继续</USER_REQUEST>"}`,
				`{"step_index":5,"type":"CHECKPOINT","created_at":"2026-12-13T03:00:00Z"}`,
			}
			_ = os.WriteFile(pivotTr, []byte(strings.Join(pivotLines, "\n")+"\n"), 0o600)
			pivotRes := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": pivotTr})
			pSteps, ok := pivotRes["injectSteps"].([]any)
			if !ok || len(pSteps) != 1 {
				t.Fatalf("expected 1 injected step in pivot case (%s), got %v", tc.runtime, pivotRes)
			}
			pMsg := pSteps[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			for _, want := range []string{
				"later explicit instructions supersede earlier ones",
				"- (#1, Initial) 发布 A",
				"- (#2) 改做 B，不要发布 A",
				"- (#3) 核对数字",
				"- (#4) 修改标签",
				"- (#5) 继续",
			} {
				if !strings.Contains(pMsg, want) {
					t.Fatalf("pivot recovery (%s) missing %q:\n%s", tc.runtime, want, pMsg)
				}
			}

			// Case 4c: Trivial acks ("继续"/"好的"/"ok") must not crowd out earlier substantive corrections.
			ackDir := filepath.Join(dir, "acks")
			_ = os.MkdirAll(ackDir, 0o755)
			ackTr := filepath.Join(ackDir, "transcript.jsonl")
			ackLines := []string{
				`{"step_index":0,"type":"USER_INPUT","content":"<USER_REQUEST>发布 A</USER_REQUEST>"}`,
				`{"step_index":1,"type":"USER_INPUT","content":"<USER_REQUEST>改做 B，不要发布 A</USER_REQUEST>"}`,
				`{"step_index":2,"type":"USER_INPUT","content":"<USER_REQUEST>补齐日志</USER_REQUEST>"}`,
				`{"step_index":3,"type":"USER_INPUT","content":"<USER_REQUEST>核对数字</USER_REQUEST>"}`,
				`{"step_index":4,"type":"USER_INPUT","content":"<USER_REQUEST>修改标签</USER_REQUEST>"}`,
				`{"step_index":5,"type":"USER_INPUT","content":"<USER_REQUEST>跑回归测试</USER_REQUEST>"}`,
				`{"step_index":6,"type":"USER_INPUT","content":"<USER_REQUEST>好的</USER_REQUEST>"}`,
				`{"step_index":7,"type":"USER_INPUT","content":"<USER_REQUEST>继续</USER_REQUEST>"}`,
				`{"step_index":8,"type":"USER_INPUT","content":"<USER_REQUEST>ok.</USER_REQUEST>"}`,
				`{"step_index":9,"type":"USER_INPUT","content":"<USER_REQUEST>继续</USER_REQUEST>"}`,
				`{"step_index":10,"type":"CHECKPOINT","created_at":"2026-12-13T04:00:00Z"}`,
			}
			_ = os.WriteFile(ackTr, []byte(strings.Join(ackLines, "\n")+"\n"), 0o600)
			ackRes := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": ackTr})
			aSteps, ok := ackRes["injectSteps"].([]any)
			if !ok || len(aSteps) != 1 {
				t.Fatalf("expected 1 injected step in ack case (%s), got %v", tc.runtime, ackRes)
			}
			aMsg := aSteps[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			for _, want := range []string{
				"- (#1, Initial) 发布 A",
				"- (#2) 改做 B，不要发布 A",
				"- (#6) 跑回归测试",
				"- (#10) 继续",
			} {
				if !strings.Contains(aMsg, want) {
					t.Fatalf("ack crowd-out protection (%s) missing %q:\n%s", tc.runtime, want, aMsg)
				}
			}

			// Case 5: Rich hard-state recovery (historical media warning, workspace git snapshot,
			// active update_steps checklist, tool + non-zero command failures, orchestration actions,
			// and incremental lastSize fast-path across subsequent turns and a second compaction).
			richDir := filepath.Join(dir, "rich")
			_ = os.MkdirAll(richDir, 0o755)
			richTr := filepath.Join(richDir, "transcript.jsonl")

			gitRepo := filepath.Join(dir, "gitrepo")
			_ = os.MkdirAll(gitRepo, 0o755)
			hasGit := false
			if gitBin, err := exec.LookPath("git"); err == nil {
				runGit := func(args ...string) error {
					c := exec.Command(gitBin, append([]string{"-C", gitRepo}, args...)...)
					hideWindow(c)
					return c.Run()
				}
				if runGit("init") == nil {
					_ = runGit("config", "user.email", "test@example.com")
					_ = runGit("config", "user.name", "Test")
					_ = os.WriteFile(filepath.Join(gitRepo, "tracked.txt"), []byte("v1\n"), 0o600)
					_ = runGit("add", "tracked.txt")
					if runGit("commit", "-m", "initial fixture commit") == nil {
						_ = os.WriteFile(filepath.Join(gitRepo, "tracked.txt"), []byte("v2\n"), 0o600)
						hasGit = true
					}
				}
			}

			richLines := []string{
				`{"step_index":0,"type":"USER_INPUT","content":"<USER_REQUEST>Check this UI card</USER_REQUEST>","media":[{"mime_type":"image/png","uri":"file:///card.png"}]}`,
				`{"step_index":1,"type":"PLANNER_RESPONSE","tool_calls":[{"name":"update_steps","args":{"steps":"[{\"status\":\"done\",\"title\":\"Audit strings\"},{\"status\":\"in_progress\",\"title\":\"Run check suite\"},{\"status\":\"pending\",\"title\":\"Commit changes\"}]"}},{"name":"invoke_subagent","args":{"Role":"\"Slavic Translator\"","TypeName":"\"self\""}},{"name":"run_workflow","args":{"Description":"\"Locale validation fan-out\""}}]}`,
				`{"step_index":2,"type":"GENERIC","status":"ERROR","error":"Encountered error in step execution: target text not found in file.go"}`,
				`{"step_index":3,"type":"GENERIC","status":"DONE","content":"Created At: 2026-12-10T00:00:00Z\nCompleted At: 2026-12-10T00:00:01Z\nCommand exited with code 1.\n\nCommand output:\nFAIL\tregravity/internal/core\t0.42s"}`,
				`{"step_index":4,"type":"CHECKPOINT","created_at":"2026-12-10T01:00:00Z"}`,
			}
			_ = os.WriteFile(richTr, []byte(strings.Join(richLines, "\n")+"\n"), 0o600)

			richPayload := map[string]any{"transcriptPath": richTr, "cwd": gitRepo}
			richRes := runHookCommand(t, tc.runtime, scriptPath, richPayload)
			rSteps, ok := richRes["injectSteps"].([]any)
			if !ok || len(rSteps) != 1 {
				t.Fatalf("expected 1 injected step in rich case, got %v", richRes)
			}
			rMsg := rSteps[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			for _, want := range []string{
				"historical attachments from before compaction",
				"### Active Plan & Steps",
				"- [in_progress] Run check suite",
				"- [pending] Commit changes",
				"### Recent Tool & Command Failures",
				"target text not found in file.go",
				"Command exited with code 1: FAIL regravity/internal/core 0.42s",
				"invoke_subagent: Slavic Translator (self)",
				"run_workflow: Locale validation fan-out",
			} {
				if !strings.Contains(rMsg, want) {
					t.Fatalf("rich recovery (%s) missing %q:\n%s", tc.runtime, want, rMsg)
				}
			}
			if hasGit {
				if !strings.Contains(rMsg, "### Workspace Git Snapshot") || !strings.Contains(rMsg, "initial fixture commit") || !strings.Contains(rMsg, "tracked.txt") {
					t.Fatalf("expected git snapshot in rich recovery (%s):\n%s", tc.runtime, rMsg)
				}
			}

			// Incremental fast-path: appending a normal turn (where all steps become done) returns {} via tail check.
			appendedNormal := strings.Join(append(richLines,
				`{"step_index":5,"type":"PLANNER_RESPONSE","tool_calls":[{"name":"update_steps","args":{"steps":"[{\"status\":\"done\",\"title\":\"Audit strings\"},{\"status\":\"done\",\"title\":\"Run check suite\"},{\"status\":\"done\",\"title\":\"Commit changes\"}]"}}]}`,
			), "\n") + "\n"
			_ = os.WriteFile(richTr, []byte(appendedNormal), 0o600)
			afterAppend := runHookCommand(t, tc.runtime, scriptPath, richPayload)
			if len(afterAppend) != 0 {
				t.Fatalf("expected {} after appending non-compaction turn, got %v", afterAppend)
			}

			// Appending a second compaction triggers a new injection, and completed update_steps is omitted.
			appendedSecondCompact := appendedNormal + `{"step_index":6,"type":"CHECKPOINT","created_at":"2026-12-10T02:00:00Z"}` + "\n"
			_ = os.WriteFile(richTr, []byte(appendedSecondCompact), 0o600)
			secondCompactRes := runHookCommand(t, tc.runtime, scriptPath, richPayload)
			scSteps, ok := secondCompactRes["injectSteps"].([]any)
			if !ok || len(scSteps) != 1 {
				t.Fatalf("expected fresh injection on second compaction (%s), got %v", tc.runtime, secondCompactRes)
			}
			scMsg := scSteps[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			if strings.Contains(scMsg, "### Active Plan & Steps") {
				t.Fatalf("expected Active Plan & Steps to be omitted when all steps in latest checklist are done (%s):\n%s", tc.runtime, scMsg)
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

func TestStandaloneRegravityPluginBundle(t *testing.T) {
	pluginDir := filepath.Join("..", "..", "plugins", "regravity")

	// 1. Validate plugin.json only declares supported Antigravity 2.39+ manifest keys and official logo.
	manifestBytes, err := os.ReadFile(filepath.Join(pluginDir, "plugin.json"))
	if err != nil {
		t.Fatalf("read plugin.json: %v", err)
	}
	var manifest map[string]any
	if err := json.Unmarshal(manifestBytes, &manifest); err != nil {
		t.Fatalf("parse plugin.json: %v", err)
	}
	allowedKeys := map[string]bool{
		"name": true, "displayName": true, "version": true, "description": true,
		"author": true, "homepage": true, "repository": true, "logo": true,
		"suggestedPrompts": true, "disabled": true,
	}
	for k := range manifest {
		if !allowedKeys[k] {
			t.Fatalf("unsupported top-level plugin.json field %q", k)
		}
	}
	if manifest["name"] != "regravity" || manifest["displayName"] != "Regravity" {
		t.Fatalf("unexpected plugin identity: %v / %v", manifest["name"], manifest["displayName"])
	}
	prompts, ok := manifest["suggestedPrompts"].([]any)
	if !ok || len(prompts) != 3 {
		t.Fatalf("expected 3 suggestedPrompts in plugin.json, got %v", manifest["suggestedPrompts"])
	}
	logo, ok := manifest["logo"].(string)
	if !ok || logo == "" {
		t.Fatalf("expected relative logo path in plugin.json")
	}
	logoBytes, err := os.ReadFile(filepath.Join(pluginDir, filepath.FromSlash(logo)))
	if err != nil {
		t.Fatalf("plugin logo missing at %s: %v", logo, err)
	}
	appIconBytes, err := os.ReadFile(filepath.Join("..", "..", "build", "appicon.svg"))
	if err != nil {
		t.Fatalf("read build/appicon.svg: %v", err)
	}
	if !bytes.Equal(logoBytes, appIconBytes) {
		t.Fatal("plugins/regravity/assets/logo.svg drifted from build/appicon.svg")
	}

	// 2. Validate root hooks.json (PreInvocation + PreToolUse + Stop), skill, and byte-identical rehydrate script.
	hooksBytes, err := os.ReadFile(filepath.Join(pluginDir, "hooks.json"))
	if err != nil {
		t.Fatalf("read hooks.json: %v", err)
	}
	var hooksMap map[string]struct {
		Enabled       *bool `json:"enabled"`
		PreInvocation []struct {
			Type    string `json:"type"`
			Command string `json:"command"`
			Timeout int    `json:"timeout"`
		} `json:"PreInvocation"`
		PreToolUse []struct {
			Matcher string `json:"matcher"`
			Hooks   []struct {
				Type    string `json:"type"`
				Command string `json:"command"`
				Timeout int    `json:"timeout"`
			} `json:"hooks"`
		} `json:"PreToolUse"`
		Stop []struct {
			Type    string `json:"type"`
			Command string `json:"command"`
			Timeout int    `json:"timeout"`
		} `json:"Stop"`
	}
	if err := json.Unmarshal(hooksBytes, &hooksMap); err != nil {
		t.Fatalf("parse hooks.json: %v", err)
	}
	entry, ok := hooksMap[RehydrateHookName]
	if !ok || entry.Enabled == nil || !*entry.Enabled || len(entry.PreInvocation) != 1 || entry.PreInvocation[0].Command != "node ./scripts/rehydrate.cjs" {
		t.Fatalf("unexpected plugin hooks.json PreInvocation entry: %+v", hooksMap)
	}
	guardEntry, ok := hooksMap["regravity-safety-guard"]
	if !ok || guardEntry.Enabled == nil || *guardEntry.Enabled || len(guardEntry.PreToolUse) != 1 || len(guardEntry.PreToolUse[0].Hooks) != 1 ||
		guardEntry.PreToolUse[0].Hooks[0].Command != "node ./scripts/safety_guard.cjs" {
		t.Fatalf("unexpected plugin hooks.json PreToolUse entry (expected enabled=false by default): %+v", hooksMap)
	}
	notifyEntry, ok := hooksMap["regravity-task-notify"]
	if !ok || notifyEntry.Enabled == nil || *notifyEntry.Enabled || len(notifyEntry.Stop) != 1 || notifyEntry.Stop[0].Command != "node ./scripts/task_notify.cjs" {
		t.Fatalf("unexpected plugin hooks.json Stop entry (expected enabled=false by default): %+v", hooksMap)
	}
	skillBytes, err := os.ReadFile(filepath.Join(pluginDir, "skills", "regravity", "SKILL.md"))
	if err != nil || !strings.Contains(string(skillBytes), "open_regravity") || !strings.Contains(string(skillBytes), "search_bookmarks") {
		t.Fatalf("expected skills/regravity/SKILL.md to reference open_regravity and search_bookmarks: err=%v", err)
	}
	pluginScript, err := os.ReadFile(filepath.Join(pluginDir, "scripts", "rehydrate.cjs"))
	if err != nil {
		t.Fatalf("read plugin script: %v", err)
	}
	if !bytes.Equal(pluginScript, rehydrateNodeScript) {
		t.Fatal("plugins/regravity/scripts/rehydrate.cjs drifted from internal/core/rehydrate_hook.cjs")
	}
	pluginGuardScript, err := os.ReadFile(filepath.Join(pluginDir, "scripts", "safety_guard.cjs"))
	if err != nil {
		t.Fatalf("read plugin safety_guard.cjs: %v", err)
	}
	if !bytes.Equal(pluginGuardScript, safetyGuardNodeScript) {
		t.Fatal("plugins/regravity/scripts/safety_guard.cjs drifted from internal/core/safety_guard_hook.cjs")
	}
	pluginNotifyScript, err := os.ReadFile(filepath.Join(pluginDir, "scripts", "task_notify.cjs"))
	if err != nil {
		t.Fatalf("read plugin task_notify.cjs: %v", err)
	}
	if !bytes.Equal(pluginNotifyScript, taskNotifyNodeScript) {
		t.Fatal("plugins/regravity/scripts/task_notify.cjs drifted from internal/core/task_notify_hook.cjs")
	}

	// 3. Validate mcp_config.json uses portable ${PLUGIN_ROOT} and ${PLUGIN_DATA}.
	mcpRaw, err := os.ReadFile(filepath.Join(pluginDir, "mcp_config.json"))
	if err != nil {
		t.Fatalf("read mcp_config.json: %v", err)
	}
	var mcpCfg struct {
		McpServers map[string]struct {
			Command string   `json:"command"`
			Args    []string `json:"args"`
		} `json:"mcpServers"`
	}
	if err := json.Unmarshal(mcpRaw, &mcpCfg); err != nil {
		t.Fatalf("parse mcp_config.json: %v", err)
	}
	srv, ok := mcpCfg.McpServers["studio"]
	if !ok || srv.Command != "node" || len(srv.Args) != 2 ||
		srv.Args[0] != "${PLUGIN_ROOT}/server/mcp.mjs" ||
		srv.Args[1] != "--data-dir=${PLUGIN_DATA}" {
		t.Fatalf("unexpected mcp_config.json studio entry: %+v", srv)
	}

	// 4. Verify runtime hook execution + deduplication AND MCP App end-to-end stdio JSON-RPC.
	nodeBin, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed")
	}

	// 4a. Hook execution + deduplication against global hook.
	convDir := t.TempDir()
	trPath := filepath.Join(convDir, "transcript.jsonl")
	trData := strings.Join([]string{
		`{"step_index":0,"type":"USER_INPUT","content":"<USER_REQUEST>发布 A</USER_REQUEST>"}`,
		`{"step_index":1,"type":"USER_INPUT","content":"<USER_REQUEST>改做 B，不要发布 A</USER_REQUEST>"}`,
		`{"step_index":2,"type":"CHECKPOINT","created_at":"2026-12-15T03:00:00Z"}`,
	}, "\n") + "\n"
	if err := os.WriteFile(trPath, []byte(trData), 0o600); err != nil {
		t.Fatal(err)
	}
	runFromPlugin := func() map[string]any {
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		cmd := exec.CommandContext(ctx, nodeBin, "./scripts/rehydrate.cjs")
		cmd.Dir = pluginDir
		hideWindow(cmd)
		payload, _ := json.Marshal(map[string]any{"transcriptPath": trPath})
		cmd.Stdin = bytes.NewReader(payload)
		out, runErr := cmd.CombinedOutput()
		if runErr != nil {
			t.Fatalf("plugin hook execution failed: %v\n%s", runErr, out)
		}
		var res map[string]any
		if err := json.Unmarshal(bytes.TrimSpace(out), &res); err != nil {
			t.Fatalf("invalid plugin hook JSON: %v\n%s", err, out)
		}
		return res
	}
	first := runFromPlugin()
	steps, ok := first["injectSteps"].([]any)
	if !ok || len(steps) != 1 {
		t.Fatalf("expected 1 injected step from plugin hook, got %v", first)
	}
	msg := steps[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
	if !strings.Contains(msg, "改做 B，不要发布 A") {
		t.Fatalf("plugin hook recap missing mid-turn correction: %s", msg)
	}
	globalScript := filepath.Join(t.TempDir(), "regravity_compact_rehydrate.cjs")
	if err := os.WriteFile(globalScript, rehydrateNodeScript, 0o700); err != nil {
		t.Fatal(err)
	}
	second := runHookCommand(t, "node", globalScript, map[string]any{"transcriptPath": trPath})
	if len(second) != 0 {
		t.Fatalf("expected global hook to deduplicate against plugin state, got %v", second)
	}

	// 4b. Verify app.html inline script compiles cleanly under Node vm.
	appCheckCmd := exec.Command(nodeBin, "-e", `const fs=require('fs'),vm=require('vm');const h=fs.readFileSync(process.argv[1],'utf8');const m=h.match(/<script>([\s\S]*?)<\/script>/);if(!m)throw new Error('missing script');new vm.Script(m[1],{filename:'app.html'});`, filepath.Join(pluginDir, "server", "app.html"))
	hideWindow(appCheckCmd)
	if out, err := appCheckCmd.CombinedOutput(); err != nil {
		t.Fatalf("app.html inline JS check failed: %v\n%s", err, out)
	}

	// 4c. End-to-end stdio JSON-RPC test against a synthetic Antigravity data dir.
	agDir := t.TempDir()
	dataDir := t.TempDir()
	sid := "dddddddd-1111-2222-3333-444444444444"
	logsDir := filepath.Join(agDir, "brain", sid, ".system_generated", "logs")
	if err := os.MkdirAll(logsDir, 0o755); err != nil {
		t.Fatal(err)
	}
	sessionTr := strings.Join([]string{
		`{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-15T01:00:00Z","content":"<USER_REQUEST>发布 A，token Bearer secret_tok_1234567890</USER_REQUEST>"}`,
		`{"step_index":1,"type":"USER_INPUT","created_at":"2026-12-15T01:01:00Z","content":"<USER_REQUEST>改做 B，不要发布 A</USER_REQUEST>"}`,
		`{"step_index":2,"type":"PLANNER_RESPONSE","created_at":"2026-12-15T01:02:00Z","thinking":"Verify constraints first.","content":"Done switching to B.","tool_calls":[{"name":"edit_file","args":{"Path":"\"D:/repo/b.go\""}}]}`,
	}, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(logsDir, "transcript.jsonl"), []byte(sessionTr), 0o600); err != nil {
		t.Fatal(err)
	}
	annDir := filepath.Join(agDir, "annotations")
	if err := os.MkdirAll(annDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(annDir, sid+".pbtxt"), []byte(`title:"Compact Archived"  archived:true  archival_status_timestamp:{seconds:1}`), 0o600); err != nil {
		t.Fatal(err)
	}

	reqs := strings.Join([]string{
		`{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}`,
		`{"jsonrpc":"2.0","id":2,"method":"tools/list"}`,
		`{"jsonrpc":"2.0","id":3,"method":"resources/read","params":{"uri":"ui://regravity/app.html"}}`,
		`{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"open_regravity","arguments":{}}}`,
		`{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"app_save_bookmark","arguments":{"sessionId":"` + sid + `","stepIndex":1,"role":"user","excerpt":"改做 B","note":"Keep constraint"}}}`,
		`{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"app_get_session_handoff","arguments":{"sessionId":"` + sid + `"}}}`,
		`{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"app_list_bookmarks","arguments":{}}}`,
		`{"jsonrpc":"2.0","id":8,"method":"tools/call","params":{"name":"app_get_usage_dashboard","arguments":{"range":"30d"}}}`,
		`{"jsonrpc":"2.0","id":9,"method":"tools/call","params":{"name":"app_get_settings","arguments":{}}}`,
		`{"jsonrpc":"2.0","id":10,"method":"tools/call","params":{"name":"app_set_settings","arguments":{"memoryAidEnabled":false,"guardDangerousCommands":true,"guardSensitiveFiles":true,"notifyOnComplete":true,"notifyMinSeconds":15}}}`,
		`{"jsonrpc":"2.0","id":11,"method":"tools/call","params":{"name":"search_bookmarks","arguments":{"query":"Keep constraint"}}}`,
		`{"jsonrpc":"2.0","id":12,"method":"tools/call","params":{"name":"app_get_diagnostics","arguments":{}}}`,
		`{"jsonrpc":"2.0","id":13,"method":"tools/call","params":{"name":"app_clear_usage_cache","arguments":{}}}`,
		`{"jsonrpc":"2.0","id":14,"method":"tools/call","params":{"name":"search_sessions","arguments":{"query":"Bearer"}}}`,
		`{"jsonrpc":"2.0","id":15,"method":"tools/call","params":{"name":"search_sessions","arguments":{}}}`,
		`{"jsonrpc":"2.0","id":16,"method":"tools/call","params":{"name":"app_export_session_markdown","arguments":{"sessionId":"` + sid + `","includeTools":true,"includeThinking":true}}}`,
		`{"jsonrpc":"2.0","id":17,"method":"tools/call","params":{"name":"app_export_session_markdown","arguments":{"sessionId":"` + sid + `","includeTools":true,"includeThinking":false}}}`,
		`{"jsonrpc":"2.0","id":18,"method":"tools/call","params":{"name":"save_pin","arguments":{"sessionId":"` + sid + `","role":"note","note":"Protocol rule","excerpt":"Always keep LF and redact Bearer sk-livepinsecret1234567890","pinnedToMemory":true}}}`,
		`{"jsonrpc":"2.0","id":19,"method":"tools/call","params":{"name":"list_session_pins","arguments":{"sessionId":"` + sid + `","memoryOnly":true}}}`,
		`{"jsonrpc":"2.0","id":20,"method":"tools/call","params":{"name":"get_session_handoff","arguments":{"sessionId":"` + sid + `"}}}`,
	}, "\n") + "\n"

	tempHooksPath := filepath.Join(t.TempDir(), "hooks.json")
	if err := os.WriteFile(tempHooksPath, hooksBytes, 0o600); err != nil {
		t.Fatal(err)
	}
	exportDir := t.TempDir()

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, nodeBin, filepath.Join(pluginDir, "server", "mcp.mjs"),
		"--data-dir="+dataDir, "--antigravity-dir="+agDir, "--hooks-path="+tempHooksPath, "--export-dir="+exportDir)
	hideWindow(cmd)
	cmd.Stdin = strings.NewReader(reqs)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("mcp.mjs failed: %v\n%s", err, out)
	}
	byID := map[int]map[string]any{}
	for _, ln := range strings.Split(strings.TrimSpace(string(out)), "\n") {
		var m map[string]any
		if err := json.Unmarshal([]byte(ln), &m); err != nil {
			t.Fatalf("invalid JSON-RPC line %q: %v", ln, err)
		}
		if idFloat, ok := m["id"].(float64); ok {
			byID[int(idFloat)] = m
		}
	}
	if len(byID) != 20 {
		t.Fatalf("expected 20 JSON-RPC responses, got %d:\n%s", len(byID), out)
	}
	res3 := byID[3]["result"].(map[string]any)["contents"].([]any)[0].(map[string]any)
	if res3["mimeType"] != "text/html;profile=mcp-app" || !strings.Contains(res3["text"].(string), "ui/initialize") {
		t.Fatalf("unexpected MCP App resource payload: %v", res3["mimeType"])
	}
	initSessions := byID[4]["result"].(map[string]any)["structuredContent"].(map[string]any)["initialSessions"].(map[string]any)
	if initSessions["archivedCount"].(float64) != 1 {
		t.Fatalf("expected compact .pbtxt archived session to be detected (archivedCount=1), got %v", initSessions["archivedCount"])
	}
	handoffMD := byID[6]["result"].(map[string]any)["structuredContent"].(map[string]any)["markdown"].(string)
	for _, want := range []string{"改做 B，不要发布 A", "Keep constraint", "D:/repo/b.go", "Bearer [REDACTED]"} {
		if !strings.Contains(handoffMD, want) {
			t.Fatalf("plugin handoff missing %q:\n%s", want, handoffMD)
		}
	}
	if strings.Contains(handoffMD, "secret_tok_1234567890") {
		t.Fatalf("secret leaked in plugin handoff:\n%s", handoffMD)
	}
	bms := byID[7]["result"].(map[string]any)["structuredContent"].(map[string]any)["bookmarks"].([]any)
	if len(bms) != 1 {
		t.Fatalf("expected 1 persisted bookmark, got %d", len(bms))
	}
	dash := byID[8]["result"].(map[string]any)["structuredContent"].(map[string]any)
	activity := dash["activity"].([]any)
	trend := dash["trend"].([]any)
	if len(activity) < 365 || len(trend) != 30 {
		t.Fatalf("expected full-year activity grid (>=365) and 30-day continuous trend, got activity=%d trend=%d", len(activity), len(trend))
	}
	if s9 := byID[9]["result"].(map[string]any)["structuredContent"].(map[string]any); s9["memoryAidEnabled"] != true {
		t.Fatalf("expected default memoryAidEnabled=true, got %v", s9)
	}
	if s10 := byID[10]["result"].(map[string]any)["structuredContent"].(map[string]any); s10["memoryAidEnabled"] != false || s10["guardDangerousCommands"] != true || s10["guardSensitiveFiles"] != true || s10["notifyOnComplete"] != true {
		t.Fatalf("expected updated settings, got %v", s10)
	}
	// Verify hooks.json enabled flags were synced alongside settings.json.
	syncedHooksBytes, err := os.ReadFile(tempHooksPath)
	if err != nil {
		t.Fatalf("read synced hooks.json: %v", err)
	}
	var syncedHooks map[string]struct {
		Enabled bool `json:"enabled"`
	}
	if err := json.Unmarshal(syncedHooksBytes, &syncedHooks); err != nil {
		t.Fatalf("parse synced hooks.json: %v", err)
	}
	if syncedHooks[RehydrateHookName].Enabled || !syncedHooks["regravity-safety-guard"].Enabled || !syncedHooks["regravity-task-notify"].Enabled {
		t.Fatalf("expected hooks.json enabled flags to mirror settings.json, got %+v", syncedHooks)
	}
	if bmSearch := byID[11]["result"].(map[string]any)["structuredContent"].(map[string]any)["bookmarks"].([]any); len(bmSearch) != 1 {
		t.Fatalf("expected search_bookmarks to return 1 match, got %d", len(bmSearch))
	}
	if diag := byID[12]["result"].(map[string]any)["structuredContent"].(map[string]any); len(diag["hooks"].([]any)) != 3 || diag["bookmarkCount"].(float64) != 1 {
		t.Fatalf("unexpected diagnostics payload: %v", diag)
	}
	// Verify search_sessions redacts inline secrets and avoids misleading "0 msgs" when unparsed.
	searchWithQuery := byID[14]["result"].(map[string]any)["content"].([]any)[0].(map[string]any)["text"].(string)
	if strings.Contains(searchWithQuery, "secret_tok_1234567890") || !strings.Contains(searchWithQuery, "Bearer [REDACTED]") {
		t.Fatalf("expected search_sessions snippet to redact secrets, got:\n%s", searchWithQuery)
	}
	searchNoQuery := byID[15]["result"].(map[string]any)["content"].([]any)[0].(map[string]any)["text"].(string)
	if strings.Contains(searchNoQuery, "0 msgs") {
		t.Fatalf("expected search_sessions without query to omit misleading '0 msgs', got:\n%s", searchNoQuery)
	}
	// Verify non-overwriting server-side Markdown export + optional thinking block inclusion.
	exp1 := byID[16]["result"].(map[string]any)["structuredContent"].(map[string]any)
	exp2 := byID[17]["result"].(map[string]any)["structuredContent"].(map[string]any)
	if exp1["fileName"] == exp2["fileName"] {
		t.Fatalf("expected second export to allocate collision-safe filename, both got %v", exp1["fileName"])
	}
	exp1Bytes, err := os.ReadFile(exp1["savedPath"].(string))
	if err != nil || !strings.Contains(string(exp1Bytes), "Verify constraints first.") {
		t.Fatalf("expected exported markdown with includeThinking=true to contain thinking block, err=%v:\n%s", err, exp1Bytes)
	}
	exp2Bytes, err := os.ReadFile(exp2["savedPath"].(string))
	if err != nil || strings.Contains(string(exp2Bytes), "Verify constraints first.") {
		t.Fatalf("expected exported markdown with includeThinking=false to omit thinking block, err=%v:\n%s", err, exp2Bytes)
	}
	// Verify model-facing save_pin, list_session_pins, secret redaction, and priority handoff section.
	pinSaved := byID[18]["result"].(map[string]any)["structuredContent"].(map[string]any)["pin"].(map[string]any)
	pinID, _ := pinSaved["id"].(string)
	if pinID == "" || strings.Contains(pinSaved["excerpt"].(string), "sk-livepinsecret1234567890") {
		t.Fatalf("unexpected save_pin result: %+v", pinSaved)
	}
	listedPins := byID[19]["result"].(map[string]any)["structuredContent"].(map[string]any)["pins"].([]any)
	if len(listedPins) != 1 {
		t.Fatalf("expected list_session_pins(memoryOnly=true) to return 1 pin, got %d", len(listedPins))
	}
	handoffWithPins := byID[20]["result"].(map[string]any)["structuredContent"].(map[string]any)["markdown"].(string)
	if !strings.Contains(handoffWithPins, "## Pinned Constraints & Decisions") || !strings.Contains(handoffWithPins, "Protocol rule") {
		t.Fatalf("expected get_session_handoff to include priority pinned constraints section:\n%s", handoffWithPins)
	}
	// Verify remove_pin cleans up the saved pin in a follow-up call.
	rmReq := `{"jsonrpc":"2.0","id":21,"method":"tools/call","params":{"name":"remove_pin","arguments":{"id":"` + pinID + `"}}}` + "\n" +
		`{"jsonrpc":"2.0","id":22,"method":"tools/call","params":{"name":"list_session_pins","arguments":{"sessionId":"` + sid + `","memoryOnly":true}}}` + "\n"
	rmCmd := exec.CommandContext(ctx, nodeBin, filepath.Join(pluginDir, "server", "mcp.mjs"),
		"--data-dir="+dataDir, "--antigravity-dir="+agDir, "--hooks-path="+tempHooksPath, "--export-dir="+exportDir)
	hideWindow(rmCmd)
	rmCmd.Stdin = strings.NewReader(rmReq)
	rmOut, err := rmCmd.CombinedOutput()
	if err != nil {
		t.Fatalf("mcp.mjs remove_pin failed: %v\n%s", err, rmOut)
	}
	var rmList map[string]any
	for _, ln := range strings.Split(strings.TrimSpace(string(rmOut)), "\n") {
		var m map[string]any
		if json.Unmarshal([]byte(ln), &m) == nil && m["id"] == float64(22) {
			rmList = m
		}
	}
	if rmList == nil || len(rmList["result"].(map[string]any)["structuredContent"].(map[string]any)["pins"].([]any)) != 0 {
		t.Fatalf("expected remove_pin to clear pin, got: %s", rmOut)
	}

	// 4d. Verify plugin hooks honor PLUGIN_DATA/settings.json (rehydrate, safety_guard, task_notify).
	runPluginScriptWithStderr := func(scriptRel string, payload map[string]any, extraEnv ...string) (map[string]any, string) {
		ctx2, cancel2 := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel2()
		c := exec.CommandContext(ctx2, nodeBin, scriptRel)
		c.Dir = pluginDir
		c.Env = append(append(os.Environ(), "PLUGIN_DATA="+dataDir), extraEnv...)
		hideWindow(c)
		rawIn, _ := json.Marshal(payload)
		c.Stdin = bytes.NewReader(rawIn)
		var stdoutBuf, stderrBuf bytes.Buffer
		c.Stdout = &stdoutBuf
		c.Stderr = &stderrBuf
		if rErr := c.Run(); rErr != nil {
			t.Fatalf("plugin hook %s failed: %v\nstdout: %s\nstderr: %s", scriptRel, rErr, stdoutBuf.String(), stderrBuf.String())
		}
		var parsed map[string]any
		if err := json.Unmarshal(bytes.TrimSpace(stdoutBuf.Bytes()), &parsed); err != nil {
			t.Fatalf("invalid hook JSON from %s: %v\n%s", scriptRel, err, stdoutBuf.String())
		}
		return parsed, stderrBuf.String()
	}
	runPluginScript := func(scriptRel string, payload map[string]any, extraEnv ...string) map[string]any {
		res, _ := runPluginScriptWithStderr(scriptRel, payload, extraEnv...)
		return res
	}

	// Safety guard blocks destructive command & .env (including rm -rf /*, rm -fr ~, PowerShell path-first Remove-Item,
	// and relative credential paths) while explicitly returning {"decision":"allow"} on harmless calls.
	for _, dangerousCmd := range []string{
		"git push --force origin main",
		"rm -rf /*",
		"rm -fr ~",
		`Remove-Item C:\* -Recurse -Force`,
	} {
		if res := runPluginScript("./scripts/safety_guard.cjs", map[string]any{
			"toolCall": map[string]any{"name": "run_command", "args": map[string]any{"CommandLine": dangerousCmd}},
		}); res["decision"] != "force_ask" {
			t.Fatalf("expected force_ask on %q, got %v", dangerousCmd, res)
		}
	}
	for _, safeCmd := range []string{"git status", "rm -rf ./dist", "git push --force-with-lease origin main"} {
		if res := runPluginScript("./scripts/safety_guard.cjs", map[string]any{
			"toolCall": map[string]any{"name": "run_command", "args": map[string]any{"CommandLine": safeCmd}},
		}); res["decision"] != "allow" {
			t.Fatalf("expected decision=allow on harmless %q, got %v", safeCmd, res)
		}
	}
	for _, sensitivePath := range []string{"/repo/.env", ".npmrc", ".ssh/id_ed25519"} {
		if res := runPluginScript("./scripts/safety_guard.cjs", map[string]any{
			"toolCall": map[string]any{"name": "read_file", "args": map[string]any{"Path": sensitivePath}},
		}); res["decision"] != "force_ask" {
			t.Fatalf("expected force_ask on %q access, got %v", sensitivePath, res)
		}
	}
	if res := runPluginScript("./scripts/safety_guard.cjs", map[string]any{
		"toolCall": map[string]any{"name": "read_file", "args": map[string]any{"Path": "/repo/.env.example"}},
	}); res["decision"] != "allow" {
		t.Fatalf("expected decision=allow on .env.example, got %v", res)
	}

	// Stop task_notify scans backward beyond 64 KB so long turns (>64 KB output) still fire notifications.
	longTr := filepath.Join(t.TempDir(), "transcript.jsonl")
	oldStart := time.Now().Add(-95 * time.Second).UTC().Format(time.RFC3339)
	bigPad := strings.Repeat("x", 90000)
	longLines := strings.Join([]string{
		`{"step_index":0,"type":"USER_INPUT","created_at":"` + oldStart + `","content":"Long build"}`,
		`{"step_index":1,"type":"PLANNER_RESPONSE","content":"` + bigPad + `"}`,
	}, "\n") + "\n"
	if err := os.WriteFile(longTr, []byte(longLines), 0o600); err != nil {
		t.Fatal(err)
	}
	if res, notifyStderr := runPluginScriptWithStderr("./scripts/task_notify.cjs", map[string]any{
		"terminationReason": "NO_TOOL_CALL", "fullyIdle": true, "transcriptPath": longTr,
	}, "REGRAVITY_NOTIFY_DRY_RUN=1"); len(res) != 0 || !strings.Contains(notifyStderr, "[dry-run] Antigravity finished your task") {
		t.Fatalf("expected task_notify to locate USER_INPUT beyond 64 KB and fire dry-run notification, res=%v stderr=%q", res, notifyStderr)
	}
	// Repeating Stop on the same turn (e.g. both plugin + global desktop hook active) must deduplicate via regravity_notify_state.json.
	if resDup, dupStderr := runPluginScriptWithStderr("./scripts/task_notify.cjs", map[string]any{
		"terminationReason": "NO_TOOL_CALL", "fullyIdle": true, "transcriptPath": longTr,
	}, "REGRAVITY_NOTIFY_DRY_RUN=1"); len(resDup) != 0 || strings.Contains(dupStderr, "[dry-run]") {
		t.Fatalf("expected second task_notify run on same turn to deduplicate, res=%v stderr=%q", resDup, dupStderr)
	}

	// Rehydrate hook respects memoryAidEnabled=false -> {}, then true -> injectSteps;
	// safety_guard with both switches disabled must still emit {"decision":"allow"}.
	toggleConvDir := t.TempDir()
	toggleTr := filepath.Join(toggleConvDir, "transcript.jsonl")
	if err := os.WriteFile(toggleTr, []byte(trData), 0o600); err != nil {
		t.Fatal(err)
	}
	if disabledRes := runPluginScript("./scripts/rehydrate.cjs", map[string]any{"transcriptPath": toggleTr}); len(disabledRes) != 0 {
		t.Fatalf("expected {} when memoryAidEnabled=false in PLUGIN_DATA/settings.json, got %v", disabledRes)
	}
	if err := os.WriteFile(filepath.Join(dataDir, "settings.json"), []byte(`{"version":1,"memoryAidEnabled":true,"guardDangerousCommands":false,"guardSensitiveFiles":false}`+"\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	if disabledGuard := runPluginScript("./scripts/safety_guard.cjs", map[string]any{
		"toolCall": map[string]any{"name": "read_file", "args": map[string]any{"Path": "/repo/.env"}},
	}); disabledGuard["decision"] != "allow" {
		t.Fatalf("expected decision=allow when safety guard switches are disabled, got %v", disabledGuard)
	}
	if enabledRes := runPluginScript("./scripts/rehydrate.cjs", map[string]any{"transcriptPath": toggleTr}); len(enabledRes["injectSteps"].([]any)) != 1 {
		t.Fatalf("expected injection once memoryAidEnabled=true again, got %v", enabledRes)
	}
}

func TestDesktopHookExtrasLifecycle(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not installed")
	}
	svc := newTestService(t)
	hooksConfigDir := t.TempDir()
	svc.HooksDir = hooksConfigDir

	// Coexists cleanly with regravity-compact-rehydrate in hooks.json.
	if _, err := svc.SetRehydrateEnabled(true); err != nil {
		t.Fatalf("SetRehydrateEnabled(true): %v", err)
	}
	st, err := svc.SetHookExtras(HookExtrasConfig{
		NotifyOnComplete:       true,
		NotifyMinSeconds:       15,
		NotifySound:            false,
		GuardDangerousCommands: true,
		GuardSensitiveFiles:    true,
	})
	if err != nil {
		t.Fatalf("SetHookExtras: %v", err)
	}
	if !st.NotifyOnComplete || st.NotifyMinSeconds != 15 || st.NotifySound || !st.GuardDangerousCommands || !st.GuardSensitiveFiles {
		t.Fatalf("unexpected HookExtrasStatus: %+v", st)
	}

	// Verify script reads sibling regravity_hooks_settings.json when PLUGIN_DATA is unset.
	guardScriptPath := filepath.Join(hooksConfigDir, "hooks", safetyGuardScriptName)
	blocked := runHookCommand(t, "node", guardScriptPath, map[string]any{
		"toolCall": map[string]any{"name": "run_command", "args": map[string]any{"CommandLine": "git reset --hard HEAD~1"}},
	})
	if blocked["decision"] != "force_ask" {
		t.Fatalf("expected force_ask from global desktop safety guard, got %v", blocked)
	}

	// Disabling guard rails removes regravity-safety-guard from hooks.json while preserving rehydrate and notify.
	st2, err := svc.SetHookExtras(HookExtrasConfig{
		NotifyOnComplete:       true,
		NotifyMinSeconds:       15,
		NotifySound:            false,
		GuardDangerousCommands: false,
		GuardSensitiveFiles:    false,
	})
	if err != nil {
		t.Fatalf("SetHookExtras disable guards: %v", err)
	}
	if st2.GuardDangerousCommands || st2.GuardSensitiveFiles || !st2.NotifyOnComplete {
		t.Fatalf("unexpected status after disabling guards: %+v", st2)
	}
	rehydrateSt, err := svc.GetRehydrateStatus()
	if err != nil || !rehydrateSt.Enabled {
		t.Fatalf("expected rehydrate hook untouched, got %+v err=%v", rehydrateSt, err)
	}
}

func TestRehydrateHookInjectsPinnedMemory(t *testing.T) {
	sid := "dddddddd-1111-2222-3333-444444444444"
	otherSid := "eeeeeeee-1111-2222-3333-444444444444"
	convDir := filepath.Join(t.TempDir(), "brain", sid, ".system_generated", "logs")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	trPath := filepath.Join(convDir, "transcript.jsonl")
	trData := strings.Join([]string{
		`{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-16T01:00:00Z","content":"Keep tests green"}`,
		`{"step_index":1,"type":"CHECKPOINT","summary":"Compacted earlier context."}`,
		`{"step_index":2,"type":"USER_INPUT","created_at":"2026-12-16T01:05:00Z","content":"Continue"}`,
	}, "\n") + "\n"
	if err := os.WriteFile(trPath, []byte(trData), 0o600); err != nil {
		t.Fatal(err)
	}

	bmPath := filepath.Join(t.TempDir(), "session-bookmarks.json")
	bmPayload := `{
  "version": 1,
  "bookmarks": [
    {
      "id": "p1",
      "sessionId": "` + sid + `",
      "stepIndex": -1,
      "role": "note",
      "pinnedToMemory": true,
      "excerpt": "Never break --message-pins CLI flag; token=sk-secret12345678901234567890",
      "note": "CLI rule"
    },
    {
      "id": "p2",
      "sessionId": "` + sid + `",
      "stepIndex": 0,
      "role": "user",
      "pinnedToMemory": false,
      "excerpt": "Ignored non-memory bookmark",
      "note": "Do not inject"
    },
    {
      "id": "p3",
      "sessionId": "` + otherSid + `",
      "stepIndex": -1,
      "role": "note",
      "pinnedToMemory": true,
      "excerpt": "Other session rule must not leak",
      "note": "Other session"
    }
  ]
}
`
	if err := os.WriteFile(bmPath, []byte(bmPayload), 0o600); err != nil {
		t.Fatal(err)
	}

	type runtimeSpec struct {
		name   string
		script []byte
		ext    string
		cmd    func(string) (string, []string)
	}
	specs := []runtimeSpec{
		{
			name:   "node",
			script: rehydrateNodeScript,
			ext:    ".cjs",
			cmd: func(p string) (string, []string) {
				bin, err := exec.LookPath("node")
				if err != nil {
					return "", nil
				}
				return bin, []string{p}
			},
		},
		{
			name:   "python",
			script: rehydratePythonScript,
			ext:    ".py",
			cmd: func(p string) (string, []string) {
				for _, name := range []string{"python", "python3"} {
					if bin, err := exec.LookPath(name); err == nil {
						return bin, []string{p}
					}
				}
				return "", nil
			},
		},
		{
			name:   "powershell",
			script: rehydratePowerShellScript,
			ext:    ".ps1",
			cmd: func(p string) (string, []string) {
				if bin, err := exec.LookPath("powershell"); err == nil {
					return bin, []string{"-NoProfile", "-ExecutionPolicy", "Bypass", "-File", p}
				}
				return "", nil
			},
		},
	}

	ranAny := false
	for _, spec := range specs {
		t.Run(spec.name, func(t *testing.T) {
			runDir := t.TempDir()
			scriptPath := filepath.Join(runDir, "rehydrate"+spec.ext)
			if err := os.WriteFile(scriptPath, spec.script, 0o700); err != nil {
				t.Fatal(err)
			}
			bin, args := spec.cmd(scriptPath)
			if bin == "" {
				t.Skipf("%s not available", spec.name)
			}
			ranAny = true
			// Use isolated state dir per runtime so checkpoint watermark doesn't deduplicate across subtests.
			subConvDir := filepath.Join(t.TempDir(), "brain", sid, ".system_generated", "logs")
			if err := os.MkdirAll(subConvDir, 0o755); err != nil {
				t.Fatal(err)
			}
			subTr := filepath.Join(subConvDir, "transcript.jsonl")
			if err := os.WriteFile(subTr, []byte(trData), 0o600); err != nil {
				t.Fatal(err)
			}
			payload, _ := json.Marshal(map[string]any{"transcriptPath": subTr, "conversationId": sid})
			ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
			defer cancel()
			cmd := exec.CommandContext(ctx, bin, args...)
			cmd.Stdin = bytes.NewReader(payload)
			cmd.Env = append(os.Environ(), "REGRAVITY_BOOKMARKS_PATH="+bmPath)
			hideWindow(cmd)
			out, err := cmd.CombinedOutput()
			if err != nil {
				t.Fatalf("%s hook failed: %v\n%s", spec.name, err, out)
			}
			var parsed map[string]any
			if err := json.Unmarshal(bytes.TrimSpace(out), &parsed); err != nil {
				t.Fatalf("%s invalid JSON output: %v\n%s", spec.name, err, out)
			}
			steps, ok := parsed["injectSteps"].([]any)
			if !ok || len(steps) != 1 {
				t.Fatalf("%s expected 1 injectSteps entry, got %v", spec.name, parsed)
			}
			msg, _ := steps[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			if !strings.Contains(msg, "### Pinned Constraints & Decisions (User-Pinned)") {
				t.Fatalf("%s missing pinned constraints section:\n%s", spec.name, msg)
			}
			if !strings.Contains(msg, "Never break --message-pins CLI flag") {
				t.Fatalf("%s missing pinned rule text:\n%s", spec.name, msg)
			}
			if strings.Contains(msg, "sk-secret12345678901234567890") {
				t.Fatalf("%s leaked secret in pinned rule:\n%s", spec.name, msg)
			}
			if strings.Contains(msg, "Ignored non-memory bookmark") || strings.Contains(msg, "Other session rule must not leak") {
				t.Fatalf("%s injected non-memory or foreign-session bookmark:\n%s", spec.name, msg)
			}
		})
	}
	if !ranAny {
		t.Skip("no hook runtime available")
	}
}

func TestRehydrateHookLivePinsDeltaSync(t *testing.T) {
	sid := "ffffffff-2222-3333-4444-555555555555"
	trData := strings.Join([]string{
		`{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-16T02:00:00Z","content":"Work on live pin sync"}`,
		`{"step_index":1,"type":"PLANNER_RESPONSE","created_at":"2026-12-16T02:01:00Z","content":"Sure."}`,
	}, "\n") + "\n"

	type runtimeSpec struct {
		name   string
		script []byte
		ext    string
		cmd    func(string) (string, []string)
	}
	specs := []runtimeSpec{
		{
			name:   "node",
			script: rehydrateNodeScript,
			ext:    ".cjs",
			cmd: func(p string) (string, []string) {
				bin, err := exec.LookPath("node")
				if err != nil {
					return "", nil
				}
				return bin, []string{p}
			},
		},
		{
			name:   "python",
			script: rehydratePythonScript,
			ext:    ".py",
			cmd: func(p string) (string, []string) {
				for _, name := range []string{"python", "python3"} {
					if bin, err := exec.LookPath(name); err == nil {
						return bin, []string{p}
					}
				}
				return "", nil
			},
		},
		{
			name:   "powershell",
			script: rehydratePowerShellScript,
			ext:    ".ps1",
			cmd: func(p string) (string, []string) {
				if bin, err := exec.LookPath("powershell"); err == nil {
					return bin, []string{"-NoProfile", "-ExecutionPolicy", "Bypass", "-File", p}
				}
				return "", nil
			},
		},
	}

	ranAny := false
	for _, spec := range specs {
		t.Run(spec.name, func(t *testing.T) {
			runDir := t.TempDir()
			scriptPath := filepath.Join(runDir, "rehydrate"+spec.ext)
			if err := os.WriteFile(scriptPath, spec.script, 0o700); err != nil {
				t.Fatal(err)
			}
			bin, args := spec.cmd(scriptPath)
			if bin == "" {
				t.Skipf("%s not available", spec.name)
			}
			ranAny = true

			subConvDir := filepath.Join(t.TempDir(), "brain", sid, ".system_generated", "logs")
			if err := os.MkdirAll(subConvDir, 0o755); err != nil {
				t.Fatal(err)
			}
			subTr := filepath.Join(subConvDir, "transcript.jsonl")
			if err := os.WriteFile(subTr, []byte(trData), 0o600); err != nil {
				t.Fatal(err)
			}
			bmPath := filepath.Join(t.TempDir(), "session-bookmarks.json")
			invoke := func() map[string]any {
				payload, _ := json.Marshal(map[string]any{"transcriptPath": subTr, "conversationId": sid})
				ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
				defer cancel()
				c := exec.CommandContext(ctx, bin, args...)
				c.Stdin = bytes.NewReader(payload)
				c.Env = append(os.Environ(), "REGRAVITY_BOOKMARKS_PATH="+bmPath)
				hideWindow(c)
				out, err := c.CombinedOutput()
				if err != nil {
					t.Fatalf("%s hook failed: %v\n%s", spec.name, err, out)
				}
				var parsed map[string]any
				if err := json.Unmarshal(bytes.TrimSpace(out), &parsed); err != nil {
					t.Fatalf("%s invalid JSON output: %v\n%s", spec.name, err, out)
				}
				return parsed
			}

			// 1. No compaction & no bookmarks -> empty {}
			if r1 := invoke(); len(r1) != 0 {
				t.Fatalf("%s expected {} before any pins, got %v", spec.name, r1)
			}

			// 2. User pins a constraint mid-conversation (no compaction) -> live delta injected once
			bm1 := `{"version":1,"bookmarks":[{"id":"live-1","sessionId":"` + sid + `","stepIndex":-1,"role":"note","pinnedToMemory":true,"note":"API freeze","excerpt":"Do not rename flags; key=sk-live12345678901234567890"}]}`
			if err := os.WriteFile(bmPath, []byte(bm1), 0o600); err != nil {
				t.Fatal(err)
			}
			r2 := invoke()
			steps2, _ := r2["injectSteps"].([]any)
			if len(steps2) != 1 {
				t.Fatalf("%s expected live delta injection after new pin, got %v", spec.name, r2)
			}
			msg2, _ := steps2[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			if !strings.Contains(msg2, "[Regravity Pinned Constraints Updated]") || !strings.Contains(msg2, "API freeze") || strings.Contains(msg2, "sk-live12345678901234567890") {
				t.Fatalf("%s unexpected live delta payload:\n%s", spec.name, msg2)
			}

			// 3. Subsequent turn with unchanged bookmarks -> fast-path empty {}
			if r3 := invoke(); len(r3) != 0 {
				t.Fatalf("%s expected {} when bookmarks unchanged, got %v", spec.name, r3)
			}

			// 4. Clearing all pins -> single removal notice, then {}
			if err := os.WriteFile(bmPath, []byte(`{"version":1,"bookmarks":[]}`), 0o600); err != nil {
				t.Fatal(err)
			}
			r4 := invoke()
			steps4, _ := r4["injectSteps"].([]any)
			if len(steps4) != 1 {
				t.Fatalf("%s expected removal notice when all pins cleared, got %v", spec.name, r4)
			}
			msg4, _ := steps4[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			if !strings.Contains(msg4, "removed by the user") {
				t.Fatalf("%s unexpected removal notice:\n%s", spec.name, msg4)
			}
			if r5 := invoke(); len(r5) != 0 {
				t.Fatalf("%s expected {} after removal notice already sent, got %v", spec.name, r5)
			}
		})
	}
	if !ranAny {
		t.Skip("no hook runtime available")
	}
}
