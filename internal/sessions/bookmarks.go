package sessions

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

const bookmarkSchemaVersion = 1

// Bookmark stores a saved message excerpt and user note across sessions.
type Bookmark struct {
	ID           string `json:"id"`
	SessionID    string `json:"sessionId"`
	SessionTitle string `json:"sessionTitle"`
	Workspace    string `json:"workspace"`
	StepIndex    int    `json:"stepIndex"`
	Role         string `json:"role"`
	Excerpt      string `json:"excerpt"`
	Note         string `json:"note"`
	CreatedAtMs  int64  `json:"createdAtMs"`
	UpdatedAtMs  int64  `json:"updatedAtMs"`
}

// SaveBookmarkRequest creates or updates a bookmark.
type SaveBookmarkRequest struct {
	ID           string `json:"id,omitempty"`
	SessionID    string `json:"sessionId"`
	SessionTitle string `json:"sessionTitle"`
	Workspace    string `json:"workspace"`
	StepIndex    int    `json:"stepIndex"`
	Role         string `json:"role"`
	Excerpt      string `json:"excerpt"`
	Note         string `json:"note"`
}

type bookmarkFile struct {
	Version   int        `json:"version"`
	Bookmarks []Bookmark `json:"bookmarks"`
}

func newBookmarkID() string {
	var b [8]byte
	_, _ = rand.Read(b[:])
	return hex.EncodeToString(b[:])
}

func (s *Service) loadBookmarksLocked() []Bookmark {
	if s.bookmarksLoaded {
		return s.bookmarks
	}
	s.bookmarksLoaded = true
	if s.bookmarksPath == "" {
		return nil
	}
	raw, err := os.ReadFile(s.bookmarksPath)
	if err != nil {
		return nil
	}
	var bf bookmarkFile
	if err := json.Unmarshal(raw, &bf); err != nil {
		return nil
	}
	s.bookmarks = bf.Bookmarks
	return s.bookmarks
}

func (s *Service) saveBookmarksLocked() error {
	if s.bookmarksPath == "" {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(s.bookmarksPath), 0o700); err != nil {
		return err
	}
	raw, err := json.MarshalIndent(bookmarkFile{
		Version:   bookmarkSchemaVersion,
		Bookmarks: s.bookmarks,
	}, "", "  ")
	if err != nil {
		return err
	}
	raw = append(raw, '\n')
	tmp := s.bookmarksPath + ".tmp"
	if err := os.WriteFile(tmp, raw, 0o600); err != nil {
		return err
	}
	if err := os.Rename(tmp, s.bookmarksPath); err != nil {
		_ = os.Remove(tmp)
		return os.WriteFile(s.bookmarksPath, raw, 0o600)
	}
	return nil
}

// ListBookmarks returns saved bookmarks sorted newest-first, optionally filtered by query.
func (s *Service) ListBookmarks(query string) ([]Bookmark, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	all := s.loadBookmarksLocked()
	q := strings.ToLower(strings.TrimSpace(query))
	out := make([]Bookmark, 0, len(all))
	for _, b := range all {
		if q != "" {
			hay := strings.ToLower(b.Note + "\n" + b.Excerpt + "\n" + b.SessionTitle + "\n" + b.Workspace)
			if !strings.Contains(hay, q) {
				continue
			}
		}
		out = append(out, b)
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].UpdatedAtMs != out[j].UpdatedAtMs {
			return out[i].UpdatedAtMs > out[j].UpdatedAtMs
		}
		return out[i].CreatedAtMs > out[j].CreatedAtMs
	})
	return out, nil
}

// SaveBookmark creates a new bookmark or updates an existing one (matched by ID or sessionId+stepIndex).
func (s *Service) SaveBookmark(req SaveBookmarkRequest) (*Bookmark, error) {
	if err := ValidateSessionID(strings.TrimSpace(req.SessionID)); err != nil {
		return nil, err
	}
	excerpt := strings.TrimSpace(req.Excerpt)
	if len([]rune(excerpt)) > 600 {
		runes := []rune(excerpt)
		excerpt = strings.TrimSpace(string(runes[:599])) + "…"
	}
	note := strings.TrimSpace(req.Note)
	role := strings.TrimSpace(req.Role)
	if role != "user" && role != "assistant" && role != "session" {
		if req.StepIndex < 0 {
			role = "session"
		} else {
			role = "assistant"
		}
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	s.loadBookmarksLocked()

	nowMs := s.now().UnixMilli()
	idx := -1
	for i, existing := range s.bookmarks {
		if req.ID != "" && existing.ID == req.ID {
			idx = i
			break
		}
		if existing.SessionID == req.SessionID && existing.StepIndex == req.StepIndex {
			idx = i
			break
		}
	}

	var saved Bookmark
	if idx >= 0 {
		saved = s.bookmarks[idx]
		if title := strings.TrimSpace(req.SessionTitle); title != "" {
			saved.SessionTitle = title
		}
		if ws := strings.TrimSpace(req.Workspace); ws != "" {
			saved.Workspace = ws
		}
		if excerpt != "" {
			saved.Excerpt = excerpt
		}
		saved.Note = note
		saved.UpdatedAtMs = nowMs
		s.bookmarks[idx] = saved
	} else {
		saved = Bookmark{
			ID:           newBookmarkID(),
			SessionID:    strings.TrimSpace(req.SessionID),
			SessionTitle: strings.TrimSpace(req.SessionTitle),
			Workspace:    strings.TrimSpace(req.Workspace),
			StepIndex:    req.StepIndex,
			Role:         role,
			Excerpt:      excerpt,
			Note:         note,
			CreatedAtMs:  nowMs,
			UpdatedAtMs:  nowMs,
		}
		s.bookmarks = append(s.bookmarks, saved)
	}

	if err := s.saveBookmarksLocked(); err != nil {
		return nil, err
	}
	return &saved, nil
}

// DeleteBookmark removes a bookmark by its ID.
func (s *Service) DeleteBookmark(id string) error {
	id = strings.TrimSpace(id)
	if id == "" {
		return errors.New("bookmark id is required")
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.loadBookmarksLocked()

	filtered := s.bookmarks[:0]
	removed := false
	for _, b := range s.bookmarks {
		if b.ID == id {
			removed = true
			continue
		}
		filtered = append(filtered, b)
	}
	if !removed {
		return nil
	}
	s.bookmarks = filtered
	return s.saveBookmarksLocked()
}

// Ensure time import is used even if tests override now.
var _ = time.Now
