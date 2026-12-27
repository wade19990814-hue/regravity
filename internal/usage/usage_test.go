package usage

import (
	"database/sql"
	"encoding/binary"
	"os"
	"path/filepath"
	"testing"
	"time"

	_ "modernc.org/sqlite"
)

func encodeVarintField(fieldNum uint32, val uint64) []byte {
	var buf []byte
	buf = binary.AppendUvarint(buf, uint64(fieldNum)<<3)
	buf = binary.AppendUvarint(buf, val)
	return buf
}

func encodeBytesField(fieldNum uint32, data []byte) []byte {
	var buf []byte
	buf = binary.AppendUvarint(buf, uint64(fieldNum)<<3|2)
	buf = binary.AppendUvarint(buf, uint64(len(data)))
	buf = append(buf, data...)
	return buf
}

func makeTimestampProto(t time.Time) []byte {
	var buf []byte
	buf = append(buf, encodeVarintField(1, uint64(t.Unix()))...)
	buf = append(buf, encodeVarintField(2, uint64(t.Nanosecond()))...)
	return buf
}

func makeUsageProto(modelEnum, input, combined, cacheWrite, cacheRead, thinking, responseOut uint64, hasResponseOut bool) []byte {
	var buf []byte
	if modelEnum > 0 {
		buf = append(buf, encodeVarintField(1, modelEnum)...)
	}
	buf = append(buf, encodeVarintField(2, input)...)
	buf = append(buf, encodeVarintField(3, combined)...)
	buf = append(buf, encodeVarintField(4, cacheWrite)...)
	buf = append(buf, encodeVarintField(5, cacheRead)...)
	buf = append(buf, encodeVarintField(9, thinking)...)
	if hasResponseOut {
		buf = append(buf, encodeVarintField(10, responseOut)...)
	}
	return buf
}

func TestParseUsageNoDoubleCount(t *testing.T) {
	// Combined output (f3=500) includes thinking (f9=300), so output must be 200.
	raw := makeUsageProto(1437, 1000, 500, 100, 4000, 300, 0, false)
	u := parseUsageProto(raw)
	if u == nil {
		t.Fatal("expected parsed usage")
	}
	if u.Input != 1000 || u.Thinking != 300 || u.Output != 200 || u.CacheRead != 4000 || u.CacheWrite != 100 {
		t.Fatalf("unexpected breakdown: %+v", u)
	}
	if u.Total != 5600 {
		t.Fatalf("expected total 5600, got %d", u.Total)
	}

	// Explicit response_output_tokens (f10=180) takes precedence.
	rawExplicit := makeUsageProto(1437, 1000, 500, 0, 2000, 300, 180, true)
	u2 := parseUsageProto(rawExplicit)
	if u2.Output != 180 || u2.Total != 3480 {
		t.Fatalf("unexpected explicit output breakdown: %+v", u2)
	}
}

