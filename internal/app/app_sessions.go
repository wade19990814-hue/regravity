package app

import (
	"errors"
	"os"
	"regexp"
	"strings"

	"regravity/internal/sessions"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

var invalidFilenameChars = regexp.MustCompile(`[<>:"/\\|?*\x00-\x1f]+`)

func (a *App) sessionService() (*sessions.Service, error) {
	a.sessionsOnce.Do(func() {
		a.sessionsSvc, a.sessionsErr = sessions.NewDefaultService()
	})
	return a.sessionsSvc, a.sessionsErr
}

// ListSessions scans local Antigravity sessions read-only with optional search,
// workspace filter, and sort order.
func (a *App) ListSessions(query, workspace, sortBy string, forceRefresh bool) (*sessions.SessionListResult, error) {
	svc, err := a.sessionService()
	if err != nil {
		return nil, err
	}
	return svc.List(query, workspace, sortBy, forceRefresh)
}

// GetSessionDetail returns parsed user and assistant messages for one session.
func (a *App) GetSessionDetail(sessionID string) (*sessions.SessionDetail, error) {
	svc, err := a.sessionService()
	if err != nil {
		return nil, err
	}
	return svc.GetDetail(sessionID)
}

// GetSessionMarkdown renders one session as clean Markdown (used for clipboard copy).
func (a *App) GetSessionMarkdown(sessionID string, includeTools, includeThinking bool) (string, error) {
	svc, err := a.sessionService()
	if err != nil {
		return "", err
	}
	return svc.RenderMarkdown(sessionID, includeTools, includeThinking)
}

// GetSessionHandoff renders a concise, redacted handoff summary for starting a
// fresh conversation with prior task context.
func (a *App) GetSessionHandoff(sessionID string) (string, error) {
	svc, err := a.sessionService()
	if err != nil {
		return "", err
	}
	return svc.RenderHandoff(sessionID)
}

// ExportSessionMarkdown opens a native Save dialog and writes a session as Markdown.
func (a *App) ExportSessionMarkdown(sessionID string, includeTools, includeThinking bool, dialogTitle string) (string, error) {
	if a.ctx == nil {
		return "", errors.New("app context not initialized")
	}
	svc, err := a.sessionService()
	if err != nil {
		return "", err
	}
	detail, err := svc.GetDetail(sessionID)
	if err != nil {
		return "", err
	}
	md, err := sessions.RenderMarkdownDetail(detail, includeTools, includeThinking)
	if err != nil {
		return "", err
	}
	base := strings.TrimSpace(invalidFilenameChars.ReplaceAllString(detail.Title, "-"))
	base = strings.Trim(base, " .-")
	if runes := []rune(base); len(runes) > 60 {
		base = strings.TrimRight(string(runes[:60]), " .-")
	}
	if base == "" {
		base = "session-" + sessionID
	}
	if strings.TrimSpace(dialogTitle) == "" {
		dialogTitle = "导出会话为 Markdown"
	}
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           dialogTitle,
		DefaultFilename: base + ".md",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "Markdown (*.md)", Pattern: "*.md"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil {
		return "", err
	}
	if strings.TrimSpace(dest) == "" {
		return "", nil
	}
	if err := os.WriteFile(dest, []byte(md), 0o644); err != nil {
		return "", err
	}
	return dest, nil
}

// ListSessionBookmarks lists saved cross-session bookmarks.
func (a *App) ListSessionBookmarks(query string) ([]sessions.Bookmark, error) {
	svc, err := a.sessionService()
	if err != nil {
		return nil, err
	}
	return svc.ListBookmarks(query)
}

// SaveSessionBookmark creates or updates a message bookmark and note.
func (a *App) SaveSessionBookmark(req sessions.SaveBookmarkRequest) (*sessions.Bookmark, error) {
	svc, err := a.sessionService()
	if err != nil {
		return nil, err
	}
	return svc.SaveBookmark(req)
}

// DeleteSessionBookmark removes a saved bookmark by ID.
func (a *App) DeleteSessionBookmark(bookmarkID string) error {
	svc, err := a.sessionService()
	if err != nil {
		return err
	}
	return svc.DeleteBookmark(bookmarkID)
}

// ListNotes lists saved local notes, optionally filtered by query.
func (a *App) ListNotes(query string) ([]sessions.Note, error) {
	svc, err := a.sessionService()
	if err != nil {
		return nil, err
	}
	return svc.ListNotes(query)
}

// SaveNote creates or updates a standalone local note.
func (a *App) SaveNote(req sessions.SaveNoteRequest) (*sessions.Note, error) {
	svc, err := a.sessionService()
	if err != nil {
		return nil, err
	}
	return svc.SaveNote(req)
}

// DeleteNote deletes a saved local note by ID.
func (a *App) DeleteNote(id string) error {
	svc, err := a.sessionService()
	if err != nil {
		return err
	}
	return svc.DeleteNote(id)
}

// ConvertBookmarkToNote converts an existing pin/bookmark into a local note.
func (a *App) ConvertBookmarkToNote(bookmarkID string) (*sessions.Note, error) {
	svc, err := a.sessionService()
	if err != nil {
		return nil, err
	}
	return svc.ConvertBookmarkToNote(bookmarkID)
}

// RecycleSessions moves the selected sessions' local files to the Recycle Bin.
func (a *App) RecycleSessions(sessionIDs []string) (*sessions.RecycleResult, error) {
	svc, err := a.sessionService()
	if err != nil {
		return nil, err
	}
	return svc.RecycleSessions(sessionIDs)
}
