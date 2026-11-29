package frontend

import "embed"

// Files contains the static settings window served by Wails.
//
//go:embed all:dist
var Files embed.FS

// ProviderDiagnostics is also embedded in the installed Electron main process.
//
//go:embed dist/provider-diagnostics.js
var ProviderDiagnostics string
