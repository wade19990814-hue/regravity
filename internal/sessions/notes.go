package sessions

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"regravity/internal/agdata"
)

const (
	noteSchemaVersion = 1
	notesLockWait     = 3 * time.Second
	notesLockStaleTTL = 10 * time.Second
	notesLockPoll     = 15 * time.Millisecond
)

// Note stores a standalone local note linked to an optional Antigravity session and workspace.
type Note struct {
	ID           string `json:"id"`
	Title        string `json:"title"`
	Content      string `json:"content"`
	SessionID    string `json:"sessionId,omitempty"`
	SessionTitle string `json:"sessionTitle,omitempty"`
	Workspace    string `json:"workspace,omitempty"`
	SourcePinID  string `json:"sourcePinId,omitempty"`
	CreatedAtMs  int64  `json:"createdAtMs"`
	UpdatedAtMs  int64  `json:"updatedAtMs"`
}

// SaveNoteRequest creates or updates a local note.
type SaveNoteRequest struct {
	ID           string `json:"id,omitempty"`
	Title        string `json:"title"`
	Content      string `json:"content"`
	SessionID    string `json:"sessionId,omitempty"`
	SessionTitle string `json:"sessionTitle,omitempty"`
	Workspace    string `json:"workspace,omitempty"`
	SourcePinID  string `json:"sourcePinId,omitempty"`
}

type noteFile struct {
	Version int    `json:"version"`
	Notes   []Note `json:"notes"`
}

func notesPathForBookmarks(bookmarksPath string) string {
	if strings.TrimSpace(bookmarksPath) == "" {
		return ""
	}
	return filepath.Join(filepath.Dir(bookmarksPath), "notes.json")
}

func (s *Service) loadNotesLocked() []Note {
	list, err := s.loadNotesStrictLocked()
	if err != nil {
		return s.notes
	}
	return list
}

func (s *Service) loadNotesStrictLocked() ([]Note, error) {
	if s.notesPath == "" {
		s.notesLoaded = true
		return nil, nil
	}
	info, err := os.Stat(s.notesPath)
	if err != nil {
		if os.IsNotExist(err) {
			s.notes = nil
			s.notesLoaded = true
			s.notesModTime = time.Time{}
			s.notesSize = 0
			return nil, nil
		}
		return nil, err
	}
	if s.notesLoaded && info.ModTime().Equal(s.notesModTime) && info.Size() == s.notesSize {
		return s.notes, nil
	}
	raw, err := os.ReadFile(s.notesPath)
	if err != nil {
		return nil, err
	}
	var nf noteFile
	if err := json.Unmarshal(raw, &nf); err != nil {
		return nil, err
	}
	s.notes = nf.Notes
	s.notesLoaded = true
	s.notesModTime = info.ModTime()
	s.notesSize = info.Size()
	return s.notes, nil
}

func withNotesFileLock(notesPath string, waitTimeout, staleTTL time.Duration, fn func() error) error {
	if notesPath == "" {
		return errors.New("notes storage path not configured")
	}
	if err := os.MkdirAll(filepath.Dir(notesPath), 0o700); err != nil {
		return err
	}
	lockPath := notesPath + ".lock"
	token := fmt.Sprintf("%d-%s", os.Getpid(), newBookmarkID())
	deadline := time.Now().Add(waitTimeout)
	for {
		f, err := os.OpenFile(lockPath, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
		if err == nil {
			_, _ = f.WriteString(token)
			_ = f.Close()
			defer func() {
				if raw, readErr := os.ReadFile(lockPath); readErr == nil && strings.TrimSpace(string(raw)) == token {
					_ = os.Remove(lockPath)
				}
			}()
			return fn()
		}
		if !os.IsExist(err) {
			return err
		}
		if info, statErr := os.Stat(lockPath); statErr == nil && time.Since(info.ModTime()) > staleTTL {
			_ = os.Remove(lockPath)
			continue
		}
		if time.Now().After(deadline) {
			return errors.New("notes file is locked by another process")
		}
		time.Sleep(notesLockPoll)
	}
}

func (s *Service) saveNotesLocked(next []Note) error {
	if s.notesPath == "" {
		return errors.New("notes storage path not configured")
	}
	if err := agdata.WriteJSONAtomic(s.notesPath, noteFile{
		Version: noteSchemaVersion,
		Notes:   next,
	}, true); err != nil {
		return err
	}
	s.notes = next
	if info, err := os.Stat(s.notesPath); err == nil {
		s.notesModTime = info.ModTime()
		s.notesSize = info.Size()
		s.notesLoaded = true
	}
	return nil
}

func deriveNoteTitle(title, content string) string {
	t := strings.TrimSpace(title)
	if t == "" {
		firstLine := strings.TrimSpace(content)
		if idx := strings.IndexByte(firstLine, '\n'); idx >= 0 {
			firstLine = strings.TrimSpace(firstLine[:idx])
		}
		t = strings.TrimLeft(firstLine, "#-*•> ")
	}
	if runes := []rune(t); len(runes) > 100 {
		t = strings.TrimSpace(string(runes[:99])) + "…"
	}
	if t == "" {
		return "未命名笔记"
	}
	return t
}

// ListNotes returns saved local notes sorted newest-first, optionally filtered by query.
func (s *Service) ListNotes(query string) ([]Note, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	all := s.loadNotesLocked()
	q := strings.ToLower(strings.TrimSpace(query))
	out := make([]Note, 0, len(all))
	for _, n := range all {
		if q != "" {
			hay := strings.ToLower(n.Title + "\n" + n.Content + "\n" + n.SessionTitle + "\n" + n.SessionID + "\n" + n.Workspace)
			if !strings.Contains(hay, q) {
				continue
			}
		}
		out = append(out, n)
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].UpdatedAtMs != out[j].UpdatedAtMs {
			return out[i].UpdatedAtMs > out[j].UpdatedAtMs
		}
		return out[i].CreatedAtMs > out[j].CreatedAtMs
	})
	return out, nil
}

