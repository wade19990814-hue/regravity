package sessions

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"

	"regravity/internal/agdata"
	"regravity/internal/recycle"
)

// SessionSummary describes a single local Antigravity conversation for list and search views.
type SessionSummary struct {
	ID                string `json:"id"`
	Title             string `json:"title"`
	Workspace         string `json:"workspace"`
	LastActiveMs      int64  `json:"lastActiveMs"`
	SizeBytes         int64  `json:"sizeBytes"`
	MessageCount      int    `json:"messageCount"`
	HasTranscript     bool   `json:"hasTranscript"`
	Archived          bool   `json:"archived,omitempty"`
	IsSubagent        bool   `json:"isSubagent,omitempty"`
	AgentName         string `json:"agentName,omitempty"`
	BookmarkCount     int    `json:"bookmarkCount"`
	SessionBookmarked bool   `json:"sessionBookmarked,omitempty"`
	Snippet           string `json:"snippet,omitempty"`
	MatchCount        int    `json:"matchCount,omitempty"`
}

// SessionListResult is returned by Service.List.
type SessionListResult struct {
	TotalCount            int              `json:"totalCount"`
	ArchivedCount         int              `json:"archivedCount,omitempty"`
	SubagentCount         int              `json:"subagentCount,omitempty"`
	SubagentArchivedCount int              `json:"subagentArchivedCount,omitempty"`
	SubagentSizeBytes     int64            `json:"subagentSizeBytes,omitempty"`
	TotalSizeBytes        int64            `json:"totalSizeBytes"`
	BookmarkCount         int              `json:"bookmarkCount"`
	Workspaces            []string         `json:"workspaces"`
	WorkspaceCounts       map[string]int   `json:"workspaceCounts,omitempty"`
	Sessions              []SessionSummary `json:"sessions"`
}

// SessionDetail holds full parsed messages for one conversation.
type SessionDetail struct {
	ID                string     `json:"id"`
	Title             string     `json:"title"`
	Workspace         string     `json:"workspace"`
	LastActiveMs      int64      `json:"lastActiveMs"`
	SizeBytes         int64      `json:"sizeBytes"`
	MessageCount      int        `json:"messageCount"`
	Archived          bool       `json:"archived,omitempty"`
	IsSubagent        bool       `json:"isSubagent,omitempty"`
	AgentName         string     `json:"agentName,omitempty"`
	SessionBookmarked bool       `json:"sessionBookmarked,omitempty"`
	SessionBookmarkID string     `json:"sessionBookmarkId,omitempty"`
	SessionNote       string     `json:"sessionNote,omitempty"`
	PinnedItems       []Bookmark `json:"pinnedItems,omitempty"`
	Messages          []Message  `json:"messages"`
}

// RecycleFailure records a session that could not be moved to the Recycle Bin.
type RecycleFailure struct {
	ID    string `json:"id"`
	Error string `json:"error"`
}

// RecycleResult summarizes a batch recycle operation.
type RecycleResult struct {
	RecycledIDs []string         `json:"recycledIds"`
	FreedBytes  int64            `json:"freedBytes"`
	Failed      []RecycleFailure `json:"failed,omitempty"`
}

type cachedTranscript struct {
	Path          string
	Size          int64
	MtimeMs       int64
	MessageCount  int
	FirstUserText string
	LastActiveMs  int64
	SearchText    string
}

type cachedSessionStat struct {
	brainMtimeMs int64
	dbSize       int64
	dbMtimeMs    int64
	walSize      int64
	walMtimeMs   int64
	annSize      int64
	annMtimeMs   int64
	trSize       int64
	trMtimeMs    int64
	archived     bool
	sizeBytes    int64
	latestMs     int64
}

// Service manages read-only indexing, search, Markdown export, bookmarks,
// and safe Recycle Bin cleanup for local Antigravity sessions.
type Service struct {
	dataDir       string
	bookmarksPath string
	notesPath     string
	now           func() time.Time
	recycleFn     func(paths []string) error

	mu               sync.Mutex
	transcriptCache  map[string]cachedTranscript
	statCache        map[string]cachedSessionStat
	metas            map[string]agdata.ConversationSummary
	lastMetaScan     time.Time
	bookmarks        []Bookmark
	bookmarksLoaded  bool
	bookmarksModTime time.Time
	bookmarksSize    int64
	notes            []Note
	notesLoaded      bool
	notesModTime     time.Time
	notesSize        int64
}

