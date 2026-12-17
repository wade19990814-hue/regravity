//go:build packedlocales

package frontend

import (
	"archive/zip"
	_ "embed"
	"io/fs"
	"strings"
)

//go:embed generated/dist.zip
var packedDist string

// Files contains the static settings window served by Wails.
var Files fs.FS

// ProviderDiagnostics is also embedded in the installed Electron main process.
var ProviderDiagnostics string

func init() {
	zr, err := zip.NewReader(strings.NewReader(packedDist), int64(len(packedDist)))
	if err != nil {
		panic("regravity: cannot open packed frontend assets: " + err.Error())
	}
	Files = zr
	raw, err := fs.ReadFile(zr, "dist/provider-diagnostics.js")
	if err != nil {
		panic("regravity: missing provider-diagnostics.js in packed frontend assets: " + err.Error())
	}
	ProviderDiagnostics = string(raw)
}