// SaveNote creates or updates a local note.
func (s *Service) SaveNote(req SaveNoteRequest) (*Note, error) {
	content := strings.TrimSpace(req.Content)
	title := strings.TrimSpace(req.Title)
	if title == "" && content == "" {
		return nil, errors.New("note title or content is required")
	}
	if runes := []rune(content); len(runes) > 16000 {
		content = strings.TrimSpace(string(runes[:15999])) + "…"
	}
	title = deriveNoteTitle(title, content)

	sessionID := strings.ToLower(strings.TrimSpace(req.SessionID))
	if sessionID != "" {
		if err := ValidateSessionID(sessionID); err != nil {
			sessionID = ""
		}
	}
	sessionTitle := strings.TrimSpace(req.SessionTitle)
	workspace := strings.TrimSpace(req.Workspace)
	sourcePinID := strings.TrimSpace(req.SourcePinID)

	s.mu.Lock()
	defer s.mu.Unlock()

	if sessionID != "" && (sessionTitle == "" || workspace == "") {
		s.refreshSummariesLocked(false, 30*time.Second)
		if meta, ok := s.metas[sessionID]; ok {
			if sessionTitle == "" {
				sessionTitle = meta.Title
			}
			if workspace == "" {
				workspace = meta.Workspace
			}
		}
	}

	var saved Note
	if err := withNotesFileLock(s.notesPath, notesLockWait, notesLockStaleTTL, func() error {
		s.notesLoaded = false
		cur, err := s.loadNotesStrictLocked()
		if err != nil {
			return err
		}
		next := make([]Note, len(cur))
		copy(next, cur)

		nowMs := s.now().UnixMilli()
		idx := -1
		for i, existing := range next {
			if req.ID != "" && existing.ID == req.ID {
				idx = i
				break
			}
			if req.ID == "" && sourcePinID != "" && existing.SourcePinID == sourcePinID {
				idx = i
				break
			}
		}

		if idx >= 0 {
			saved = next[idx]
			saved.Title = title
			saved.Content = content
			if sessionID != "" {
				saved.SessionID = sessionID
			}
			if sessionTitle != "" {
				saved.SessionTitle = sessionTitle
			}
			if workspace != "" {
				saved.Workspace = workspace
			}
			if sourcePinID != "" {
				saved.SourcePinID = sourcePinID
			}
			saved.UpdatedAtMs = nowMs
			next[idx] = saved
		} else {
			saved = Note{
				ID:           newBookmarkID(),
				Title:        title,
				Content:      content,
				SessionID:    sessionID,
				SessionTitle: sessionTitle,
				Workspace:    workspace,
				SourcePinID:  sourcePinID,
				CreatedAtMs:  nowMs,
				UpdatedAtMs:  nowMs,
			}
			next = append(next, saved)
		}

		return s.saveNotesLocked(next)
	}); err != nil {
		return nil, err
	}
	return &saved, nil
}

// DeleteNote removes a saved local note by ID.
func (s *Service) DeleteNote(id string) error {
	target := strings.TrimSpace(id)
	if target == "" {
		return nil
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	return withNotesFileLock(s.notesPath, notesLockWait, notesLockStaleTTL, func() error {
		s.notesLoaded = false
		cur, err := s.loadNotesStrictLocked()
		if err != nil {
			return err
		}
		next := make([]Note, 0, len(cur))
		for _, n := range cur {
			if n.ID == target {
				continue
			}
			next = append(next, n)
		}
		return s.saveNotesLocked(next)
	})
}

// ConvertBookmarkToNote converts a saved pin/bookmark into a persistent local note,
// preserving its session ID, session title, and workspace project.
func (s *Service) ConvertBookmarkToNote(bookmarkID string) (*Note, error) {
	target := strings.TrimSpace(bookmarkID)
	if target == "" {
		return nil, errors.New("bookmark id is required")
	}
	s.mu.Lock()
	bookmarks := s.loadBookmarksLocked()
	var found *Bookmark
	for i := range bookmarks {
		if bookmarks[i].ID == target {
			bm := bookmarks[i]
			found = &bm
			break
		}
	}
	s.mu.Unlock()
	if found == nil {
		return nil, errors.New("bookmark not found")
	}

	title := strings.TrimSpace(found.Note)
	content := strings.TrimSpace(found.Excerpt)
	if content == "" {
		content = title
	}
	return s.SaveNote(SaveNoteRequest{
		Title:        title,
		Content:      content,
		SessionID:    found.SessionID,
		SessionTitle: found.SessionTitle,
		Workspace:    found.Workspace,
		SourcePinID:  found.ID,
	})
}