// NewDefaultService points at ~/.gemini/antigravity and %LOCALAPPDATA%/Regravity/session-bookmarks.json.
func NewDefaultService() (*Service, error) {
	dataDir, cachePath, err := agdata.DefaultPaths("session-bookmarks.json")
	if err != nil {
		return nil, err
	}
	return NewService(dataDir, cachePath), nil
}

// NewService creates a Service backed by explicit directories (used in tests).
func NewService(dataDir, bookmarksPath string) *Service {
	return &Service{
		dataDir:         dataDir,
		bookmarksPath:   bookmarksPath,
		notesPath:       notesPathForBookmarks(bookmarksPath),
		now:             time.Now,
		recycleFn:       recycle.MoveToRecycleBin,
		transcriptCache: make(map[string]cachedTranscript),
		statCache:       make(map[string]cachedSessionStat),
		metas:           make(map[string]agdata.ConversationSummary),
	}
}

func (s *Service) refreshSummariesLocked(force bool, ttl time.Duration) {
	if force || s.lastMetaScan.IsZero() || (ttl > 0 && time.Since(s.lastMetaScan) > ttl) {
		s.metas = agdata.ReadConversationSummaries(filepath.Join(s.dataDir, "conversation_summaries.db"))
		s.lastMetaScan = time.Now()
	}
}

func resolveSessionTitleAndTime(meta agdata.ConversationSummary, firstUser, id string, trLastMs, fsMtimeMs int64) (string, int64) {
	title := meta.Title
	if title == "" {
		title = fallbackTitle(firstUser, id)
	}
	lastMs := max(meta.LastActiveMs, trLastMs)
	if lastMs == 0 {
		lastMs = fsMtimeMs
	}
	return title, lastMs
}

func dirSize(root string) int64 {
	var total int64
	_ = filepath.WalkDir(root, func(_ string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		if info, statErr := d.Info(); statErr == nil {
			total += info.Size()
		}
		return nil
	})
	return total
}

func (s *Service) artifactCandidates(id string) []string {
	return []string{
		filepath.Join(s.dataDir, "brain", id),
		filepath.Join(s.dataDir, "conversations", id+".db"),
		filepath.Join(s.dataDir, "conversations", id+".db-wal"),
		filepath.Join(s.dataDir, "conversations", id+".db-shm"),
		filepath.Join(s.dataDir, "annotations", id+".pbtxt"),
		filepath.Join(s.dataDir, "presence", id+".lock"),
	}
}

func (s *Service) sessionArtifactPaths(id string) []string {
	var existing []string
	for _, p := range s.artifactCandidates(id) {
		if _, err := os.Lstat(p); err == nil {
			existing = append(existing, p)
		}
	}
	return existing
}

func (s *Service) sessionSizeAndMtime(id string) (sizeBytes int64, latestMs int64) {
	for _, p := range s.artifactCandidates(id) {
		info, err := os.Stat(p)
		if err != nil {
			continue
		}
		if info.IsDir() {
			sizeBytes += dirSize(p)
		} else {
			sizeBytes += info.Size()
		}
		if ms := info.ModTime().UnixMilli(); ms > latestMs {
			latestMs = ms
		}
	}
	return sizeBytes, latestMs
}

func isIdentChar(b byte) bool {
	return (b >= 'a' && b <= 'z') || (b >= 'A' && b <= 'Z') || (b >= '0' && b <= '9') || b == '_'
}

