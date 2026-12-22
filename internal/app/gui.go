//go:build !cli

package app

import (
	"context"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"

	"regravity/frontend"
	"regravity/internal/core"
	"regravity/internal/selfupdate"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

const guiHelp = "  gui        Open the graphical interface (default when no command is given)\n"

const guiWindowClass = "WadeWu.Regravity.MainWindow"

// RunGUI opens the application window. The frontend is plain static files
// served from an embedded filesystem, so no Node toolchain is needed at build
// time and the binary stays a single self-contained executable.
func RunGUI(svc *core.Service) {
	initialDir, restarting := os.LookupEnv(selfupdate.RestartDirEnv)
	_ = os.Unsetenv(selfupdate.RestartDirEnv)
	release, err := enterGUI(restarting)
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
	if release == nil {
		return // The existing window handled this launch.
	}
	defer release()

	distFS, err := fs.Sub(frontend.Files, "dist")
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}

	profile, err := os.UserConfigDir()
	if err != nil {
		fmt.Fprintln(os.Stderr, "error locating the settings directory:", err)
		os.Exit(1)
	}
	statePath := defaultWindowStatePath()
	winState := loadWindowState(statePath)
	startState := options.Normal
	if winState.Maximized {
		startState = options.Maximised
	}

	app := NewApp(svc, initialDir)
	app.windowStatePath = statePath
	app.windowState = winState
	app.readWindowMetrics = func(ctx context.Context) (int, int, bool, bool) {
		minimized := wailsRuntime.WindowIsMinimised(ctx)
		maximized := wailsRuntime.WindowIsMaximised(ctx)
		w, h := wailsRuntime.WindowGetSize(ctx)
		return w, h, maximized, minimized
	}
	ensureWebView2BrowserArgs()
	if err := wails.Run(&options.App{
		Title:            "Regravity",
		Width:            winState.Width,
		Height:           winState.Height,
		MinWidth:         minWindowWidth,
		MinHeight:        minWindowHeight,
		WindowStartState: startState,
		AssetServer: &assetserver.Options{
			Assets: distFS,
		},
		BackgroundColour: &options.RGBA{R: 244, G: 246, B: 249, A: 255},
		OnStartup:        app.startup,
		OnDomReady: func(ctx context.Context) {
			applyHighResWindowIcon()
		},
		OnBeforeClose:  app.beforeClose,
		ErrorFormatter: formatAppError,
		Bind: []interface{}{
			app,
		},
		Windows: &windows.Options{
			// @compat(since: v4.3, retire-after: manual-migration-required) Preserve existing WebView2 localStorage preferences.
			WebviewUserDataPath:  filepath.Join(profile, "antigravity-i18n.exe"),
			WindowClassName:      guiWindowClass,
			Theme:                windows.SystemDefault,
			WebviewIsTransparent: false,
			WindowIsTranslucent:  false,
			DisableWindowIcon:    false,
		},
	}); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}

// ensureWebView2BrowserArgs prevents Edge WebView2 from silently downloading
// unused browser components (such as Widevine DRM, speech recognition, and
// subresource filters) into the local setup window's user data directory.
func ensureWebView2BrowserArgs() {
	const flag = "--disable-component-update"
	current := strings.TrimSpace(os.Getenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"))
	for _, field := range strings.Fields(current) {
		if field == flag {
			return
		}
	}
	if current == "" {
		_ = os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", flag)
		return
	}
	_ = os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", current+" "+flag)
}
