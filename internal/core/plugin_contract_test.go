package core

import (
	"bufio"
	"context"
	"database/sql"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	_ "modernc.org/sqlite"

	"regravity/internal/netcheck"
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

	// 7. Verify 3-state injectMode (off/once/always) in save_pin, list_session_pins(memoryOnly), and app_get_session_detail.
	onceResp := callRPC("tools/call", map[string]any{
		"name": "save_pin",
		"arguments": map[string]any{
			"sessionId":  sessionID,
			"excerpt":    "Remind once on next turn",
			"note":       "Once rule",
			"injectMode": "once",
		},
	})
	var oncePin struct {
		Pin sessions.Bookmark `json:"pin"`
	}
	if err := json.Unmarshal(onceResp.Result.StructuredContent, &oncePin); err != nil {
		t.Fatalf("unmarshal once save_pin: %v", err)
	}
	if oncePin.Pin.InjectMode != "once" || oncePin.Pin.PinnedToMemory {
		t.Fatalf("expected injectMode=once and pinnedToMemory=false, got %+v", oncePin.Pin)
	}

	offResp := callRPC("tools/call", map[string]any{
		"name": "save_pin",
		"arguments": map[string]any{
			"sessionId":  sessionID,
			"excerpt":    "Bookmark-only note should not be returned by memoryOnly",
			"note":       "Off rule",
			"role":       "note",
			"injectMode": "off",
		},
	})
	var offPin struct {
		Pin sessions.Bookmark `json:"pin"`
	}
	if err := json.Unmarshal(offResp.Result.StructuredContent, &offPin); err != nil {
		t.Fatalf("unmarshal off save_pin: %v", err)
	}
	if offPin.Pin.InjectMode != "off" || offPin.Pin.PinnedToMemory {
		t.Fatalf("expected injectMode=off and pinnedToMemory=false, got %+v", offPin.Pin)
	}

	memOnlyResp := callRPC("tools/call", map[string]any{
		"name":      "list_session_pins",
		"arguments": map[string]any{"sessionId": sessionID, "memoryOnly": true},
	})
	var memPins struct {
		Pins []struct {
			ID         string `json:"id"`
			InjectMode string `json:"injectMode"`
		} `json:"pins"`
	}
	if err := json.Unmarshal(memOnlyResp.Result.StructuredContent, &memPins); err != nil {
		t.Fatalf("unmarshal memoryOnly list_session_pins: %v", err)
	}
	seenIDs := map[string]string{}
	for _, p := range memPins.Pins {
		seenIDs[p.ID] = p.InjectMode
	}
	if seenIDs["bm-pin-1"] != "always" || seenIDs[oncePin.Pin.ID] != "once" {
		t.Fatalf("expected memoryOnly pins to include always + once, got %+v", seenIDs)
	}
	if _, leakedOff := seenIDs[offPin.Pin.ID]; leakedOff {
		t.Fatalf("expected memoryOnly pins to exclude injectMode=off note pin, got %+v", seenIDs)
	}

	detailResp := callRPC("tools/call", map[string]any{
		"name":      "app_get_session_detail",
		"arguments": map[string]any{"sessionId": sessionID},
	})
	var detailData struct {
		PinnedItems []struct {
			ID         string `json:"id"`
			InjectMode string `json:"injectMode"`
		} `json:"pinnedItems"`
	}
	if err := json.Unmarshal(detailResp.Result.StructuredContent, &detailData); err != nil {
		t.Fatalf("unmarshal app_get_session_detail: %v", err)
	}
	if len(detailData.PinnedItems) != 2 {
		t.Fatalf("expected 2 standalone pinnedItems in app_get_session_detail, got %+v", detailData.PinnedItems)
	}

	// 7b. Compare Go RenderHandoff vs plugin get_session_handoff byte-for-byte on
	// both the 3-state pins session and a rich transcript with steps/edits/errors/secrets.
	assertHandoffParity := func(label, sid string) {
		t.Helper()
		goHandoff, err := goSessSvc.RenderHandoff(sid)
		if err != nil {
			t.Fatalf("%s: Go sessions.RenderHandoff: %v", label, err)
		}
		pluginResp := callRPC("tools/call", map[string]any{
			"name":      "get_session_handoff",
			"arguments": map[string]any{"sessionId": sid},
		})
		var pluginHandoff struct {
			SessionID string `json:"sessionId"`
			Markdown  string `json:"markdown"`
		}
		if err := json.Unmarshal(pluginResp.Result.StructuredContent, &pluginHandoff); err != nil {
			t.Fatalf("%s: unmarshal get_session_handoff: %v", label, err)
		}
		if goHandoff != pluginHandoff.Markdown {
			t.Fatalf("%s: handoff mismatch\n--- Go ---\n%s\n--- Plugin ---\n%s", label, goHandoff, pluginHandoff.Markdown)
		}
	}

	assertHandoffParity("3-state-pins", sessionID)

	handoffSID := "22222222-3333-4444-5555-666666666666"
	handoffLogDir := filepath.Join(agDir, "brain", handoffSID, ".system_generated", "logs")
	if err := os.MkdirAll(handoffLogDir, 0o755); err != nil {
		t.Fatalf("mkdir handoffLogDir: %v", err)
	}
	handoffTranscript := strings.Join([]string{
		fmt.Sprintf(`{"step_index":0,"source":"USER_EXPLICIT","type":"USER_INPUT","status":"DONE","created_at":%q,"content":"<USER_REQUEST>\nShip feature A with Bearer secret_token_1234567890\n</USER_REQUEST>"}`, t1),
		fmt.Sprintf(`{"step_index":1,"source":"USER_EXPLICIT","type":"USER_INPUT","status":"DONE","created_at":%q,"content":"<USER_REQUEST>\nSwitch to feature B instead\n</USER_REQUEST>"}`, t2),
		fmt.Sprintf(`{"step_index":2,"source":"MODEL","type":"PLANNER_RESPONSE","status":"DONE","created_at":%q,"content":"Switched to B and updated parser.","tool_calls":[{"name":"update_steps","args":{"steps":"[{\"status\":\"done\",\"title\":\"Inspect parser\"},{\"status\":\"in_progress\",\"title\":\"Verify B output\"}]"}},{"name":"edit_file","args":{"Path":"\"D:/repo/parser.go\""}},{"name":"write_file","args":{"Path":"\"C:\\\\Users\\\\wade\\\\.gemini\\\\antigravity\\\\brain\\\\22222222\\\\scratch\\\\tmp.txt\""}}]}`, t3),
		`{"step_index":3,"type":"GENERIC","status":"ERROR","error":"Encountered error in step execution: test B mismatch"}`,
		`{"step_index":4,"type":"GENERIC","status":"DONE","content":"Command exited with code 2.\n\nCommand output:\nFAIL pkg/b\nexpected 2 got 1\n"}`,
		fmt.Sprintf(`{"step_index":5,"source":"USER_EXPLICIT","type":"USER_INPUT","status":"DONE","created_at":%q,"content":"<USER_REQUEST>\n继续\n</USER_REQUEST>"}`, t4),
	}, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(handoffLogDir, "transcript.jsonl"), []byte(handoffTranscript), 0o644); err != nil {
		t.Fatalf("write handoff transcript: %v", err)
	}
	if _, err := goSessSvc.SaveBookmark(sessions.SaveBookmarkRequest{
		SessionID: handoffSID,
		StepIndex: 1,
		Role:      "user",
		Excerpt:   "Switch to feature B instead",
		Note:      "Hard constraint",
	}); err != nil {
		t.Fatalf("save handoff bookmark: %v", err)
	}
	if _, err := goSessSvc.SaveBookmark(sessions.SaveBookmarkRequest{
		SessionID:   handoffSID,
		StepIndex:   -1,
		TurnOrdinal: 1,
		Role:        "user",
		InjectMode:  "off",
		Excerpt:     "Ship feature A",
		Note:        "Turn-ordinal user note",
	}); err != nil {
		t.Fatalf("save turn-ordinal handoff bookmark: %v", err)
	}
	assertHandoffParity("rich-transcript", handoffSID)

	// 8. Verify app-only local Notes CRUD tools used by the plugin UI Notes sub-view.
	saveNoteResp := callRPC("tools/call", map[string]any{
		"name": "app_save_note",
		"arguments": map[string]any{
			"title":   "Plugin UI Note",
			"content": "Sync Notes view into standalone plugin.",
		},
	})
	var savedNote struct {
		Note struct {
			ID    string `json:"id"`
			Title string `json:"title"`
		} `json:"note"`
	}
	if err := json.Unmarshal(saveNoteResp.Result.StructuredContent, &savedNote); err != nil {
		t.Fatalf("unmarshal app_save_note: %v", err)
	}
	if savedNote.Note.ID == "" || savedNote.Note.Title != "Plugin UI Note" {
		t.Fatalf("unexpected app_save_note result: %+v", savedNote.Note)
	}
	listNotesResp := callRPC("tools/call", map[string]any{
		"name":      "app_list_notes",
		"arguments": map[string]any{"query": "standalone plugin"},
	})
	var listedNotes struct {
		Notes []struct {
			ID string `json:"id"`
		} `json:"notes"`
	}
	if err := json.Unmarshal(listNotesResp.Result.StructuredContent, &listedNotes); err != nil {
		t.Fatalf("unmarshal app_list_notes: %v", err)
	}
	if len(listedNotes.Notes) != 1 || listedNotes.Notes[0].ID != savedNote.Note.ID {
		t.Fatalf("expected app_list_notes to return saved note, got %+v", listedNotes.Notes)
	}
	delNoteResp := callRPC("tools/call", map[string]any{
		"name":      "app_delete_note",
		"arguments": map[string]any{"id": savedNote.Note.ID},
	})
	if delNoteResp.Result.IsError {
		t.Fatalf("app_delete_note failed: %+v", delNoteResp)
	}

	convert := func() sessions.Note {
		t.Helper()
		resp := callRPC("tools/call", map[string]any{
			"name": "app_convert_bookmark_to_note", "arguments": map[string]any{"id": "bm-pin-1"},
		})
		var result struct{ Note sessions.Note }
		if err := json.Unmarshal(resp.Result.StructuredContent, &result); err != nil || result.Note.ID == "" {
			t.Fatalf("convert pin: %v", err)
		}
		return result.Note
	}
	n := convert()
	callRPC("tools/call", map[string]any{
		"name": "app_save_note", "arguments": map[string]any{"id": n.ID, "title": "Revised", "content": "Human edit"},
	})
	if again := convert(); again.ID != n.ID || again.Title != "Revised" || again.Content != "Human edit" {
		t.Fatalf("re-conversion overwrote an edited note: %+v", again)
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

	before, err := os.ReadFile(notesPath)
	if err != nil {
		t.Fatal(err)
	}
	long := callRPC("tools/call", map[string]any{
		"name":      "app_save_note",
		"arguments": map[string]any{"id": all[0].ID, "content": strings.Repeat("🌱", 16001)},
	})
	after, err := os.ReadFile(notesPath)
	if !long.Result.IsError || err != nil || string(before) != string(after) {
		t.Fatalf("oversized note edit was not rejected safely: err=%v", err)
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

// TestPluginUsageForkDedupParity verifies that MCP get_usage_summary and
// app_get_usage_dashboard match Go's usage scanner when forked conversation DBs
// copy earlier turns carrying the same protobuf field-7 message IDs.
func TestPluginUsageForkDedupParity(t *testing.T) {
	nodePath, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not available on PATH")
	}

	encodeVarintField := func(fieldNum uint64, val uint64) []byte {
		var buf [binary.MaxVarintLen64 * 2]byte
		n := binary.PutUvarint(buf[:], fieldNum<<3)
		n += binary.PutUvarint(buf[n:], val)
		return buf[:n]
	}
	encodeBytesField := func(fieldNum uint64, data []byte) []byte {
		var buf [binary.MaxVarintLen64 * 2]byte
		n := binary.PutUvarint(buf[:], (fieldNum<<3)|2)
		n += binary.PutUvarint(buf[n:], uint64(len(data)))
		out := make([]byte, n+len(data))
		copy(out, buf[:n])
		copy(out[n:], data)
		return out
	}
	makeTS := func(ts time.Time) []byte {
		var b []byte
		b = append(b, encodeVarintField(1, uint64(ts.Unix()))...)
		b = append(b, encodeVarintField(2, uint64(ts.Nanosecond()))...)
		return b
	}
	makeUsage := func(modelEnum, in, outTok, cacheRead uint64, msgID string) []byte {
		var b []byte
		b = append(b, encodeVarintField(1, modelEnum)...)
		b = append(b, encodeVarintField(2, in)...)
		b = append(b, encodeVarintField(3, outTok)...)
		b = append(b, encodeVarintField(5, cacheRead)...)
		if msgID != "" {
			b = append(b, encodeBytesField(7, []byte(msgID))...)
		}
		return b
	}

	tmpDir := t.TempDir()
	agDir := filepath.Join(tmpDir, "antigravity")
	convDir := filepath.Join(agDir, "conversations")
	pluginDataDir := filepath.Join(tmpDir, "plugin-data")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(pluginDataDir, 0o755); err != nil {
		t.Fatal(err)
	}

	now := time.Now().Truncate(time.Second)
	tParent := now.Add(-2 * time.Hour)
	tFork := now.Add(-1 * time.Hour)

	type turnSpec struct {
		ts    time.Time
		msgID string
		in    uint64
	}
	writeConv := func(id string, createdAt time.Time, turns []turnSpec) {
		t.Helper()
		db, err := sql.Open("sqlite", filepath.Join(convDir, id+".db"))
		if err != nil {
			t.Fatal(err)
		}
		defer db.Close()
		if _, err := db.Exec(`CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);
			CREATE TABLE gen_metadata (id INTEGER PRIMARY KEY, data BLOB);`); err != nil {
			t.Fatal(err)
		}
		if _, err := db.Exec(`INSERT INTO steps VALUES (0, 1, ?)`, encodeBytesField(1, makeTS(createdAt))); err != nil {
			t.Fatal(err)
		}
		for i, tr := range turns {
			u := makeUsage(1437, tr.in, 200, 1000, tr.msgID)
			stepMeta := append(encodeBytesField(1, makeTS(tr.ts)), encodeBytesField(9, u)...)
			if _, err := db.Exec(`INSERT INTO steps VALUES (?, 15, ?)`, i+1, stepMeta); err != nil {
				t.Fatal(err)
			}
			if id == "conv-fork" && i == 0 {
				continue // step-only usage precedes the matched generations
			}
			inner := append(encodeVarintField(3, 1437), encodeBytesField(4, u)...)
			inner = append(inner, encodeBytesField(19, []byte("short"))...)
			inner = append(inner, encodeBytesField(22, []byte("vendor/full"))...)
			gm := append(encodeBytesField(1, inner), encodeVarintField(2, uint64(i+1))...)
			if _, err := db.Exec(`INSERT INTO gen_metadata VALUES (?, ?)`, i+1, gm); err != nil {
				t.Fatal(err)
			}
		}
	}

	writeConv("conv-parent", tParent, []turnSpec{
		{tParent.Add(time.Minute), "msg-shared-1", 1000},
		{tParent.Add(2 * time.Minute), "msg-shared-2", 1000},
	})
	writeConv("conv-fork", tFork, []turnSpec{
		{tParent.Add(time.Minute), "msg-shared-1", 1000},
		{tParent.Add(2 * time.Minute), "msg-shared-2", 1000},
		{tFork.Add(time.Minute), "msg-fork-new", 3000},
	})

	goUsage, err := usage.NewService(agDir, filepath.Join(tmpDir, "go-usage-cache.json")).Query("7d", true)
	if err != nil {
		t.Fatalf("Go usage.Query: %v", err)
	}
	if goUsage.Summary.Turns != 3 || goUsage.Summary.Total != 8600 {
		t.Fatalf("unexpected Go fixture baseline: turns=%d total=%d", goUsage.Summary.Turns, goUsage.Summary.Total)
	}

	repoRoot := filepath.Clean(filepath.Join("..", ".."))
	mcpScript := filepath.Join(repoRoot, "plugins", "regravity", "server", "mcp.mjs")
	cmd := exec.Command(nodePath, mcpScript, "--antigravity-dir", agDir, "--data-dir", pluginDataDir)
	stdin, err := cmd.StdinPipe()
	if err != nil {
		t.Fatal(err)
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		t.Fatal(err)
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

	scanner := bufio.NewScanner(stdout)
	scanner.Buffer(make([]byte, 0, 64*1024), 4*1024*1024)
	nextID := 1
	callRPC := func(method string, params any) mcpRPCResponse {
		t.Helper()
		id := nextID
		nextID++
		payload, err := json.Marshal(map[string]any{
			"jsonrpc": "2.0",
			"id":      id,
			"method":  method,
			"params":  params,
		})
		if err != nil {
			t.Fatal(err)
		}
		if _, err := fmt.Fprintf(stdin, "%s\n", payload); err != nil {
			t.Fatal(err)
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

	if initResp := callRPC("initialize", map[string]any{
		"protocolVersion": "2024-11-05",
		"capabilities":    map[string]any{},
		"clientInfo":      map[string]any{"name": "fork-dedup-test", "version": "1.0.0"},
	}); initResp.Error != nil {
		t.Fatalf("initialize error: %+v", initResp.Error)
	}

	checkDash := func(label string, forceRefresh bool) {
		t.Helper()
		resp := callRPC("tools/call", map[string]any{
			"name":      "app_get_usage_dashboard",
			"arguments": map[string]any{"range": "7d", "forceRefresh": forceRefresh},
		})
		if resp.Error != nil || resp.Result.IsError {
			t.Fatalf("%s: app_get_usage_dashboard failed: err=%+v isErr=%v content=%+v", label, resp.Error, resp.Result.IsError, resp.Result.Content)
		}
		var dash struct {
			SQLiteAvailable bool `json:"sqliteAvailable"`
			Summary         struct {
				Total            uint64  `json:"total"`
				Turns            int     `json:"turns"`
				Conversations    int     `json:"conversations"`
				EstimatedCostUSD float64 `json:"estimatedCostUsd"`
			} `json:"summary"`
			Models        []usage.ModelUsage `json:"models"`
			Conversations []struct {
				ID               string  `json:"id"`
				Turns            int     `json:"turns"`
				Total            uint64  `json:"total"`
				EstimatedCostUSD float64 `json:"estimatedCostUsd"`
			} `json:"conversations"`
			Meta struct {
				ScannedCount int `json:"scannedCount"`
				CachedCount  int `json:"cachedCount"`
			} `json:"meta"`
		}
		if err := json.Unmarshal(resp.Result.StructuredContent, &dash); err != nil {
			t.Fatalf("%s: unmarshal dashboard: %v", label, err)
		}
		if !dash.SQLiteAvailable {
			t.Skip("Node.js build lacks node:sqlite (DatabaseSync)")
		}
		if dash.Summary.Turns != goUsage.Summary.Turns ||
			dash.Summary.Total != goUsage.Summary.Total ||
			dash.Summary.Conversations != goUsage.Summary.Conversations ||
			dash.Summary.EstimatedCostUSD != goUsage.Summary.EstimatedCostUSD {
			t.Fatalf("%s: summary mismatch go=%+v mcp=%+v", label, goUsage.Summary, dash.Summary)
		}
		if len(dash.Models) != len(goUsage.Models) {
			t.Fatalf("%s: models length mismatch go=%d mcp=%d", label, len(goUsage.Models), len(dash.Models))
		}
		for i := range goUsage.Models {
			gm, mm := goUsage.Models[i], dash.Models[i]
			if len(gm.ResponseModels) != 1 || len(mm.ResponseModels) != 1 || mm.ResponseModels[0].ID != "vendor/full" || mm.ResponseModels[0] != gm.ResponseModels[0] {
				t.Fatalf("%s: response model mismatch go=%+v mcp=%+v", label, gm.ResponseModels, mm.ResponseModels)
			}
			if gm.Model != mm.Model || gm.Total != mm.Total || gm.Turns != mm.Turns || gm.EstimatedCostUSD != mm.EstimatedCostUSD {
				t.Fatalf("%s: model[%d] mismatch go=%+v mcp=%+v", label, i, gm, mm)
			}
		}
		byID := make(map[string]struct {
			Turns int
			Total uint64
		})
		for _, c := range dash.Conversations {
			byID[c.ID] = struct {
				Turns int
				Total uint64
			}{Turns: c.Turns, Total: c.Total}
		}
		if byID["conv-parent"].Turns != 2 || byID["conv-parent"].Total != 4400 {
			t.Fatalf("%s: conv-parent should retain shared turns, got %+v", label, byID["conv-parent"])
		}
		if byID["conv-fork"].Turns != 1 || byID["conv-fork"].Total != 4200 {
			t.Fatalf("%s: conv-fork should only count fork-only turn, got %+v", label, byID["conv-fork"])
		}
		if !forceRefresh && (dash.Meta.CachedCount != 2 || dash.Meta.ScannedCount != 0) {
			t.Fatalf("%s: expected 2 cached / 0 scanned, got %+v", label, dash.Meta)
		}
	}

	// Fresh scan and cached reload must both match Go.
	checkDash("fresh", true)
	checkDash("cached", false)

	// get_usage_summary must also report the deduplicated totals and cost estimate.
	sumResp := callRPC("tools/call", map[string]any{
		"name":      "get_usage_summary",
		"arguments": map[string]any{"range": "7d"},
	})
	if sumResp.Error != nil || sumResp.Result.IsError {
		t.Fatalf("get_usage_summary failed: err=%+v isErr=%v content=%+v", sumResp.Error, sumResp.Result.IsError, sumResp.Result.Content)
	}
	var sumPayload struct {
		Summary struct {
			Total            uint64  `json:"total"`
			Turns            int     `json:"turns"`
			Conversations    int     `json:"conversations"`
			EstimatedCostUSD float64 `json:"estimatedCostUsd"`
		} `json:"summary"`
	}
	if err := json.Unmarshal(sumResp.Result.StructuredContent, &sumPayload); err != nil {
		t.Fatalf("unmarshal get_usage_summary: %v", err)
	}
	if sumPayload.Summary.Turns != goUsage.Summary.Turns ||
		sumPayload.Summary.Total != goUsage.Summary.Total ||
		sumPayload.Summary.Conversations != goUsage.Summary.Conversations ||
		sumPayload.Summary.EstimatedCostUSD != goUsage.Summary.EstimatedCostUSD {
		t.Fatalf("get_usage_summary mismatch: go=(turns=%d,total=%d,convs=%d,cost=%.2f) mcp=%+v",
			goUsage.Summary.Turns, goUsage.Summary.Total, goUsage.Summary.Conversations, goUsage.Summary.EstimatedCostUSD, sumPayload.Summary)
	}

	// app_get_conversation_turns must match Go's GetConversationTurns on conv-fork.
	goTurns, err := usage.NewService(agDir, filepath.Join(tmpDir, "go-usage-cache.json")).GetConversationTurns("conv-fork", 12)
	if err != nil {
		t.Fatalf("Go GetConversationTurns: %v", err)
	}
	turnsResp := callRPC("tools/call", map[string]any{
		"name":      "app_get_conversation_turns",
		"arguments": map[string]any{"sessionId": "conv-fork"},
	})
	if turnsResp.Error != nil || turnsResp.Result.IsError {
		t.Fatalf("app_get_conversation_turns failed: err=%+v isErr=%v content=%+v", turnsResp.Error, turnsResp.Result.IsError, turnsResp.Result.Content)
	}
	var turnsPayload struct {
		Turns []usage.TurnUsage `json:"turns"`
	}
	if err := json.Unmarshal(turnsResp.Result.StructuredContent, &turnsPayload); err != nil {
		t.Fatalf("unmarshal app_get_conversation_turns: %v", err)
	}
	if len(goTurns) != 3 || goTurns[2].Input != 3000 || len(turnsPayload.Turns) != len(goTurns) {
		t.Fatalf("conversation turns length mismatch: go=%d mcp=%d", len(goTurns), len(turnsPayload.Turns))
	}
	for i := range goTurns {
		gt, mt := goTurns[i], turnsPayload.Turns[i]
		if gt.Model != mt.Model || gt.ResponseModel != mt.ResponseModel || gt.Input != mt.Input || gt.Output != mt.Output || gt.CacheRead != mt.CacheRead || gt.Total != mt.Total {
			t.Fatalf("turn[%d] mismatch: go=%+v mcp=%+v", i, gt, mt)
		}
	}

	// Unreadable/corrupt SQLite DBs must NOT be cached as empty 0-token entries.
	corruptDB := filepath.Join(convDir, "conv-corrupt.db")
	if err := os.WriteFile(corruptDB, []byte("not-a-valid-sqlite-database"), 0o644); err != nil {
		t.Fatal(err)
	}
	checkDash("with-corrupt-db", false)
	cacheRaw, err := os.ReadFile(filepath.Join(pluginDataDir, "usage-cache-v1.json"))
	if err != nil {
		t.Fatalf("read MCP usage cache: %v", err)
	}
	var cacheDoc struct {
		Version int                       `json:"version"`
		Entries map[string]map[string]any `json:"entries"`
	}
	if err := json.Unmarshal(cacheRaw, &cacheDoc); err != nil {
		t.Fatalf("unmarshal MCP usage cache: %v", err)
	}
	if cacheDoc.Version != 4 {
		t.Fatalf("expected cache version 4, got %d", cacheDoc.Version)
	}
	if _, poisoned := cacheDoc.Entries["conv-corrupt"]; poisoned {
		t.Fatalf("corrupt SQLite DB poisoned MCP usage cache: %+v", cacheDoc.Entries["conv-corrupt"])
	}
	if _, ok := cacheDoc.Entries["conv-parent"]; !ok {
		t.Fatalf("expected valid conv-parent entry to remain cached")
	}
}

func TestPluginMCPParityAndResources(t *testing.T) {
	nodeBin, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed")
	}

	repoRoot := filepath.Clean(filepath.Join("..", ".."))
	pluginDir := filepath.Join(repoRoot, "plugins", "regravity")
	mcpScript := filepath.Join(pluginDir, "server", "mcp.mjs")

	var pj struct {
		Version string `json:"version"`
	}
	pjRaw, err := os.ReadFile(filepath.Join(pluginDir, "plugin.json"))
	if err != nil {
		t.Fatalf("read plugin.json: %v", err)
	}
	if err := json.Unmarshal(pjRaw, &pj); err != nil || pj.Version == "" {
		t.Fatalf("invalid plugin.json version: err=%v pj=%+v", err, pj)
	}

	tmpDir := t.TempDir()
	agDir := filepath.Join(tmpDir, "antigravity")
	dataDir := filepath.Join(tmpDir, "plugin-data")
	bmPath := filepath.Join(tmpDir, "session-bookmarks.json")

	sShort := "aaaa1111-2222-3333-4444-555555555555"
	sLong := "bbbb1111-2222-3333-4444-555555555555"
	sMissing := "cccc1111-2222-3333-4444-555555555555"

	writeTr := func(sid, body string) {
		dir := filepath.Join(agDir, "brain", sid, ".system_generated", "logs")
		if err := os.MkdirAll(dir, 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(dir, "transcript.jsonl"), []byte(body), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	writeTr(sShort, `{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-19T12:00:00Z","content":"<USER_REQUEST>short needle</USER_REQUEST>"}`+"\n")
	writeTr(sLong,
		`{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-19T10:00:00Z","content":"<USER_REQUEST>needle one and needle two Bearer sk-secretvalue1234567890</USER_REQUEST>"}`+"\n"+
			`{"step_index":1,"type":"PLANNER_RESPONSE","created_at":"2026-12-19T10:01:00Z","content":"third needle reply"}`+"\n"+
			`{"step_index":2,"type":"USER_INPUT","created_at":"2026-12-19T10:02:00Z","content":"<USER_REQUEST>follow up</USER_REQUEST>"}`+"\n",
	)

	bmJSON := fmt.Sprintf(`{"version":1,"bookmarks":[
{"id":"bm-off","sessionId":%q,"sessionTitle":"Long","workspace":"alpha","stepIndex":0,"role":"user","injectMode":"off","pinnedToMemory":false,"note":"Off note","excerpt":"Off excerpt Bearer sk-bmsecret1234567890","createdAtMs":100,"updatedAtMs":100},
{"id":"bm-once","sessionId":%q,"sessionTitle":"Long","workspace":"alpha","stepIndex":1,"role":"assistant","injectMode":"once","pinnedToMemory":false,"note":"Once note","excerpt":"Once excerpt","createdAtMs":200,"updatedAtMs":200},
{"id":"bm-always","sessionId":%q,"sessionTitle":"Short","workspace":"beta","stepIndex":0,"role":"note","injectMode":"always","pinnedToMemory":true,"note":"Always note","excerpt":"Always excerpt","createdAtMs":300,"updatedAtMs":300}
]}`+"\n", sLong, sLong, sShort)
	if err := os.WriteFile(bmPath, []byte(bmJSON), 0o600); err != nil {
		t.Fatal(err)
	}

	hooksPath := filepath.Join(dataDir, "hooks.json")
	cmd := exec.Command(nodeBin, mcpScript, "--antigravity-dir", agDir, "--data-dir", dataDir, "--hooks-path", hooksPath)
	cmd.Env = append(os.Environ(), "REGRAVITY_BOOKMARKS_PATH="+bmPath)
	stdin, err := cmd.StdinPipe()
	if err != nil {
		t.Fatal(err)
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		t.Fatal(err)
	}
	cmd.Stderr = os.Stderr
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer func() {
		_ = stdin.Close()
		_ = cmd.Process.Kill()
		_ = cmd.Wait()
	}()

	reader := bufio.NewReader(stdout)
	nextID := 1
	sendRaw := func(method string, params any) map[string]any {
		t.Helper()
		id := nextID
		nextID++
		line, _ := json.Marshal(map[string]any{"jsonrpc": "2.0", "id": id, "method": method, "params": params})
		if _, err := stdin.Write(append(line, '\n')); err != nil {
			t.Fatalf("write %s: %v", method, err)
		}
		respLine, err := reader.ReadBytes('\n')
		if err != nil {
			t.Fatalf("read %s: %v", method, err)
		}
		var out map[string]any
		if err := json.Unmarshal(respLine, &out); err != nil {
			t.Fatalf("unmarshal %s: %v (%s)", method, err, respLine)
		}
		return out
	}

	// 1. Version sync with plugin.json.
	initResp := sendRaw("initialize", map[string]any{
		"protocolVersion": "2025-03-26",
		"capabilities":    map[string]any{},
		"clientInfo":      map[string]any{"name": "parity-test", "version": "1"},
	})
	serverVersion := initResp["result"].(map[string]any)["serverInfo"].(map[string]any)["version"].(string)
	if serverVersion != pj.Version {
		t.Fatalf("serverInfo.version=%q != plugin.json version=%q", serverVersion, pj.Version)
	}

	// 2. Sessions: fast messageCount without query, sortBy=messages, matchCount with query.
	noQuery := sendRaw("tools/call", map[string]any{
		"name":      "app_list_sessions",
		"arguments": map[string]any{"sortBy": "messages"},
	})
	sessionsNoQ := noQuery["result"].(map[string]any)["structuredContent"].(map[string]any)["sessions"].([]any)
	if len(sessionsNoQ) != 2 {
		t.Fatalf("expected 2 sessions, got %d", len(sessionsNoQ))
	}
	first := sessionsNoQ[0].(map[string]any)
	second := sessionsNoQ[1].(map[string]any)
	if first["id"] != sLong || first["messageCount"].(float64) != 3 || second["messageCount"].(float64) != 1 {
		t.Fatalf("expected sortBy=messages with fast counts (3 then 1), got %+v / %+v", first, second)
	}
	withQuery := sendRaw("tools/call", map[string]any{
		"name":      "app_list_sessions",
		"arguments": map[string]any{"query": "needle", "sortBy": "messages"},
	})
	sessionsQ := withQuery["result"].(map[string]any)["structuredContent"].(map[string]any)["sessions"].([]any)
	if len(sessionsQ) != 2 || sessionsQ[0].(map[string]any)["matchCount"].(float64) != 3 || sessionsQ[1].(map[string]any)["matchCount"].(float64) != 1 {
		t.Fatalf("expected matchCount 3 and 1, got %+v", sessionsQ)
	}

	// 3. app_recycle_sessions validates IDs and handles missing-artifact UUIDs cleanly.
	recResp := sendRaw("tools/call", map[string]any{
		"name":      "app_recycle_sessions",
		"arguments": map[string]any{"sessionIds": []string{"../escape", sMissing}},
	})
	recSC := recResp["result"].(map[string]any)["structuredContent"].(map[string]any)
	if recSC["ok"] != false || len(recSC["recycled"].([]any)) != 1 || len(recSC["failed"].([]any)) != 1 {
		t.Fatalf("unexpected app_recycle_sessions result: %+v", recSC)
	}

	// 4. app_list_bookmarks injectMode & memoryOnly filters.
	checkBmFilter := func(args map[string]any, want int) {
		t.Helper()
		r := sendRaw("tools/call", map[string]any{"name": "app_list_bookmarks", "arguments": args})
		got := len(r["result"].(map[string]any)["structuredContent"].(map[string]any)["bookmarks"].([]any))
		if got != want {
			t.Fatalf("app_list_bookmarks(%+v): got %d, want %d", args, got, want)
		}
	}
	checkBmFilter(map[string]any{"injectMode": "all"}, 3)
	checkBmFilter(map[string]any{"injectMode": "active"}, 2)
	checkBmFilter(map[string]any{"injectMode": "off"}, 1)
	checkBmFilter(map[string]any{"injectMode": "once"}, 1)
	checkBmFilter(map[string]any{"injectMode": "always"}, 1)
	checkBmFilter(map[string]any{"memoryOnly": true}, 2)

	// 5. app_convert_bookmark_to_note + app_list_notes workspace & sessionId filters.
	convResp := sendRaw("tools/call", map[string]any{
		"name":      "app_convert_bookmark_to_note",
		"arguments": map[string]any{"id": "bm-off", "title": "Converted rule"},
	})
	convNote := convResp["result"].(map[string]any)["structuredContent"].(map[string]any)["note"].(map[string]any)
	noteID := convNote["id"].(string)
	if convNote["title"] != "Converted rule" || convNote["sourcePinId"] != "bm-off" || convNote["workspace"] != "alpha" {
		t.Fatalf("unexpected converted note: %+v", convNote)
	}
	_ = sendRaw("tools/call", map[string]any{
		"name":      "app_save_note",
		"arguments": map[string]any{"title": "Beta note", "content": "Other workspace body", "workspace": "beta", "sessionId": sShort},
	})
	notesAlpha := sendRaw("tools/call", map[string]any{
		"name":      "app_list_notes",
		"arguments": map[string]any{"workspace": "alpha"},
	})["result"].(map[string]any)["structuredContent"].(map[string]any)["notes"].([]any)
	if len(notesAlpha) != 1 || notesAlpha[0].(map[string]any)["id"] != noteID {
		t.Fatalf("expected 1 alpha note, got %+v", notesAlpha)
	}
	notesSid := sendRaw("tools/call", map[string]any{
		"name":      "app_list_notes",
		"arguments": map[string]any{"sessionId": sShort},
	})["result"].(map[string]any)["structuredContent"].(map[string]any)["notes"].([]any)
	if len(notesSid) != 1 || notesSid[0].(map[string]any)["title"] != "Beta note" {
		t.Fatalf("expected 1 note for sShort, got %+v", notesSid)
	}

	// 6. Custom network probes persist across settings updates and reject non-http(s) URLs.
	badCS := sendRaw("tools/call", map[string]any{
		"name":      "app_save_custom_services",
		"arguments": map[string]any{"customServices": []map[string]string{{"name": "bad", "url": "ftp://example.com"}}},
	})
	if badCS["result"].(map[string]any)["isError"] != true {
		t.Fatalf("expected ftp:// custom service to be rejected, got %+v", badCS)
	}
	savedCS := sendRaw("tools/call", map[string]any{
		"name": "app_save_custom_services",
		"arguments": map[string]any{"customServices": []map[string]string{
			{"name": "API A", "url": "https://api.example.com/health"},
			{"name": "API Dup", "url": "https://api.example.com/health/"},
		}},
	})["result"].(map[string]any)["structuredContent"].(map[string]any)["customServices"].([]any)
	if len(savedCS) != 1 {
		t.Fatalf("expected deduplicated custom services (len=1), got %+v", savedCS)
	}
	_ = sendRaw("tools/call", map[string]any{
		"name":      "app_set_settings",
		"arguments": map[string]any{"guardSensitiveFiles": true},
	})
	gotCS := sendRaw("tools/call", map[string]any{
		"name":      "app_get_custom_services",
		"arguments": map[string]any{},
	})["result"].(map[string]any)["structuredContent"].(map[string]any)["customServices"].([]any)
	if len(gotCS) != 1 {
		t.Fatalf("expected customServices to persist across app_set_settings, got %+v", gotCS)
	}

	// 7. app_cancel_speed_stage returns cleanly when idle.
	cancelIdle := sendRaw("tools/call", map[string]any{
		"name":      "app_cancel_speed_stage",
		"arguments": map[string]any{"runId": "run-idle"},
	})["result"].(map[string]any)["structuredContent"].(map[string]any)
	if cancelIdle["ok"] != true || cancelIdle["cancelled"] != false {
		t.Fatalf("unexpected app_cancel_speed_stage idle payload: %+v", cancelIdle)
	}

	// 8. resources/list and resources/read serve regravity://session/<id> and regravity://note/<id> with redaction.
	listRes := sendRaw("resources/list", map[string]any{})["result"].(map[string]any)["resources"].([]any)
	uris := map[string]bool{}
	for _, item := range listRes {
		uris[item.(map[string]any)["uri"].(string)] = true
	}
	sessURI := "regravity://session/" + sLong
	noteURI := "regravity://note/" + noteID
	if !uris["ui://regravity/app.html"] || !uris[sessURI] || !uris[noteURI] {
		t.Fatalf("resources/list missing expected URIs: %+v", uris)
	}
	appHTML := sendRaw("resources/read", map[string]any{"uri": "ui://regravity/app.html"})["result"].(map[string]any)["contents"].([]any)[0].(map[string]any)["text"].(string)
	if strings.Contains(appHTML, "__REGRAVITY_PLUGIN_VERSION__") || !strings.Contains(appHTML, "version: '"+pj.Version+"'") {
		t.Fatalf("ui://regravity/app.html did not inject plugin version %q", pj.Version)
	}
	sessDoc := sendRaw("resources/read", map[string]any{"uri": sessURI})["result"].(map[string]any)["contents"].([]any)[0].(map[string]any)["text"].(string)
	if !strings.Contains(sessDoc, "Bearer [REDACTED]") || strings.Contains(sessDoc, "sk-secretvalue1234567890") {
		t.Fatalf("session resource markdown missing redaction:\n%s", sessDoc)
	}
	noteDoc := sendRaw("resources/read", map[string]any{"uri": noteURI})["result"].(map[string]any)["contents"].([]any)[0].(map[string]any)["text"].(string)
	if !strings.Contains(noteDoc, "Converted rule") || strings.Contains(noteDoc, "sk-bmsecret1234567890") {
		t.Fatalf("note resource markdown unexpected:\n%s", noteDoc)
	}
	missingNote := sendRaw("resources/read", map[string]any{"uri": "regravity://note/nonexistent"})
	if missingNote["error"] == nil || int(missingNote["error"].(map[string]any)["code"].(float64)) != -32002 {
		t.Fatalf("expected -32002 for missing note resource, got %+v", missingNote)
	}
}

// TestPluginNetcheckContract verifies behavioral parity between Go internal/netcheck
// and the standalone plugin's plugins/regravity/server/netcheck.mjs on identical
// loopback responses: default body sampling cap (no hang on slow large /models),
// HTTP status classification (200/429 vs 503), and credential/query URL redaction.
func TestPluginNetcheckContract(t *testing.T) {
	nodeBin, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not available in PATH")
	}

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/slow/models":
			w.Header().Set("Content-Length", "1048576")
			_, _ = w.Write(make([]byte, 600*1024))
			if fl, ok := w.(http.Flusher); ok {
				fl.Flush()
			}
			<-r.Context().Done()
		case "/secret/models":
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"data":[]}`))
		case "/limit/models":
			w.WriteHeader(http.StatusTooManyRequests)
			_, _ = w.Write([]byte(`{"error":"rate_limited"}`))
		case "/down/models":
			w.WriteHeader(http.StatusServiceUnavailable)
			_, _ = w.Write([]byte(`{"error":"unavailable"}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer srv.Close()

	targets := []netcheck.CustomServiceTarget{
		{ID: "slow", Name: "Slow Models", BaseURL: srv.URL + "/slow"},
		{ID: "secret", Name: "Secret Models", BaseURL: srv.URL + "/secret?api_key=sk-contract-secret-999"},
		{ID: "limit", Name: "Rate Limited", BaseURL: srv.URL + "/limit"},
		{ID: "down", Name: "Server Down", BaseURL: srv.URL + "/down"},
	}

	type probeSummary struct {
		ID         string `json:"id"`
		Status     string `json:"status"`
		StatusCode int    `json:"statusCode"`
		TargetURL  string `json:"targetUrl"`
	}

	goResults := make(map[string]probeSummary, len(targets))
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	for _, svc := range targets {
		res, err := netcheck.RunSingleProbe(ctx, "custom:"+svc.ID, "", targets)
		if err != nil {
			t.Fatalf("Go RunSingleProbe(%s): %v", svc.ID, err)
		}
		goResults[svc.ID] = probeSummary{
			ID:         res.ID,
			Status:     string(res.Status),
			StatusCode: res.StatusCode,
			TargetURL:  res.TargetURL,
		}
	}

	netcheckPath, err := filepath.Abs(filepath.Join("..", "..", "plugins", "regravity", "server", "netcheck.mjs"))
	if err != nil {
		t.Fatalf("resolve netcheck.mjs: %v", err)
	}
	payload, err := json.Marshal(targets)
	if err != nil {
		t.Fatalf("marshal targets: %v", err)
	}
	driver := `
import { pathToFileURL } from 'node:url';
const mod = await import(pathToFileURL(process.argv[1]).href);
const targets = JSON.parse(process.argv[2]);
const out = {};
for (const svc of targets) {
  const res = await mod.probeCustomService(null, { id: svc.id, name: svc.name, baseUrl: svc.baseUrl });
  out[svc.id] = { id: res.id, status: res.status, statusCode: res.statusCode || 0, targetUrl: res.targetUrl || '' };
}
const report = {
  checkedAt: 1700000000000,
  durationMs: 12,
  env: { mode: 'custom', effectiveProxy: 'http://alice:supersecret@127.0.0.1:7890' },
  probes: [out.secret],
};
const sanitized = JSON.stringify(mod.sanitizeReportForModel(report));
console.log(JSON.stringify({ out, sanitized }));
`
	cmd := exec.CommandContext(ctx, nodeBin, "--input-type=module", "-e", driver, netcheckPath, string(payload))
	rawOut, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("Node netcheck contract driver failed: %v\n%s", err, rawOut)
	}
	var nodePayload struct {
		Out       map[string]probeSummary `json:"out"`
		Sanitized string                  `json:"sanitized"`
	}
	if err := json.Unmarshal(rawOut, &nodePayload); err != nil {
		t.Fatalf("unmarshal node netcheck output: %v\nraw: %s", err, rawOut)
	}

	for _, svc := range targets {
		goRes := goResults[svc.ID]
		nodeRes := nodePayload.Out[svc.ID]
		if goRes.Status != nodeRes.Status || goRes.StatusCode != nodeRes.StatusCode {
			t.Fatalf("netcheck parity mismatch for %s: go=%+v node=%+v", svc.ID, goRes, nodeRes)
		}
		if strings.Contains(goRes.TargetURL, "sk-contract-secret-999") || strings.Contains(nodeRes.TargetURL, "sk-contract-secret-999") {
			t.Fatalf("query secret leaked in targetUrl for %s: go=%q node=%q", svc.ID, goRes.TargetURL, nodeRes.TargetURL)
		}
	}
	if goResults["slow"].Status != "ok" || goResults["slow"].StatusCode != 200 {
		t.Fatalf("expected slow oversized custom /models to succeed, got %+v", goResults["slow"])
	}
	if goResults["limit"].Status != "ok" || goResults["limit"].StatusCode != 429 {
		t.Fatalf("expected HTTP 429 custom probe to classify as ok, got %+v", goResults["limit"])
	}
	if goResults["down"].Status != "warn" || goResults["down"].StatusCode != 503 {
		t.Fatalf("expected HTTP 503 custom probe to classify as warn, got %+v", goResults["down"])
	}
	if strings.Contains(nodePayload.Sanitized, "sk-contract-secret-999") || strings.Contains(nodePayload.Sanitized, "supersecret") {
		t.Fatalf("node sanitizeReportForModel leaked credentials/query secrets: %s", nodePayload.Sanitized)
	}
}
