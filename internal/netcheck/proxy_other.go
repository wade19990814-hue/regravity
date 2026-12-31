//go:build !windows

package netcheck

import "net/netip"

func readSystemProxy() (enabled bool, server, override string) {
	return false, "", ""
}

func routeInterface(netip.Addr) string { return "" }

func platformSocketError(error) string { return "" }