func TestScannerReadsSQLiteAndCachesIncrementally(t *testing.T) {
	root := t.TempDir()
	convDir := filepath.Join(root, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 3, 10, 0, 0, 0, time.Local)

	// Create conversation_summaries.db
	sumDB, err := sql.Open("sqlite", filepath.Join(root, "conversation_summaries.db"))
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
	_, err = sumDB.Exec(`INSERT INTO conversation_summaries VALUES (?, ?, ?, ?)`,
		"conv-1", "Refactor UI", now.Format(time.RFC3339), `["file:///D:/My_projects/regravity"]`)
	if err != nil {
		t.Fatal(err)
	}
	_ = sumDB.Close()

	// Create conversations/conv-1.db with 2 turns (one today, one 10 days ago)
	dbPath := filepath.Join(convDir, "conv-1.db")
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);
		CREATE TABLE gen_metadata (id INTEGER PRIMARY KEY, data BLOB);`)
	if err != nil {
		t.Fatal(err)
	}

	turn1Usage := makeUsageProto(1437, 1000, 500, 100, 4000, 300, 0, false)
	step1Meta := append(encodeBytesField(1, makeTimestampProto(now)), encodeBytesField(9, turn1Usage)...)
	_, err = db.Exec(`INSERT INTO steps VALUES (1, 15, ?)`, step1Meta)
	if err != nil {
		t.Fatal(err)
	}
	// Matching gen_metadata must not double-count turn 1.
	inner := append(encodeVarintField(3, 1437), encodeBytesField(4, turn1Usage)...)
	gm1 := append(encodeBytesField(1, inner), encodeVarintField(2, 1)...)
	_, err = db.Exec(`INSERT INTO gen_metadata VALUES (1, ?)`, gm1)
	if err != nil {
		t.Fatal(err)
	}

	older := now.AddDate(0, 0, -10)
	turn2Usage := makeUsageProto(1026, 2000, 800, 0, 1000, 200, 600, true)
	step2Meta := append(encodeBytesField(1, makeTimestampProto(older)), encodeBytesField(9, turn2Usage)...)
	_, err = db.Exec(`INSERT INTO steps VALUES (2, 15, ?)`, step2Meta)
	if err != nil {
		t.Fatal(err)
	}
	_ = db.Close()

	cachePath := filepath.Join(t.TempDir(), "usage-cache.json")
	svc := NewService(root, cachePath)
	svc.now = func() time.Time { return now }

	// First query: 30d includes both turns.
	dash30, err := svc.Query("30d", false)
	if err != nil {
		t.Fatal(err)
	}
	if dash30.Meta.ScannedCount != 1 || dash30.Summary.Turns != 2 || dash30.Summary.Conversations != 1 {
		t.Fatalf("unexpected 30d summary: %+v meta=%+v", dash30.Summary, dash30.Meta)
	}
	if dash30.Summary.Input != 3000 || dash30.Summary.Thinking != 500 || dash30.Summary.Output != 800 || dash30.Summary.Cache != 5100 || dash30.Summary.Total != 9400 {
		t.Fatalf("unexpected 30d totals: %+v", dash30.Summary)
	}
	if len(dash30.Models) != 2 || len(dash30.Trend) != 30 || len(dash30.Activity) < 350 {
		t.Fatalf("unexpected models=%d trend=%d activity=%d", len(dash30.Models), len(dash30.Trend), len(dash30.Activity))
	}
	if dash30.Conversations[0].Title != "Refactor UI" || dash30.Conversations[0].Workspace != "regravity" {
		t.Fatalf("unexpected conversation meta: %+v", dash30.Conversations[0])
	}
	if len(dash30.Workspaces) != 1 || dash30.Workspaces[0].Workspace != "regravity" || dash30.Workspaces[0].Total != 9400 {
		t.Fatalf("unexpected workspaces breakdown: %+v", dash30.Workspaces)
	}
	if dash30.Summary.EstimatedCostUSD <= 0 {
		t.Fatalf("expected positive EstimatedCostUSD, got %v", dash30.Summary.EstimatedCostUSD)
	}

	// Second query with a new service instance must hit disk cache (0 rescanned).
	svc2 := NewService(root, cachePath)
	svc2.now = func() time.Time { return now }
	dashToday, err := svc2.Query("today", false)
	if err != nil {
		t.Fatal(err)
	}
	if dashToday.Meta.ScannedCount != 0 || dashToday.Meta.CachedCount != 1 {
		t.Fatalf("expected disk cache hit, got %+v", dashToday.Meta)
	}
	if dashToday.Summary.Turns != 1 || dashToday.Summary.Total != 5600 {
		t.Fatalf("unexpected today summary: %+v", dashToday.Summary)
	}
}

func TestScannerPopulatesSubagentMetadata(t *testing.T) {
	root := t.TempDir()
	convDir := filepath.Join(root, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 5, 10, 0, 0, 0, time.Local)

	sumDB, err := sql.Open("sqlite", filepath.Join(root, "conversation_summaries.db"))
	if err != nil {
		t.Fatal(err)
	}
	_, err = sumDB.Exec(`CREATE TABLE conversation_summaries (
		conversation_id TEXT PRIMARY KEY,
		title TEXT,
		last_modified_time TEXT,
		workspace_uris TEXT,
		parent_conversation_id TEXT,
		nesting_depth INTEGER,
		agent_name TEXT
	)`)
	if err != nil {
		t.Fatal(err)
	}
	_, err = sumDB.Exec(`INSERT INTO conversation_summaries VALUES
		('main-1', 'Main Session', ?, '["file:///D:/My_projects/regravity"]', '', 0, ''),
		('sub-1', '', ?, '["file:///D:/My_projects/regravity"]', 'main-1', 1, 'research')`,
		now.Format(time.RFC3339), now.Add(-time.Minute).Format(time.RFC3339))
	if err != nil {
		t.Fatal(err)
	}
	_ = sumDB.Close()

	for _, id := range []string{"main-1", "sub-1"} {
		db, err := sql.Open("sqlite", filepath.Join(convDir, id+".db"))
		if err != nil {
			t.Fatal(err)
		}
		_, err = db.Exec(`CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);
			CREATE TABLE gen_metadata (id INTEGER PRIMARY KEY, data BLOB);`)
		if err != nil {
			t.Fatal(err)
		}
		usageBlob := makeUsageProto(1437, 1000, 400, 0, 500, 100, 0, false)
		metaBlob := append(encodeBytesField(1, makeTimestampProto(now)), encodeBytesField(9, usageBlob)...)
		if _, err := db.Exec(`INSERT INTO steps VALUES (1, 15, ?)`, metaBlob); err != nil {
			t.Fatal(err)
		}
		_ = db.Close()
	}

	svc := NewService(root, filepath.Join(t.TempDir(), "usage-cache.json"))
	svc.now = func() time.Time { return now }
	dash, err := svc.Query("30d", false)
	if err != nil {
		t.Fatal(err)
	}
	byID := make(map[string]ConversationUsage, len(dash.Conversations))
	for _, c := range dash.Conversations {
		byID[c.ID] = c
	}
	if byID["main-1"].IsSubagent || byID["main-1"].AgentName != "" {
		t.Fatalf("main conversation unexpectedly marked subagent: %+v", byID["main-1"])
	}
	if !byID["sub-1"].IsSubagent || byID["sub-1"].AgentName != "research" {
		t.Fatalf("subagent metadata missing: %+v", byID["sub-1"])
	}
}

func TestGetConversationTurns(t *testing.T) {
	root := t.TempDir()
	convDir := filepath.Join(root, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 15, 10, 0, 0, 0, time.Local)
	db, err := sql.Open("sqlite", filepath.Join(convDir, "turn-test-1.db"))
	if err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);
		CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB);`)
	if err != nil {
		t.Fatal(err)
	}

	// Turn 1: cold input (0% cache hit), Gemini.
	u1 := makeUsageProto(1437, 2000, 300, 0, 0, 0, 0, false)
	// Turn 2: warm cache (80% cache hit), Gemini.
	u2 := makeUsageProto(1437, 400, 200, 0, 1600, 0, 0, false)
	// Turn 3: model switched to Claude with low cache (10%).
	u3 := makeUsageProto(1438, 1800, 250, 0, 200, 0, 0, false)
	for i, u := range [][]byte{u1, u2, u3} {
		meta := append(encodeBytesField(1, makeTimestampProto(now.Add(time.Duration(i)*time.Minute))), encodeBytesField(9, u)...)
		if _, err := db.Exec(`INSERT INTO steps VALUES (?, 15, ?)`, i+1, meta); err != nil {
			t.Fatal(err)
		}
	}
	// Only the last step also has generation metadata. Merge before limiting.
	gm := append(encodeBytesField(1, encodeBytesField(4, u3)), encodeVarintField(2, 3)...)
	if _, err := db.Exec("INSERT INTO gen_metadata VALUES (1, ?)", gm); err != nil {
		t.Fatal(err)
	}
	_ = db.Close()

	svc := NewService(root, filepath.Join(t.TempDir(), "usage-cache.json"))
	recent, err := svc.GetConversationTurns("turn-test-1", 2)
	if err != nil || len(recent) != 2 || recent[0].Index != 2 || recent[0].Input != 400 || recent[1].Index != 3 || recent[1].Input != 1800 {
		t.Fatalf("wrong recent turns: %+v, %v", recent, err)
	}
	turns, err := svc.GetConversationTurns("turn-test-1", 10)
	if err != nil {
		t.Fatalf("GetConversationTurns: %v", err)
	}
	if len(turns) != 3 {
		t.Fatalf("expected 3 turns, got %d: %+v", len(turns), turns)
	}
	if turns[0].CacheRate != 0 || turns[1].CacheRate < 0.79 || turns[1].CacheRate > 0.81 || turns[2].CacheRate < 0.09 || turns[2].CacheRate > 0.11 {
		t.Fatalf("unexpected cache rates: %+v", turns)
	}
	if _, err := svc.GetConversationTurns("../escape", 10); err == nil {
		t.Fatal("expected invalid id error for path traversal")
	}
}

