package main

import (
	"embed"
	"fmt"
	"os"

	"regravity/internal/app"
	"regravity/internal/core"
)

//go:embed assets/patches
var patchesFS embed.FS

//go:embed plugins/regravity
var companionPluginFS embed.FS

// One binary is both the windowed app and the command line tool. The locale
// store is built once and shared, so a window click and a console command can
// never disagree about which language packs exist.
func main() {
	locales, err := openLocaleAssets()
	if err != nil {
		fmt.Fprintln(os.Stderr, "error loading the bundled locales:", err)
		os.Exit(1)
	}
	store, err := core.NewLocaleStore(locales, patchesFS, "assets/locales", "assets/patches")
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
	svc := core.NewService(store)
	svc.PluginFS = companionPluginFS
	svc.PluginRoot = "plugins/regravity"
	if len(os.Args) > 1 {
		os.Exit(app.RunCLI(svc, os.Args[1:]))
	}

	// The GUI is the default entry point; the CLI lives in the same binary.
	app.RunGUI(svc)
}
