//go:build packedlocales

package main

import (
	"archive/zip"
	_ "embed"
	"io/fs"
	"strings"
)

//go:embed build/generated/locales.zip
var packedLocales string

//go:embed build/generated/assets.zip
var packedAssets string

func openBundledAssets() (locales, patches, plugin fs.FS, err error) {
	locales, err = zip.NewReader(strings.NewReader(packedLocales), int64(len(packedLocales)))
	if err != nil {
		return nil, nil, nil, err
	}
	assets, err := zip.NewReader(strings.NewReader(packedAssets), int64(len(packedAssets)))
	if err != nil {
		return nil, nil, nil, err
	}
	return locales, assets, assets, nil
}
