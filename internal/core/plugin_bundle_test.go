package core

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
	"time"
)

func TestStandaloneRegravityPluginBundle(t *testing.T) {
	// Run independently of the developer's installed global hooks.
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	t.Setenv("LOCALAPPDATA", home)
	t.Setenv("XDG_CACHE_HOME", home)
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

	// 2. Validate root hooks.json (PreInvocation + PreToolUse), skill, and byte-identical scripts.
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
	if _, hasRetired := hooksMap[legacyTaskNotifyHookName]; hasRetired {
		t.Fatalf("retired %s entry must not exist in plugin hooks.json", legacyTaskNotifyHookName)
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
	pluginSharedUI, err := os.ReadFile(filepath.Join(pluginDir, "server", "shared-ui.js"))
	if err != nil {
		t.Fatalf("read plugin server/shared-ui.js: %v", err)
	}
	desktopSharedUI, err := os.ReadFile(filepath.Join("..", "..", "frontend", "dist", "shared-ui.js"))
	if err != nil {
		t.Fatalf("read frontend/dist/shared-ui.js: %v", err)
	}
	if !bytes.Equal(pluginSharedUI, desktopSharedUI) {
		t.Fatal("plugins/regravity/server/shared-ui.js drifted from frontend/dist/shared-ui.js")
	}
	trashBytes, err := os.ReadFile(filepath.Join(pluginDir, "server", "trash.mjs"))
	if err != nil {
		t.Fatalf("read plugin server/trash.mjs: %v", err)
	}
	trashText := string(trashBytes)
	if !strings.Contains(trashText, "Shell.Application") || !strings.Contains(trashText, "osascript") || !strings.Contains(trashText, "gio") {
		t.Fatal("plugins/regravity/server/trash.mjs missing cross-platform OS Trash backends")
	}
	for _, forbidden := range []string{"unlinkSync", "rmSync", "Remove-Item"} {
		if strings.Contains(trashText, forbidden) {
			t.Fatalf("plugins/regravity/server/trash.mjs must not permanently delete files (found %q)", forbidden)
		}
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
	for i := 3; i <= 12; i++ {
		sessionTr += fmt.Sprintf("{\"step_index\":%d,\"type\":\"USER_INPUT\",\"content\":\"<USER_REQUEST>Check item %d</USER_REQUEST>\"}\n", i, i)
	}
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
		`{"jsonrpc":"2.0","id":10,"method":"tools/call","params":{"name":"app_set_settings","arguments":{"memoryAidEnabled":false,"guardDangerousCommands":true,"guardSensitiveFiles":true}}}`,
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
	for _, want := range []string{"- (#2) 改做 B，不要发布 A", "- (#12) Check item 12", "Keep constraint", "D:/repo/b.go", "Bearer [REDACTED]"} {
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
	if s10 := byID[10]["result"].(map[string]any)["structuredContent"].(map[string]any); s10["memoryAidEnabled"] != false || s10["guardDangerousCommands"] != true || s10["guardSensitiveFiles"] != true {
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
	if syncedHooks[RehydrateHookName].Enabled || !syncedHooks["regravity-safety-guard"].Enabled {
		t.Fatalf("expected hooks.json enabled flags to mirror settings.json, got %+v", syncedHooks)
	}
	if bmSearch := byID[11]["result"].(map[string]any)["structuredContent"].(map[string]any)["bookmarks"].([]any); len(bmSearch) != 1 {
		t.Fatalf("expected search_bookmarks to return 1 match, got %d", len(bmSearch))
	}
	if diag := byID[12]["result"].(map[string]any)["structuredContent"].(map[string]any); len(diag["hooks"].([]any)) != 2 || diag["bookmarkCount"].(float64) != 1 {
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

	// 4d. Verify plugin hooks honor PLUGIN_DATA/settings.json (rehydrate, safety_guard).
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

func TestPluginMigratesLiveStandaloneStores(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed")
	}
	home, data := t.TempDir(), t.TempDir()
	for _, name := range []string{"HOME", "USERPROFILE", "LOCALAPPDATA", "XDG_CACHE_HOME"} {
		t.Setenv(name, home)
	}
	t.Setenv("PLUGIN_DATA", data)
	t.Setenv("REGRAVITY_BOOKMARKS_PATH", "")
	cache, err := os.UserCacheDir()
	if err != nil {
		t.Fatal(err)
	}
	desktop := filepath.Join(cache, "Regravity")
	plugin := filepath.Join("..", "..", "plugins", "regravity")
	write := func(dir, file, raw string) {
		t.Helper()
		if err := os.WriteFile(filepath.Join(dir, file), []byte(raw), 0600); err != nil {
			t.Fatal(err)
		}
	}
	write(data, "bookmarks.json", `{"version":1,"bookmarks":[
		{"id":"a","sessionId":"conv-test","injectMode":"always","note":"old rule"},
		{"id":"b","sessionId":"conv-test","injectMode":"once","note":"new rule"}]}`)
	write(data, "notes.json", `{"version":1,"notes":[{"id":"x","content":"old"},{"id":"y","content":"keep me"}]}`)
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, node, filepath.Join(plugin, "server", "mcp.mjs"), "--data-dir="+data)
	hideWindow(cmd)
	in, err := cmd.StdinPipe()
	if err != nil {
		t.Fatal(err)
	}
	out, err := cmd.StdoutPipe()
	if err != nil {
		t.Fatal(err)
	}
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer func() { _ = in.Close(); _ = cmd.Wait() }()
	reader := bufio.NewReader(out)
	list := func(key string) map[string]map[string]any {
		t.Helper()
		fmt.Fprintf(in, `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"app_list_%s","arguments":{}}}`+"\n", key)
		line, err := reader.ReadBytes('\n')
		var resp mcpRPCResponse
		var payload map[string][]map[string]any
		if err != nil || json.Unmarshal(line, &resp) != nil || json.Unmarshal(resp.Result.StructuredContent, &payload) != nil {
			t.Fatalf("list %s: %s, %v", key, line, err)
		}
		items := map[string]map[string]any{}
		for _, item := range payload[key] {
			items[item["id"].(string)] = item
		}
		if len(payload[key]) != len(items) {
			t.Fatal("duplicate IDs after migration")
		}
		return items
	}
	if len(list("bookmarks")) != 2 || len(list("notes")) != 2 {
		t.Fatal("standalone records not visible")
	}
	if err := os.MkdirAll(desktop, 0700); err != nil {
		t.Fatal(err)
	}
	// Never replace a broken store with just the incoming records. After
	// repair the same MCP process should retry, with both lock files released.
	write(desktop, "session-bookmarks.json", "broken")
	fmt.Fprintln(in, `{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"app_list_bookmarks","arguments":{}}}`)
	line, err := reader.ReadBytes('\n')
	var failed mcpRPCResponse
	if err != nil || json.Unmarshal(line, &failed) != nil || !failed.Result.IsError {
		t.Fatalf("expected migration error: %s %v", line, err)
	}
	if raw, err := os.ReadFile(filepath.Join(desktop, "session-bookmarks.json")); err != nil || string(raw) != "broken" {
		t.Fatal("overwrote unreadable target")
	}
	write(desktop, "session-bookmarks.json", `{"version":1,"bookmarks":[{"id":"a","sessionId":"conv-test","injectMode":"off"}]}`)
	write(desktop, "notes.json", `{"version":1,"notes":[{"id":"x","content":"edited"}]}`)
	pins, notes := list("bookmarks"), list("notes")
	if pins["a"]["injectMode"] != "off" || pins["b"]["injectMode"] != "once" || notes["x"]["content"] != "edited" || notes["y"]["content"] != "keep me" {
		t.Fatalf("migration lost records: %v %v", pins, notes)
	}
	for _, file := range []string{"bookmarks.json", "notes.json"} {
		backups, _ := filepath.Glob(filepath.Join(data, file+".migrated-*"))
		if _, err := os.Stat(filepath.Join(data, file)); !os.IsNotExist(err) || len(backups) != 1 {
			t.Fatalf("expected a single inactive backup for %s", file)
		}
	}
	// Even if a legacy process recreates the old file it must not override off.
	write(data, "bookmarks.json", `{"version":1,"bookmarks":[{"id":"a","sessionId":"conv-test","injectMode":"always","note":"old rule"}]}`)
	write(home, "transcript.jsonl", "{}\n")
	hook := exec.CommandContext(ctx, node, filepath.Join(plugin, "scripts", "rehydrate.cjs"))
	hideWindow(hook)
	input, _ := json.Marshal(map[string]string{"conversationId": "conv-test", "transcriptPath": filepath.Join(home, "transcript.jsonl")})
	hook.Stdin = bytes.NewReader(input)
	result, err := hook.Output()
	if err != nil || bytes.Contains(result, []byte("old rule")) || !bytes.Contains(result, []byte("new rule")) || list("bookmarks")["b"]["injectMode"] != "off" {
		t.Fatalf("unexpected injection after migration: %s, %v", result, err)
	}
}

func TestPluginMCPSharesDesktopBookmarksAndNotesWithDataDir(t *testing.T) {
	nodeBin, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed")
	}
	repoRoot := filepath.Join("..", "..")
	mcpPath := filepath.Join(repoRoot, "plugins", "regravity", "server", "mcp.mjs")

	pluginDataDir := t.TempDir()
	fakeLocalAppData := t.TempDir()
	storeDir := pluginDataDir
	if runtime.GOOS == "windows" {
		storeDir = filepath.Join(fakeLocalAppData, "Regravity")
		if err := os.MkdirAll(storeDir, 0o755); err != nil {
			t.Fatal(err)
		}
	}
	sid := "3cc715c3-75a6-4535-9c98-be40dff8feb5"
	otherSidSameProj := "4dd826d4-75a6-4535-9c98-be40dff8feb5"
	otherSidOtherProj := "5ee937e5-75a6-4535-9c98-be40dff8feb5"
	dayRecent := time.Date(2026, 12, 18, 8, 15, 0, 0, time.Local).UnixMilli()
	dayOlder := time.Date(2026, 12, 10, 14, 0, 0, 0, time.Local).UnixMilli()
	longBody := strings.Repeat("Detailed architecture rationale paragraph. ", 10)
	bmJSON := fmt.Sprintf(`{"version":1,"bookmarks":[
{"id":"pin-1","sessionId":%q,"sessionTitle":"Math Test","workspace":"regravity","stepIndex":1,"turnOrdinal":1,"isSelection":true,"injectMode":"off","pinnedToMemory":false,"role":"assistant","excerpt":"123 + 321 = 444 %s","note":"Math pin","createdAtMs":%d,"updatedAtMs":%d},
{"id":"pin-2","sessionId":%q,"sessionTitle":"Same Project Chat","workspace":"regravity","stepIndex":2,"role":"user","injectMode":"once","pinnedToMemory":false,"excerpt":"Project-scoped rule","note":"Proj pin","createdAtMs":%d,"updatedAtMs":%d},
{"id":"pin-3","sessionId":%q,"sessionTitle":"Other Project Chat","workspace":"other-app","stepIndex":1,"role":"assistant","injectMode":"off","pinnedToMemory":false,"excerpt":"Cross-project item","note":"Other pin","createdAtMs":%d,"updatedAtMs":%d}
]}`+"\n", sid, longBody, dayRecent, dayRecent, otherSidSameProj, dayRecent, dayRecent, otherSidOtherProj, dayOlder, dayOlder)
	bmFile := "bookmarks.json"
	if runtime.GOOS == "windows" {
		bmFile = "session-bookmarks.json"
	}
	if err := os.WriteFile(filepath.Join(storeDir, bmFile), []byte(bmJSON), 0o600); err != nil {
		t.Fatal(err)
	}
	notesJSON := fmt.Sprintf(`{"version":1,"notes":[
{"id":"note-1","title":"Shared note","content":"Visible across desktop and MCP. %s","sessionId":%q,"sessionTitle":"Math Test","workspace":"regravity","createdAtMs":%d,"updatedAtMs":%d},
{"id":"note-2","title":"Old note","content":"Older note content","sessionId":%q,"sessionTitle":"Other Project Chat","workspace":"other-app","createdAtMs":%d,"updatedAtMs":%d}
]}`+"\n", longBody, sid, dayRecent, dayRecent, otherSidOtherProj, dayOlder, dayOlder)
	if err := os.WriteFile(filepath.Join(storeDir, "notes.json"), []byte(notesJSON), 0o600); err != nil {
		t.Fatal(err)
	}

	// Production mcp_config.json always passes --data-dir=${PLUGIN_DATA} without --antigravity-dir.
	reqs := strings.Join([]string{
		`{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_session_pins","arguments":{"sessionId":"` + sid + `"}}}`,
		`{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_bookmarks","arguments":{"currentSessionId":"` + sid + `","currentWorkspace":"regravity"}}}`,
		`{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_bookmarks","arguments":{"workspace":"regravity","dateFrom":"2026-12-18","dateTo":"2026-12-18","includeFull":true}}}`,
		`{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"search_notes","arguments":{"dateFrom":"2026-12-18","currentSessionId":"` + sid + `","currentWorkspace":"regravity"}}}`,
		`{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"get_note","arguments":{"id":"note-1"}}}`,
	}, "\n") + "\n"

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, nodeBin, mcpPath, "--data-dir="+pluginDataDir)
	hideWindow(cmd)
	env := make([]string, 0, len(os.Environ())+2)
	for _, kv := range os.Environ() {
		upper := strings.ToUpper(kv)
		if strings.HasPrefix(upper, "LOCALAPPDATA=") || strings.HasPrefix(upper, "REGRAVITY_BOOKMARKS_PATH=") {
			continue
		}
		env = append(env, kv)
	}
	env = append(env, "LOCALAPPDATA="+fakeLocalAppData)
	cmd.Env = env
	cmd.Stdin = strings.NewReader(reqs)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("mcp.mjs with --data-dir failed: %v\n%s", err, out)
	}

	responses := make(map[int]map[string]any)
	for _, ln := range strings.Split(strings.TrimSpace(string(out)), "\n") {
		var m map[string]any
		if json.Unmarshal([]byte(ln), &m) == nil {
			if id, ok := m["id"].(float64); ok {
				responses[int(id)] = m
			}
		}
	}
	pinsSC := responses[1]["result"].(map[string]any)["structuredContent"].(map[string]any)
	pins := pinsSC["pins"].([]any)
	if len(pins) != 1 || pins[0].(map[string]any)["injectMode"] != "off" {
		t.Fatalf("expected list_session_pins to return non-injected desktop pin, got: %s", out)
	}

	// Compact index search distinguishes [this-session], [this-project], [other] and omits full excerpt by default.
	bmIndex := responses[2]["result"].(map[string]any)["structuredContent"].(map[string]any)["bookmarks"].([]any)
	if len(bmIndex) != 3 {
		t.Fatalf("expected 3 bookmarks in global index, got %d: %s", len(bmIndex), out)
	}
	scopes := map[string]string{}
	for _, raw := range bmIndex {
		item := raw.(map[string]any)
		scopes[item["id"].(string)] = item["scope"].(string)
		if _, hasFull := item["excerpt"]; hasFull {
			t.Fatalf("expected compact index to omit full excerpt by default, got: %+v", item)
		}
	}
	if scopes["pin-1"] != "this-session" || scopes["pin-2"] != "this-project" || scopes["pin-3"] != "other" {
		t.Fatalf("unexpected scope classification: %+v", scopes)
	}

	// Date + workspace filter + includeFull=true returns only matching day & project with full excerpt.
	bmFull := responses[3]["result"].(map[string]any)["structuredContent"].(map[string]any)["bookmarks"].([]any)
	if len(bmFull) != 2 || !strings.Contains(bmFull[0].(map[string]any)["excerpt"].(string), "Detailed architecture rationale") {
		t.Fatalf("expected 2 full bookmarks for 2026-12-18 in regravity, got: %+v", bmFull)
	}

	// search_notes filters by date and returns compact index without full content; get_note returns full body.
	notesSC := responses[4]["result"].(map[string]any)["structuredContent"].(map[string]any)
	notes := notesSC["notes"].([]any)
	if len(notes) != 1 || notes[0].(map[string]any)["title"] != "Shared note" || notes[0].(map[string]any)["scope"] != "this-session" {
		t.Fatalf("expected 1 date-filtered note summary, got: %+v", notes)
	}
	if _, hasContent := notes[0].(map[string]any)["content"]; hasContent {
		t.Fatalf("expected search_notes compact index to omit full content, got: %+v", notes[0])
	}
	fullNote := responses[5]["result"].(map[string]any)["structuredContent"].(map[string]any)["note"].(map[string]any)
	if !strings.Contains(fullNote["content"].(string), "Detailed architecture rationale") {
		t.Fatalf("expected get_note to return full body, got: %+v", fullNote)
	}
}

func TestPluginExternalSessionsCodexAndClaude(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not installed")
	}

	tmpDir := t.TempDir()
	agDir := filepath.Join(tmpDir, "ag")
	dataDir := filepath.Join(tmpDir, "data")
	codexDir := filepath.Join(tmpDir, "codex-sessions", "2026", "12", "18")
	claudeDir := filepath.Join(tmpDir, "claude-projects", "D--work-alpha")
	projDir := filepath.Join(tmpDir, "alpha-repo")
	for _, d := range []string{agDir, dataDir, codexDir, claudeDir, projDir} {
		if err := os.MkdirAll(d, 0o755); err != nil {
			t.Fatalf("mkdir %s: %v", d, err)
		}
	}
	if err := os.WriteFile(filepath.Join(projDir, "AGENTS.md"), []byte("# rules\n"), 0o644); err != nil {
		t.Fatalf("write AGENTS.md: %v", err)
	}
	if err := os.WriteFile(filepath.Join(projDir, "CLAUDE.md"), []byte("# claude rules\n"), 0o644); err != nil {
		t.Fatalf("write CLAUDE.md: %v", err)
	}

	codexID := "01a2856d-db59-7910-8b72-d06c3eb7c9cf"
	codexJSONL := strings.Join([]string{
		fmt.Sprintf(`{"timestamp":"2026-12-18T10:00:00Z","type":"session_meta","payload":{"session_id":%q,"cwd":%q,"model_provider":"openai"}}`, codexID, projDir),
		`{"timestamp":"2026-12-18T10:00:01Z","type":"response_item","payload":{"type":"message","role":"developer","content":[{"type":"input_text","text":"System instructions should be skipped"}]}}`,
		`{"timestamp":"2026-12-18T10:00:02Z","type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"<environment_context>\n<cwd>/tmp</cwd>\n</environment_context>\nRefactor auth token refresh with Bearer sk-secret-token-1234567890123456"}]}}`,
		`{"timestamp":"2026-12-18T10:00:03Z","type":"response_item","payload":{"type":"custom_tool_call","name":"apply_patch","input":"*** Begin Patch\n*** Update File: internal/auth/refresh.go\n*** End Patch"}}`,
		`{"timestamp":"2026-12-18T10:00:04Z","type":"response_item","payload":{"type":"function_call_output","output":"Exit code: 1\nFAIL TestRefreshToken"}}`,
		`{"timestamp":"2026-12-18T10:00:05Z","type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Updated refresh.go and identified the failing test in TestRefreshToken."}]}}`,
	}, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(codexDir, "rollout-2026-12-18-"+codexID+".jsonl"), []byte(codexJSONL), 0o644); err != nil {
		t.Fatalf("write codex jsonl: %v", err)
	}

	claudeID := "ea24e7d6-c014-4de1-a661-a8e5ba671045"
	claudeJSONL := strings.Join([]string{
		fmt.Sprintf(`{"type":"user","sessionId":%q,"cwd":%q,"gitBranch":"feat/sync","timestamp":"2026-12-18T11:00:00Z","message":{"role":"user","content":"Implement incremental sync worker for alpha-repo"}}`, claudeID, projDir),
		fmt.Sprintf(`{"type":"assistant","sessionId":%q,"cwd":%q,"timestamp":"2026-12-18T11:00:05Z","message":{"id":"msg_1","role":"assistant","model":"claude-sonnet-4-6","content":[{"type":"thinking","thinking":"Check worker state"},{"type":"tool_use","id":"tu_1","name":"Edit","input":{"file_path":"src/sync/worker.ts"}},{"type":"tool_use","id":"tu_2","name":"TodoWrite","input":{"todos":[{"content":"Add retry backoff","status":"in_progress"},{"content":"Add integration tests","status":"pending"}]}},{"type":"text","text":"Implemented worker.ts; next step is retry backoff."}]}}`, claudeID, projDir),
		fmt.Sprintf(`{"type":"user","sessionId":%q,"cwd":%q,"timestamp":"2026-12-18T11:00:06Z","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"tu_1","is_error":true,"content":"EACCES: permission denied"}]}}`, claudeID, projDir),
		fmt.Sprintf(`{"type":"user","isSidechain":true,"sessionId":%q,"cwd":%q,"timestamp":"2026-12-18T11:00:07Z","message":{"role":"user","content":"Sidechain noise should be ignored"}}`, claudeID, projDir),
	}, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(claudeDir, claudeID+".jsonl"), []byte(claudeJSONL), 0o644); err != nil {
		t.Fatalf("write claude jsonl: %v", err)
	}

	mcpPath := filepath.Join("..", "..", "plugins", "regravity", "server", "mcp.mjs")
	runRPC := func(requests []string) map[int]map[string]any {
		ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
		defer cancel()
		cmd := exec.CommandContext(ctx, "node", mcpPath,
			"--antigravity-dir", agDir,
			"--data-dir", dataDir,
			"--codex-dir", filepath.Join(tmpDir, "codex-sessions"),
			"--claude-dir", filepath.Join(tmpDir, "claude-projects"),
		)
		cmd.Stdin = strings.NewReader(strings.Join(requests, "\n") + "\n")
		outBytes, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("mcp.mjs failed: %v\n%s", err, string(outBytes))
		}
		responses := map[int]map[string]any{}
		for _, line := range strings.Split(strings.TrimSpace(string(outBytes)), "\n") {
			if !strings.HasPrefix(line, "{") {
				continue
			}
			var resp map[string]any
			if err := json.Unmarshal([]byte(line), &resp); err == nil {
				if idVal, ok := resp["id"].(float64); ok {
					responses[int(idVal)] = resp
				}
			}
		}
		return responses
	}

	// Verify default-OFF behavior, then opt-in via app_set_settings, per-source toggle, discovery, handoff, and message recall.
	resp := runRPC([]string{
		`{"jsonrpc":"2.0","id":100,"method":"tools/call","params":{"name":"app_list_external_sessions","arguments":{"source":"all"}}}`,
		`{"jsonrpc":"2.0","id":101,"method":"tools/call","params":{"name":"app_set_settings","arguments":{"externalSessionsEnabled":true,"externalSources":{"codex":true,"claudeCode":true,"cursor":false,"opencode":false}}}}`,
		`{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_sessions","arguments":{"source":"codex"}}}`,
		`{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_sessions","arguments":{"source":"claude-code"}}}`,
		fmt.Sprintf(`{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_session_handoff","arguments":{"sessionId":"codex:%s"}}}`, codexID),
		fmt.Sprintf(`{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"get_session_handoff","arguments":{"sessionId":"claude:%s"}}}`, claudeID),
		`{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"app_list_external_sessions","arguments":{"source":"all"}}}`,
		fmt.Sprintf(`{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"app_get_session_detail","arguments":{"sessionId":"codex:%s"}}}`, codexID),
		fmt.Sprintf(`{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"get_session_messages","arguments":{"sessionId":"codex:%s","offset":0,"limit":5}}}`, codexID),
		`{"jsonrpc":"2.0","id":102,"method":"tools/call","params":{"name":"app_set_settings","arguments":{"externalSources":{"codex":false,"claudeCode":true}}}}`,
		`{"jsonrpc":"2.0","id":103,"method":"tools/call","params":{"name":"app_list_external_sessions","arguments":{"source":"all"}}}`,
	})

	defaultOffSC := resp[100]["result"].(map[string]any)["structuredContent"].(map[string]any)
	if defaultOffSC["totalCount"].(float64) != 0 {
		t.Fatalf("expected external sessions to be disabled by default, got totalCount=%v", defaultOffSC["totalCount"])
	}
	onlyClaudeSC := resp[103]["result"].(map[string]any)["structuredContent"].(map[string]any)
	onlyClaudeCounts := onlyClaudeSC["sourceCounts"].(map[string]any)
	if onlyClaudeCounts["codex"].(float64) != 0 || onlyClaudeCounts["claude-code"].(float64) != 1 {
		t.Fatalf("expected per-source toggle to disable codex while keeping claude-code, got: %+v", onlyClaudeCounts)
	}

	msgSliceText := resp[7]["result"].(map[string]any)["content"].([]any)[0].(map[string]any)["text"].(string)
	if !strings.Contains(msgSliceText, "Refactor auth token refresh") || strings.Contains(msgSliceText, "sk-secret-token") {
		t.Fatalf("unexpected get_session_messages output:\n%s", msgSliceText)
	}

	appListSC := resp[5]["result"].(map[string]any)["structuredContent"].(map[string]any)
	srcCounts := appListSC["sourceCounts"].(map[string]any)
	if srcCounts["codex"].(float64) != 1 || srcCounts["claude-code"].(float64) != 1 {
		t.Fatalf("expected app_list_external_sessions sourceCounts codex=1 claude-code=1, got: %+v", srcCounts)
	}
	appDetailSC := resp[6]["result"].(map[string]any)["structuredContent"].(map[string]any)
	if appDetailSC["source"] != "codex" || len(appDetailSC["messages"].([]any)) < 2 {
		t.Fatalf("unexpected app_get_session_detail for codex: %+v", appDetailSC)
	}

	codexSearchText := resp[1]["result"].(map[string]any)["content"].([]any)[0].(map[string]any)["text"].(string)
	if !strings.Contains(codexSearchText, "[Codex]") || !strings.Contains(codexSearchText, "codex:"+codexID) || strings.Contains(codexSearchText, "sk-secret-token") {
		t.Fatalf("unexpected codex search_sessions output:\n%s", codexSearchText)
	}
	claudeSearchText := resp[2]["result"].(map[string]any)["content"].([]any)[0].(map[string]any)["text"].(string)
	if !strings.Contains(claudeSearchText, "[Claude Code]") || !strings.Contains(claudeSearchText, "claude:"+claudeID) {
		t.Fatalf("unexpected claude search_sessions output:\n%s", claudeSearchText)
	}

	codexHandoffText := resp[3]["result"].(map[string]any)["content"].([]any)[0].(map[string]any)["text"].(string)
	if !strings.Contains(codexHandoffText, "internal/auth/refresh.go") || !strings.Contains(codexHandoffText, "TestRefreshToken") || strings.Contains(codexHandoffText, "sk-secret-token") || !strings.Contains(codexHandoffText, "AGENTS.md") {
		t.Fatalf("unexpected codex get_session_handoff output:\n%s", codexHandoffText)
	}
	claudeHandoffText := resp[4]["result"].(map[string]any)["content"].([]any)[0].(map[string]any)["text"].(string)
	if !strings.Contains(claudeHandoffText, "src/sync/worker.ts") || !strings.Contains(claudeHandoffText, "Add retry backoff") || !strings.Contains(claudeHandoffText, "feat/sync") || !strings.Contains(claudeHandoffText, "EACCES") || strings.Contains(claudeHandoffText, "Sidechain noise") {
		t.Fatalf("unexpected claude get_session_handoff output:\n%s", claudeHandoffText)
	}
}