func TestAnalyzeCacheAlertsDateScoped(t *testing.T) {
	root := t.TempDir()
	convDir := filepath.Join(root, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 15, 10, 0, 0, 0, time.Local)
	db, err := sql.Open("sqlite", filepath.Join(convDir, "alert-conv.db"))
	if err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);
		CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB);`)
	if err != nil {
		t.Fatal(err)
	}
	turns := []struct {
		model uint64
		in    uint64
		cr    uint64
	}{
		{1437, 20000, 5000}, // 20%
		{1437, 5000, 20000}, // 80%
		{1026, 22000, 2000}, // switch #1 (Claude Opus 4.6) + drop to 8%
		{1437, 20000, 3000}, // switch #2 + low cache
	}
	for i, tr := range turns {
		u := makeUsageProto(tr.model, tr.in, 300, 0, tr.cr, 0, 0, false)
		meta := append(encodeBytesField(1, makeTimestampProto(now.Add(time.Duration(i)*time.Minute))), encodeBytesField(9, u)...)
		if _, err := db.Exec(`INSERT INTO steps VALUES (?, 15, ?)`, i+1, meta); err != nil {
			t.Fatal(err)
		}
	}
	_ = db.Close()

	svc := NewService(root, filepath.Join(t.TempDir(), "usage-cache.json"))
	svc.now = func() time.Time { return now }
	dash, err := svc.Query("7d", false)
	if err != nil {
		t.Fatal(err)
	}
	if len(dash.CacheAlerts) != 1 {
		t.Fatalf("expected 1 cache alert, got %+v", dash.CacheAlerts)
	}
	alert := dash.CacheAlerts[0]
	if alert.Drops < 1 || alert.Switches < 2 {
		t.Fatalf("expected drops>=1 and switches>=2, got %+v", alert)
	}
}

func makeUsageProtoWithMsgID(modelEnum, input, combined, cacheWrite, cacheRead, thinking uint64, msgID string) []byte {
	buf := makeUsageProto(modelEnum, input, combined, cacheWrite, cacheRead, thinking, 0, false)
	if msgID != "" {
		buf = append(buf, encodeBytesField(7, []byte(msgID))...)
	}
	return buf
}

func TestScannerDeduplicatesForkedMessageIDs(t *testing.T) {
	root := t.TempDir()
	convDir := filepath.Join(root, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 17, 12, 0, 0, 0, time.Local)
	tParent := now.Add(-2 * time.Hour)
	tFork := now.Add(-1 * time.Hour)

	writeConv := func(id string, createdAt time.Time, turns []struct {
		ts    time.Time
		msgID string
		in    uint64
	}) {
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
		if _, err := db.Exec(`INSERT INTO steps VALUES (0, 1, ?)`, encodeBytesField(1, makeTimestampProto(createdAt))); err != nil {
			t.Fatal(err)
		}
		for i, tr := range turns {
			u := makeUsageProtoWithMsgID(1437, tr.in, 200, 0, 1000, 0, tr.msgID)
			stepMeta := append(encodeBytesField(1, makeTimestampProto(tr.ts)), encodeBytesField(9, u)...)
			if _, err := db.Exec(`INSERT INTO steps VALUES (?, 15, ?)`, i+1, stepMeta); err != nil {
				t.Fatal(err)
			}
			inner := append(encodeVarintField(3, 1437), encodeBytesField(4, u)...)
			gm := append(encodeBytesField(1, inner), encodeVarintField(2, uint64(i+1))...)
			if _, err := db.Exec(`INSERT INTO gen_metadata VALUES (?, ?)`, i+1, gm); err != nil {
				t.Fatal(err)
			}
		}
	}

	// Parent conversation has shared-1 and shared-2 (each 1000+200+1000 = 2200).
	writeConv("conv-parent", tParent, []struct {
		ts    time.Time
		msgID string
		in    uint64
	}{
		{tParent.Add(time.Minute), "msg-shared-1", 1000},
		{tParent.Add(2 * time.Minute), "msg-shared-2", 1000},
	})
	// Forked conversation inherits shared-1 and shared-2, plus adds 1 new turn (3000+200+1000 = 4200).
	writeConv("conv-fork", tFork, []struct {
		ts    time.Time
		msgID string
		in    uint64
	}{
		{tParent.Add(time.Minute), "msg-shared-1", 1000},
		{tParent.Add(2 * time.Minute), "msg-shared-2", 1000},
		{tFork.Add(time.Minute), "msg-fork-new", 3000},
	})

	cachePath := filepath.Join(t.TempDir(), "usage-cache.json")
	svc := NewService(root, cachePath)
	svc.now = func() time.Time { return now }

	checkDash := func(label string, dash *Dashboard) {
		t.Helper()
		// Total unique turns = 3 (parent: 2, fork: 1); total tokens = 2200 + 2200 + 4200 = 8600.
		if dash.Summary.Turns != 3 || dash.Summary.Total != 8600 {
			t.Fatalf("%s: expected 3 turns / 8600 total after fork dedup, got turns=%d total=%d", label, dash.Summary.Turns, dash.Summary.Total)
		}
		byID := map[string]ConversationUsage{}
		for _, c := range dash.Conversations {
			byID[c.ID] = c
		}
		if byID["conv-parent"].Turns != 2 || byID["conv-parent"].Total != 4400 {
			t.Fatalf("%s: parent should retain shared turns, got %+v", label, byID["conv-parent"])
		}
		if byID["conv-fork"].Turns != 1 || byID["conv-fork"].Total != 4200 {
			t.Fatalf("%s: fork should only count post-fork turns, got %+v", label, byID["conv-fork"])
		}
	}

	dash1, err := svc.Query("7d", false)
	if err != nil {
		t.Fatal(err)
	}
	checkDash("fresh scan", dash1)

	// Reload from disk cache and verify deduplication still holds identically.
	svc2 := NewService(root, cachePath)
	svc2.now = func() time.Time { return now }
	dash2, err := svc2.Query("7d", false)
	if err != nil {
		t.Fatal(err)
	}
	if dash2.Meta.CachedCount != 2 || dash2.Meta.ScannedCount != 0 {
		t.Fatalf("expected 2 cached / 0 scanned on reload, got %+v", dash2.Meta)
	}
	checkDash("cached reload", dash2)
}

func TestScannerDoesNotPoisonCacheOnQueryError(t *testing.T) {
	root := t.TempDir()
	convDir := filepath.Join(root, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 17, 10, 0, 0, 0, time.Local)
	dbPath := filepath.Join(convDir, "conv-locked.db")

	// Start with a valid DB so the cache holds non-zero tokens.
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);
		CREATE TABLE gen_metadata (id INTEGER PRIMARY KEY, data BLOB);`); err != nil {
		t.Fatal(err)
	}
	turnUsage := makeUsageProto(1437, 1000, 500, 0, 2000, 200, 0, false)
	stepMeta := append(encodeBytesField(1, makeTimestampProto(now)), encodeBytesField(9, turnUsage)...)
	if _, err := db.Exec(`INSERT INTO steps VALUES (1, 15, ?)`, stepMeta); err != nil {
		t.Fatal(err)
	}
	_ = db.Close()

	cachePath := filepath.Join(t.TempDir(), "usage-cache.json")
	svc := NewService(root, cachePath)
	svc.now = func() time.Time { return now }

	dash1, err := svc.Query("7d", false)
	if err != nil {
		t.Fatal(err)
	}
	if dash1.Summary.Total != 3500 {
		t.Fatalf("expected initial total 3500, got %d", dash1.Summary.Total)
	}

	// Overwrite with unreadable bytes so db.Query fails (simulating SQLITE_BUSY / corrupt read).
	if err := os.WriteFile(dbPath, []byte("not a valid sqlite file"), 0o600); err != nil {
		t.Fatal(err)
	}
	dash2, err := svc.Query("7d", true)
	if err != nil {
		t.Fatal(err)
	}
	// Previous valid cached entry must be preserved instead of overwritten with 0 tokens.
	if dash2.Summary.Total != 3500 {
		t.Fatalf("expected previous cached total 3500 preserved on query failure, got %d", dash2.Summary.Total)
	}
	if dash2.Meta.ScannedCount != 0 {
		t.Fatalf("expected failed scan not counted as scanned, got %d", dash2.Meta.ScannedCount)
	}
}

