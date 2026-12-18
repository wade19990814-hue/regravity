package core

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"testing"
	"time"

	"regravity/internal/sessions"
	"regravity/internal/usage"
)

type mcpRPCResponse struct {
	JSONRPC string `json:"jsonrpc"`
	ID      int    `json:"id"`
	Result  struct {
		IsError           bool            `json:"isError"`
		StructuredContent json.RawMessage `json:"structuredContent"`
		Content           []struct {
			Type string `json:"type"`
			Text string `json:"text"`
		} `json:"content"`
	} `json:"result"`
	Error *struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
	} `json:"error"`
}

// TestPluginReadOnlyContract feeds the same synthetic local Antigravity fixture
// to both the Go desktop services (sessions, usage) and the standalone plugin
// MCP server (plugins/regravity/server/mcp.mjs), asserting JSON contract and
// numeric parity plus live pin round-trip compatibility.
func TestPluginReadOnlyContract(t *testing.T) {
	nodePath, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not available on PATH")
	}

	repoRoot := filepath.Clean(filepath.Join("..", ".."))
	mcpScript := filepath.Join(repoRoot, "plugins", "regravity", "server", "mcp.mjs")
	if _, err := os.Stat(mcpScript); err != nil {
		t.Fatalf("missing plugin MCP script: %v", err)
	}

	tmpDir := t.TempDir()
	agDir := filepath.Join(tmpDir, "antigravity")
	pluginDataDir := filepath.Join(tmpDir, "plugin-data")
	bookmarksPath := filepath.Join(tmpDir, "session-bookmarks.json")
	usageCachePath := filepath.Join(tmpDir, "usage-cache.json")

	sessionID := "11111111-2222-3333-4444-555555555555"
	logDir := filepath.Join(agDir, "brain", sessionID, ".system_generated", "logs")
	if err := os.MkdirAll(logDir, 0o755); err != nil {
		t.Fatalf("mkdir logDir: %v", err)
	}
	if err := os.MkdirAll(pluginDataDir, 0o755); err != nil {
		t.Fatalf("mkdir pluginDataDir: %v", err)
	}

	now := time.Now().UTC().Truncate(time.Second)
	t1 := now.Add(-2 * time.Minute).Format(time.RFC3339)
	t2 := now.Add(-1 * time.Minute).Format(time.RFC3339)
	t3 := now.Add(-30 * time.Second).Format(time.RFC3339)
	t4 := now.Format(time.RFC3339)

	transcript := fmt.Sprintf(
		`{"step_index":0,"source":"USER_EXPLICIT","type":"USER_INPUT","status":"DONE","created_at":%q,"content":"<USER_REQUEST>\nAudit token parity\n</USER_REQUEST>"}`+"\n"+
			`{"step_index":1,"source":"MODEL","type":"PLANNER_RESPONSE","status":"DONE","created_at":%q,"model":"gemini-3-pro","input_tokens":1200,"cache_read_tokens":400,"output_tokens":350,"content":"Checked token parity."}`+"\n"+
			`{"step_index":2,"source":"USER_EXPLICIT","type":"USER_INPUT","status":"DONE","created_at":%q,"content":"<USER_REQUEST>\nVerify bookmarks\n</USER_REQUEST>"}`+"\n"+
			`{"step_index":3,"source":"MODEL","type":"PLANNER_RESPONSE","status":"DONE","created_at":%q,"model":"gemini-3-pro","input_tokens":800,"cache_read_tokens":600,"output_tokens":250,"content":"Bookmarks verified."}`+"\n",
		t1, t2, t3, t4,
	)
	if err := os.WriteFile(filepath.Join(logDir, "transcript.jsonl"), []byte(transcript), 0o644); err != nil {
		t.Fatalf("write transcript: %v", err)
	}

	nowMs := now.UnixMilli()
	initialBookmarks := fmt.Sprintf(`{
  "version": 1,
  "bookmarks": [
    {
      "id": "bm-session-1",
      "sessionId": %q,
      "sessionTitle": "Audit token parity",
      "workspace": "",
      "stepIndex": -1,
      "role": "session",
      "excerpt": "Session bookmark",
      "note": "Keep for contract test",
      "createdAtMs": %d,
      "updatedAtMs": %d
    },
    {
      "id": "bm-pin-1",
      "sessionId": %q,
      "sessionTitle": "Audit token parity",
      "workspace": "",
      "stepIndex": 1,
      "pinnedToMemory": true,
      "role": "assistant",
      "excerpt": "Checked token parity.",
      "note": "Must stay synced",
      "createdAtMs": %d,
      "updatedAtMs": %d
    }
  ]
}
`, sessionID, nowMs, nowMs, sessionID, nowMs, nowMs)
	if err := os.WriteFile(bookmarksPath, []byte(initialBookmarks), 0o644); err != nil {
		t.Fatalf("write bookmarks: %v", err)
	}

	// 1. Run Go desktop services against the fixture.
	goSessSvc := sessions.NewService(agDir, bookmarksPath)
	goSessList, err := goSessSvc.List("", "", "recent", true)
	if err != nil {
		t.Fatalf("Go sessions.List: %v", err)
	}
	goBookmarks, err := goSessSvc.ListBookmarks("")
	if err != nil {
		t.Fatalf("Go sessions.ListBookmarks: %v", err)
	}

	goUsageSvc := usage.NewService(agDir, usageCachePath)
	goUsage, err := goUsageSvc.Query("all", true)
	if err != nil {
		t.Fatalf("Go usage.Query: %v", err)
	}

	// 2. Spawn plugin MCP server against the exact same fixture.
	cmd := exec.Command(nodePath, mcpScript, "--antigravity-dir", agDir, "--data-dir", pluginDataDir)
	cmd.Env = append(os.Environ(), "REGRAVITY_BOOKMARKS_PATH="+bookmarksPath)
	stdin, err := cmd.StdinPipe()
	if err != nil {
		t.Fatalf("stdin pipe: %v", err)
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		t.Fatalf("stdout pipe: %v", err)
	}
	cmd.Stderr = os.Stderr
	if err := cmd.Start(); err != nil {
		t.Fatalf("start mcp.mjs: %v", err)
	}
	defer func() {
		_ = stdin.Close()
		_ = cmd.Process.Kill()
		_ = cmd.Wait()
	}()

	reader := bufio.NewReader(stdout)
	nextID := 1
	callRPC := func(method string, params any) mcpRPCResponse {
		t.Helper()
		id := nextID
		nextID++
		req := map[string]any{
			"jsonrpc": "2.0",
			"id":      id,
			"method":  method,
			"params":  params,
		}
		line, err := json.Marshal(req)
		if err != nil {
			t.Fatalf("marshal rpc %s: %v", method, err)
		}
		if _, err := stdin.Write(append(line, '\n')); err != nil {
			t.Fatalf("write rpc %s: %v", method, err)
		}
		respLine, err := reader.ReadBytes('\n')
		if err != nil {
			t.Fatalf("read rpc %s: %v", method, err)
		}
		var resp mcpRPCResponse
		if err := json.Unmarshal(respLine, &resp); err != nil {
			t.Fatalf("unmarshal rpc %s (%s): %v", method, string(respLine), err)
		}
		if resp.Error != nil {
			t.Fatalf("rpc %s error: %d %s", method, resp.Error.Code, resp.Error.Message)
		}
		if resp.Result.IsError {
			t.Fatalf("rpc %s tool error: %+v", method, resp.Result.Content)
		}
		return resp
	}

	callRPC("initialize", map[string]any{
		"protocolVersion": "2024-11-05",
		"capabilities":    map[string]any{},
		"clientInfo":      map[string]any{"name": "contract-test", "version": "1.0.0"},
	})

	// 3. Compare Sessions list parity.
	sessResp := callRPC("tools/call", map[string]any{
		"name":      "app_list_sessions",
		"arguments": map[string]any{"query": "", "workspace": "", "sortBy": "recent"},
	})
	var pluginSessList struct {
		TotalCount int `json:"totalCount"`
		Sessions   []struct {
			ID                string `json:"id"`
			BookmarkCount     int    `json:"bookmarkCount"`
			SessionBookmarked bool   `json:"sessionBookmarked"`
		} `json:"sessions"`
	}
	if err := json.Unmarshal(sessResp.Result.StructuredContent, &pluginSessList); err != nil {
		t.Fatalf("unmarshal plugin sessions: %v", err)
	}
	if goSessList.TotalCount != 1 || pluginSessList.TotalCount != goSessList.TotalCount {
		t.Fatalf("session totalCount mismatch: go=%d plugin=%d", goSessList.TotalCount, pluginSessList.TotalCount)
	}
	if len(goSessList.Sessions) != 1 || len(pluginSessList.Sessions) != 1 {
		t.Fatalf("session slice length mismatch: go=%d plugin=%d", len(goSessList.Sessions), len(pluginSessList.Sessions))
	}
	if goSessList.Sessions[0].ID != pluginSessList.Sessions[0].ID {
		t.Fatalf("session ID mismatch: go=%q plugin=%q", goSessList.Sessions[0].ID, pluginSessList.Sessions[0].ID)
	}
	if goSessList.Sessions[0].BookmarkCount != pluginSessList.Sessions[0].BookmarkCount {
		t.Fatalf("bookmarkCount mismatch: go=%d plugin=%d", goSessList.Sessions[0].BookmarkCount, pluginSessList.Sessions[0].BookmarkCount)
	}
	if !goSessList.Sessions[0].SessionBookmarked || !pluginSessList.Sessions[0].SessionBookmarked {
		t.Fatalf("session bookmarked flag mismatch: go=%v plugin=%v", goSessList.Sessions[0].SessionBookmarked, pluginSessList.Sessions[0].SessionBookmarked)
	}

	// 4. Compare Bookmarks parity.
	bmResp := callRPC("tools/call", map[string]any{
		"name":      "app_list_bookmarks",
		"arguments": map[string]any{"query": ""},
	})
	var pluginBookmarks struct {
		Bookmarks []sessions.Bookmark `json:"bookmarks"`
	}
	if err := json.Unmarshal(bmResp.Result.StructuredContent, &pluginBookmarks); err != nil {
		t.Fatalf("unmarshal plugin bookmarks: %v", err)
	}
	if len(goBookmarks) != 2 || len(pluginBookmarks.Bookmarks) != len(goBookmarks) {
		t.Fatalf("bookmark count mismatch: go=%d plugin=%d", len(goBookmarks), len(pluginBookmarks.Bookmarks))
	}

	// 5. Compare Usage dashboard parity (tokens & turns).
	usageResp := callRPC("tools/call", map[string]any{
		"name":      "app_get_usage_dashboard",
		"arguments": map[string]any{"range": "all", "forceRefresh": true},
	})
	var pluginUsage struct {
		Summary struct {
			Input         uint64 `json:"input"`
			Thinking      uint64 `json:"thinking"`
			Output        uint64 `json:"output"`
			CacheRead     uint64 `json:"cacheRead"`
			Total         uint64 `json:"total"`
			Turns         int    `json:"turns"`
			Conversations int    `json:"conversations"`
		} `json:"summary"`
	}
	if err := json.Unmarshal(usageResp.Result.StructuredContent, &pluginUsage); err != nil {
		t.Fatalf("unmarshal plugin usage: %v", err)
	}
	if goUsage.Summary.Input != pluginUsage.Summary.Input ||
		goUsage.Summary.Output != pluginUsage.Summary.Output ||
		goUsage.Summary.CacheRead != pluginUsage.Summary.CacheRead ||
		goUsage.Summary.Total != pluginUsage.Summary.Total ||
		goUsage.Summary.Turns != pluginUsage.Summary.Turns ||
		goUsage.Summary.Conversations != pluginUsage.Summary.Conversations {
		t.Fatalf(
			"usage summary mismatch:\n  go:     %+v\n  plugin: %+v",
			goUsage.Summary,
			pluginUsage.Summary,
		)
	}

	// 6. Verify pin write round-trip: plugin save_pin -> Go reads it -> plugin remove_pin -> Go sees removal.
	saveResp := callRPC("tools/call", map[string]any{
		"name": "save_pin",
		"arguments": map[string]any{
			"sessionId": sessionID,
			"excerpt":   "Always keep token parity tested",
			"note":      "Contract rule",
		},
	})
	var savedPin struct {
		Pin sessions.Bookmark `json:"pin"`
	}
	if err := json.Unmarshal(saveResp.Result.StructuredContent, &savedPin); err != nil {
		t.Fatalf("unmarshal save_pin: %v", err)
	}
	if savedPin.Pin.ID == "" || !savedPin.Pin.PinnedToMemory {
		t.Fatalf("unexpected saved pin: %+v", savedPin.Pin)
	}
	afterSave, err := goSessSvc.ListBookmarks("")
	if err != nil {
		t.Fatalf("Go sessions.ListBookmarks after save: %v", err)
	}
	if len(afterSave) != 3 {
		t.Fatalf("expected Go to see 3 bookmarks after plugin save_pin, got %d", len(afterSave))
	}

	callRPC("tools/call", map[string]any{
		"name":      "remove_pin",
		"arguments": map[string]any{"id": savedPin.Pin.ID},
	})
	afterRemove, err := goSessSvc.ListBookmarks("")
	if err != nil {
		t.Fatalf("Go sessions.ListBookmarks after remove: %v", err)
	}
	if len(afterRemove) != 2 {
		t.Fatalf("expected Go to see 2 bookmarks after plugin remove_pin, got %d", len(afterRemove))
	}
}

