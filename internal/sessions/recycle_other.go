//go:build !windows

package sessions

import "os"

func movePathsToRecycleBin(paths []string) error {
	for _, p := range paths {
		if err := os.RemoveAll(p); err != nil {
			return err
		}
	}
	return nil
}
