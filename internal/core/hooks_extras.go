package core

import (
	"bytes"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
)

const (
	SafetyGuardHookName      = "regravity-safety-guard"
	TaskNotifyHookName       = "regravity-task-notify"
	safetyGuardScriptName    = "regravity_safety_guard.cjs"
	taskNotifyScriptName     = "regravity_task_notify.cjs"
	hookExtrasSettingsName   = "regravity_hooks_settings.json"
	safetyGuardToolMatcher   = "run_command|write_file|edit_file|replace_file_content|multi_replace_file_content|write_to_file|read_file|view_file"
	defaultNotifyMinDuration = 30
)

//go:embed safety_guard_hook.cjs
var safetyGuardNodeScript []byte

//go:embed task_notify_hook.cjs
var taskNotifyNodeScript []byte

// HookExtrasConfig configures the zero-patch Stop notification and PreToolUse safety guard hooks.
type HookExtrasConfig struct {
	NotifyOnComplete       bool `json:"notifyOnComplete"`
	NotifyMinSeconds       int  `json:"notifyMinSeconds"`
	NotifySound            bool `json:"notifySound"`
	GuardDangerousCommands bool `json:"guardDangerousCommands"`
	GuardSensitiveFiles    bool `json:"guardSensitiveFiles"`
}

// HookExtrasStatus reports the current state of the optional Stop and PreToolUse hooks.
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

type taskNotifyHookEntry struct {
	Enabled *bool         `json:"enabled,omitempty"`
	Stop    []hookHandler `json:"Stop"`
}

type hookExtrasSettingsDisk struct {
	Version                int   `json:"version"`
	NotifyOnComplete       bool  `json:"notifyOnComplete"`
	NotifyMinSeconds       *int  `json:"notifyMinSeconds,omitempty"`
	NotifySound            *bool `json:"notifySound,omitempty"`
	GuardDangerousCommands bool  `json:"guardDangerousCommands"`
	GuardSensitiveFiles    bool  `json:"guardSensitiveFiles"`
}

func clampNotifySeconds(v int) int {
	if v < 0 {
		return 0
	}
	if v > 600 {
		return 600
	}
	return v
}

