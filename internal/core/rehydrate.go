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

type rehydrateHookEntry struct {
	Enabled       *bool         `json:"enabled,omitempty"`
	PreInvocation []hookHandler `json:"PreInvocation"`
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

type rehydrateProbe struct {
	bin  string
	args []string
	cmd  string
}

type rehydrateRuntimeEntry struct {
	name        string
	scriptName  string
	scriptBody  []byte
	windowsOnly bool
	probes      []rehydrateProbe
}

var rehydrateRuntimes = []rehydrateRuntimeEntry{
	{
		name:       "node",
		scriptName: "regravity_compact_rehydrate.cjs",
		scriptBody: rehydrateNodeScript,
		probes: []rehydrateProbe{
			{"node", []string{"--version"}, "node hooks/regravity_compact_rehydrate.cjs"},
		},
	},
	{
		name:       "python",
		scriptName: "regravity_compact_rehydrate.py",
		scriptBody: rehydratePythonScript,
		probes: []rehydrateProbe{
			{"python3", []string{"--version"}, "python3 hooks/regravity_compact_rehydrate.py"},
			{"python", []string{"--version"}, "python hooks/regravity_compact_rehydrate.py"},
			{"py", []string{"-3", "--version"}, "py -3 hooks/regravity_compact_rehydrate.py"},
		},
	},
	{
		name:        "powershell",
		scriptName:  "regravity_compact_rehydrate.ps1",
		scriptBody:  rehydratePowerShellScript,
		windowsOnly: true,
		probes: []rehydrateProbe{
			{"pwsh", []string{"-NoProfile", "-Command", "exit 0"}, "pwsh -NoProfile -NonInteractive -File hooks/regravity_compact_rehydrate.ps1"},
			{"powershell.exe", []string{"-NoProfile", "-Command", "exit 0"}, "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File hooks/regravity_compact_rehydrate.ps1"},
		},
	},
}

func detectRehydrateRuntime() (*rehydrateRuntimeSpec, error) {
	for _, rt := range rehydrateRuntimes {
		if rt.windowsOnly && runtime.GOOS != "windows" {
			continue
		}
		for _, p := range rt.probes {
			if probeExecutable(p.bin, p.args...) {
				return &rehydrateRuntimeSpec{
					name:       rt.name,
					scriptName: rt.scriptName,
					scriptBody: rt.scriptBody,
					command:    p.cmd,
				}, nil
			}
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

func inferRuntimeFromCommand(cmd string) (string, string) {
	lower := strings.ToLower(strings.TrimSpace(cmd))
	for _, rt := range rehydrateRuntimes {
		if strings.Contains(lower, rt.scriptName) {
			return rt.name, rt.scriptName
		}
	}
	return "", ""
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
	if info, statErr := os.Stat(scriptPath); statErr == nil && !info.IsDir() {
		status.Enabled = true
		status.Runtime = rt
		status.ScriptPath = scriptPath
	}
	return status, nil
}

// RefreshRehydrateIfEnabled atomically updates an already-enabled Regravity
// rehydrate hook script on disk when its contents lag behind the embedded
// version in this binary. Disabled, unconfigured, or symlinked scripts are
// never touched.
func (s *Service) RefreshRehydrateIfEnabled() (*RehydrateStatus, error) {
	status, err := s.GetRehydrateStatus()
	if err != nil || status == nil || !status.Enabled || status.ScriptPath == "" {
		return status, err
	}
	var expectedBody []byte
	for _, rt := range rehydrateRuntimes {
		if rt.name == status.Runtime && filepath.Base(status.ScriptPath) == rt.scriptName {
			expectedBody = rt.scriptBody
			break
		}
	}
	if len(expectedBody) == 0 {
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
	if bytes.Equal(current, expectedBody) {
		return status, nil
	}
	if werr := writeBytesAtomically(status.ScriptPath, expectedBody, 0o700); werr != nil {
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
		for _, rt := range rehydrateRuntimes {
			_ = os.Remove(filepath.Join(hooksDir, rt.scriptName))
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
	for _, rt := range rehydrateRuntimes {
		if rt.scriptName != spec.scriptName {
			_ = os.Remove(filepath.Join(hooksDir, rt.scriptName))
		}
	}

	return &RehydrateStatus{
		Enabled:    true,
		Runtime:    spec.name,
		HooksPath:  hooksPath,
		ScriptPath: scriptPath,
	}, nil
}
