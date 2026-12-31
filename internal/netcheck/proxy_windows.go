//go:build windows

package netcheck

import (
	"errors"
	"net"
	"net/netip"
	"strings"

	"golang.org/x/sys/windows"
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

func routeInterface(a netip.Addr) string {
	var sa windows.Sockaddr
	if a.Is4() {
		sa = &windows.SockaddrInet4{Addr: a.As4()}
	} else {
		sa = &windows.SockaddrInet6{Addr: a.As16()}
	}
	var index uint32
	if windows.GetBestInterfaceEx(sa, &index) != nil {
		return ""
	}
	iface, err := net.InterfaceByIndex(int(index))
	if err != nil {
		return ""
	}
	return iface.Name
}

func platformSocketError(err error) string {
	switch {
	case errors.Is(err, windows.WSAEAFNOSUPPORT):
		return "Address family unsupported"
	case errors.Is(err, windows.WSAENETUNREACH), errors.Is(err, windows.WSAEHOSTUNREACH):
		return "No route"
	}
	return ""
}
