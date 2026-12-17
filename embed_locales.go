//go:build !packedlocales

package main

import (
	"embed"
	"io/fs"
)

// Ordinary Go builds and tests work directly from a fresh checkout.
//
//go:embed assets/locales/*.json
var sourceLocales embed.FS

//go:embed assets/patches
var sourcePatches embed.FS

//go:embed plugins/regravity
var sourcePlugin embed.FS

func openBundledAssets() (locales, patches, plugin fs.FS, err error) {
	return sourceLocales, sourcePatches, sourcePlugin, nil
}
