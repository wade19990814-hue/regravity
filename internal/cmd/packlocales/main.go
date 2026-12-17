package main

import (
	"archive/zip"
	"compress/flate"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"sort"

	"regravity/internal/core"
)

func main() {
	if err := packAll(); err != nil {
		fmt.Fprintln(os.Stderr, "cannot package assets:", err)
		os.Exit(1)
	}
}

func packAll() error {
	if err := packLocales(); err != nil {
		return err
	}
	if err := packDirTree(filepath.Join("build", "generated", "assets.zip"), []dirMapping{
		{src: filepath.Join("assets", "patches"), prefix: "assets/patches"},
		{src: filepath.Join("plugins", "regravity"), prefix: "plugins/regravity"},
	}); err != nil {
		return err
	}
	if err := packDirTree(filepath.Join("frontend", "generated", "dist.zip"), []dirMapping{
		{src: filepath.Join("frontend", "dist"), prefix: "dist"},
	}); err != nil {
		return err
	}
	return nil
}

func packLocales() error {
	assets := os.DirFS(".")
	store, err := core.NewLocaleStore(assets, assets, "assets/locales", "assets/patches")
	if err != nil {
		return err
	}
	dir := filepath.Join("build", "generated")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	file, err := os.CreateTemp(dir, ".locales-*.zip")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())
	writeErr := store.WriteLocaleBundle(file)
	if err := errors.Join(writeErr, file.Close()); err != nil {
		return err
	}
	return os.Rename(file.Name(), filepath.Join(dir, "locales.zip"))
}

type dirMapping struct {
	src    string
	prefix string
}

type zipEntry struct {
	diskPath string
	zipPath  string
}

func packDirTree(outPath string, mappings []dirMapping) error {
	var entries []zipEntry
	for _, m := range mappings {
		err := filepath.WalkDir(m.src, func(p string, d fs.DirEntry, walkErr error) error {
			if walkErr != nil {
				return walkErr
			}
			if d.IsDir() {
				return nil
			}
			rel, err := filepath.Rel(m.src, p)
			if err != nil {
				return err
			}
			entries = append(entries, zipEntry{
				diskPath: p,
				zipPath:  path.Join(m.prefix, filepath.ToSlash(rel)),
			})
			return nil
		})
		if err != nil {
			return err
		}
	}
	sort.Slice(entries, func(i, j int) bool { return entries[i].zipPath < entries[j].zipPath })

	dir := filepath.Dir(outPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, ".pack-*.zip")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())

	zw := zip.NewWriter(tmp)
	zw.RegisterCompressor(zip.Deflate, func(out io.Writer) (io.WriteCloser, error) {
		return flate.NewWriter(out, flate.BestCompression)
	})
	for _, e := range entries {
		data, err := os.ReadFile(e.diskPath)
		if err != nil {
			_ = zw.Close()
			_ = tmp.Close()
			return err
		}
		hdr := &zip.FileHeader{
			Name:   e.zipPath,
			Method: zip.Deflate,
		}
		w, err := zw.CreateHeader(hdr)
		if err != nil {
			_ = zw.Close()
			_ = tmp.Close()
			return err
		}
		if _, err := w.Write(data); err != nil {
			_ = zw.Close()
			_ = tmp.Close()
			return err
		}
	}
	if err := errors.Join(zw.Close(), tmp.Close()); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), outPath)
}
