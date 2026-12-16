package app

import (
	"context"
	"encoding/json"
	"errors"
	"path/filepath"
	"sync"

	"regravity/internal/core"
	"regravity/internal/selfupdate"
	"regravity/internal/sessions"
	tokenusage "regravity/internal/usage"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

const confirmationRequired = "请先确认是否继续。"

// App binds the Go core to the Wails frontend. The GUI only reaches the core
// through this type, so a window click and a CLI command perform the same work.
type App struct {
	ctx               context.Context
	cancelWindow      context.CancelFunc
	svc               *core.Service
	appDir            string
	mu                sync.Mutex
	opMu              sync.Mutex
	progress          func(stage, detail string)
	offered           *selfupdate.Release
	cancelDownload    context.CancelFunc
	installing        bool
	closeAfterUpdate  bool
	closing           bool
	readyOnce         sync.Once
	usageOnce         sync.Once
	usageSvc          *tokenusage.Service
	usageErr          error
	sessionsOnce      sync.Once
	sessionsSvc       *sessions.Service
	sessionsErr       error
	windowStatePath   string
	windowState       windowState
	readWindowMetrics func(context.Context) (width, height int, maximized, minimized bool)
	cancelNetcheck    context.CancelFunc
	cancelSpeedTest   context.CancelFunc
}

// NewApp builds the GUI application around the shared locale store.
func NewApp(svc *core.Service, initialDir string) *App {
	return &App{svc: svc, appDir: initialDir}
}

// startup captures the context the runtime needs to emit events.
func (a *App) startup(ctx context.Context) {
	a.ctx, a.cancelWindow = context.WithCancel(ctx)
	a.progress = func(stage, detail string) {
		wailsRuntime.EventsEmit(ctx, "progress", map[string]string{
			"stage":  stage,
			"detail": detail,
		})
	}
	// The sink is installed once here rather than at each call site, so an
	// action taken before startup has already been set cannot go silent.
	a.svc.Progress = a.progress
	a.svc.Progress("就绪", "正在检测 Antigravity")
}

func (a *App) currentDir() string {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.appDir
}

// GetVersion reports the tool version shown in the window chrome.
func (a *App) GetVersion() string { return core.Version }

// GetStatus reports the localization state of the selected installation.
func (a *App) GetStatus() (*core.Status, error) {
	if a.opMu.TryLock() {
		_, _ = a.svc.RefreshRehydrateIfEnabled()
		_, _ = a.svc.RefreshHookExtrasIfEnabled()
		a.opMu.Unlock()
	}
	if dir := a.currentDir(); dir != "" {
		st, err := a.svc.GetStatus(dir)
		if err == nil && dir != st.AppDir {
			a.mu.Lock()
			if a.appDir == dir {
				a.appDir = st.AppDir
			}
			a.mu.Unlock()
		}
		return st, err
	}
	return a.detectInitialStatus()
}

func (a *App) detectInitialStatus() (*core.Status, error) {
	st, err := a.svc.GetStatus("")
	if err != nil {
		return nil, err
	}
	a.mu.Lock()
	// A directory chosen while detection was in flight takes precedence.
	if a.appDir == "" {
		a.appDir = st.AppDir
	}
	a.mu.Unlock()
	return st, nil
}

// GetLocales lists every bundled language pack.
func (a *App) GetLocales() ([]core.LocaleInfo, error) {
	return a.svc.DescribeLocales()
}

// SelectAppDir opens a native folder picker.
func (a *App) SelectAppDir(title string) (string, error) {
	if a.ctx == nil {
		return "", errors.New("app context not initialized")
	}
	selected, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: title,
	})
	if err != nil {
		return "", err
	}
	return selected, nil
}

// SetAppDir targets another installation and returns the refreshed status.
func (a *App) SetAppDir(path string) (*core.Status, error) {
	if path == "" {
		return nil, errors.New("no directory selected")
	}
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	st, err := a.svc.GetStatus(filepath.Clean(path))
	if err != nil {
		return nil, err
	}
	a.mu.Lock()
	a.appDir = st.AppDir
	a.mu.Unlock()
	return st, nil
}

// ApplyCustomization installs a language pack with all selected client-patch features
// (including optional account switching and external models) in a single restart.
func (a *App) ApplyCustomization(locale string, sessionMetrics, effortSlider, floatingHud, messagePins, accountModels, confirmed, force bool) (*core.ApplyResult, error) {
	if !confirmed {
		return nil, errors.New(confirmationRequired)
	}
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	opts := a.operationOptions(force)
	opts.Locale = locale
	opts.SessionMetrics = &sessionMetrics
	opts.EffortSlider = &effortSlider
	opts.FloatingHud = &floatingHud
	opts.MessagePins = &messagePins
	opts.AccountModels = &accountModels
	return a.svc.ApplyLocale(opts)
}

func (a *App) operationOptions(force bool) core.Options {
	return core.Options{
		AppDir:        a.currentDir(),
		Restart:       true,
		Force:         force,
		RequireClosed: true,
	}
}

// RestoreLocale puts the official English build back. Restore stops the process
// exactly like apply does, so it demands the same confirmation.
func (a *App) RestoreLocale(confirmed, force bool) (*core.RestoreResult, error) {
	if !confirmed {
		return nil, errors.New(confirmationRequired)
	}
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	return a.svc.RestoreOfficial(a.operationOptions(force))
}

