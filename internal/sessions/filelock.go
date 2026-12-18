package sessions

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const (
	fileLockWait     = 3 * time.Second
	fileLockStaleTTL = 10 * time.Second
	fileLockPoll     = 15 * time.Millisecond
)

// withFileLock serializes cross-process read-modify-write cycles using an exclusive
// sibling lock file with a unique ownership token and stale-lock reclamation.
func withFileLock(targetPath, label string, waitTimeout, staleTTL time.Duration, fn func() error) error {
	if targetPath == "" {
		return fmt.Errorf("%s storage path not configured", label)
	}
	if err := os.MkdirAll(filepath.Dir(targetPath), 0o700); err != nil {
		return err
	}
	lockPath := targetPath + ".lock"
	token := fmt.Sprintf("%d-%s", os.Getpid(), newBookmarkID())
	deadline := time.Now().Add(waitTimeout)
	for {
		f, err := os.OpenFile(lockPath, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
		if err == nil {
			_, _ = f.WriteString(token)
			_ = f.Close()
			defer func() {
				if raw, readErr := os.ReadFile(lockPath); readErr == nil && strings.TrimSpace(string(raw)) == token {
					_ = os.Remove(lockPath)
				}
			}()
			return fn()
		}
		if !os.IsExist(err) {
			return err
		}
		if info, statErr := os.Stat(lockPath); statErr == nil && time.Since(info.ModTime()) > staleTTL {
			stalePath := lockPath + ".stale." + token
			if renameErr := os.Rename(lockPath, stalePath); renameErr == nil {
				_ = os.Remove(stalePath)
				continue
			} else if os.IsNotExist(renameErr) {
				continue
			}
		} else if os.IsNotExist(statErr) {
			continue
		}
		if time.Now().After(deadline) {
			return fmt.Errorf("%s file is locked by another process", label)
		}
		time.Sleep(fileLockPoll)
	}
}
