//go:build !windows

package netcheck

func readSystemProxy() (enabled bool, server, override string) {
	return false, "", ""
}
