package core

import (
	"bytes"
	_ "embed"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

const (
	SafetyGuardHookName    = "regravity-safety-guard"
	safetyGuardScriptName  = "regravity_safety_guard.cjs"
	safetyGuardWrapperName = "regravity_safety_guard.cmd"
	// @compat(since: v5.12.1, retire-after: v5.18) Prune retired Stop notification hook from v5.11–v5.12 installs.
	legacyTaskNotifyHookName   = "regravity-task-notify"
	legacyTaskNotifyScriptName = "regravity_task_notify.cjs"
	hookExtrasSettingsName     = "regravity_hooks_settings.json"
	safetyGuardToolMatcher     = "run_command|write_file|edit_file|replace_file_content|multi_replace_file_content|write_to_file|read_file|view_file"
)

//go:embed safety_guard_hook.cjs
var safetyGuardNodeScript []byte

// HookExtrasConfig configures the zero-patch PreToolUse safety guard hooks.
type HookExtrasConfig struct {
	GuardDangerousCommands bool `json:"guardDangerousCommands"`
	GuardSensitiveFiles    bool `json:"guardSensitiveFiles"`
}

// HookExtrasStatus reports the current state of the optional PreToolUse safety guard hooks.
type HookExtrasStatus struct {
	HookExtrasConfig
	HooksPath string `json:"hooksPath"`
}

type preToolMatcherGroup struct {
	Matcher string        `json:"matcher"`
	Hooks   []hookHandler `json:"hooks"`
}

type safetyGuardHookEntry struct {
	Enabled    *bool                 `json:"enabled,omitempty"`
	PreToolUse []preToolMatcherGroup `json:"PreToolUse"`
}

type hookExtrasSettingsDisk struct {
	Version                int  `json:"version"`
	GuardDangerousCommands bool `json:"guardDangerousCommands"`
	GuardSensitiveFiles    bool `json:"guardSensitiveFiles"`
}

func readHookExtrasSettings(settingsPath string) HookExtrasConfig {
	var cfg HookExtrasConfig
	raw, err := os.ReadFile(settingsPath)
	if err != nil {
		return cfg
	}
	var disk hookExtrasSettingsDisk
	if err := json.Unmarshal(raw, &disk); err != nil {
		return cfg
	}
	cfg.GuardDangerousCommands = disk.GuardDangerousCommands
	cfg.GuardSensitiveFiles = disk.GuardSensitiveFiles
	return cfg
}

// GetHookExtrasStatus inspects ~/.gemini/config/hooks.json and hooks/regravity_hooks_settings.json without modifying files.
func (s *Service) GetHookExtrasStatus() (*HookExtrasStatus, error) {
	configDir, err := s.resolveHooksConfigDir()
	if err != nil {
		return nil, err
	}
	hooksPath := filepath.Join(configDir, "hooks.json")
	hooksDir := filepath.Join(configDir, "hooks")
	cfg := readHookExtrasSettings(filepath.Join(hooksDir, hookExtrasSettingsName))
	status := &HookExtrasStatus{
		HookExtrasConfig: cfg,
		HooksPath:        hooksPath,
	}

	root, exists, err := readHooksJSON(hooksPath)
	if err != nil || !exists {
		status.GuardDangerousCommands = false
		status.GuardSensitiveFiles = false
		return status, err
	}

	guardActive := false
	if rawGuard, ok := root[SafetyGuardHookName]; ok {
		var entry safetyGuardHookEntry
		if json.Unmarshal(rawGuard, &entry) == nil && (entry.Enabled == nil || *entry.Enabled) && len(entry.PreToolUse) > 0 {
			scriptOK := false
			if info, statErr := os.Stat(filepath.Join(hooksDir, safetyGuardScriptName)); statErr == nil && !info.IsDir() {
				scriptOK = true
			}
			wrapperOK := true
			if len(entry.PreToolUse[0].Hooks) > 0 && strings.Contains(strings.ToLower(entry.PreToolUse[0].Hooks[0].Command), safetyGuardWrapperName) {
				if winfo, werr := os.Stat(filepath.Join(hooksDir, safetyGuardWrapperName)); werr != nil || winfo.IsDir() {
					wrapperOK = false
				}
			}
			if scriptOK && wrapperOK {
				guardActive = true
			}
		}
	}
	if !guardActive {
		status.GuardDangerousCommands = false
		status.GuardSensitiveFiles = false
	}
	return status, nil
}

// cleanupRetiredTaskNotifyHook removes the retired Stop notification hook entry and script
// from existing user installations so it does not keep firing in the background.
func cleanupRetiredTaskNotifyHook(configDir string, guardActive bool) {
	hooksPath := filepath.Join(configDir, "hooks.json")
	hooksDir := filepath.Join(configDir, "hooks")

	if root, exists, err := readHooksJSON(hooksPath); err == nil && exists {
		if _, hasLegacy := root[legacyTaskNotifyHookName]; hasLegacy {
			delete(root, legacyTaskNotifyHookName)
			if encoded, mErr := json.MarshalIndent(root, "", "  "); mErr == nil {
				encoded = append(encoded, '\n')
				_ = writeBytesAtomically(hooksPath, encoded, 0o600)
			}
		}
	}

	legacyScript := filepath.Join(hooksDir, legacyTaskNotifyScriptName)
	if linfo, err := os.Lstat(legacyScript); err == nil && linfo.Mode().IsRegular() {
		_ = os.Remove(legacyScript)
	}

	if !guardActive {
		settingsPath := filepath.Join(hooksDir, hookExtrasSettingsName)
		if linfo, err := os.Lstat(settingsPath); err == nil && linfo.Mode().IsRegular() {
			_ = os.Remove(settingsPath)
		}
	}
}

// RefreshHookExtrasIfEnabled atomically updates enabled safety_guard scripts when embedded bytes change
// and cleans up the retired Stop task-notify hook if still present from an earlier release.
func (s *Service) RefreshHookExtrasIfEnabled() (*HookExtrasStatus, error) {
	status, err := s.GetHookExtrasStatus()
	if err != nil || status == nil {
		return status, err
	}
	configDir, dirErr := s.resolveHooksConfigDir()
	if dirErr != nil {
		return status, nil
	}
	guardActive := status.GuardDangerousCommands || status.GuardSensitiveFiles
	cleanupRetiredTaskNotifyHook(configDir, guardActive)

	if guardActive {
		p := filepath.Join(configDir, "hooks", safetyGuardScriptName)
		if linfo, lerr := os.Lstat(p); lerr == nil && linfo.Mode().IsRegular() {
			if cur, rerr := os.ReadFile(p); rerr == nil && !bytes.Equal(cur, safetyGuardNodeScript) {
				_ = writeBytesAtomically(p, safetyGuardNodeScript, 0o700)
			}
		}
		// Keep registered PreToolUse tool matcher synchronized with safetyGuardToolMatcher.
		hooksPath := filepath.Join(configDir, "hooks.json")
		if root, exists, rerr := readHooksJSON(hooksPath); rerr == nil && exists {
			if rawGuard, ok := root[SafetyGuardHookName]; ok {
				var entry safetyGuardHookEntry
				if json.Unmarshal(rawGuard, &entry) == nil && len(entry.PreToolUse) > 0 && entry.PreToolUse[0].Matcher != safetyGuardToolMatcher {
					entry.PreToolUse[0].Matcher = safetyGuardToolMatcher
					if updated, merr := json.Marshal(entry); merr == nil {
						root[SafetyGuardHookName] = updated
						if encoded, eerr := json.MarshalIndent(root, "", "  "); eerr == nil {
							encoded = append(encoded, '\n')
							_ = writeBytesAtomically(hooksPath, encoded, 0o600)
						}
					}
				}
			}
		}
	}
	return status, nil
}

// SetHookExtras installs, updates, or removes the optional PreToolUse safety guard hooks in ~/.gemini/config/hooks.json.
func (s *Service) SetHookExtras(cfg HookExtrasConfig) (*HookExtrasStatus, error) {
	configDir, err := s.resolveHooksConfigDir()
	if err != nil {
		return nil, err
	}
	wantGuard := cfg.GuardDangerousCommands || cfg.GuardSensitiveFiles

	var guardSpec *rehydrateRuntimeSpec
	if wantGuard {
		guardSpec, err = detectNodeHookRuntime(safetyGuardScriptName, safetyGuardWrapperName, safetyGuardNodeScript, "safety guard hooks")
		if err != nil {
			return nil, err
		}
	}

	hooksPath := filepath.Join(configDir, "hooks.json")
	hooksDir := filepath.Join(configDir, "hooks")
	root, existed, err := readHooksJSON(hooksPath)
	if err != nil {
		return nil, err
	}

	// Always prune the retired Stop task-notify hook if present.
	delete(root, legacyTaskNotifyHookName)
	if linfo, lerr := os.Lstat(filepath.Join(hooksDir, legacyTaskNotifyScriptName)); lerr == nil && linfo.Mode().IsRegular() {
		_ = os.Remove(filepath.Join(hooksDir, legacyTaskNotifyScriptName))
	}

	settingsPath := filepath.Join(hooksDir, hookExtrasSettingsName)
	settingsBytes, err := json.MarshalIndent(hookExtrasSettingsDisk{
		Version:                1,
		GuardDangerousCommands: cfg.GuardDangerousCommands,
		GuardSensitiveFiles:    cfg.GuardSensitiveFiles,
	}, "", "  ")
	if err != nil {
		return nil, err
	}
	settingsBytes = append(settingsBytes, '\n')

	if wantGuard {
		if err := writeBytesAtomically(settingsPath, settingsBytes, 0o600); err != nil {
			return nil, fmt.Errorf("cannot write hook settings %s: %w", settingsPath, err)
		}
	} else {
		_ = os.Remove(settingsPath)
	}

	enabledFlag := true
	if wantGuard {
		scriptPath := filepath.Join(hooksDir, guardSpec.scriptName)
		if err := writeBytesAtomically(scriptPath, guardSpec.scriptBody, 0o700); err != nil {
			return nil, fmt.Errorf("cannot write hook script %s: %w", scriptPath, err)
		}
		if guardSpec.wrapperName != "" && len(guardSpec.wrapperBody) > 0 {
			wrapperPath := filepath.Join(hooksDir, guardSpec.wrapperName)
			if err := writeBytesAtomically(wrapperPath, guardSpec.wrapperBody, 0o700); err != nil {
				return nil, fmt.Errorf("cannot write hook wrapper %s: %w", wrapperPath, err)
			}
		} else {
			_ = os.Remove(filepath.Join(hooksDir, safetyGuardWrapperName))
		}
		rawEntry, err := json.Marshal(safetyGuardHookEntry{
			Enabled: &enabledFlag,
			PreToolUse: []preToolMatcherGroup{{
				Matcher: safetyGuardToolMatcher,
				Hooks: []hookHandler{{
					Type:    "command",
					Command: guardSpec.command,
					Timeout: 5,
				}},
			}},
		})
		if err != nil {
			return nil, err
		}
		root[SafetyGuardHookName] = rawEntry
	} else {
		delete(root, SafetyGuardHookName)
		_ = os.Remove(filepath.Join(hooksDir, safetyGuardScriptName))
		_ = os.Remove(filepath.Join(hooksDir, safetyGuardWrapperName))
	}

	if existed || len(root) > 0 {
		encoded, err := json.MarshalIndent(root, "", "  ")
		if err != nil {
			return nil, err
		}
		encoded = append(encoded, '\n')
		if err := writeBytesAtomically(hooksPath, encoded, 0o600); err != nil {
			return nil, fmt.Errorf("cannot write %s: %w", hooksPath, err)
		}
	}

	return &HookExtrasStatus{
		HookExtrasConfig: cfg,
		HooksPath:        hooksPath,
	}, nil
}
