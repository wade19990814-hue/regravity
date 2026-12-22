//go:build !windows

package core

import (
	"os"
	"path/filepath"
	"testing"
)

func TestMain(m *testing.M) {
	os.Exit(runIsolatedCoreTests(m))
}

func runIsolatedCoreTests(m *testing.M) int {
	cacheDir, err := os.MkdirTemp("", "regravity-core-test-cache-*")
	if err == nil {
		defer os.RemoveAll(cacheDir)
		prevMirror := userStateMirrorRoot
		prevModels := userModelsRoot
		userStateMirrorRoot = func() string { return filepath.Join(cacheDir, "setup-state") }
		userModelsRoot = func() string { return filepath.Join(cacheDir, "models") }
		defer func() {
			userStateMirrorRoot = prevMirror
			userModelsRoot = prevModels
		}()
	}
	return m.Run()
}
