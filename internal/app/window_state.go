package app

import (
	"encoding/json"
	"os"
	"path/filepath"

	"regravity/internal/agdata"
)

const (
	defaultWindowWidth  = 1180
	defaultWindowHeight = 760
	minWindowWidth      = 760
	minWindowHeight     = 560
	maxWindowWidth      = 3840
	maxWindowHeight     = 2160
)

type windowState struct {
	Width     int  `json:"width"`
	Height    int  `json:"height"`
	Maximized bool `json:"maximized,omitempty"`
}

func defaultWindowState() windowState {
	return windowState{
		Width:  defaultWindowWidth,
		Height: defaultWindowHeight,
	}
}

func defaultWindowStatePath() string {
	cacheDir, err := os.UserCacheDir()
	if err != nil || cacheDir == "" {
		return ""
	}
	return filepath.Join(cacheDir, "Regravity", "window-state.json")
}

func sanitizeWindowState(s windowState) windowState {
	if s.Width < minWindowWidth || s.Width > maxWindowWidth {
		s.Width = defaultWindowWidth
	}
	if s.Height < minWindowHeight || s.Height > maxWindowHeight {
		s.Height = defaultWindowHeight
	}
	return s
}

func loadWindowState(path string) windowState {
	if path == "" {
		return defaultWindowState()
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		return defaultWindowState()
	}
	var state windowState
	if err := json.Unmarshal(raw, &state); err != nil {
		return defaultWindowState()
	}
	return sanitizeWindowState(state)
}

func nextWindowState(prev windowState, width, height int, maximized, minimized bool) (windowState, bool) {
	prev = sanitizeWindowState(prev)
	if minimized {
		return prev, false
	}
	if maximized {
		return windowState{
			Width:     prev.Width,
			Height:    prev.Height,
			Maximized: true,
		}, true
	}
	if width < minWindowWidth || width > maxWindowWidth || height < minWindowHeight || height > maxWindowHeight {
		return prev, false
	}
	return windowState{
		Width:     width,
		Height:    height,
		Maximized: false,
	}, true
}

func saveWindowState(path string, state windowState) error {
	if path == "" {
		return nil
	}
	return agdata.WriteJSONAtomic(path, sanitizeWindowState(state), true)
}
