package app

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"regravity/internal/core"
)

// accountDiagnostic crosses the Wails Error boundary as tagged JSON. The
// original message remains available to older clients and unknown message keys.
type accountDiagnostic struct {
	message string
	fields  map[string]any
}

func (e *accountDiagnostic) Error() string { return e.message }

func accountError(key, message, detail string) error {
	return &accountDiagnostic{message, map[string]any{"key": key, "detail": detail}}
}

func isGoogleAccountAction(action string) bool {
	switch action {
	case "google-add", "google-capture", "google-complete-add", "google-switch", "google-remove", "google-resume", "google-rollback", "google-abandon":
		return true
	}
	return false
}

func (a *App) requireSelectedDir(expected string) (string, error) {
	dir := a.currentDir()
	if dir == "" || !strings.EqualFold(filepath.Clean(dir), filepath.Clean(expected)) {
		return "", accountError("installation_changed", "所选安装目录已更改。", "")
	}
	return dir, nil
}

// SetAccountModels applies just the provider setting to the selected installation.
func (a *App) SetAccountModels(expected string, enabled, force bool) (*core.ApplyResult, error) {
	if !a.opMu.TryLock() {
		return nil, errors.New("正在执行另一项操作。")
	}
	defer a.opMu.Unlock()
	dir, err := a.requireSelectedDir(expected)
	if err != nil {
		return nil, err
	}
	opts := a.operationOptions(force)
	opts.AppDir = dir
	opts.PreserveLanguage = true
	opts.AccountModels = &enabled
	return a.svc.ApplyLocale(opts)
}

func (a *App) ModelAccountAction(expected, action, value string) (map[string]any, error) {
	dir, err := a.requireSelectedDir(expected)
	if err != nil {
		return nil, err
	}
	if isGoogleAccountAction(action) {
		return googleAccountAction(a.ctx, dir, action, value)
	}
	result, err := modelAccountAction(a.ctx, dir, action, value)
	if err == nil && action == "status" && value == "" {
		addGoogleAccountStatus(dir, result)
	}
	return result, err
}

// GetGoogleAccountQuotas returns cached or freshly queried quota summaries for
// saved Google accounts. Pass an empty accountID to query all saved accounts.
func (a *App) GetGoogleAccountQuotas(expected, accountID string, forceRefresh bool) (map[string]any, error) {
	dir, err := a.requireSelectedDir(expected)
	if err != nil {
		return nil, err
	}
	return getGoogleAccountQuotas(a.ctx, dir, accountID, forceRefresh)
}

func providerDirectory(dir string) (string, error) {
	hash := sha256.Sum256([]byte(strings.ToLower(filepath.Clean(dir))))
	root, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(root, "Regravity", "models", hex.EncodeToString(hash[:12])), nil
}

func modelAccountAction(ctx context.Context, dir, action, value string) (map[string]any, error) {
	switch action {
	case "service-save", "service-remove", "service-list", "service-model", "service-model-settings", "service-test", "service-cancel-test", "service-detect-local":
	case "status", "list", "login", "add", "cancel-login", "switch", "select", "select-models", "logout", "google-quit", "restart", "routing-save", "routing-clear-cooldowns", "routing-restart":
	default:
		return nil, errors.New("未知的账号操作。")
	}
	directory, err := providerDirectory(dir)
	if err != nil {
		return nil, err
	}
	data, err := os.ReadFile(filepath.Join(directory, "control.json"))
	offline := map[string]any{"offline": true}
	if os.IsNotExist(err) {
		return offline, nil
	}
	if err != nil {
		return nil, err
	}
	var control struct {
		Port int
		Key  string
	}
	if err = json.Unmarshal(data, &control); err != nil {
		return nil, err
	}
	key, err := hex.DecodeString(control.Key)
	if err != nil || len(key) != 32 || control.Port < 1 || control.Port > 65535 {
		return nil, accountError("control_invalid", "账号管理连接无效，请重新打开 Antigravity。", "")
	}
	payload, err := json.Marshal(map[string]string{"action": action, "value": value})
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, "POST", fmt.Sprintf("http://127.0.0.1:%d/accounts", control.Port), bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+control.Key)
	req.Header.Set("Content-Type", "application/json")
	client := http.Client{Transport: &http.Transport{DisableKeepAlives: true}, Timeout: 11 * time.Minute, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	resp, err := client.Do(req)
	if err != nil {
		if action == "status" {
			return offline, nil
		}
		return nil, errors.New("无法联系 Antigravity，请检查它是否正在运行。")
	}
	defer resp.Body.Close()
	var result map[string]any
	if err = json.NewDecoder(io.LimitReader(resp.Body, 2<<20)).Decode(&result); err != nil {
		return nil, accountError("control_read", "读取 Antigravity 状态失败："+err.Error(), err.Error())
	}
	if resp.StatusCode != 200 {
		if msg, ok := result["error"].(string); ok {
			if diagnostic, ok := result["diagnostic"].(map[string]any); ok {
				return nil, &accountDiagnostic{msg, diagnostic}
			}
			return nil, errors.New(msg)
		}
		return nil, accountError("control_read", fmt.Sprintf("Antigravity 返回 HTTP %d", resp.StatusCode), fmt.Sprintf("HTTP %d", resp.StatusCode))
	}
	return result, nil
}