func TestPluginNotesConcurrentLockAndCorruptionGuard(t *testing.T) {
	nodePath, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not available on PATH")
	}

	repoRoot := filepath.Clean(filepath.Join("..", ".."))
	mcpScript := filepath.Join(repoRoot, "plugins", "regravity", "server", "mcp.mjs")

	tmpDir := t.TempDir()
	agDir := filepath.Join(tmpDir, "antigravity")
	pluginDataDir := filepath.Join(tmpDir, "plugin-data")
	bookmarksPath := filepath.Join(tmpDir, "session-bookmarks.json")
	notesPath := filepath.Join(tmpDir, "notes.json")
	usageCachePath := filepath.Join(tmpDir, "usage-cache.json")
	if err := os.MkdirAll(agDir, 0o755); err != nil {
		t.Fatalf("mkdir agDir: %v", err)
	}
	if err := os.MkdirAll(pluginDataDir, 0o755); err != nil {
		t.Fatalf("mkdir pluginDataDir: %v", err)
	}
	if err := os.WriteFile(bookmarksPath, []byte(`{"version":1,"bookmarks":[]}`), 0o600); err != nil {
		t.Fatalf("write bookmarks: %v", err)
	}

	cmd := exec.Command(nodePath, mcpScript, "--antigravity-dir", agDir, "--data-dir", pluginDataDir)
	cmd.Env = append(os.Environ(),
		"REGRAVITY_BOOKMARKS_PATH="+bookmarksPath,
		"REGRAVITY_USAGE_CACHE_PATH="+usageCachePath,
	)
	stdin, err := cmd.StdinPipe()
	if err != nil {
		t.Fatalf("stdin pipe: %v", err)
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		t.Fatalf("stdout pipe: %v", err)
	}
	if err := cmd.Start(); err != nil {
		t.Fatalf("start mcp.mjs: %v", err)
	}
	defer func() {
		_ = stdin.Close()
		_ = cmd.Wait()
	}()

	scanner := bufio.NewScanner(stdout)
	scanner.Buffer(make([]byte, 64*1024), 4*1024*1024)
	var rpcMu sync.Mutex
	nextID := 1
	callRPC := func(method string, params any) mcpRPCResponse {
		rpcMu.Lock()
		defer rpcMu.Unlock()
		id := nextID
		nextID++
		req := map[string]any{"jsonrpc": "2.0", "id": id, "method": method, "params": params}
		line, err := json.Marshal(req)
		if err != nil {
			t.Fatalf("marshal rpc: %v", err)
		}
		if _, err := stdin.Write(append(line, '\n')); err != nil {
			t.Fatalf("write rpc: %v", err)
		}
		for scanner.Scan() {
			var resp mcpRPCResponse
			if err := json.Unmarshal(scanner.Bytes(), &resp); err != nil {
				continue
			}
			if resp.ID == id {
				return resp
			}
		}
		t.Fatalf("EOF waiting for MCP response %d (%s)", id, method)
		return mcpRPCResponse{}
	}

	initResp := callRPC("initialize", map[string]any{
		"protocolVersion": "2024-11-05",
		"capabilities":    map[string]any{},
		"clientInfo":      map[string]any{"name": "notes-lock-test", "version": "1.0.0"},
	})
	if initResp.Error != nil {
		t.Fatalf("initialize error: %+v", initResp.Error)
	}

	goSessSvc := sessions.NewService(agDir, bookmarksPath)

	// 1. Concurrent Go SaveNote + MCP save_note writers must never lose updates.
	const perWriter = 8
	var wg sync.WaitGroup
	wg.Add(2)
	go func() {
		defer wg.Done()
		for i := 0; i < perWriter; i++ {
			if _, err := goSessSvc.SaveNote(sessions.SaveNoteRequest{
				Title:   fmt.Sprintf("Go Note %d", i),
				Content: fmt.Sprintf("Go body %d", i),
			}); err != nil {
				t.Errorf("Go SaveNote %d: %v", i, err)
			}
		}
	}()
	go func() {
		defer wg.Done()
		for i := 0; i < perWriter; i++ {
			resp := callRPC("tools/call", map[string]any{
				"name": "save_note",
				"arguments": map[string]any{
					"title":   fmt.Sprintf("MCP Note %d", i),
					"content": fmt.Sprintf("MCP body %d", i),
				},
			})
			if resp.Error != nil || resp.Result.IsError {
				t.Errorf("MCP save_note %d failed: err=%+v isErr=%v content=%+v", i, resp.Error, resp.Result.IsError, resp.Result.Content)
			}
		}
	}()
	wg.Wait()

	all, err := goSessSvc.ListNotes("")
	if err != nil {
		t.Fatalf("Go ListNotes after concurrent saves: %v", err)
	}
	if len(all) != perWriter*2 {
		t.Fatalf("expected %d notes after concurrent Go + MCP writes, got %d", perWriter*2, len(all))
	}

	// 2. Corrupt notes.json must cause MCP save_note to fail loudly instead of wiping existing data.
	corrupt := []byte("{corrupted-json")
	if err := os.WriteFile(notesPath, corrupt, 0o600); err != nil {
		t.Fatalf("write corrupt notes.json: %v", err)
	}
	corruptResp := callRPC("tools/call", map[string]any{
		"name":      "save_note",
		"arguments": map[string]any{"title": "Should fail", "content": "Do not clobber"},
	})
	if !corruptResp.Result.IsError {
		t.Fatalf("expected MCP save_note to error on corrupted notes.json, got %+v", corruptResp)
	}
	afterRaw, err := os.ReadFile(notesPath)
	if err != nil || string(afterRaw) != string(corrupt) {
		t.Fatalf("corrupted notes.json was unexpectedly overwritten: %q (err=%v)", string(afterRaw), err)
	}
}

