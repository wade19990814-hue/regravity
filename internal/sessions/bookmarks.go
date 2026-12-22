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
	InjectMode     string `json:"injectMode,omitempty"` // "off" | "once" | "always"
	Role           string `json:"role"`                 // "user" | "assistant" | "session" | "note"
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
	InjectMode     string `json:"injectMode,omitempty"`
	Role           string `json:"role"`
	Excerpt        string `json:"excerpt"`
	Note           string `json:"note"`
}

type bookmarkFile struct {
	Version   int        `json:"version"`
	Bookmarks []Bookmark `json:"bookmarks"`
}

func normalizeInjectMode(raw string) string {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "off", "once", "always":
		return strings.ToLower(strings.TrimSpace(raw))
	default:
		return ""
	}
}

func isBookmarkActiveInject(b Bookmark) bool {
	if mode := normalizeInjectMode(b.InjectMode); mode != "" {
		return mode != "off"
	}
	return b.PinnedToMemory
}

func newBookmarkID() string {
	var b [8]byte
	_, _ = rand.Read(b[:])
	return hex.EncodeToString(b[:])
}

func (s *Service) loadBookmarksLocked() []Bookmark {
	list, err := s.loadBookmarksStrictLocked()
	if err != nil {
		return s.bookmarks
	}
	return list
}

func (s *Service) loadBookmarksStrictLocked() ([]Bookmark, error) {
	if s.bookmarksPath == "" {
		s.bookmarksLoaded = true
		return nil, nil
	}
	info, err := os.Stat(s.bookmarksPath)
	if err != nil {
		if os.IsNotExist(err) {
			s.bookmarks = nil
			s.bookmarksLoaded = true
			s.bookmarksModTime = time.Time{}
			s.bookmarksSize = 0
			return nil, nil
		}
		return nil, err
	}
	if s.bookmarksLoaded && info.ModTime().Equal(s.bookmarksModTime) && info.Size() == s.bookmarksSize {
		return s.bookmarks, nil
	}
	raw, err := os.ReadFile(s.bookmarksPath)
	if err != nil {
		return nil, err
	}
	var bf bookmarkFile
	if err := json.Unmarshal(raw, &bf); err != nil {
		return nil, err
	}
	s.bookmarks = bf.Bookmarks
	s.bookmarksLoaded = true
	s.bookmarksModTime = info.ModTime()
	s.bookmarksSize = info.Size()
	return s.bookmarks, nil
}

func (s *Service) saveBookmarksLocked(next []Bookmark) error {
	if err := agdata.WriteJSONAtomic(s.bookmarksPath, bookmarkFile{
		Version:   bookmarkSchemaVersion,
		Bookmarks: next,
	}, true); err != nil {
		return err
	}
	s.bookmarks = next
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
	sessionID := strings.ToLower(strings.TrimSpace(req.SessionID))
	if err := ValidateSessionID(sessionID); err != nil {
		return nil, err
	}
	excerpt := strings.TrimSpace(req.Excerpt)
	if runes := []rune(excerpt); len(runes) > 600 {
		excerpt = strings.TrimSpace(string(runes[:599])) + "…"
	}
	note := strings.TrimSpace(req.Note)
	if runes := []rune(note); len(runes) > 300 {
		note = strings.TrimSpace(string(runes[:299])) + "…"
	}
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

	var saved Bookmark
	if err := withFileLock(s.bookmarksPath, "bookmarks", fileLockWait, fileLockStaleTTL, func() error {
		s.bookmarksLoaded = false
		cur, err := s.loadBookmarksStrictLocked()
		if err != nil {
			return err
		}
		next := make([]Bookmark, len(cur))
		copy(next, cur)

		nowMs := s.now().UnixMilli()
		idx := -1
		for i, existing := range next {
			if req.ID != "" && existing.ID == req.ID {
				idx = i
				break
			}
			if req.ID != "" || !strings.EqualFold(existing.SessionID, sessionID) {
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

		if idx >= 0 {
			saved = next[idx]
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
			if mode := normalizeInjectMode(req.InjectMode); mode != "" {
				saved.InjectMode = mode
				saved.PinnedToMemory = mode == "always"
			} else if req.PinnedToMemory != nil {
				saved.PinnedToMemory = *req.PinnedToMemory
				if *req.PinnedToMemory {
					saved.InjectMode = "always"
				} else {
					saved.InjectMode = "off"
				}
			}
			saved.Note = note
			saved.UpdatedAtMs = nowMs
			next[idx] = saved
		} else {
			injectMode := normalizeInjectMode(req.InjectMode)
			pinnedMem := false
			if injectMode != "" {
				pinnedMem = injectMode == "always"
			} else if req.PinnedToMemory != nil {
				pinnedMem = *req.PinnedToMemory
				if pinnedMem {
					injectMode = "always"
				} else {
					injectMode = "off"
				}
			} else {
				injectMode = "off"
			}
			saved = Bookmark{
				ID:             newBookmarkID(),
				SessionID:      sessionID,
				SessionTitle:   strings.TrimSpace(req.SessionTitle),
				Workspace:      strings.TrimSpace(req.Workspace),
				StepIndex:      req.StepIndex,
				TurnOrdinal:    req.TurnOrdinal,
				AnchorHash:     strings.TrimSpace(req.AnchorHash),
				IsSelection:    req.IsSelection,
				PinnedToMemory: pinnedMem,
				InjectMode:     injectMode,
				Role:           role,
				Excerpt:        excerpt,
				Note:           note,
				CreatedAtMs:    nowMs,
				UpdatedAtMs:    nowMs,
			}
			next = append(next, saved)
		}

		return s.saveBookmarksLocked(next)
	}); err != nil {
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
	return withFileLock(s.bookmarksPath, "bookmarks", fileLockWait, fileLockStaleTTL, func() error {
		s.bookmarksLoaded = false
		cur, err := s.loadBookmarksStrictLocked()
		if err != nil {
			return err
		}

		next := make([]Bookmark, 0, len(cur))
		removed := false
		for _, b := range cur {
			if b.ID == id {
				removed = true
				continue
			}
			next = append(next, b)
		}
		if !removed {
			return nil
		}
		return s.saveBookmarksLocked(next)
	})
}
