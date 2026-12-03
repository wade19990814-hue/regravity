package app

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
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
	ctx              context.Context
	cancelWindow     context.CancelFunc
	svc              *core.Service
	appDir           string
	mu               sync.Mutex
	opMu             sync.Mutex
	logs             []string
	progress         func(stage, detail string)
	offered          *selfupdate.Release
	cancelDownload   context.CancelFunc
	installing       bool
	closeAfterUpdate bool
	closing          bool
	readyOnce        sync.Once
	usageOnce        sync.Once
	usageSvc         *tokenusage.Service
	usageErr         error
	sessionsOnce     sync.Once
	sessionsSvc      *sessions.Service
	sessionsErr      error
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

func (a *App) appendLog(msg string) {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.logs = append(a.logs, msg)
	if len(a.logs) > 400 {
		a.logs = a.logs[len(a.logs)-400:]
	}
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
	st, err := a.svc.GetStatus(filepath.Clean(path))
	if err != nil {
		return nil, err
	}
	a.mu.Lock()
	a.appDir = st.AppDir
	a.mu.Unlock()
	return st, nil
}

// ApplyLocale installs a language pack, replacing whatever patch is present.
func (a *App) ApplyLocale(locale string, confirmed, force bool) (*core.ApplyResult, error) {
	return a.applyCustomization(locale, nil, nil, nil, confirmed, force)
}

// ApplyCustomization installs a language pack with the selected features.
func (a *App) ApplyCustomization(locale string, sessionMetrics, effortSlider, floatingHud, confirmed, force bool) (*core.ApplyResult, error) {
	return a.applyCustomization(locale, &sessionMetrics, &effortSlider, &floatingHud, confirmed, force)
}

func (a *App) operationOptions(force bool) core.Options {
	return core.Options{
		AppDir:        a.currentDir(),
		Restart:       true,
		Force:         force,
		RequireClosed: true,
	}
}

func (a *App) applyCustomization(locale string, sessionMetrics, effortSlider, floatingHud *bool, confirmed, force bool) (*core.ApplyResult, error) {
	if !confirmed {
		return nil, errors.New(confirmationRequired)
	}
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	opts := a.operationOptions(force)
	opts.Locale = locale
	opts.SessionMetrics = sessionMetrics
	opts.EffortSlider = effortSlider
	opts.FloatingHud = floatingHud
	result, err := a.svc.ApplyLocale(opts)
	for _, note := range a.svc.Notes() {
		a.appendLog("note: " + note)
	}
	if err != nil {
		a.appendLog("error: " + err.Error())
		return nil, err
	}
	a.appendLog(fmt.Sprintf("applied %s (%s)", result.LocaleName, result.Locale))
	return result, nil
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
	result, err := a.svc.RestoreOfficial(a.operationOptions(force))
	for _, note := range a.svc.Notes() {
		a.appendLog("note: " + note)
	}
	if err != nil {
		a.appendLog("error: " + err.Error())
		return nil, err
	}
	a.appendLog("restored the official English build")
	return result, nil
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
	return a.svc.GetRehydrateStatus()
}

// SetCompactRehydrate installs or removes the Post-Compact Rehydration hook
// without modifying app.asar or restarting Antigravity.
func (a *App) SetCompactRehydrate(enabled bool) (*core.RehydrateStatus, error) {
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	status, err := a.svc.SetRehydrateEnabled(enabled)
	if err != nil {
		a.appendLog("error: " + err.Error())
		return nil, err
	}
	if status.Enabled {
		a.appendLog(fmt.Sprintf("enabled context recovery hook (%s)", status.Runtime))
	} else {
		a.appendLog("disabled context recovery hook")
	}
	return status, nil
}

// GetLogs returns the diagnostics collected in this session.
func (a *App) GetLogs() []string {
	a.mu.Lock()
	defer a.mu.Unlock()
	out := make([]string, len(a.logs))
	copy(out, a.logs)
	return out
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