func TestPluginBookmarksConcurrentLockAndCorruptionGuard(t *testing.T) {
	nodePath, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not available on PATH")
	}

	repoRoot := filepath.Clean(filepath.Join("..", ".."))
	mcpScript := filepath.Join(repoRoot, "plugins", "regravity", "server", "mcp.mjs")

	tmpDir := t.TempDir()
	agDir := filepath.Join(tmpDir, "antigravity")
	pluginDataDir := filepath.Join(tmpDir, "plugin-data")
	bookmarksPath := filepath.Join(tmpDir, "session-bookmarks.json")
	usageCachePath := filepath.Join(tmpDir, "usage-cache.json")
	if err := os.MkdirAll(agDir, 0o755); err != nil {
		t.Fatalf("mkdir agDir: %v", err)
	}
	if err := os.MkdirAll(pluginDataDir, 0o755); err != nil {
		t.Fatalf("mkdir pluginDataDir: %v", err)
	}
	if err := os.WriteFile(bookmarksPath, []byte(`{"version":1,"bookmarks":[]}`), 0o600); err != nil {
		t.Fatalf("write bookmarks: %v", err)
	}

	cmd := exec.Command(nodePath, mcpScript, "--antigravity-dir", agDir, "--data-dir", pluginDataDir)
	cmd.Env = append(os.Environ(),
		"REGRAVITY_BOOKMARKS_PATH="+bookmarksPath,
		"REGRAVITY_USAGE_CACHE_PATH="+usageCachePath,
	)
	stdin, err := cmd.StdinPipe()
	if err != nil {
		t.Fatalf("stdin pipe: %v", err)
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		t.Fatalf("stdout pipe: %v", err)
	}
	if err := cmd.Start(); err != nil {
		t.Fatalf("start mcp.mjs: %v", err)
	}
	defer func() {
		_ = stdin.Close()
		_ = cmd.Wait()
	}()

	scanner := bufio.NewScanner(stdout)
	scanner.Buffer(make([]byte, 64*1024), 4*1024*1024)
	var rpcMu sync.Mutex
	nextID := 1
	callRPC := func(method string, params any) mcpRPCResponse {
		rpcMu.Lock()
		defer rpcMu.Unlock()
		id := nextID
		nextID++
		req := map[string]any{"jsonrpc": "2.0", "id": id, "method": method, "params": params}
		line, err := json.Marshal(req)
		if err != nil {
			t.Fatalf("marshal rpc: %v", err)
		}
		if _, err := stdin.Write(append(line, '\n')); err != nil {
			t.Fatalf("write rpc: %v", err)
		}
		for scanner.Scan() {
			var resp mcpRPCResponse
			if err := json.Unmarshal(scanner.Bytes(), &resp); err != nil {
				continue
			}
			if resp.ID == id {
				return resp
			}
		}
		t.Fatalf("EOF waiting for MCP response %d (%s)", id, method)
		return mcpRPCResponse{}
	}

	initResp := callRPC("initialize", map[string]any{
		"protocolVersion": "2024-11-05",
		"capabilities":    map[string]any{},
		"clientInfo":      map[string]any{"name": "bookmarks-lock-test", "version": "1.0.0"},
	})
	if initResp.Error != nil {
		t.Fatalf("initialize error: %+v", initResp.Error)
	}

	sessionID := "11111111-2222-3333-4444-555555555555"
	goSessSvc := sessions.NewService(agDir, bookmarksPath)

	// 1. Concurrent Go SaveBookmark + MCP save_pin writers must never lose updates.
	const perWriter = 8
	var wg sync.WaitGroup
	wg.Add(2)
	go func() {
		defer wg.Done()
		for i := 0; i < perWriter; i++ {
			if _, err := goSessSvc.SaveBookmark(sessions.SaveBookmarkRequest{
				SessionID: sessionID,
				StepIndex: -1,
				Role:      "note",
				Excerpt:   fmt.Sprintf("Go Pin %d", i),
				Note:      fmt.Sprintf("Go Note %d", i),
			}); err != nil {
				t.Errorf("Go SaveBookmark %d: %v", i, err)
			}
		}
	}()
	go func() {
		defer wg.Done()
		for i := 0; i < perWriter; i++ {
			resp := callRPC("tools/call", map[string]any{
				"name": "save_pin",
				"arguments": map[string]any{
					"sessionId": sessionID,
					"excerpt":   fmt.Sprintf("MCP Pin %d", i),
					"note":      fmt.Sprintf("MCP Note %d", i),
				},
			})
			if resp.Error != nil || resp.Result.IsError {
				t.Errorf("MCP save_pin %d failed: err=%+v isErr=%v content=%+v", i, resp.Error, resp.Result.IsError, resp.Result.Content)
			}
		}
	}()
	wg.Wait()

	all, err := goSessSvc.ListBookmarks("")
	if err != nil {
		t.Fatalf("Go ListBookmarks after concurrent saves: %v", err)
	}
	if len(all) != perWriter*2 {
		t.Fatalf("expected %d bookmarks after concurrent Go + MCP writes, got %d", perWriter*2, len(all))
	}

	// 2. Corrupt session-bookmarks.json must cause MCP save_pin to fail loudly instead of wiping existing data.
	corrupt := []byte("{corrupted-json")
	if err := os.WriteFile(bookmarksPath, corrupt, 0o600); err != nil {
		t.Fatalf("write corrupt bookmarks: %v", err)
	}
	corruptResp := callRPC("tools/call", map[string]any{
		"name":      "save_pin",
		"arguments": map[string]any{"sessionId": sessionID, "excerpt": "Should fail", "note": "Do not clobber"},
	})
	if !corruptResp.Result.IsError {
		t.Fatalf("expected MCP save_pin to error on corrupted session-bookmarks.json, got %+v", corruptResp)
	}
	afterRaw, err := os.ReadFile(bookmarksPath)
	if err != nil || string(afterRaw) != string(corrupt) {
		t.Fatalf("corrupted session-bookmarks.json was unexpectedly overwritten: %q (err=%v)", string(afterRaw), err)
	}
}
