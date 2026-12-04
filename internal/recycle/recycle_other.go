//go:build !windows

package recycle

import "os"

// MoveToRecycleBin removes the paths outright on platforms without a Windows
// Recycle Bin.
func MoveToRecycleBin(paths []string) error {
	for _, p := range paths {
		if err := os.RemoveAll(p); err != nil {
			return err
		}
	}
	return nil
}
