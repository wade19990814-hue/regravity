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

//go:embed rehydrate_hook.cjs
var rehydrateNodeScript []byte

//go:embed rehydrate_hook.py
var rehydratePythonScript []byte

//go:embed rehydrate_hook.ps1
var rehydratePowerShellScript []byte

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

type hookGroup struct {
	Hooks []hookHandler `json:"hooks"`
}

type rehydrateHookEntry struct {
	Enabled       *bool       `json:"enabled,omitempty"`
	PreInvocation []hookGroup `json:"PreInvocation"`
}

type rehydrateRuntimeSpec struct {
	name       string
	scriptName string
	scriptBody []byte
	command    string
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

func detectRehydrateRuntime() (*rehydrateRuntimeSpec, error) {
	if probeExecutable("node", "--version") {
		return &rehydrateRuntimeSpec{
			name:       "node",
			scriptName: "regravity_compact_rehydrate.cjs",
			scriptBody: rehydrateNodeScript,
			command:    "node hooks/regravity_compact_rehydrate.cjs",
		}, nil
	}
	for _, candidate := range []struct {
		bin  string
		args []string
		cmd  string
	}{
		{"python3", []string{"--version"}, "python3 hooks/regravity_compact_rehydrate.py"},
		{"python", []string{"--version"}, "python hooks/regravity_compact_rehydrate.py"},
		{"py", []string{"-3", "--version"}, "py -3 hooks/regravity_compact_rehydrate.py"},
	} {
		if probeExecutable(candidate.bin, candidate.args...) {
			return &rehydrateRuntimeSpec{
				name:       "python",
				scriptName: "regravity_compact_rehydrate.py",
				scriptBody: rehydratePythonScript,
				command:    candidate.cmd,
			}, nil
		}
	}
	if runtime.GOOS == "windows" {
		if probeExecutable("pwsh", "-NoProfile", "-Command", "exit 0") {
			return &rehydrateRuntimeSpec{
				name:       "powershell",
				scriptName: "regravity_compact_rehydrate.ps1",
				scriptBody: rehydratePowerShellScript,
				command:    "pwsh -NoProfile -NonInteractive -File hooks/regravity_compact_rehydrate.ps1",
			}, nil
		}
		if probeExecutable("powershell.exe", "-NoProfile", "-Command", "exit 0") {
			return &rehydrateRuntimeSpec{
				name:       "powershell",
				scriptName: "regravity_compact_rehydrate.ps1",
				scriptBody: rehydratePowerShellScript,
				command:    "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File hooks/regravity_compact_rehydrate.ps1",
			}, nil
		}
	}
	return nil, errors.New("no supported runtime (Node.js, Python, or PowerShell) found for context recovery hook")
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

func writeFileAtomically(targetPath string, content []byte, perm os.FileMode) error {
	dir := filepath.Dir(targetPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, ".regravity-tmp-*")
	if err != nil {
		return err
	}
	tmpPath := tmp.Name()
	cleanup := true
	defer func() {
		if cleanup {
			_ = os.Remove(tmpPath)
		}
	}()
	if _, err := tmp.Write(content); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Chmod(perm); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	if err := os.Rename(tmpPath, targetPath); err != nil {
		return err
	}
	cleanup = false
	return nil
}

func inferRuntimeFromCommand(cmd string) (string, string) {
	lower := strings.ToLower(strings.TrimSpace(cmd))
	switch {
	case strings.Contains(lower, "regravity_compact_rehydrate.cjs"):
		return "node", "regravity_compact_rehydrate.cjs"
	case strings.Contains(lower, "regravity_compact_rehydrate.py"):
		return "python", "regravity_compact_rehydrate.py"
	case strings.Contains(lower, "regravity_compact_rehydrate.ps1"):
		return "powershell", "regravity_compact_rehydrate.ps1"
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
	if len(entry.PreInvocation) == 0 || len(entry.PreInvocation[0].Hooks) == 0 {
		return status, nil
	}
	rt, scriptName := inferRuntimeFromCommand(entry.PreInvocation[0].Hooks[0].Command)
	if scriptName == "" {
		return status, nil
	}
	scriptPath := filepath.Join(configDir, "hooks", scriptName)
	if info, statErr := os.Stat(scriptPath); statErr == nil && !info.IsDir() {
		status.Enabled = true
		status.Runtime = rt
		status.ScriptPath = scriptPath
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

	managedScripts := []string{
		"regravity_compact_rehydrate.cjs",
		"regravity_compact_rehydrate.py",
		"regravity_compact_rehydrate.ps1",
	}

	if !enabled {
		delete(root, RehydrateHookName)
		if existed {
			encoded, err := json.MarshalIndent(root, "", "  ")
			if err != nil {
				return nil, err
			}
			encoded = append(encoded, '\n')
			if err := writeFileAtomically(hooksPath, encoded, 0o600); err != nil {
				return nil, fmt.Errorf("cannot update %s: %w", hooksPath, err)
			}
		}
		for _, name := range managedScripts {
			_ = os.Remove(filepath.Join(hooksDir, name))
		}
		return &RehydrateStatus{Enabled: false, HooksPath: hooksPath}, nil
	}

	spec, err := detectRehydrateRuntime()
	if err != nil {
		return nil, err
	}
	scriptPath := filepath.Join(hooksDir, spec.scriptName)
	if err := writeFileAtomically(scriptPath, spec.scriptBody, 0o700); err != nil {
		return nil, fmt.Errorf("cannot write hook script %s: %w", scriptPath, err)
	}
	enabledFlag := true
	entryBytes, err := json.Marshal(rehydrateHookEntry{
		Enabled: &enabledFlag,
		PreInvocation: []hookGroup{{Hooks: []hookHandler{{
			Type:    "command",
			Command: spec.command,
			Timeout: 10,
		}}}},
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
	if err := writeFileAtomically(hooksPath, encoded, 0o600); err != nil {
		return nil, fmt.Errorf("cannot write %s: %w", hooksPath, err)
	}
	for _, name := range managedScripts {
		if name != spec.scriptName {
			_ = os.Remove(filepath.Join(hooksDir, name))
		}
	}

	return &RehydrateStatus{
		Enabled:    true,
		Runtime:    spec.name,
		HooksPath:  hooksPath,
		ScriptPath: scriptPath,
	}, nil
}
