//go:build !packedlocales

package frontend

import (
	"embed"
	"io/fs"
)

//go:embed all:dist
var rawFiles embed.FS

// Files contains the static settings window served by Wails.
var Files fs.FS = rawFiles

// ProviderDiagnostics is also embedded in the installed Electron main process.
//
//go:embed dist/provider-diagnostics.js
var ProviderDiagnostics string
