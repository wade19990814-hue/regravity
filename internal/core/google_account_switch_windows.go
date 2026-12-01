//go:build amd64

package core

import (
	"errors"
	"os"
	"strconv"
	"strings"
)

func versionAtLeast(raw string, major, minor, patch int) bool {
	parts := strings.Split(strings.TrimPrefix(strings.TrimSpace(raw), "v"), ".")
	var nums [3]int
	for i := 0; i < len(parts) && i < 3; i++ {
		token := parts[i]
		if cut := strings.IndexAny(token, "-+"); cut >= 0 {
			token = token[:cut]
		}
		n, err := strconv.Atoi(token)
		if err != nil || n < 0 {
			return false
		}
		nums[i] = n
	}
	want := [3]int{major, minor, patch}
	for i := 0; i < 3; i++ {
		if nums[i] != want[i] {
			return nums[i] > want[i]
		}
	}
	return true
}

// WithGoogleAccountSwitch shares the installation lock with Apply and Restore.
func WithGoogleAccountSwitch(dir string, run func(appDir string, running func() (bool, error), launch func() error) error) error {
	if elevatedProcess() {
		return errors.New("run Regravity as your regular Windows user")
	}
	p, err := resolveAppPaths(dir)
	if err != nil {
		return err
	}
	unlock, err := lockInstallation(p.ResourcesDir)
	if err != nil {
		return err
	}
	defer unlock()
	state, err := readArchiveState(p.AsarPath, true)
	if err != nil {
		return err
	}
	if !state.features.accountModels || !versionAtLeast(state.identity.Version, 2, 37, 0) {
		return errors.New("Google account switching requires Antigravity 2.37.0 or newer with providers and models applied")
	}
	return run(p.AppDir, func() (bool, error) { return isAntigravityRunning(p) }, func() error { return launchAntigravity(p) })
}

func LockGoogleAccountSwitch(file *os.File) (func(), error) {
	return tryLockFile(file)
}
