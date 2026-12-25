package core

import (
	"bytes"
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

// RehydrateHookName is the top-level entry key Regravity manages inside
// ~/.gemini/config/hooks.json. Every other entry in that file is preserved.
const RehydrateHookName = "regravity-compact-rehydrate"

const (
	rehydrateScriptName  = "regravity_compact_rehydrate.cjs"
	rehydrateWrapperName = "regravity_compact_rehydrate.cmd"
)

// @compat(since: v5.12.1, retire-after: v5.18) Auto-migrate legacy Python/PowerShell hooks.
var legacyRehydrateScripts = []string{
	"regravity_compact_rehydrate.py",
	"regravity_compact_rehydrate.ps1",
}

//go:embed rehydrate_hook.cjs
var rehydrateNodeScript []byte

// RehydrateStatus reports the state of the zero-intrusion Post-Compact
// Rehydration PreInvocation hook.
type RehydrateStatus struct {
	Enabled    bool   `json:"enabled"`
	Runtime    string `json:"runtime"`
	HooksPath  string `json:"hooksPath"`
	ScriptPath string `json:"scriptPath"`
}

type hookHandler struct {
	Type    string `json:"type"`
	Command string `json:"command"`
	Timeout int    `json:"timeout,omitempty"`
}

type rehydrateHookEntry struct {
	Enabled       *bool         `json:"enabled,omitempty"`
	PreInvocation []hookHandler `json:"PreInvocation"`
}

type rehydrateRuntimeSpec struct {
	name        string
	scriptName  string
	scriptBody  []byte
	wrapperName string
	wrapperBody []byte
	command     string
}

func defaultGeminiConfigDir() (string, error) {
	home, err := os.UserHomeDir()
	if err != nil || strings.TrimSpace(home) == "" {
		return "", errors.New("could not determine user home directory")
	}
	return filepath.Join(home, ".gemini", "config"), nil
}

func (s *Service) resolveHooksConfigDir() (string, error) {
	if strings.TrimSpace(s.HooksDir) != "" {
		return filepath.Clean(s.HooksDir), nil
	}
	return defaultGeminiConfigDir()
}

func probeExecutable(name string, args ...string) bool {
	bin, err := exec.LookPath(name)
	if err != nil || bin == "" {
		return false
	}
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, bin, args...)
	hideWindow(cmd)
	return cmd.Run() == nil
}

func findAntigravityElectronExe() string {
	if runtime.GOOS != "windows" {
		return ""
	}
	for _, dir := range PossibleAppDirs() {
		candidate := filepath.Join(dir, antigravityExe)
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			return candidate
		}
	}
	return ""
}

func buildElectronNodeWrapperFor(electronExe, scriptName string) []byte {
	return []byte(fmt.Sprintf("@echo off\r\nsetlocal\r\nset ELECTRON_RUN_AS_NODE=1\r\n\"%s\" \"%%~dp0%s\" %%*\r\n", electronExe, scriptName))
}

func detectNodeHookRuntime(scriptName, wrapperName string, scriptBody []byte, label string) (*rehydrateRuntimeSpec, error) {
	if probeExecutable("node", "--version") {
		return &rehydrateRuntimeSpec{
			name:       "node",
			scriptName: scriptName,
			scriptBody: scriptBody,
			command:    "node hooks/" + scriptName,
		}, nil
	}
	if exe := findAntigravityElectronExe(); exe != "" {
		return &rehydrateRuntimeSpec{
			name:        "electron-node",
			scriptName:  scriptName,
			scriptBody:  scriptBody,
			wrapperName: wrapperName,
			wrapperBody: buildElectronNodeWrapperFor(exe, scriptName),
			command:     "hooks/" + wrapperName,
		}, nil
	}
	return nil, fmt.Errorf("no Node.js runtime found for %s (install Node.js or Antigravity)", label)
}

func detectRehydrateRuntime() (*rehydrateRuntimeSpec, error) {
	return detectNodeHookRuntime(rehydrateScriptName, rehydrateWrapperName, rehydrateNodeScript, "context recovery hook")
}

