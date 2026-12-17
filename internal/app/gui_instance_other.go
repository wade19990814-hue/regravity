//go:build !windows || bindings

package app

func enterGUI(bool) (func(), error) { return func() {}, nil }
func applyHighResWindowIcon()       {}