// LaunchAntigravity opens the selected installation.
func (a *App) LaunchAntigravity() error {
	dir := a.currentDir()
	if dir == "" {
		return errors.New("no Antigravity installation selected")
	}
	return a.svc.LaunchAntigravity(dir)
}

// GetCompactRehydrate reports the state of the Post-Compact Rehydration hook.
func (a *App) GetCompactRehydrate() (*core.RehydrateStatus, error) {
	if a.opMu.TryLock() {
		st, err := a.svc.RefreshRehydrateIfEnabled()
		a.opMu.Unlock()
		return st, err
	}
	return a.svc.GetRehydrateStatus()
}

// SetCompactRehydrate installs or removes the Post-Compact Rehydration hook
// without modifying app.asar or restarting Antigravity.
func (a *App) SetCompactRehydrate(enabled bool) (*core.RehydrateStatus, error) {
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	return a.svc.SetRehydrateEnabled(enabled)
}

// GetHookExtras reports the state of the zero-patch Stop notification and PreToolUse safety guard hooks.
func (a *App) GetHookExtras() (*core.HookExtrasStatus, error) {
	if a.opMu.TryLock() {
		st, err := a.svc.RefreshHookExtrasIfEnabled()
		a.opMu.Unlock()
		return st, err
	}
	return a.svc.GetHookExtrasStatus()
}

// SetHookExtras installs, updates, or removes the zero-patch Stop notification and PreToolUse safety guard hooks.
func (a *App) SetHookExtras(cfg core.HookExtrasConfig) (*core.HookExtrasStatus, error) {
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	return a.svc.SetHookExtras(cfg)
}

// GetCompanionPlugin inspects the optional Antigravity companion plugin
// (~/.gemini/config/plugins/regravity). It stays strictly read-only unless the
// user has explicitly enabled opt-in auto-update for unmodified files.
func (a *App) GetCompanionPlugin() (*core.CompanionPluginStatus, error) {
	if a.opMu.TryLock() {
		defer a.opMu.Unlock()
		return a.svc.RefreshCompanionPluginIfAutoUpdate()
	}
	return a.svc.GetCompanionPluginStatus()
}

// SetCompanionPluginAutoUpdate toggles opt-in automatic updates for unmodified
// companion plugin files without touching any locally modified files.
func (a *App) SetCompanionPluginAutoUpdate(enabled bool) (*core.CompanionPluginStatus, error) {
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	return a.svc.SetCompanionPluginAutoUpdate(enabled)
}

// InstallCompanionPlugin installs the bundled companion plugin into
// ~/.gemini/config/plugins/regravity.
func (a *App) InstallCompanionPlugin() (*core.CompanionPluginStatus, error) {
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	return a.svc.InstallCompanionPlugin()
}

// UpdateCompanionPlugin updates the installed companion plugin. When
// overwriteModified is false, locally modified files are preserved untouched;
// when true, modified files are moved to the Recycle Bin before updating.
func (a *App) UpdateCompanionPlugin(overwriteModified bool) (*core.CompanionPluginStatus, error) {
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	return a.svc.UpdateCompanionPlugin(overwriteModified)
}

// RemoveCompanionPlugin moves the installed companion plugin directory to the
// Recycle Bin without touching config.json or plugin data.
func (a *App) RemoveCompanionPlugin() (*core.CompanionPluginStatus, error) {
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	return a.svc.RemoveCompanionPlugin()
}

// GetUsageDashboard scans local Antigravity conversation databases read-only
// and returns aggregated token statistics, activity heatmap, daily trend,
// model breakdown, and recent conversations for the selected time range.
func (a *App) GetUsageDashboard(rangeKey string, forceRefresh bool) (*tokenusage.Dashboard, error) {
	a.usageOnce.Do(func() {
		a.usageSvc, a.usageErr = tokenusage.NewDefaultService()
	})
	if a.usageErr != nil {
		return nil, a.usageErr
	}
	return a.usageSvc.Query(rangeKey, forceRefresh)
}

// GetUsageConversationTurns returns recent per-turn token and cache-rate
// statistics for one conversation so users can inspect cache drops or model switches.
func (a *App) GetUsageConversationTurns(sessionID string) ([]tokenusage.TurnUsage, error) {
	a.usageOnce.Do(func() {
		a.usageSvc, a.usageErr = tokenusage.NewDefaultService()
	})
	if a.usageErr != nil {
		return nil, a.usageErr
	}
	return a.usageSvc.GetConversationTurns(sessionID, 12)
}

func formatAppError(err error) any {
	if err == core.ErrAntigravityNotFound {
		return "antigravity_not_found"
	}
	var rollbackErr *core.RollbackError
	if errors.Is(err, core.ErrAntigravityRunning) && !errors.As(err, &rollbackErr) {
		// Wails passes the formatted value through the JavaScript Error constructor.
		return "antigravity_running: " + err.Error()
	}
	var diagnostic *accountDiagnostic
	if errors.As(err, &diagnostic) {
		payload, encodeErr := json.Marshal(map[string]any{"diagnostic": diagnostic.fields, "message": diagnostic.message})
		if encodeErr == nil {
			return "regravity:diagnostic:" + string(payload)
		}
	}
	return err.Error()
}