func readHooksJSON(hooksPath string) (map[string]json.RawMessage, bool, error) {
	raw, err := os.ReadFile(hooksPath)
	if errors.Is(err, os.ErrNotExist) {
		return map[string]json.RawMessage{}, false, nil
	}
	if err != nil {
		return nil, false, fmt.Errorf("cannot read %s: %w", hooksPath, err)
	}
	trimmed := bytes.TrimSpace(bytes.TrimPrefix(raw, []byte{0xEF, 0xBB, 0xBF}))
	if len(trimmed) == 0 {
		return map[string]json.RawMessage{}, true, nil
	}
	var root map[string]json.RawMessage
	if err := json.Unmarshal(trimmed, &root); err != nil || root == nil {
		return nil, true, fmt.Errorf("invalid hooks configuration in %s; leaving it unchanged", hooksPath)
	}
	return root, true, nil
}

func inferRuntimeFromCommand(cmd string) (string, string) {
	lower := strings.ToLower(strings.TrimSpace(cmd))
	switch {
	case strings.Contains(lower, rehydrateScriptName):
		return "node", rehydrateScriptName
	case strings.Contains(lower, rehydrateWrapperName):
		return "electron-node", rehydrateScriptName
	case strings.Contains(lower, "regravity_compact_rehydrate.py"):
		return "legacy-python", "regravity_compact_rehydrate.py"
	case strings.Contains(lower, "regravity_compact_rehydrate.ps1"):
		return "legacy-powershell", "regravity_compact_rehydrate.ps1"
	default:
		return "", ""
	}
}

// GetRehydrateStatus inspects ~/.gemini/config/hooks.json (or Service.HooksDir)
// without modifying any files.
func (s *Service) GetRehydrateStatus() (*RehydrateStatus, error) {
	configDir, err := s.resolveHooksConfigDir()
	if err != nil {
		return nil, err
	}
	hooksPath := filepath.Join(configDir, "hooks.json")
	status := &RehydrateStatus{HooksPath: hooksPath}
	root, exists, err := readHooksJSON(hooksPath)
	if err != nil {
		return status, err
	}
	if !exists {
		return status, nil
	}
	rawEntry, ok := root[RehydrateHookName]
	if !ok {
		return status, nil
	}
	var entry rehydrateHookEntry
	if err := json.Unmarshal(rawEntry, &entry); err != nil {
		return status, nil
	}
	if entry.Enabled != nil && !*entry.Enabled {
		return status, nil
	}
	if len(entry.PreInvocation) == 0 {
		return status, nil
	}
	handler := entry.PreInvocation[0]
	if handler.Type != "" && handler.Type != "command" {
		return status, nil
	}
	rt, scriptName := inferRuntimeFromCommand(handler.Command)
	if scriptName == "" {
		return status, nil
	}
	scriptPath := filepath.Join(configDir, "hooks", scriptName)
	if rt == "electron-node" {
		wrapperPath := filepath.Join(configDir, "hooks", rehydrateWrapperName)
		if winfo, werr := os.Stat(wrapperPath); werr != nil || winfo.IsDir() {
			return status, nil
		}
	}
	if info, statErr := os.Stat(scriptPath); statErr == nil && !info.IsDir() {
		status.Enabled = true
		status.Runtime = rt
		status.ScriptPath = scriptPath
	}
	return status, nil
}

// RefreshRehydrateIfEnabled atomically updates an already-enabled Regravity
// rehydrate hook script on disk when its contents lag behind the embedded
// version in this binary, and migrates legacy Python/PowerShell hooks to the
// single Node runtime. Disabled, unconfigured, or symlinked scripts are never touched.
func (s *Service) RefreshRehydrateIfEnabled() (*RehydrateStatus, error) {
	status, err := s.GetRehydrateStatus()
	if err != nil || status == nil || !status.Enabled || status.ScriptPath == "" {
		return status, err
	}
	// Avoid double-firing PreInvocation when the companion plugin already runs
	// the exact same rehydrate hook.
	if pluginDir, perr := s.resolveCompanionPluginDir(); perr == nil && companionPluginHookEnabled(pluginDir, RehydrateHookName) {
		return s.SetRehydrateEnabled(false)
	}
	if strings.HasPrefix(status.Runtime, "legacy-") {
		return s.SetRehydrateEnabled(true)
	}
	if filepath.Base(status.ScriptPath) != rehydrateScriptName {
		return status, nil
	}
	linfo, lerr := os.Lstat(status.ScriptPath)
	if lerr != nil || !linfo.Mode().IsRegular() {
		return status, nil
	}
	current, rerr := os.ReadFile(status.ScriptPath)
	if rerr != nil {
		return status, fmt.Errorf("cannot read hook script: %w", rerr)
	}
	if bytes.Equal(current, rehydrateNodeScript) {
		return status, nil
	}
	if werr := writeBytesAtomically(status.ScriptPath, rehydrateNodeScript, 0o700); werr != nil {
		return status, fmt.Errorf("cannot refresh hook script %s: %w", status.ScriptPath, werr)
	}
	return status, nil
}

