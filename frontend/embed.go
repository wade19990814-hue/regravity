package frontend

import "embed"

// Files contains the static settings window served by Wails.
//
//go:embed all:dist
var Files embed.FS
