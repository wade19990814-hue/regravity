package core

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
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
			// Fill each request to the per-item limit to exercise the total budget.
			for i := range 10 {
				filterLines[i] = strings.Replace(filterLines[i], "</USER_REQUEST>", strings.Repeat("x", 240)+"</USER_REQUEST>", 1)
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
				"Verify any missing instructions",
				"- (… #2 omitted …)",
				"- (#4) Turn 4",
				"- (#9) Turn 9",
				"- (#10) Turn 10",
			} {
				if !strings.Contains(fMsg, want) {
					t.Fatalf("expected %q in filtered prompt list (%s), got:\n%s", want, tc.runtime, fMsg)
				}
			}
			if strings.Contains(fMsg, "(#2)") || !strings.Contains(fMsg, "(#3)") {
				t.Fatalf("expected only the oldest middle request to be omitted: %s", fMsg)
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

			// Short requests still fit even when more than eight turns are substantive.
			shortTr := filepath.Join(t.TempDir(), "transcript.jsonl")
			shortLines := append([]string{}, ackLines[:6]...)
			for i := 6; i < 12; i++ {
				shortLines = append(shortLines, fmt.Sprintf(`{"step_index":%d,"type":"USER_INPUT","content":"<USER_REQUEST>Check item %d</USER_REQUEST>"}`, i, i))
			}
			shortLines = append(shortLines, `{"step_index":12,"type":"CHECKPOINT"}`)
			if err := os.WriteFile(shortTr, []byte(strings.Join(shortLines, "\n")+"\n"), 0o600); err != nil {
				t.Fatal(err)
			}
			shortRes := runHookCommand(t, tc.runtime, scriptPath, map[string]any{"transcriptPath": shortTr})
			if got := fmt.Sprint(shortRes); !strings.Contains(got, "(#2) 改做 B，不要发布 A") || strings.Contains(got, "Verify any missing instructions") {
				t.Fatalf("expected complete short history: %v", shortRes)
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
		GuardDangerousCommands: true,
		GuardSensitiveFiles:    true,
	})
	if err != nil {
		t.Fatalf("SetHookExtras: %v", err)
	}
	if !st.GuardDangerousCommands || !st.GuardSensitiveFiles {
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

	// Verify RefreshHookExtrasIfEnabled refreshes an outdated safetyGuardToolMatcher in hooks.json.
	hooksPath := filepath.Join(hooksConfigDir, "hooks.json")
	outdatedHooks, _, err := readHooksJSON(hooksPath)
	if err != nil {
		t.Fatal(err)
	}
	outdatedHooks[SafetyGuardHookName] = json.RawMessage(`{"enabled":true,"PreToolUse":[{"matcher":"run_command","hooks":[{"type":"command","command":"node hooks/regravity_safety_guard.cjs","timeout":5}]}]}`)
	outdatedEnc, err := json.MarshalIndent(outdatedHooks, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(hooksPath, append(outdatedEnc, '\n'), 0o600); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.RefreshHookExtrasIfEnabled(); err != nil {
		t.Fatalf("RefreshHookExtrasIfEnabled (matcher sync): %v", err)
	}
	refreshedHooks, _, err := readHooksJSON(hooksPath)
	if err != nil {
		t.Fatal(err)
	}
	var refreshedGuard safetyGuardHookEntry
	if err := json.Unmarshal(refreshedHooks[SafetyGuardHookName], &refreshedGuard); err != nil || len(refreshedGuard.PreToolUse) != 1 || refreshedGuard.PreToolUse[0].Matcher != safetyGuardToolMatcher {
		t.Fatalf("expected safetyGuardToolMatcher refreshed, got %+v err=%v", refreshedGuard, err)
	}

	// Disabling guard rails removes regravity-safety-guard from hooks.json while preserving rehydrate.
	st2, err := svc.SetHookExtras(HookExtrasConfig{
		GuardDangerousCommands: false,
		GuardSensitiveFiles:    false,
	})
	if err != nil {
		t.Fatalf("SetHookExtras disable guards: %v", err)
	}
	if st2.GuardDangerousCommands || st2.GuardSensitiveFiles {
		t.Fatalf("unexpected status after disabling guards: %+v", st2)
	}
	rehydrateSt, err := svc.GetRehydrateStatus()
	if err != nil || !rehydrateSt.Enabled {
		t.Fatalf("expected rehydrate hook untouched, got %+v err=%v", rehydrateSt, err)
	}

	// Simulate an existing installation with the retired regravity-task-notify hook and verify RefreshHookExtrasIfEnabled cleans it up.
	legacyScriptPath := filepath.Join(hooksConfigDir, "hooks", legacyTaskNotifyScriptName)
	if err := os.WriteFile(legacyScriptPath, []byte("// legacy\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	rawHooks, _, err := readHooksJSON(hooksPath)
	if err != nil {
		t.Fatal(err)
	}
	rawHooks[legacyTaskNotifyHookName] = json.RawMessage(`{"enabled":true,"Stop":[{"type":"command","command":"node hooks/regravity_task_notify.cjs","timeout":5}]}`)
	enc, err := json.MarshalIndent(rawHooks, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(hooksPath, append(enc, '\n'), 0o600); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.RefreshHookExtrasIfEnabled(); err != nil {
		t.Fatalf("RefreshHookExtrasIfEnabled: %v", err)
	}
	afterHooks, _, err := readHooksJSON(hooksPath)
	if err != nil {
		t.Fatal(err)
	}
	if _, stillPresent := afterHooks[legacyTaskNotifyHookName]; stillPresent {
		t.Fatalf("expected retired %s entry to be pruned from hooks.json", legacyTaskNotifyHookName)
	}
	if _, err := os.Stat(legacyScriptPath); !os.IsNotExist(err) {
		t.Fatalf("expected retired %s script to be removed, stat err=%v", legacyTaskNotifyScriptName, err)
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

			// 5. One-shot inject (injectMode="once") injects once, auto-resets on disk to "off", then next turn returns {}
			bmOnce := `{"version":1,"bookmarks":[{"id":"once-1","sessionId":"` + sid + `","stepIndex":0,"role":"assistant","injectMode":"once","pinnedToMemory":false,"note":"Check this","excerpt":"Use mutex on refreshToken()"}]}`
			if err := os.WriteFile(bmPath, []byte(bmOnce), 0o600); err != nil {
				t.Fatal(err)
			}
			r6 := invoke()
			steps6, _ := r6["injectSteps"].([]any)
			if len(steps6) != 1 {
				t.Fatalf("%s expected one-shot reference injection, got %v", spec.name, r6)
			}
			msg6, _ := steps6[0].(map[string]any)["systemMessage"].(map[string]any)["systemMessage"].(string)
			if !strings.Contains(msg6, "[Regravity Context Reference]") || !strings.Contains(msg6, "Use mutex on refreshToken()") {
				t.Fatalf("%s unexpected one-shot payload:\n%s", spec.name, msg6)
			}
			rawAfter, err := os.ReadFile(bmPath)
			if err != nil {
				t.Fatal(err)
			}
			if !strings.Contains(string(rawAfter), `"injectMode": "off"`) {
				t.Fatalf("%s expected one-shot bookmark to auto-reset to off on disk, got:\n%s", spec.name, string(rawAfter))
			}
			if r7 := invoke(); len(r7) != 0 {
				t.Fatalf("%s expected {} on next turn after one-shot consumed, got %v", spec.name, r7)
			}

			// 6. One-shot consume waits for sibling .lock and preserves concurrent bookmark additions.
			bmOnce2 := `{"version":1,"bookmarks":[{"id":"once-2","sessionId":"` + sid + `","stepIndex":1,"role":"assistant","injectMode":"once","pinnedToMemory":false,"note":"Lock check","excerpt":"Wait for lock before resetting"}]}`
			if err := os.WriteFile(bmPath, []byte(bmOnce2), 0o600); err != nil {
				t.Fatal(err)
			}
			lockPath := bmPath + ".lock"
			if err := os.WriteFile(lockPath, []byte("test-holder"), 0o600); err != nil {
				t.Fatal(err)
			}
			releaseDone := make(chan error, 1)
			go func() {
				time.Sleep(120 * time.Millisecond)
				bmConcurrent := `{"version":1,"bookmarks":[{"id":"once-2","sessionId":"` + sid + `","stepIndex":1,"role":"assistant","injectMode":"once","pinnedToMemory":false,"note":"Lock check","excerpt":"Wait for lock before resetting"},{"id":"ext-keep","sessionId":"` + sid + `","stepIndex":-1,"role":"note","injectMode":"off","pinnedToMemory":false,"note":"Concurrent","excerpt":"Must survive once reset"}]}`
				if err := os.WriteFile(bmPath, []byte(bmConcurrent), 0o600); err != nil {
					releaseDone <- err
					_ = os.Remove(lockPath)
					return
				}
				releaseDone <- os.Remove(lockPath)
			}()
			r8 := invoke()
			if err := <-releaseDone; err != nil {
				t.Fatalf("%s concurrent lock writer failed: %v", spec.name, err)
			}
			steps8, _ := r8["injectSteps"].([]any)
			if len(steps8) != 1 {
				t.Fatalf("%s expected one-shot injection under lock contention, got %v", spec.name, r8)
			}
			rawFinal, err := os.ReadFile(bmPath)
			if err != nil {
				t.Fatal(err)
			}
			if !strings.Contains(string(rawFinal), `"id": "ext-keep"`) || !strings.Contains(string(rawFinal), `"injectMode": "off"`) {
				t.Fatalf("%s expected concurrent bookmark preserved and once-2 reset to off, got:\n%s", spec.name, string(rawFinal))
			}
		})
	}
	if !ranAny {
		t.Skip("no hook runtime available")
	}
}

func TestRehydrateOnceBudget(t *testing.T) {
	for _, compact := range []bool{false, true} {
		t.Run(fmt.Sprintf("compact=%t", compact), func(t *testing.T) {
			dir := t.TempDir()
			script := filepath.Join(dir, rehydrateScriptName)
			tr := filepath.Join(dir, "transcript.jsonl")
			bm := filepath.Join(dir, "session-bookmarks.json")
			t.Setenv("REGRAVITY_BOOKMARKS_PATH", bm)
			t.Setenv("REGRAVITY_REHYDRATE_MAX_BYTES", "4096")
			t.Setenv("PLUGIN_DATA", "")
			t.Setenv("LOCALAPPDATA", dir)
			t.Setenv("HOME", dir)
			t.Setenv("XDG_CACHE_HOME", dir)
			transcript := `{"type":"USER_INPUT","content":"Review changes"}` + "\n"
			if compact {
				transcript += `{"type":"CHECKPOINT","step_index":1}` + "\n"
			}
			if err := os.WriteFile(tr, []byte(transcript), 0o600); err != nil {
				t.Fatal(err)
			}
			if err := os.WriteFile(script, rehydrateNodeScript, 0o700); err != nil {
				t.Fatal(err)
			}
			const sid = "budget-test"
			var pins []map[string]any
			// File order differs from injection order. Two 405-character excerpts
			// exceed 2400 UTF-8 bytes. Always pins also pressure the recovery budget.
			for _, i := range []int{3, 1, 2, 4, 5} {
				mode := "once"
				if i > 3 {
					mode = "always"
				}
				pins = append(pins, map[string]any{
					"id": fmt.Sprintf("id%d", i), "sessionId": sid, "createdAtMs": i, "injectMode": mode,
					"excerpt": fmt.Sprintf("REF%d-", i) + strings.Repeat("验", 405),
					"note":    strings.Repeat("文", 100),
				})
			}
			data, err := json.Marshal(map[string]any{"bookmarks": pins})
			if err != nil {
				t.Fatal(err)
			}
			if err := os.WriteFile(bm, data, 0o600); err != nil {
				t.Fatal(err)
			}
			payload := map[string]any{"transcriptPath": tr, "conversationId": sid}
			for n := 1; n <= 3; n++ {
				res := runHookCommand(t, "node", script, payload)
				out := fmt.Sprint(res["injectSteps"])
				if compact && n == 2 && !strings.Contains(out, "REF5-") {
					t.Fatalf("missing deferred always pin after recovery: %s", out)
				}
				raw, err := os.ReadFile(bm)
				if err != nil {
					t.Fatal(err)
				}
				var saved struct {
					Bookmarks []struct {
						CreatedAtMs int
						InjectMode  string
					}
				}
				if err := json.Unmarshal(raw, &saved); err != nil {
					t.Fatal(err)
				}
				if len(saved.Bookmarks) != len(pins) {
					t.Fatal("missing bookmarks")
				}
				for _, pin := range saved.Bookmarks {
					i := pin.CreatedAtMs
					want := "once"
					if i > 3 {
						want = "always"
					} else if i <= n {
						want = "off"
					}
					if pin.InjectMode != want || (i <= 3 && strings.Contains(out, fmt.Sprintf("REF%d-", i)) != (i == n)) {
						t.Fatalf("call %d, pin %d: mode %s, expected %s, output %s", n, i, pin.InjectMode, want, out)
					}
				}
			}
			if res := runHookCommand(t, "node", script, payload); len(res) != 0 {
				t.Fatalf("repeated injection after all batches: %v", res)
			}
		})
	}
}

func TestRehydrateMigratesLegacyPythonHook(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not installed")
	}
	hooksDir := t.TempDir()
	svc := &Service{HooksDir: hooksDir}

	legacyScript := filepath.Join(hooksDir, "hooks", "regravity_compact_rehydrate.py")
	if err := os.MkdirAll(filepath.Dir(legacyScript), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(legacyScript, []byte("# legacy python hook\n"), 0o700); err != nil {
		t.Fatal(err)
	}
	hooksJSON := `{"regravity-compact-rehydrate":{"enabled":true,"PreInvocation":[{"type":"command","command":"python3 hooks/regravity_compact_rehydrate.py","timeout":10}]}}`
	if err := os.WriteFile(filepath.Join(hooksDir, "hooks.json"), []byte(hooksJSON), 0o600); err != nil {
		t.Fatal(err)
	}

	st, err := svc.RefreshRehydrateIfEnabled()
	if err != nil {
		t.Fatalf("RefreshRehydrateIfEnabled: %v", err)
	}
	if !st.Enabled || st.Runtime != "node" || filepath.Base(st.ScriptPath) != rehydrateScriptName {
		t.Fatalf("expected migration to node runtime, got %+v", st)
	}
	if _, err := os.Stat(legacyScript); !os.IsNotExist(err) {
		t.Fatalf("expected legacy python hook to be removed, stat err=%v", err)
	}
	if _, err := os.Stat(st.ScriptPath); err != nil {
		t.Fatalf("expected migrated node hook to exist: %v", err)
	}
}

func TestRehydrateBookmarkSignatureIgnoresMissingPluginDataFile(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not installed")
	}
	tmp := t.TempDir()
	scriptPath := filepath.Join(tmp, "rehydrate.cjs")
	if err := os.WriteFile(scriptPath, rehydrateNodeScript, 0o700); err != nil {
		t.Fatal(err)
	}
	transcriptPath := filepath.Join(tmp, "transcript.jsonl")
	if err := os.WriteFile(transcriptPath, []byte(`{"type":"user","content":"hello"}`+"\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	bookmarksPath := filepath.Join(tmp, "session-bookmarks.json")
	if err := os.WriteFile(bookmarksPath, []byte(`{"version":1,"bookmarks":[]}`), 0o600); err != nil {
		t.Fatal(err)
	}
	pluginDataDir := filepath.Join(tmp, "plugin-data")
	if err := os.MkdirAll(pluginDataDir, 0o755); err != nil {
		t.Fatal(err)
	}
	statePath := filepath.Join(tmp, "regravity_rehydrate_state.json")
	payloadBytes, _ := json.Marshal(map[string]any{"conversationId": "conv-sig-test", "transcriptPath": transcriptPath})
	payload := string(payloadBytes)

	runHook := func(withPluginData bool) {
		t.Helper()
		cmd := exec.Command("node", scriptPath)
		cmd.Stdin = strings.NewReader(payload)
		env := []string{
			"REGRAVITY_BOOKMARKS_PATH=" + bookmarksPath,
			"LOCALAPPDATA=" + tmp,
			"XDG_CACHE_HOME=" + tmp,
		}
		for _, kv := range os.Environ() {
			upper := strings.ToUpper(kv)
			if strings.HasPrefix(upper, "PLUGIN_DATA=") ||
				strings.HasPrefix(upper, "REGRAVITY_BOOKMARKS_PATH=") ||
				strings.HasPrefix(upper, "LOCALAPPDATA=") ||
				strings.HasPrefix(upper, "XDG_CACHE_HOME=") {
				continue
			}
			env = append(env, kv)
		}
		if withPluginData {
			env = append(env, "PLUGIN_DATA="+pluginDataDir)
		}
		cmd.Env = env
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("node rehydrate.cjs failed: %v\n%s", err, string(out))
		}
	}

	// First run without PLUGIN_DATA (global hook) creates the state file.
	runHook(false)
	beforeBytes, err := os.ReadFile(statePath)
	if err != nil {
		t.Fatalf("read state after first run: %v", err)
	}
	// Second run with PLUGIN_DATA (plugin hook, missing bookmarks.json) must hit fast path without rewriting state.
	runHook(true)
	afterBytes, err := os.ReadFile(statePath)
	if err != nil {
		t.Fatalf("read state after second run: %v", err)
	}
	if !bytes.Equal(beforeBytes, afterBytes) {
		t.Fatalf("expected state file unchanged across global/plugin runs when PLUGIN_DATA/bookmarks.json is absent:\nbefore=%s\nafter=%s", string(beforeBytes), string(afterBytes))
	}
}