func TestScannerOrdersFallbackStepsDeterministically(t *testing.T) {
	root := t.TempDir()
	convDir := filepath.Join(root, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 17, 10, 0, 0, 0, time.Local)
	dbPath := filepath.Join(convDir, "conv-order.db")
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);
		CREATE TABLE gen_metadata (id INTEGER PRIMARY KEY, data BLOB);`); err != nil {
		t.Fatal(err)
	}
	// Two unconsumed step_type=15 rows sharing the same message ID (field 7) with different totals.
	makeStep := func(input uint64) []byte {
		u := append(makeUsageProto(1437, input, 100, 0, 0, 0, 0, false), encodeBytesField(7, []byte("shared-resp-id"))...)
		return append(encodeBytesField(1, makeTimestampProto(now)), encodeBytesField(9, u)...)
	}
	if _, err := db.Exec(`INSERT INTO steps VALUES (1, 15, ?), (2, 15, ?)`, makeStep(111), makeStep(999)); err != nil {
		t.Fatal(err)
	}
	_ = db.Close()

	info, err := os.Stat(dbPath)
	if err != nil {
		t.Fatal(err)
	}
	fp := fileFingerprint{DBSize: info.Size(), DBMtimeMs: info.ModTime().UnixMilli()}
	for range 20 {
		got, ok := scanConversationDB(dbPath, fp, 0)
		if !ok || len(got.ExactTurns) != 1 || got.ExactTurns[0].Input != 111 {
			t.Fatalf("expected deterministic lowest-idx step (input=111), got ok=%v turns=%+v", ok, got.ExactTurns)
		}
	}
}

func TestResponseModelFingerprints(t *testing.T) {
	root := t.TempDir()
	convDir := filepath.Join(root, "conversations")
	if err := os.MkdirAll(convDir, 0o755); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 28, 2, 0, 0, 0, time.Local)
	dbPath := filepath.Join(convDir, "conv-fp.db")
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);
		CREATE TABLE gen_metadata (id INTEGER PRIMARY KEY, data BLOB);`); err != nil {
		t.Fatal(err)
	}

	makeGM := func(stepIdx uint64, enumVal uint64, respModel string, input uint64) []byte {
		u := makeUsageProto(enumVal, input, 200, 0, 1000, 50, 150, true)
		inner := append(encodeVarintField(3, enumVal), encodeBytesField(4, u)...)
		if stepIdx == 2 {
			inner = append(inner, encodeBytesField(22, []byte("vendor/gemini-4-neon-s"))...)
		}
		inner = append(inner, encodeBytesField(19, []byte(respModel))...)
		blob := encodeBytesField(1, inner)
		return append(blob, encodeVarintField(2, stepIdx)...)
	}

	stepMeta := encodeBytesField(1, makeTimestampProto(now))
	if _, err := db.Exec(`INSERT INTO steps VALUES (1, 15, ?), (2, 15, ?), (3, 15, ?)`, stepMeta, stepMeta, stepMeta); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO gen_metadata VALUES (1, ?), (2, ?), (3, ?)`,
		makeGM(1, 1533, "models/gemini-4-neon", 500),
		makeGM(2, 1533, "gemini-4-neon", 600),
		makeGM(3, 1533, "vendor/gemini-4-neon-s", 700),
	); err != nil {
		t.Fatal(err)
	}
	_ = db.Close()

	svc := NewService(root, filepath.Join(root, "cache.json"))
	svc.now = func() time.Time { return now }

	dash, err := svc.Query("7d", false)
	if err != nil {
		t.Fatal(err)
	}
	if len(dash.Models) != 1 || dash.Models[0].Model != "Gemini 4 Neon" {
		t.Fatalf("expected single Gemini 4 Neon model, got %+v", dash.Models)
	}
	rms := dash.Models[0].ResponseModels
	if len(rms) != 2 || rms[0].ID != "vendor/gemini-4-neon-s" || rms[0].Turns != 2 || rms[1].ID != "models/gemini-4-neon" || rms[1].Turns != 1 {
		t.Fatalf("unexpected responseModels: %+v", rms)
	}

	turns, err := svc.GetConversationTurns("conv-fp", 10)
	if err != nil {
		t.Fatal(err)
	}
	if len(turns) != 3 || turns[0].ResponseModel != "models/gemini-4-neon" || turns[1].ResponseModel != "vendor/gemini-4-neon-s" {
		t.Fatalf("unexpected turns responseModel: %+v", turns)
	}
}