func readHookExtrasSettings(settingsPath string) HookExtrasConfig {
	cfg := HookExtrasConfig{
		NotifyMinSeconds: defaultNotifyMinDuration,
		NotifySound:      true,
	}
	raw, err := os.ReadFile(settingsPath)
	if err != nil {
		return cfg
	}
	var disk hookExtrasSettingsDisk
	if err := json.Unmarshal(raw, &disk); err != nil {
		return cfg
	}
	cfg.NotifyOnComplete = disk.NotifyOnComplete
	if disk.NotifyMinSeconds != nil {
		cfg.NotifyMinSeconds = clampNotifySeconds(*disk.NotifyMinSeconds)
	}
	if disk.NotifySound != nil {
		cfg.NotifySound = *disk.NotifySound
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
		status.NotifyOnComplete = false
		status.GuardDangerousCommands = false
		status.GuardSensitiveFiles = false
		return status, err
	}

	notifyActive := false
	if rawNotify, ok := root[TaskNotifyHookName]; ok {
		var entry taskNotifyHookEntry
		if json.Unmarshal(rawNotify, &entry) == nil && (entry.Enabled == nil || *entry.Enabled) && len(entry.Stop) > 0 {
			if info, statErr := os.Stat(filepath.Join(hooksDir, taskNotifyScriptName)); statErr == nil && !info.IsDir() {
				notifyActive = true
			}
		}
	}
	if !notifyActive {
		status.NotifyOnComplete = false
	}

	guardActive := false
	if rawGuard, ok := root[SafetyGuardHookName]; ok {
		var entry safetyGuardHookEntry
		if json.Unmarshal(rawGuard, &entry) == nil && (entry.Enabled == nil || *entry.Enabled) && len(entry.PreToolUse) > 0 {
			if info, statErr := os.Stat(filepath.Join(hooksDir, safetyGuardScriptName)); statErr == nil && !info.IsDir() {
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

// RefreshHookExtrasIfEnabled atomically updates enabled safety_guard / task_notify scripts when embedded bytes change.
func (s *Service) RefreshHookExtrasIfEnabled() (*HookExtrasStatus, error) {
	status, err := s.GetHookExtrasStatus()
	if err != nil || status == nil {
		return status, err
	}
	configDir, dirErr := s.resolveHooksConfigDir()
	if dirErr != nil {
		return status, nil
	}
	hooksDir := filepath.Join(configDir, "hooks")
	refreshOne := func(active bool, name string, expected []byte) {
		if !active {
			return
		}
		p := filepath.Join(hooksDir, name)
		linfo, lerr := os.Lstat(p)
		if lerr != nil || !linfo.Mode().IsRegular() {
			return
		}
		cur, rerr := os.ReadFile(p)
		if rerr == nil && !bytes.Equal(cur, expected) {
			_ = writeBytesAtomically(p, expected, 0o700)
		}
	}
	refreshOne(status.NotifyOnComplete, taskNotifyScriptName, taskNotifyNodeScript)
	refreshOne(status.GuardDangerousCommands || status.GuardSensitiveFiles, safetyGuardScriptName, safetyGuardNodeScript)
	return status, nil
}

// SetHookExtras installs, updates, or removes the optional Stop and PreToolUse hooks in ~/.gemini/config/hooks.json.
func (s *Service) SetHookExtras(cfg HookExtrasConfig) (*HookExtrasStatus, error) {
	configDir, err := s.resolveHooksConfigDir()
	if err != nil {
		return nil, err
	}
	cfg.NotifyMinSeconds = clampNotifySeconds(cfg.NotifyMinSeconds)
	wantNotify := cfg.NotifyOnComplete
	wantGuard := cfg.GuardDangerousCommands || cfg.GuardSensitiveFiles

	if (wantNotify || wantGuard) && !probeExecutable("node", "--version") {
		return nil, errors.New("Node.js runtime not found for safety guard / notification hooks")
	}

	hooksPath := filepath.Join(configDir, "hooks.json")
	hooksDir := filepath.Join(configDir, "hooks")
	root, existed, err := readHooksJSON(hooksPath)
	if err != nil {
		return nil, err
	}

	settingsPath := filepath.Join(hooksDir, hookExtrasSettingsName)
	minSec := cfg.NotifyMinSeconds
	sound := cfg.NotifySound
	settingsBytes, err := json.MarshalIndent(hookExtrasSettingsDisk{
		Version:                1,
		NotifyOnComplete:       cfg.NotifyOnComplete,
		NotifyMinSeconds:       &minSec,
		NotifySound:            &sound,
		GuardDangerousCommands: cfg.GuardDangerousCommands,
		GuardSensitiveFiles:    cfg.GuardSensitiveFiles,
	}, "", "  ")
	if err != nil {
		return nil, err
	}
	settingsBytes = append(settingsBytes, '\n')

	if wantNotify || wantGuard {
		if err := writeBytesAtomically(settingsPath, settingsBytes, 0o600); err != nil {
			return nil, fmt.Errorf("cannot write hook settings %s: %w", settingsPath, err)
		}
	} else {
		_ = os.Remove(settingsPath)
	}

	enabledFlag := true
	if wantNotify {
		scriptPath := filepath.Join(hooksDir, taskNotifyScriptName)
		if err := writeBytesAtomically(scriptPath, taskNotifyNodeScript, 0o700); err != nil {
			return nil, fmt.Errorf("cannot write hook script %s: %w", scriptPath, err)
		}
		rawEntry, err := json.Marshal(taskNotifyHookEntry{
			Enabled: &enabledFlag,
			Stop: []hookHandler{{
				Type:    "command",
				Command: "node hooks/" + taskNotifyScriptName,
				Timeout: 5,
			}},
		})
		if err != nil {
			return nil, err
		}
		root[TaskNotifyHookName] = rawEntry
	} else {
		delete(root, TaskNotifyHookName)
		_ = os.Remove(filepath.Join(hooksDir, taskNotifyScriptName))
	}

	if wantGuard {
		scriptPath := filepath.Join(hooksDir, safetyGuardScriptName)
		if err := writeBytesAtomically(scriptPath, safetyGuardNodeScript, 0o700); err != nil {
			return nil, fmt.Errorf("cannot write hook script %s: %w", scriptPath, err)
		}
		rawEntry, err := json.Marshal(safetyGuardHookEntry{
			Enabled: &enabledFlag,
			PreToolUse: []preToolMatcherGroup{{
				Matcher: safetyGuardToolMatcher,
				Hooks: []hookHandler{{
					Type:    "command",
					Command: "node hooks/" + safetyGuardScriptName,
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
