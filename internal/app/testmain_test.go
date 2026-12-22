package app

import (
	"os"
	"testing"
)

func TestMain(m *testing.M) {
	os.Exit(runIsolatedAppTests(m))
}

func runIsolatedAppTests(m *testing.M) int {
	cacheDir, err := os.MkdirTemp("", "regravity-app-test-cache-*")
	if err == nil {
		defer os.RemoveAll(cacheDir)
		prevLocal := os.Getenv("LOCALAPPDATA")
		prevXDG := os.Getenv("XDG_CACHE_HOME")
		_ = os.Setenv("LOCALAPPDATA", cacheDir)
		_ = os.Setenv("XDG_CACHE_HOME", cacheDir)
		defer func() {
			if prevLocal == "" {
				_ = os.Unsetenv("LOCALAPPDATA")
			} else {
				_ = os.Setenv("LOCALAPPDATA", prevLocal)
			}
			if prevXDG == "" {
				_ = os.Unsetenv("XDG_CACHE_HOME")
			} else {
				_ = os.Setenv("XDG_CACHE_HOME", prevXDG)
			}
		}()
	}
	return m.Run()
}