// parseAnnotationArchived reads the top-level protobuf text field `archived: true|false`,
// ignoring quoted string literals, comments, and nested message blocks.
func parseAnnotationArchived(raw string) bool {
	archived := false
	depth := 0
	for i := 0; i < len(raw); {
		c := raw[i]
		switch {
		case c == '"' || c == '\'':
			quote := c
			i++
			for i < len(raw) {
				if raw[i] == '\\' && i+1 < len(raw) {
					i += 2
					continue
				}
				if raw[i] == quote {
					i++
					break
				}
				i++
			}
		case c == '#':
			for i < len(raw) && raw[i] != '\n' {
				i++
			}
		case c == '{' || c == '<':
			depth++
			i++
		case c == '}' || c == '>':
			if depth > 0 {
				depth--
			}
			i++
		case depth == 0 && isIdentChar(c):
			start := i
			for i < len(raw) && isIdentChar(raw[i]) {
				i++
			}
			key := raw[start:i]
			if key != "archived" {
				continue
			}
			j := i
			for j < len(raw) && (raw[j] == ' ' || raw[j] == '\t' || raw[j] == '\r' || raw[j] == '\n') {
				j++
			}
			if j >= len(raw) || raw[j] != ':' {
				continue
			}
			j++
			for j < len(raw) && (raw[j] == ' ' || raw[j] == '\t' || raw[j] == '\r' || raw[j] == '\n') {
				j++
			}
			valStart := j
			for j < len(raw) && isIdentChar(raw[j]) {
				j++
			}
			switch raw[valStart:j] {
			case "true", "1":
				archived = true
			case "false", "0":
				archived = false
			}
			i = j
		default:
			i++
		}
	}
	return archived
}

func (s *Service) isSessionArchived(id string) bool {
	raw, err := os.ReadFile(filepath.Join(s.dataDir, "annotations", id+".pbtxt"))
	if err != nil {
		return false
	}
	return parseAnnotationArchived(string(raw))
}

