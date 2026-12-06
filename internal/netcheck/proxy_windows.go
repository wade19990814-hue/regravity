//go:build windows

package netcheck

import (
	"strings"

	"golang.org/x/sys/windows/registry"
)

func readSystemProxy() (enabled bool, server, override string) {
	key, err := registry.OpenKey(
		registry.CURRENT_USER,
		`Software\Microsoft\Windows\CurrentVersion\Internet Settings`,
		registry.QUERY_VALUE,
	)
	if err != nil {
		return false, "", ""
	}
	defer key.Close()

	val, _, err := key.GetIntegerValue("ProxyEnable")
	if err == nil && val != 0 {
		enabled = true
	}
	if s, _, err := key.GetStringValue("ProxyServer"); err == nil {
		server = strings.TrimSpace(s)
	}
	if o, _, err := key.GetStringValue("ProxyOverride"); err == nil {
		override = strings.TrimSpace(o)
	}
	return enabled, server, override
}