// SetRehydrateEnabled installs or removes the Regravity Post-Compact Rehydrate
// PreInvocation hook while strictly preserving all unrelated entries in hooks.json.
func (s *Service) SetRehydrateEnabled(enabled bool) (*RehydrateStatus, error) {
	configDir, err := s.resolveHooksConfigDir()
	if err != nil {
		return nil, err
	}
	hooksPath := filepath.Join(configDir, "hooks.json")
	hooksDir := filepath.Join(configDir, "hooks")
	root, existed, err := readHooksJSON(hooksPath)
	if err != nil {
		return nil, err
	}

	if !enabled {
		delete(root, RehydrateHookName)
		if existed {
			encoded, err := json.MarshalIndent(root, "", "  ")
			if err != nil {
				return nil, err
			}
			encoded = append(encoded, '\n')
			if err := writeBytesAtomically(hooksPath, encoded, 0o600); err != nil {
				return nil, fmt.Errorf("cannot update %s: %w", hooksPath, err)
			}
		}
		for _, name := range append([]string{rehydrateScriptName, rehydrateWrapperName}, legacyRehydrateScripts...) {
			_ = os.Remove(filepath.Join(hooksDir, name))
		}
		return &RehydrateStatus{Enabled: false, HooksPath: hooksPath}, nil
	}

	spec, err := detectRehydrateRuntime()
	if err != nil {
		return nil, err
	}
	scriptPath := filepath.Join(hooksDir, spec.scriptName)
	if err := writeBytesAtomically(scriptPath, spec.scriptBody, 0o700); err != nil {
		return nil, fmt.Errorf("cannot write hook script %s: %w", scriptPath, err)
	}
	if spec.wrapperName != "" && len(spec.wrapperBody) > 0 {
		wrapperPath := filepath.Join(hooksDir, spec.wrapperName)
		if err := writeBytesAtomically(wrapperPath, spec.wrapperBody, 0o700); err != nil {
			return nil, fmt.Errorf("cannot write hook wrapper %s: %w", wrapperPath, err)
		}
	} else {
		_ = os.Remove(filepath.Join(hooksDir, rehydrateWrapperName))
	}
	enabledFlag := true
	entryBytes, err := json.Marshal(rehydrateHookEntry{
		Enabled: &enabledFlag,
		PreInvocation: []hookHandler{{
			Type:    "command",
			Command: spec.command,
			Timeout: 10,
		}},
	})
	if err != nil {
		return nil, err
	}
	root[RehydrateHookName] = entryBytes
	encoded, err := json.MarshalIndent(root, "", "  ")
	if err != nil {
		return nil, err
	}
	encoded = append(encoded, '\n')
	if err := writeBytesAtomically(hooksPath, encoded, 0o600); err != nil {
		return nil, fmt.Errorf("cannot write %s: %w", hooksPath, err)
	}
	for _, legacy := range legacyRehydrateScripts {
		_ = os.Remove(filepath.Join(hooksDir, legacy))
	}
	// If the companion plugin is also installed with the same hook enabled,
	// turn off the plugin's copy so PreInvocation never fires twice.
	if pluginDir, perr := s.resolveCompanionPluginDir(); perr == nil && companionPluginHookEnabled(pluginDir, RehydrateHookName) {
		setCompanionPluginHookEnabled(pluginDir, RehydrateHookName, false)
	}

	return &RehydrateStatus{
		Enabled:    true,
		Runtime:    spec.name,
		HooksPath:  hooksPath,
		ScriptPath: scriptPath,
	}, nil
}