func (s *Service) discoverSessionIDs() []string {
	seen := make(map[string]struct{})
	if entries, err := os.ReadDir(filepath.Join(s.dataDir, "conversations")); err == nil {
		for _, e := range entries {
			if e.IsDir() || !strings.HasSuffix(e.Name(), ".db") {
				continue
			}
			id := strings.TrimSuffix(e.Name(), ".db")
			if ValidateSessionID(id) == nil {
				seen[id] = struct{}{}
			}
		}
	}
	if entries, err := os.ReadDir(filepath.Join(s.dataDir, "brain")); err == nil {
		for _, e := range entries {
			if !e.IsDir() {
				continue
			}
			id := e.Name()
			if ValidateSessionID(id) == nil {
				seen[id] = struct{}{}
			}
		}
	}
	ids := make([]string, 0, len(seen))
	for id := range seen {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	return ids
}

func (s *Service) readTranscriptSummary(id string, forceRefresh bool) (cachedTranscript, bool) {
	trPath := transcriptPathFor(s.dataDir, id)
	if trPath == "" {
		return cachedTranscript{}, false
	}
	info, err := os.Stat(trPath)
	if err != nil {
		return cachedTranscript{}, false
	}
	if !forceRefresh {
		if prev, ok := s.transcriptCache[id]; ok && prev.Path == trPath && prev.Size == info.Size() && prev.MtimeMs == info.ModTime().UnixMilli() {
			return prev, true
		}
	}
	parsed, err := parseTranscriptFile(trPath)
	if err != nil {
		return cachedTranscript{}, false
	}
	entry := cachedTranscript{
		Path:          trPath,
		Size:          info.Size(),
		MtimeMs:       info.ModTime().UnixMilli(),
		MessageCount:  len(parsed.Messages),
		FirstUserText: parsed.FirstUserText,
		LastActiveMs:  parsed.LastActivityMs,
		SearchText:    parsed.SearchText,
	}
	return entry, true
}

func (s *Service) readSessionStat(id string, forceRefresh bool) cachedSessionStat {
	statInfo := func(p string) (size, mtimeMs int64, exists bool) {
		info, err := os.Stat(p)
		if err != nil {
			return 0, 0, false
		}
		return info.Size(), info.ModTime().UnixMilli(), true
	}
	_, brainMtime, _ := statInfo(filepath.Join(s.dataDir, "brain", id))
	dbSize, dbMtime, _ := statInfo(filepath.Join(s.dataDir, "conversations", id+".db"))
	walSize, walMtime, _ := statInfo(filepath.Join(s.dataDir, "conversations", id+".db-wal"))
	annSize, annMtime, _ := statInfo(filepath.Join(s.dataDir, "annotations", id+".pbtxt"))
	trSize, trMtime, _ := statInfo(transcriptPathFor(s.dataDir, id))

	if !forceRefresh {
		if cached, ok := s.statCache[id]; ok &&
			cached.brainMtimeMs == brainMtime &&
			cached.dbSize == dbSize && cached.dbMtimeMs == dbMtime &&
			cached.walSize == walSize && cached.walMtimeMs == walMtime &&
			cached.annSize == annSize && cached.annMtimeMs == annMtime &&
			cached.trSize == trSize && cached.trMtimeMs == trMtime {
			return cached
		}
	}

	sizeBytes, latestMs := s.sessionSizeAndMtime(id)
	archived := s.isSessionArchived(id)
	return cachedSessionStat{
		brainMtimeMs: brainMtime,
		dbSize:       dbSize,
		dbMtimeMs:    dbMtime,
		walSize:      walSize,
		walMtimeMs:   walMtime,
		annSize:      annSize,
		annMtimeMs:   annMtime,
		trSize:       trSize,
		trMtimeMs:    trMtime,
		archived:     archived,
		sizeBytes:    sizeBytes,
		latestMs:     latestMs,
	}
}

type sessionScan struct {
	stat          cachedSessionStat
	archived      bool
	sizeBytes     int64
	latestMs      int64
	transcript    cachedTranscript
	hasTranscript bool
}

func (s *Service) scanSessionsLocked(ids []string, forceRefresh bool) []sessionScan {
	// Each worker owns one result slot at a time. Keep the old caches read-only
	// until all workers finish, then drop entries for missing sessions/logs.
	scans := make([]sessionScan, len(ids))
	jobs := make(chan int)
	var wg sync.WaitGroup
	for range min(len(ids), runtime.GOMAXPROCS(0), 6) {
		wg.Go(func() {
			for i := range jobs {
				id := ids[i]
				scan := &scans[i]
				st := s.readSessionStat(id, forceRefresh)
				scan.stat = st
				scan.archived = st.archived
				scan.sizeBytes = st.sizeBytes
				scan.latestMs = st.latestMs
				scan.transcript, scan.hasTranscript = s.readTranscriptSummary(id, forceRefresh)
			}
		})
	}
	for i := range ids {
		jobs <- i
	}
	close(jobs)
	wg.Wait()

	s.transcriptCache = make(map[string]cachedTranscript, len(ids))
	s.statCache = make(map[string]cachedSessionStat, len(ids))
	for i, scan := range scans {
		s.statCache[ids[i]] = scan.stat
		if scan.hasTranscript {
			s.transcriptCache[ids[i]] = scan.transcript
		}
	}
	return scans
}

func fallbackTitle(firstUser, id string) string {
	line := strings.TrimSpace(firstUser)
	if idx := strings.IndexByte(line, '\n'); idx >= 0 {
		line = strings.TrimSpace(line[:idx])
	}
	runes := []rune(line)
	if len(runes) > 64 {
		return strings.TrimSpace(string(runes[:63])) + "…"
	}
	if line != "" {
		return line
	}
	if len(id) > 8 {
		return id[:8]
	}
	return id
}

func extractSnippet(haystack, queryLower string) (snippet string, matchCount int) {
	if queryLower == "" || haystack == "" {
		return "", 0
	}
	firstIdx := strings.Index(haystack, queryLower)
	if firstIdx < 0 {
		return "", 0
	}
	matchCount = strings.Count(haystack, queryLower)

	// Convert byte offset to rune window for safe UTF-8 slicing.
	prefixRunes := len([]rune(haystack[:firstIdx]))
	allRunes := []rune(haystack)
	qRunes := len([]rune(queryLower))

	start := prefixRunes - 36
	if start < 0 {
		start = 0
	}
	end := prefixRunes + qRunes + 72
	if end > len(allRunes) {
		end = len(allRunes)
	}
	window := strings.Join(strings.Fields(string(allRunes[start:end])), " ")
	if start > 0 {
		window = "…" + window
	}
	if end < len(allRunes) {
		window = window + "…"
	}
	return window, matchCount
}

// List scans local Antigravity conversations and returns filtered, sorted summaries.
func (s *Service) List(query, workspace, sortBy string, forceRefresh bool) (*SessionListResult, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.refreshSummariesLocked(forceRefresh, 2*time.Second)

	bookmarks := s.loadBookmarksLocked()
	bmCounts := make(map[string]int)
	sessionStarred := make(map[string]bool)
	for _, b := range bookmarks {
		bmCounts[b.SessionID]++
		if b.Role == "session" || (b.Role == "" && b.StepIndex < 0) {
			sessionStarred[b.SessionID] = true
		}
	}

	ids := s.discoverSessionIDs()
	scans := s.scanSessionsLocked(ids, forceRefresh)

	q := strings.ToLower(strings.TrimSpace(query))
	wsFilter := strings.TrimSpace(workspace)
	wsSet := make(map[string]struct{})
	wsCounts := make(map[string]int)

	result := &SessionListResult{
		BookmarkCount:   len(bookmarks),
		WorkspaceCounts: wsCounts,
		Sessions:        make([]SessionSummary, 0, len(ids)),
	}

	for i, id := range ids {
		meta := s.metas[id]
		scan := &scans[i]
		archived, sizeBytes := scan.archived, scan.sizeBytes
		tr := &scan.transcript

		title, lastMs := resolveSessionTitleAndTime(meta, tr.FirstUserText, id, tr.LastActiveMs, scan.latestMs)
		ws := meta.Workspace
		if ws != "" {
			wsSet[ws] = struct{}{}
			if !meta.IsSubagent {
				wsCounts[ws]++
			}
		}

		result.TotalCount++
		if archived {
			result.ArchivedCount++
		}
		if meta.IsSubagent {
			result.SubagentCount++
			if archived {
				result.SubagentArchivedCount++
			}
			result.SubagentSizeBytes += sizeBytes
		}
		result.TotalSizeBytes += sizeBytes

		if wsFilter != "" && ws != wsFilter {
			continue
		}

		var snippet string
		matchCount := 0
		if q != "" {
			titleHit := strings.Contains(strings.ToLower(title), q) || strings.Contains(strings.ToLower(ws), q)
			snip, cnt := extractSnippet(tr.SearchText, q)
			if !titleHit && cnt == 0 {
				continue
			}
			snippet = snip
			matchCount = cnt
			if titleHit && matchCount == 0 {
				matchCount = 1
			}
		}

		result.Sessions = append(result.Sessions, SessionSummary{
			ID:                id,
			Title:             title,
			Workspace:         ws,
			LastActiveMs:      lastMs,
			SizeBytes:         sizeBytes,
			MessageCount:      tr.MessageCount,
			HasTranscript:     scan.hasTranscript,
			Archived:          archived,
			IsSubagent:        meta.IsSubagent,
			AgentName:         meta.AgentName,
			BookmarkCount:     bmCounts[id],
			SessionBookmarked: sessionStarred[id],
			Snippet:           snippet,
			MatchCount:        matchCount,
		})
	}

	result.Workspaces = make([]string, 0, len(wsSet))
	for ws := range wsSet {
		result.Workspaces = append(result.Workspaces, ws)
	}
	sort.Strings(result.Workspaces)

	sort.Slice(result.Sessions, func(i, j int) bool {
		a, b := result.Sessions[i], result.Sessions[j]
		switch sortBy {
		case "workspace":
			wa, wb := strings.ToLower(a.Workspace), strings.ToLower(b.Workspace)
			if (wa == "") != (wb == "") {
				return wa != ""
			}
			if wa != wb {
				return wa < wb
			}
		case "oldest":
			if a.LastActiveMs != b.LastActiveMs {
				return a.LastActiveMs < b.LastActiveMs
			}
			return a.ID < b.ID
		case "size":
			if a.SizeBytes != b.SizeBytes {
				return a.SizeBytes > b.SizeBytes
			}
		case "messages":
			if a.MessageCount != b.MessageCount {
				return a.MessageCount > b.MessageCount
			}
		}
		if a.LastActiveMs != b.LastActiveMs {
			return a.LastActiveMs > b.LastActiveMs
		}
		return a.ID < b.ID
	})

	return result, nil
}

// GetDetail loads the full message stream and bookmark annotations for one session.
func (s *Service) GetDetail(sessionID string) (*SessionDetail, error) {
	sessionID = strings.TrimSpace(sessionID)
	if err := ValidateSessionID(sessionID); err != nil {
		return nil, err
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	s.refreshSummariesLocked(false, 0)
	meta := s.metas[sessionID]
	sizeBytes, fsMtimeMs := s.sessionSizeAndMtime(sessionID)

	trPath := transcriptPathFor(s.dataDir, sessionID)
	var messages []Message
	var firstUser string
	var trLastMs int64
	if trPath != "" {
		parsed, err := parseTranscriptFile(trPath)
		if err != nil {
			return nil, fmt.Errorf("failed to read transcript: %w", err)
		}
		messages = parsed.Messages
		firstUser = parsed.FirstUserText
		trLastMs = parsed.LastActivityMs
	}

	bookmarks := s.loadBookmarksLocked()
	byStep := make(map[int]Bookmark)
	byUserOrdinal := make(map[int]Bookmark)
	var sessionBm *Bookmark
	var pinnedItems []Bookmark
	for _, b := range bookmarks {
		if !strings.EqualFold(b.SessionID, sessionID) {
			continue
		}
		if b.Role == "session" || (b.Role == "" && b.StepIndex < 0) {
			copyBm := b
			sessionBm = &copyBm
			continue
		}
		if b.Role == "note" || b.IsSelection || isBookmarkActiveInject(b) {
			pinnedItems = append(pinnedItems, b)
		}
		if !b.IsSelection && b.Role != "note" {
			if b.StepIndex >= 0 {
				byStep[b.StepIndex] = b
			} else if b.Role == "user" && b.TurnOrdinal > 0 {
				byUserOrdinal[b.TurnOrdinal] = b
			}
		}
	}
	userOrd := 0
	for i := range messages {
		if messages[i].Role == "user" {
			userOrd++
		}
		if bm, ok := byStep[messages[i].StepIndex]; ok {
			messages[i].Bookmarked = true
			messages[i].BookmarkID = bm.ID
			messages[i].Note = bm.Note
			messages[i].PinnedToMemory = bm.PinnedToMemory
		} else if messages[i].Role == "user" {
			if bm, ok := byUserOrdinal[userOrd]; ok {
				messages[i].Bookmarked = true
				messages[i].BookmarkID = bm.ID
				messages[i].Note = bm.Note
				messages[i].PinnedToMemory = bm.PinnedToMemory
			}
		}
	}

	title, lastMs := resolveSessionTitleAndTime(meta, firstUser, sessionID, trLastMs, fsMtimeMs)

	detail := &SessionDetail{
		ID:           sessionID,
		Title:        title,
		Workspace:    meta.Workspace,
		LastActiveMs: lastMs,
		SizeBytes:    sizeBytes,
		MessageCount: len(messages),
		Archived:     s.isSessionArchived(sessionID),
		IsSubagent:   meta.IsSubagent,
		AgentName:    meta.AgentName,
		PinnedItems:  pinnedItems,
		Messages:     messages,
	}
	if sessionBm != nil {
		detail.SessionBookmarked = true
		detail.SessionBookmarkID = sessionBm.ID
		detail.SessionNote = sessionBm.Note
	}
	return detail, nil
}

// RenderMarkdown formats a session into clean, portable Markdown.
func (s *Service) RenderMarkdown(sessionID string, includeTools, includeThinking bool) (string, error) {
	detail, err := s.GetDetail(sessionID)
	if err != nil {
		return "", err
	}
	return RenderMarkdownDetail(detail, includeTools, includeThinking)
}

// RenderMarkdownDetail formats an already-loaded SessionDetail into clean, portable Markdown.
func RenderMarkdownDetail(detail *SessionDetail, includeTools, includeThinking bool) (string, error) {
	if len(detail.Messages) == 0 {
		return "", errors.New("该会话暂无可导出的对话记录。")
	}

	var b strings.Builder
	b.WriteString("# ")
	b.WriteString(detail.Title)
	b.WriteString("\n\n")
	if detail.Workspace != "" {
		b.WriteString("- **Workspace**: ")
		b.WriteString(detail.Workspace)
		b.WriteString("\n")
	}
	if detail.LastActiveMs > 0 {
		b.WriteString("- **Last active**: ")
		b.WriteString(time.UnixMilli(detail.LastActiveMs).Local().Format("2006-01-02 15:04"))
		b.WriteString("\n")
	}
	b.WriteString("- **Session ID**: `")
	b.WriteString(detail.ID)
	b.WriteString("`\n")
	if detail.SessionBookmarked && strings.TrimSpace(detail.SessionNote) != "" {
		b.WriteString("- **Session note**: ")
		b.WriteString(strings.TrimSpace(detail.SessionNote))
		b.WriteString("\n")
	}
	b.WriteString("\n---\n\n")

	for _, msg := range detail.Messages {
		hasThinking := includeThinking && msg.Thinking != ""
		hasTools := includeTools && len(msg.ToolNames) > 0
		if msg.Content == "" && !hasThinking && !hasTools {
			continue
		}
		if msg.Role == "user" {
			b.WriteString("## User")
		} else {
			b.WriteString("## Assistant")
			if msg.Model != "" {
				b.WriteString(" (`")
				b.WriteString(msg.Model)
				b.WriteString("`)")
			}
		}
		if msg.TimestampMs > 0 {
			b.WriteString(" · ")
			b.WriteString(time.UnixMilli(msg.TimestampMs).Local().Format("2006-01-02 15:04:05"))
		}
		b.WriteString("\n\n")
		if hasThinking {
			b.WriteString("<details>\n<summary>Thinking</summary>\n\n")
			b.WriteString(msg.Thinking)
			b.WriteString("\n\n</details>\n\n")
		}
		if msg.Content != "" {
			b.WriteString(msg.Content)
			b.WriteString("\n\n")
		}
		if hasTools {
			b.WriteString("> Tools used: `")
			b.WriteString(strings.Join(msg.ToolNames, "`, `"))
			b.WriteString("`\n\n")
		}
		if msg.Bookmarked && msg.Note != "" {
			b.WriteString("> **Bookmark note**: ")
			b.WriteString(msg.Note)
			b.WriteString("\n\n")
		}
	}

	return strings.TrimRight(b.String(), "\n") + "\n", nil
}

// RecycleSessions moves all local files belonging to the given session IDs to the Recycle Bin.
func (s *Service) RecycleSessions(sessionIDs []string) (*RecycleResult, error) {
	if len(sessionIDs) == 0 {
		return nil, errors.New("请先选择要清理的会话。")
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	res := &RecycleResult{
		RecycledIDs: make([]string, 0, len(sessionIDs)),
	}
	seen := make(map[string]struct{}, len(sessionIDs))
	absDataDir, err := filepath.Abs(s.dataDir)
	if err != nil {
		return nil, err
	}

	for _, rawID := range sessionIDs {
		id := strings.TrimSpace(rawID)
		if _, dup := seen[id]; dup {
			continue
		}
		seen[id] = struct{}{}
		if err := ValidateSessionID(id); err != nil {
			res.Failed = append(res.Failed, RecycleFailure{ID: id, Error: err.Error()})
			continue
		}

		paths := s.sessionArtifactPaths(id)
		if len(paths) == 0 {
			delete(s.transcriptCache, id)
			res.RecycledIDs = append(res.RecycledIDs, id)
			continue
		}

		// Verify strict containment under dataDir before invoking the shell recycle op.
		safePaths := make([]string, 0, len(paths))
		contained := true
		for _, p := range paths {
			absPath, absErr := filepath.Abs(p)
			if absErr != nil {
				contained = false
				break
			}
			rel, relErr := filepath.Rel(absDataDir, absPath)
			if relErr != nil || strings.HasPrefix(rel, "..") || filepath.IsAbs(rel) {
				contained = false
				break
			}
			safePaths = append(safePaths, absPath)
		}
		if !contained {
			res.Failed = append(res.Failed, RecycleFailure{ID: id, Error: "unsafe session path"})
			continue
		}

		sizeBefore, _ := s.sessionSizeAndMtime(id)
		if err := s.recycleFn(safePaths); err != nil {
			res.Failed = append(res.Failed, RecycleFailure{ID: id, Error: err.Error()})
			continue
		}
		delete(s.transcriptCache, id)
		delete(s.statCache, id)
		res.RecycledIDs = append(res.RecycledIDs, id)
		res.FreedBytes += sizeBefore
	}

	s.lastMetaScan = time.Time{}
	return res, nil
}
