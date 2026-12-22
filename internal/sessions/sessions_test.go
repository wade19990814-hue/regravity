package sessions

import (
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

func seedTestSessionsDir(t *testing.T) (string, string) {
	t.Helper()
	dataDir := t.TempDir()
	bookmarksPath := filepath.Join(t.TempDir(), "session-bookmarks.json")

	// Create conversation_summaries.db
	sumDB, err := sql.Open("sqlite", filepath.Join(dataDir, "conversation_summaries.db"))
	if err != nil {
		t.Fatal(err)
	}
	_, err = sumDB.Exec(`CREATE TABLE conversation_summaries (
		conversation_id TEXT PRIMARY KEY,
		title TEXT,
		last_modified_time TEXT,
		workspace_uris TEXT
	)`)
	if err != nil {
		t.Fatal(err)
	}
	_, err = sumDB.Exec(`INSERT INTO conversation_summaries VALUES
		('aaaaaaaa-1111-2222-3333-444444444444', 'Auth Refactor Plan', '2026-12-03T10:00:00Z', '["file:///D:/My_projects/regravity"]'),
		('bbbbbbbb-1111-2222-3333-444444444444', 'CSS Grid Debugging', '2026-12-02T09:00:00Z', '["file:///D:/My_projects/web-app"]')`)
	if err != nil {
		t.Fatal(err)
	}
	_ = sumDB.Close()

	// Session A: has transcript_full.jsonl + duplicate step_index + conversations/*.db
	logsA := filepath.Join(dataDir, "brain", "aaaaaaaa-1111-2222-3333-444444444444", ".system_generated", "logs")
	if err := os.MkdirAll(logsA, 0o755); err != nil {
		t.Fatal(err)
	}
	trA := strings.Join([]string{
		`{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-03T09:50:00Z","content":"<USER_REQUEST>\nInitial draft\n</USER_REQUEST>"}`,
		`{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-03T09:50:05Z","content":"<USER_REQUEST>\nPlease refactor the OAuth token refresh flow\n</USER_REQUEST>\n<ADDITIONAL_METADATA>noise</ADDITIONAL_METADATA>"}`,
		`{"step_index":1,"type":"PLANNER_RESPONSE","created_at":"2026-12-03T09:51:00Z","model":"gemini-4-neon-high","thinking":"Check concurrent refresh locking first.","content":"Use a single-flight mutex around token refresh so concurrent calls share one exchange.","tool_calls":[{"name":"read_file"},{"name":"edit_file"},{"name":"read_file"}]}`,
		`{"step_index":2,"type":"GENERIC","created_at":"2026-12-03T09:51:01Z","content":"tool output ignored"}`,
	}, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(logsA, "transcript_full.jsonl"), []byte(trA), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(dataDir, "conversations"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dataDir, "conversations", "aaaaaaaa-1111-2222-3333-444444444444.db"), make([]byte, 4096), 0o600); err != nil {
		t.Fatal(err)
	}

	// Session B: larger file on disk, only transcript.jsonl
	logsB := filepath.Join(dataDir, "brain", "bbbbbbbb-1111-2222-3333-444444444444", ".system_generated", "logs")
	if err := os.MkdirAll(logsB, 0o755); err != nil {
		t.Fatal(err)
	}
	trB := strings.Join([]string{
		`{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-02T08:50:00Z","content":"<USER_REQUEST>\nWhy is sidebar overflow clipping?\n</USER_REQUEST>"}`,
		`{"step_index":1,"type":"PLANNER_RESPONSE","created_at":"2026-12-02T08:55:00Z","model":"claude-sonnet","content":"Set min-height: 0 on the flex child so scrolling works inside the grid track."}`,
	}, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(logsB, "transcript.jsonl"), []byte(trB), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dataDir, "conversations", "bbbbbbbb-1111-2222-3333-444444444444.db"), make([]byte, 32768), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(dataDir, "annotations"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(
		filepath.Join(dataDir, "annotations", "aaaaaaaa-1111-2222-3333-444444444444.pbtxt"),
		[]byte(`title: "Discuss archived:true parsing"  archived:false`),
		0o600,
	); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(
		filepath.Join(dataDir, "annotations", "bbbbbbbb-1111-2222-3333-444444444444.pbtxt"),
		[]byte(`title: "CSS Grid Debugging"  archived:true  archival_status_timestamp:{seconds:1796228489  nanos:49932000}`),
		0o600,
	); err != nil {
		t.Fatal(err)
	}

	return dataDir, bookmarksPath
}

func TestListSearchSortAndDetail(t *testing.T) {
	dataDir, bmPath := seedTestSessionsDir(t)
	svc := NewService(dataDir, bmPath)

	// Default list (recent)
	res, err := svc.List("", "", "recent", false)
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if res.TotalCount != 2 || res.ArchivedCount != 1 || len(res.Sessions) != 2 {
		t.Fatalf("expected 2 sessions (1 archived), got %+v", res)
	}
	if res.Sessions[0].Archived || !res.Sessions[1].Archived {
		t.Fatalf("expected session A active and session B archived, got A=%v B=%v", res.Sessions[0].Archived, res.Sessions[1].Archived)
	}
	if len(res.Workspaces) != 2 || res.Workspaces[0] != "regravity" || res.Workspaces[1] != "web-app" {
		t.Fatalf("unexpected workspaces: %v", res.Workspaces)
	}
	if res.Sessions[0].Title != "Auth Refactor Plan" {
		t.Fatalf("expected newest session first, got %q", res.Sessions[0].Title)
	}

	// Sort by size -> Session B (32KB) comes first
	bySize, err := svc.List("", "", "size", false)
	if err != nil {
		t.Fatalf("List size: %v", err)
	}
	if bySize.Sessions[0].ID != "bbbbbbbb-1111-2222-3333-444444444444" {
		t.Fatalf("expected largest session first, got %s", bySize.Sessions[0].ID)
	}

	// Sort by oldest -> Session B (Dec 2) comes first
	byOldest, err := svc.List("", "", "oldest", false)
	if err != nil || byOldest.Sessions[0].ID != "bbbbbbbb-1111-2222-3333-444444444444" {
		t.Fatalf("expected oldest session first, got %+v err=%v", byOldest, err)
	}

	// Sort by workspace -> regravity before web-app
	byWs, err := svc.List("", "", "workspace", false)
	if err != nil || byWs.Sessions[0].Workspace != "regravity" || byWs.Sessions[1].Workspace != "web-app" {
		t.Fatalf("expected workspace order regravity -> web-app, got %+v err=%v", byWs, err)
	}

	// Full-text search inside assistant response
	searched, err := svc.List("single-flight", "", "recent", false)
	if err != nil {
		t.Fatalf("List search: %v", err)
	}
	if len(searched.Sessions) != 1 || searched.Sessions[0].ID != "aaaaaaaa-1111-2222-3333-444444444444" {
		t.Fatalf("expected search hit on session A, got %+v", searched.Sessions)
	}
	if !strings.Contains(strings.ToLower(searched.Sessions[0].Snippet), "single-flight") || searched.Sessions[0].MatchCount != 1 {
		t.Fatalf("expected snippet with match, got snippet=%q count=%d", searched.Sessions[0].Snippet, searched.Sessions[0].MatchCount)
	}

	// Workspace filter
	wsFiltered, err := svc.List("", "web-app", "recent", false)
	if err != nil {
		t.Fatalf("List workspace: %v", err)
	}
	if len(wsFiltered.Sessions) != 1 || wsFiltered.Sessions[0].Workspace != "web-app" {
		t.Fatalf("expected web-app session only, got %+v", wsFiltered.Sessions)
	}

	// Detail parsing: deduplicated step_index 0, stripped metadata, deduped tool names
	detail, err := svc.GetDetail("aaaaaaaa-1111-2222-3333-444444444444")
	if err != nil {
		t.Fatalf("GetDetail: %v", err)
	}
	if len(detail.Messages) != 2 {
		t.Fatalf("expected 2 clean messages, got %d", len(detail.Messages))
	}
	if detail.Messages[0].Content != "Please refactor the OAuth token refresh flow" {
		t.Fatalf("unexpected cleaned user content: %q", detail.Messages[0].Content)
	}
	if len(detail.Messages[1].ToolNames) != 2 || detail.Messages[1].ToolNames[0] != "read_file" || detail.Messages[1].ToolNames[1] != "edit_file" {
		t.Fatalf("unexpected tool names: %v", detail.Messages[1].ToolNames)
	}
	if detail.Messages[1].Thinking != "Check concurrent refresh locking first." {
		t.Fatalf("unexpected thinking content: %q", detail.Messages[1].Thinking)
	}

	// Detail archived status
	detailB, err := svc.GetDetail("bbbbbbbb-1111-2222-3333-444444444444")
	if err != nil || !detailB.Archived {
		t.Fatalf("expected session B detail archived=true, got %+v err=%v", detailB, err)
	}
	if detail.Archived {
		t.Fatalf("expected session A detail archived=false, got true")
	}

	// Invalid ID rejected
	if _, err := svc.GetDetail("../escape"); err == nil {
		t.Fatal("expected invalid session id error")
	}
}

func TestBookmarksAndMarkdownExport(t *testing.T) {
	dataDir, bmPath := seedTestSessionsDir(t)
	svc := NewService(dataDir, bmPath)
	fixedNow := time.Date(2026, 12, 3, 22, 0, 0, 0, time.UTC)
	svc.now = func() time.Time { return fixedNow }

	saved, err := svc.SaveBookmark(SaveBookmarkRequest{
		SessionID:    "aaaaaaaa-1111-2222-3333-444444444444",
		SessionTitle: "Auth Refactor Plan",
		Workspace:    "regravity",
		StepIndex:    1,
		Role:         "assistant",
		Excerpt:      "Use a single-flight mutex around token refresh",
		Note:         "Key concurrency pattern for OAuth",
	})
	if err != nil || saved.ID == "" {
		t.Fatalf("SaveBookmark: %v (%+v)", err, saved)
	}

	// Reload from disk in a fresh Service instance
	svc2 := NewService(dataDir, bmPath)
	list, err := svc2.ListBookmarks("concurrency")
	if err != nil || len(list) != 1 || list[0].ID != saved.ID {
		t.Fatalf("expected persisted bookmark, got %+v err=%v", list, err)
	}

	// Detail reflects bookmark state
	detail, err := svc2.GetDetail("aaaaaaaa-1111-2222-3333-444444444444")
	if err != nil {
		t.Fatalf("GetDetail: %v", err)
	}
	if !detail.Messages[1].Bookmarked || detail.Messages[1].Note != "Key concurrency pattern for OAuth" {
		t.Fatalf("expected bookmark attached to message 1: %+v", detail.Messages[1])
	}

	// Markdown export includes title, clean turns, optional tools/thinking, and bookmark note
	md, err := svc2.RenderMarkdown("aaaaaaaa-1111-2222-3333-444444444444", true, false)
	if err != nil {
		t.Fatalf("RenderMarkdown: %v", err)
	}
	if strings.Contains(md, "<summary>Thinking</summary>") {
		t.Fatalf("unexpected thinking block when includeThinking=false:\n%s", md)
	}
	mdThink, err := svc2.RenderMarkdown("aaaaaaaa-1111-2222-3333-444444444444", true, true)
	if err != nil || !strings.Contains(mdThink, "<summary>Thinking</summary>") || !strings.Contains(mdThink, "Check concurrent refresh locking first.") {
		t.Fatalf("expected thinking block when includeThinking=true: err=%v\n%s", err, mdThink)
	}
	for _, want := range []string{
		"# Auth Refactor Plan",
		"## User",
		"Please refactor the OAuth token refresh flow",
		"## Assistant (`gemini-4-neon-high`)",
		"single-flight mutex",
		"Tools used: `read_file`, `edit_file`",
		"**Bookmark note**: Key concurrency pattern for OAuth",
	} {
		if !strings.Contains(md, want) {
			t.Fatalf("Markdown missing %q:\n%s", want, md)
		}
	}

	if err := svc2.DeleteBookmark(saved.ID); err != nil {
		t.Fatalf("DeleteBookmark: %v", err)
	}
	after, _ := svc2.ListBookmarks("")
	if len(after) != 0 {
		t.Fatalf("expected 0 bookmarks after delete, got %d", len(after))
	}

	// Whole-session bookmark (stepIndex = -1)
	sessBm, err := svc2.SaveBookmark(SaveBookmarkRequest{
		SessionID:    "aaaaaaaa-1111-2222-3333-444444444444",
		SessionTitle: "Auth Refactor Plan",
		Workspace:    "regravity",
		StepIndex:    -1,
		Role:         "session",
		Excerpt:      "Please refactor the OAuth token refresh flow",
		Note:         "Master auth design",
	})
	if err != nil || sessBm.Role != "session" {
		t.Fatalf("session bookmark failed: %+v err=%v", sessBm, err)
	}
	detailSess, err := svc2.GetDetail("aaaaaaaa-1111-2222-3333-444444444444")
	if err != nil || !detailSess.SessionBookmarked || detailSess.SessionNote != "Master auth design" {
		t.Fatalf("expected session bookmark on detail, got %+v err=%v", detailSess, err)
	}
	mdWithSessionNote, err := svc2.RenderMarkdown("aaaaaaaa-1111-2222-3333-444444444444", false, false)
	if err != nil || !strings.Contains(mdWithSessionNote, "**Session note**: Master auth design") {
		t.Fatalf("expected session note in exported Markdown, got err=%v\n%s", err, mdWithSessionNote)
	}
	listSess, err := svc2.List("", "", "recent", false)
	if err != nil || !listSess.Sessions[0].SessionBookmarked {
		t.Fatalf("expected sessionBookmarked=true in summary, got %+v err=%v", listSess, err)
	}
}

func TestRecycleSessionsSafetyAndErrors(t *testing.T) {
	dataDir, bmPath := seedTestSessionsDir(t)
	svc := NewService(dataDir, bmPath)

	var recycled [][]string
	svc.recycleFn = func(paths []string) error {
		for _, p := range paths {
			if strings.Contains(p, "bbbbbbbb") {
				return errors.New("file in use")
			}
		}
		recycled = append(recycled, append([]string(nil), paths...))
		for _, p := range paths {
			_ = os.RemoveAll(p)
		}
		return nil
	}

	res, err := svc.RecycleSessions([]string{
		"../bad-id",
		"aaaaaaaa-1111-2222-3333-444444444444",
		"bbbbbbbb-1111-2222-3333-444444444444",
	})
	if err != nil {
		t.Fatalf("RecycleSessions: %v", err)
	}
	if len(res.RecycledIDs) != 1 || res.RecycledIDs[0] != "aaaaaaaa-1111-2222-3333-444444444444" {
		t.Fatalf("unexpected recycled IDs: %+v", res.RecycledIDs)
	}
	if res.FreedBytes < 4096 {
		t.Fatalf("expected FreedBytes >= 4096, got %d", res.FreedBytes)
	}
	if len(res.Failed) != 2 {
		t.Fatalf("expected 2 failures (bad id + locked file), got %+v", res.Failed)
	}
	if len(recycled) != 1 || len(recycled[0]) < 2 {
		t.Fatalf("expected both brain dir and db passed to recycleFn, got %v", recycled)
	}

	remaining, err := svc.List("", "", "recent", true)
	if err != nil {
		t.Fatalf("List after recycle: %v", err)
	}
	if remaining.TotalCount != 1 || remaining.Sessions[0].ID != "bbbbbbbb-1111-2222-3333-444444444444" {
		t.Fatalf("expected only session B remaining, got %+v", remaining)
	}
}

func TestParseAnnotationArchived(t *testing.T) {
	cases := []struct {
		name string
		raw  string
		want bool
	}{
		{"empty", "", false},
		{"compact true", `title: "Hello"  archived:true  last_user_view_time:{seconds:1}`, true},
		{"spaced true", "title: \"Hello\"\narchived: true\n", true},
		{"false after title with archived:true", `title: "Fix \"archived:true\" bug"  archived:false`, false},
		{"title only containing archived:true", `title: "archived:true"`, false},
		{"comment ignored", "# archived: true\ntitle: \"x\"\n", false},
		{"nested block ignored", `nested: { archived: true } title: "x"`, false},
		{"last value wins", "archived: true\narchived: false\n", false},
	}
	for _, tc := range cases {
		if got := parseAnnotationArchived(tc.raw); got != tc.want {
			t.Errorf("%s: parseAnnotationArchived() = %v, want %v", tc.name, got, tc.want)
		}
	}
}

func TestSubagentMetadata(t *testing.T) {
	dataDir := t.TempDir()
	dbPath := filepath.Join(dataDir, "conversation_summaries.db")
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`CREATE TABLE conversation_summaries (
		conversation_id TEXT PRIMARY KEY,
		title TEXT NOT NULL DEFAULT '',
		last_modified_time TEXT NOT NULL DEFAULT '',
		workspace_uris TEXT NOT NULL DEFAULT '',
		parent_conversation_id TEXT NOT NULL DEFAULT '',
		nesting_depth INTEGER NOT NULL DEFAULT 0,
		agent_name TEXT NOT NULL DEFAULT ''
	)`)
	if err != nil {
		db.Close()
		t.Fatal(err)
	}
	parentID := "aaaaaaaa-1111-2222-3333-444444444444"
	subID := "ff07bb9e-fc60-47aa-957d-c4791db32500"
	_, err = db.Exec(`INSERT INTO conversation_summaries VALUES
		(?, 'Main Task', '2026-12-05T01:00:00Z', '["file:///D:/regravity"]', '', 0, ''),
		(?, '', '2026-12-05T01:05:00Z', '["file:///D:/regravity"]', ?, 1, 'research')`,
		parentID, subID, parentID)
	db.Close()
	if err != nil {
		t.Fatal(err)
	}

	convDir := filepath.Join(dataDir, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(convDir, parentID+".db"), make([]byte, 1024), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(convDir, subID+".db"), make([]byte, 2048), 0o600); err != nil {
		t.Fatal(err)
	}

	annotationDir := filepath.Join(dataDir, "annotations")
	if err := os.MkdirAll(annotationDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(annotationDir, subID+".pbtxt"), []byte("archived: true"), 0o600); err != nil {
		t.Fatal(err)
	}

	svc := NewService(dataDir, filepath.Join(t.TempDir(), "bookmarks.json"))
	res, err := svc.List("", "", "recent", true)
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if res.TotalCount != 2 || res.SubagentCount != 1 || res.ArchivedCount != 1 || res.SubagentArchivedCount != 1 || res.SubagentSizeBytes < 2048 {
		t.Fatalf("unexpected subagent totals: %+v", res)
	}
	byID := make(map[string]SessionSummary, len(res.Sessions))
	for _, s := range res.Sessions {
		byID[s.ID] = s
	}
	if byID[parentID].IsSubagent {
		t.Fatalf("expected parent session not to be marked as subagent")
	}
	if !byID[subID].IsSubagent || byID[subID].AgentName != "research" {
		t.Fatalf("expected subagent metadata on %s, got %+v", subID, byID[subID])
	}

	detail, err := svc.GetDetail(subID)
	if err != nil {
		t.Fatalf("GetDetail: %v", err)
	}
	if !detail.IsSubagent || detail.AgentName != "research" {
		t.Fatalf("expected detail subagent metadata, got %+v", detail)
	}
}

func TestRenderHandoffSummary(t *testing.T) {
	dataDir := t.TempDir()
	bmPath := filepath.Join(t.TempDir(), "bookmarks.json")
	sid := "cccccccc-1111-2222-3333-444444444444"
	logsDir := filepath.Join(dataDir, "brain", sid, ".system_generated", "logs")
	if err := os.MkdirAll(logsDir, 0o755); err != nil {
		t.Fatal(err)
	}
	lines := strings.Join([]string{
		`{"step_index":0,"type":"USER_INPUT","created_at":"2026-12-13T01:00:00Z","content":"<USER_REQUEST>发布 A，使用 Bearer secret_token_1234567890</USER_REQUEST>"}`,
		`{"step_index":1,"type":"USER_INPUT","created_at":"2026-12-13T01:01:00Z","content":"<USER_REQUEST>改做 B，不要发布 A</USER_REQUEST>"}`,
		`{"step_index":2,"type":"PLANNER_RESPONSE","created_at":"2026-12-13T01:02:00Z","content":"Switched to B and updated parser.","tool_calls":[{"name":"update_steps","args":{"steps":"[{\"status\":\"done\",\"title\":\"Inspect parser\"},{\"status\":\"in_progress\",\"title\":\"Verify B output\"}]"}},{"name":"edit_file","args":{"Path":"\"D:/repo/parser.go\""}},{"name":"write_file","args":{"Path":"\"C:\\\\Users\\\\wade\\\\.gemini\\\\antigravity\\\\brain\\\\cccccccc\\\\scratch\\\\tmp.txt\""}}]}`,
		`{"step_index":3,"type":"GENERIC","status":"ERROR","error":"Encountered error in step execution: test B mismatch"}`,
		`{"step_index":4,"type":"USER_INPUT","created_at":"2026-12-13T01:03:00Z","content":"<USER_REQUEST>继续</USER_REQUEST>"}`,
	}, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(logsDir, "transcript.jsonl"), []byte(lines), 0o600); err != nil {
		t.Fatal(err)
	}

	svc := NewService(dataDir, bmPath)
	if _, err := svc.SaveBookmark(SaveBookmarkRequest{
		SessionID: sid,
		StepIndex: 1,
		Role:      "user",
		Excerpt:   "改做 B，不要发布 A",
		Note:      "Hard constraint",
	}); err != nil {
		t.Fatalf("SaveBookmark: %v", err)
	}

	handoff, err := svc.RenderHandoff(sid)
	if err != nil {
		t.Fatalf("RenderHandoff: %v", err)
	}
	for _, want := range []string{
		"# Session Handoff:",
		"later explicit instructions supersede earlier ones",
		"- (#1, Initial) 发布 A，使用 Bearer [REDACTED]",
		"- (#2) 改做 B，不要发布 A",
		"- (#3) 继续",
		"## Bookmarked Notes",
		"Hard constraint",
		"## Active Plan & Steps",
		"- [in_progress] Verify B output",
		"## Recently Modified Files",
		"- D:/repo/parser.go",
		"## Recent Errors",
		"test B mismatch",
		"## Latest Assistant Response (Excerpt)",
		"Switched to B and updated parser.",
	} {
		if !strings.Contains(handoff, want) {
			t.Fatalf("RenderHandoff missing %q:\n%s", want, handoff)
		}
	}
	if strings.Contains(handoff, "secret_token_1234567890") {
		t.Fatalf("secret leaked in handoff:\n%s", handoff)
	}
	if strings.Contains(handoff, "scratch\\tmp.txt") {
		t.Fatalf("ephemeral scratch file leaked in handoff:\n%s", handoff)
	}
}

func TestBookmarksLiveReloadPinsAndHandoff(t *testing.T) {
	dataDir, bmPath := seedTestSessionsDir(t)
	sid := "aaaaaaaa-1111-2222-3333-444444444444"
	svc := NewService(dataDir, bmPath)

	// Warm initial bookmark cache (empty).
	initial, err := svc.ListBookmarks("")
	if err != nil || len(initial) != 0 {
		t.Fatalf("expected 0 initial bookmarks, got %d err=%v", len(initial), err)
	}

	// Simulate Antigravity in-chat pin IPC writing externally to the shared bookmarks file.
	extJSON := `{
  "version": 1,
  "bookmarks": [
    {
      "id": "ext-note-1",
      "sessionId": "` + sid + `",
      "sessionTitle": "Auth Refactor Plan",
      "workspace": "regravity",
      "stepIndex": -1,
      "role": "note",
      "pinnedToMemory": true,
      "excerpt": "Preserve single-flight mutex semantics",
      "note": "Sticky lock rule",
      "createdAtMs": 1700000001000,
      "updatedAtMs": 1700000001000
    },
    {
      "id": "ext-sel-1",
      "sessionId": "` + sid + `",
      "sessionTitle": "Auth Refactor Plan",
      "workspace": "regravity",
      "stepIndex": 1,
      "isSelection": true,
      "anchorHash": "abcd1234",
      "role": "assistant",
      "pinnedToMemory": true,
      "excerpt": "single-flight mutex",
      "note": "",
      "createdAtMs": 1700000002000,
      "updatedAtMs": 1700000002000
    }
  ]
}
`
	if err := os.WriteFile(bmPath, []byte(extJSON), 0o600); err != nil {
		t.Fatal(err)
	}

	// Same service instance must auto-reload without needing a new instance.
	reloaded, err := svc.ListBookmarks("")
	if err != nil || len(reloaded) != 2 {
		t.Fatalf("expected live reload of 2 external bookmarks, got %d err=%v", len(reloaded), err)
	}

	// Adding a second sticky rule and a second selection excerpt on the same step must coexist.
	if _, err := svc.SaveBookmark(SaveBookmarkRequest{
		SessionID:      sid,
		StepIndex:      -1,
		Role:           "note",
		PinnedToMemory: new(true),
		Excerpt:        "Keep LF line endings",
		Note:           "Formatting rule",
	}); err != nil {
		t.Fatalf("save second sticky rule: %v", err)
	}
	if _, err := svc.SaveBookmark(SaveBookmarkRequest{
		SessionID:      sid,
		StepIndex:      1,
		Role:           "assistant",
		IsSelection:    true,
		AnchorHash:     "ef567890",
		PinnedToMemory: new(false),
		Excerpt:        "token refresh flow",
	}); err != nil {
		t.Fatalf("save second selection excerpt: %v", err)
	}

	all, err := svc.ListBookmarks("")
	if err != nil || len(all) != 4 {
		t.Fatalf("expected 4 coexisting pins, got %d err=%v", len(all), err)
	}

	detail, err := svc.GetDetail(sid)
	if err != nil {
		t.Fatalf("GetDetail: %v", err)
	}
	if detail.SessionBookmarked {
		t.Fatalf("sticky role=note pins must not mark whole session as starred")
	}
	if len(detail.PinnedItems) != 4 {
		t.Fatalf("expected 4 detail.PinnedItems, got %d", len(detail.PinnedItems))
	}

	handoff, err := svc.RenderHandoff(sid)
	if err != nil {
		t.Fatalf("RenderHandoff: %v", err)
	}
	pinnedPos := strings.Index(handoff, "## Pinned Constraints & Decisions")
	reqPos := strings.Index(handoff, "## User Requests")
	if pinnedPos < 0 || reqPos < 0 || pinnedPos > reqPos {
		t.Fatalf("expected Pinned Constraints section before User Requests:\n%s", handoff)
	}
	if !strings.Contains(handoff, "Preserve single-flight mutex semantics") || !strings.Contains(handoff, "Keep LF line endings") {
		t.Fatalf("handoff missing pinned rules:\n%s", handoff)
	}
}

func TestBookmarkSaveRefusesToOverwriteCorruptStore(t *testing.T) {
	bmPath := filepath.Join(t.TempDir(), "session-bookmarks.json")
	corrupt := "{not valid json"
	if err := os.WriteFile(bmPath, []byte(corrupt), 0o600); err != nil {
		t.Fatal(err)
	}
	svc := NewService(t.TempDir(), bmPath)
	if _, err := svc.SaveBookmark(SaveBookmarkRequest{
		SessionID: "aaaaaaaa-1111-2222-3333-444444444444",
		Role:      "note",
		StepIndex: -1,
		Excerpt:   "Should fail instead of wiping",
	}); err == nil {
		t.Fatal("expected SaveBookmark to fail when existing bookmark store is corrupt")
	}
	got, _ := os.ReadFile(bmPath)
	if string(got) != corrupt {
		t.Fatalf("corrupt bookmark file was overwritten: %q", got)
	}
	if err := svc.DeleteBookmark("nonexistent"); err == nil {
		t.Fatal("expected DeleteBookmark to fail when existing bookmark store is corrupt")
	}
}

func TestBookmarksFileLockSerializationAndStaleRecovery(t *testing.T) {
	dataDir, bmPath := seedTestSessionsDir(t)
	svcA := NewService(dataDir, bmPath)
	svcB := NewService(dataDir, bmPath)

	locked := make(chan struct{})
	release := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(1)
	go func() {
		defer wg.Done()
		if err := withFileLock(bmPath, "bookmarks", fileLockWait, fileLockStaleTTL, func() error {
			close(locked)
			<-release
			svcA.mu.Lock()
			defer svcA.mu.Unlock()
			svcA.bookmarksLoaded = false
			cur, err := svcA.loadBookmarksStrictLocked()
			if err != nil {
				return err
			}
			cur = append(cur, Bookmark{
				ID:          "writer-a",
				SessionID:   "aaaaaaaa-1111-2222-3333-444444444444",
				StepIndex:   -1,
				Role:        "note",
				Excerpt:     "From A",
				CreatedAtMs: 1000,
				UpdatedAtMs: 1000,
			})
			return svcA.saveBookmarksLocked(cur)
		}); err != nil {
			t.Errorf("writer A lock error: %v", err)
		}
	}()

	<-locked
	bDone := make(chan error, 1)
	go func() {
		_, err := svcB.SaveBookmark(SaveBookmarkRequest{
			SessionID: "aaaaaaaa-1111-2222-3333-444444444444",
			StepIndex: -1,
			Role:      "note",
			Excerpt:   "From B",
		})
		bDone <- err
	}()

	select {
	case err := <-bDone:
		t.Fatalf("writer B completed before writer A released lock (err=%v)", err)
	case <-time.After(80 * time.Millisecond):
	}

	close(release)
	if err := <-bDone; err != nil {
		t.Fatalf("writer B SaveBookmark failed: %v", err)
	}
	wg.Wait()

	all, err := svcA.ListBookmarks("")
	if err != nil {
		t.Fatalf("ListBookmarks: %v", err)
	}
	if len(all) != 2 {
		t.Fatalf("expected both bookmarks to survive serialized writes, got %d (%+v)", len(all), all)
	}

	// Stale lock recovery: abandoned lock older than staleTTL must be reclaimed.
	lockPath := bmPath + ".lock"
	if err := os.WriteFile(lockPath, []byte("stale-token"), 0o600); err != nil {
		t.Fatalf("write stale lock: %v", err)
	}
	staleAt := time.Now().Add(-30 * time.Second)
	if err := os.Chtimes(lockPath, staleAt, staleAt); err != nil {
		t.Fatalf("chtimes stale lock: %v", err)
	}
	if _, err := svcB.SaveBookmark(SaveBookmarkRequest{
		SessionID: "aaaaaaaa-1111-2222-3333-444444444444",
		StepIndex: -1,
		Role:      "note",
		Excerpt:   "After stale",
	}); err != nil {
		t.Fatalf("expected stale lock recovery, got %v", err)
	}

	// Fresh lock held past waitTimeout must fail without deleting holder's lock.
	if err := os.WriteFile(lockPath, []byte("active-holder"), 0o600); err != nil {
		t.Fatalf("write active lock: %v", err)
	}
	defer os.Remove(lockPath)
	if err := withFileLock(bmPath, "bookmarks", 60*time.Millisecond, 10*time.Second, func() error {
		return nil
	}); err == nil {
		t.Fatalf("expected lock busy error when active lock held past waitTimeout")
	}
	raw, err := os.ReadFile(lockPath)
	if err != nil || string(raw) != "active-holder" {
		t.Fatalf("active lock was unexpectedly modified or removed: raw=%q err=%v", string(raw), err)
	}
}

func TestShortHandoffKeepsCorrectionAcrossManyTurns(t *testing.T) {
	prompts := []string{"Publish A", "Switch to B. Do not publish A."}
	for range 10 {
		prompts = append(prompts, "Check the figures")
	}
	got := strings.Join(selectHandoffPromptLines(prompts), "\n")
	if !strings.Contains(got, "(#2) Switch to B. Do not publish A.") || strings.Contains(got, " omitted …") || strings.Contains(got, "Verify any missing instructions") {
		t.Fatal(got)
	}
}
