package sessions

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"sort"
	"strings"
	"time"

	"regravity/internal/agdata"
)

const bookmarkSchemaVersion = 1

// Bookmark stores a saved message excerpt, sticky constraint, and user note across sessions.
type Bookmark struct {
	ID             string `json:"id"`
	SessionID      string `json:"sessionId"`
	SessionTitle   string `json:"sessionTitle"`
	Workspace      string `json:"workspace"`
	StepIndex      int    `json:"stepIndex"`
	TurnOrdinal    int    `json:"turnOrdinal,omitempty"`
	AnchorHash     string `json:"anchorHash,omitempty"`
	IsSelection    bool   `json:"isSelection,omitempty"`
	PinnedToMemory bool   `json:"pinnedToMemory,omitempty"`
	Role           string `json:"role"` // "user" | "assistant" | "session" | "note"
	Excerpt        string `json:"excerpt"`
	Note           string `json:"note"`
	CreatedAtMs    int64  `json:"createdAtMs"`
	UpdatedAtMs    int64  `json:"updatedAtMs"`
}

// SaveBookmarkRequest creates or updates a bookmark or pinned rule.
type SaveBookmarkRequest struct {
	ID             string `json:"id,omitempty"`
	SessionID      string `json:"sessionId"`
	SessionTitle   string `json:"sessionTitle"`
	Workspace      string `json:"workspace"`
	StepIndex      int    `json:"stepIndex"`
	TurnOrdinal    int    `json:"turnOrdinal,omitempty"`
	AnchorHash     string `json:"anchorHash,omitempty"`
	IsSelection    bool   `json:"isSelection,omitempty"`
	PinnedToMemory *bool  `json:"pinnedToMemory,omitempty"`
	Role           string `json:"role"`
	Excerpt        string `json:"excerpt"`
	Note           string `json:"note"`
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
	if s.bookmarksPath == "" {
		s.bookmarksLoaded = true
		return nil
	}
	info, err := os.Stat(s.bookmarksPath)
	if err != nil {
		if os.IsNotExist(err) {
			s.bookmarks = nil
			s.bookmarksLoaded = true
			s.bookmarksModTime = time.Time{}
			s.bookmarksSize = 0
		}
		return s.bookmarks
	}
	if s.bookmarksLoaded && info.ModTime().Equal(s.bookmarksModTime) && info.Size() == s.bookmarksSize {
		return s.bookmarks
	}
	s.bookmarksLoaded = true
	s.bookmarksModTime = info.ModTime()
	s.bookmarksSize = info.Size()
	raw, err := os.ReadFile(s.bookmarksPath)
	if err != nil {
		return s.bookmarks
	}
	var bf bookmarkFile
	if err := json.Unmarshal(raw, &bf); err != nil {
		return s.bookmarks
	}
	s.bookmarks = bf.Bookmarks
	return s.bookmarks
}

func (s *Service) saveBookmarksLocked() error {
	if err := agdata.WriteJSONAtomic(s.bookmarksPath, bookmarkFile{
		Version:   bookmarkSchemaVersion,
		Bookmarks: s.bookmarks,
	}, true); err != nil {
		return err
	}
	if info, err := os.Stat(s.bookmarksPath); err == nil {
		s.bookmarksModTime = info.ModTime()
		s.bookmarksSize = info.Size()
		s.bookmarksLoaded = true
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
	if runes := []rune(excerpt); len(runes) > 600 {
		excerpt = strings.TrimSpace(string(runes[:599])) + "…"
	}
	note := strings.TrimSpace(req.Note)
	role := strings.TrimSpace(req.Role)
	if role != "user" && role != "assistant" && role != "session" && role != "note" {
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
		if req.ID != "" || existing.SessionID != req.SessionID {
			continue
		}
		if role == "note" {
			// Sticky notes match only by explicit ID so multiple constraints can coexist.
			continue
		}
		if req.IsSelection {
			if existing.IsSelection && existing.StepIndex == req.StepIndex && existing.AnchorHash != "" && existing.AnchorHash == strings.TrimSpace(req.AnchorHash) {
				idx = i
				break
			}
			continue
		}
		if existing.Role == "note" || existing.IsSelection {
			continue
		}
		if role == "session" {
			if existing.Role == "session" || (existing.Role == "" && existing.StepIndex < 0) {
				idx = i
				break
			}
			continue
		}
		if req.StepIndex >= 0 && existing.StepIndex == req.StepIndex {
			idx = i
			break
		}
		if req.StepIndex < 0 && existing.StepIndex < 0 && existing.Role == role && req.AnchorHash != "" && existing.AnchorHash == strings.TrimSpace(req.AnchorHash) {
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
		if req.TurnOrdinal > 0 {
			saved.TurnOrdinal = req.TurnOrdinal
		}
		if hash := strings.TrimSpace(req.AnchorHash); hash != "" {
			saved.AnchorHash = hash
		}
		if req.PinnedToMemory != nil {
			saved.PinnedToMemory = *req.PinnedToMemory
		}
		saved.Note = note
		saved.UpdatedAtMs = nowMs
		s.bookmarks[idx] = saved
	} else {
		pinnedMem := false
		if req.PinnedToMemory != nil {
			pinnedMem = *req.PinnedToMemory
		} else if role == "note" {
			pinnedMem = true
		}
		saved = Bookmark{
			ID:             newBookmarkID(),
			SessionID:      strings.TrimSpace(req.SessionID),
			SessionTitle:   strings.TrimSpace(req.SessionTitle),
			Workspace:      strings.TrimSpace(req.Workspace),
			StepIndex:      req.StepIndex,
			TurnOrdinal:    req.TurnOrdinal,
			AnchorHash:     strings.TrimSpace(req.AnchorHash),
			IsSelection:    req.IsSelection,
			PinnedToMemory: pinnedMem,
			Role:           role,
			Excerpt:        excerpt,
			Note:           note,
			CreatedAtMs:    nowMs,
			UpdatedAtMs:    nowMs,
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
