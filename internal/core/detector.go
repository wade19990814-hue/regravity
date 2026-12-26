package core

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

// stateMarkerName is the file the tool writes to record which language it last
// installed.
const stateMarkerName = "regravity-state.json"

// @compat(since: v4.3, retire-after: v6.0) Pre-rename state markers read as a
// fallback so existing installs keep their recorded language, and removed once
// the current marker is written.
var legacyStateMarkerNames = []string{"antigravity-i18n-state.json", "polygravity-state.json", "antigravity-zh-state.json"}

const (
	antigravityExe         = "Antigravity.exe"
	gracefulTimeoutMs      = 30_000
	gracefulPollIntervalMs = 500
)

// ErrAntigravityNotFound reports that there is no installation at the requested location.
var ErrAntigravityNotFound = errors.New(
	"could not locate Antigravity installation. specify the path with --app-dir <path> or set ANTIGRAVITY_APP_DIR")

// paths addresses the installation the tool operates on.
type paths struct {
	AppDir          string
	ResourcesDir    string
	AsarPath        string
	CleanBackupPath string
	StatePath       string
}

// PossibleAppDirs lists where Antigravity may be installed, in priority order.
// ANTIGRAVITY_APP_DIR wins so a portable or non-default install can be targeted.
func PossibleAppDirs() []string {
	var dirs []string
	if v := os.Getenv("ANTIGRAVITY_APP_DIR"); v != "" {
		dirs = append(dirs, v)
	}
	localAppData := os.Getenv("LOCALAPPDATA")
	if localAppData == "" {
		if home, err := os.UserHomeDir(); err == nil {
			localAppData = filepath.Join(home, "AppData", "Local")
		}
	}
	programFiles := os.Getenv("ProgramFiles")
	if programFiles == "" {
		programFiles = `C:\Program Files`
	}
	programFilesX86 := os.Getenv("ProgramFiles(x86)")
	if programFilesX86 == "" {
		programFilesX86 = `C:\Program Files (x86)`
	}
	if localAppData != "" {
		dirs = append(dirs, filepath.Join(localAppData, "Programs", "antigravity"))
	}
	dirs = append(dirs,
		filepath.Join(programFiles, "Antigravity"),
		filepath.Join(programFilesX86, "Antigravity"))
	return dirs
}

// ResolveAppDir locates the installation without reading its archive contents.
func ResolveAppDir(appDir string) (string, error) {
	p, err := resolveAppPaths(appDir)
	if err != nil {
		return "", err
	}
	return p.AppDir, nil
}

// resolveAppPaths finds the installation, or reports why none was found.
func resolveAppPaths(customAppDir string) (*paths, error) {
	var appDir string
	if customAppDir != "" {
		appDir = customAppDir
	} else {
		for _, candidate := range PossibleAppDirs() {
			if dirExists(candidate) && fileExists(filepath.Join(candidate, "resources", "app.asar")) {
				appDir = candidate
				break
			}
			if dirExists(candidate) && fileExists(filepath.Join(candidate, "app.asar")) {
				appDir = candidate
				break
			}
		}
	}
	if appDir == "" || !dirExists(appDir) {
		return nil, ErrAntigravityNotFound
	}

	asarPath := filepath.Join(appDir, "resources", "app.asar")
	if !fileExists(asarPath) {
		alt := filepath.Join(appDir, "app.asar")
		if fileExists(alt) {
			asarPath = alt
			parent := filepath.Dir(filepath.Clean(appDir))
			if strings.EqualFold(filepath.Base(appDir), "resources") && fileExists(filepath.Join(parent, antigravityExe)) {
				appDir = parent
			}
		}
	}
	if !fileExists(asarPath) {
		return nil, fmt.Errorf("Antigravity app.asar was not found or is not a file: %s", asarPath)
	}

	canonical, err := filepath.Abs(appDir)
	if err != nil {
		return nil, err
	}
	canonical, err = filepath.EvalSymlinks(canonical)
	if err != nil {
		return nil, err
	}
	relative, err := filepath.Rel(appDir, asarPath)
	if err != nil {
		return nil, err
	}
	appDir = canonical
	asarPath = filepath.Join(appDir, relative)
	resourcesDir := filepath.Dir(asarPath)
	return &paths{
		AppDir:          appDir,
		ResourcesDir:    resourcesDir,
		AsarPath:        asarPath,
		CleanBackupPath: filepath.Join(resourcesDir, "app.asar.clean-backup"),
		StatePath:       filepath.Join(resourcesDir, stateMarkerName),
	}, nil
}

func dirExists(p string) bool {
	info, err := os.Stat(p)
	return err == nil && info.IsDir()
}

func fileExists(p string) bool {
	info, err := os.Stat(p)
	return err == nil && info.Mode().IsRegular()
}

// stateFeatures records which optional archive features were enabled at apply time.
type stateFeatures struct {
	SessionMetrics bool   `json:"sessionMetrics,omitempty"`
	EffortSlider   bool   `json:"effortSlider,omitempty"`
	FloatingHud    bool   `json:"floatingHud,omitempty"`
	MessagePins    bool   `json:"messagePins,omitempty"`
	CursorStyle    string `json:"cursorStyle,omitempty"`
	OrbitCursor    bool   `json:"orbitCursor,omitempty"`
	AccountModels  bool   `json:"accountModels,omitempty"`
}

// statePayload is what the marker records. asarSize is a staleness hint, not the
// source of truth: the archive itself always wins.
type statePayload struct {
	Language    string         `json:"language"`
	AppVersion  string         `json:"appVersion,omitempty"`
	Features    *stateFeatures `json:"features,omitempty"`
	PatchedAt   string         `json:"patchedAt"`
	AsarSize    *int64         `json:"asarSize"`
	ToolVersion string         `json:"toolVersion"`
}

// userStateMirrorRoot returns the user-scoped directory where Regravity keeps a
// backup copy of each installation's last applied setup so an Antigravity
// installer update that wipes resources/regravity-state.json does not erase
// post-update recovery memory. Overridable in tests.
var userStateMirrorRoot = func() string {
	root, err := os.UserCacheDir()
	if err != nil || strings.TrimSpace(root) == "" {
		return ""
	}
	return filepath.Join(root, "Regravity", "setup-state")
}

// userModelsRoot returns the user-scoped directory where per-install external
// model runtime files (including runtime-dynamic/language_server.exe) are stored.
// Overridable in tests.
var userModelsRoot = func() string {
	root, err := os.UserCacheDir()
	if err != nil || strings.TrimSpace(root) == "" {
		return ""
	}
	return filepath.Join(root, "Regravity", "models")
}

func installCacheKey(appDir string) string {
	if strings.TrimSpace(appDir) == "" {
		return ""
	}
	sum := sha256.Sum256([]byte(strings.ToLower(filepath.Clean(appDir))))
	return hex.EncodeToString(sum[:12])
}

func userStateMirrorPath(appDir string) string {
	dir := userStateMirrorRoot()
	key := installCacheKey(appDir)
	if dir == "" || key == "" {
		return ""
	}
	return filepath.Join(dir, key+".json")
}

// pruneModelRuntimeDynamic removes the disposable patched language_server.exe
// copy under models/<installKey>/runtime-dynamic when external models are
// disabled or restored to official English. User credentials and provider
// configuration files beside it are preserved untouched.
func pruneModelRuntimeDynamic(appDir string) {
	root := userModelsRoot()
	if root == "" || strings.TrimSpace(appDir) == "" {
		return
	}
	keys := make(map[string]struct{}, 2)
	if key := installCacheKey(appDir); key != "" {
		keys[key] = struct{}{}
	}
	if resolved, err := filepath.EvalSymlinks(appDir); err == nil && resolved != "" {
		if key := installCacheKey(resolved); key != "" {
			keys[key] = struct{}{}
		}
	}
	for key := range keys {
		_ = os.RemoveAll(filepath.Join(root, key, "runtime-dynamic"))
	}
}

func readStateFile(path string) *statePayload {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil
	}
	var parsed statePayload
	if err := json.Unmarshal(data, &parsed); err != nil || parsed.Language == "" {
		return nil
	}
	return &parsed
}

func writeStateFileAtomic(path string, data []byte, perm os.FileMode) error {
	dir := filepath.Dir(path)
	tmpFile, err := os.CreateTemp(dir, filepath.Base(path)+".*.tmp")
	if err != nil {
		return err
	}
	tmp := tmpFile.Name()
	if _, err := tmpFile.Write(data); err != nil {
		_ = tmpFile.Close()
		_ = os.Remove(tmp)
		return err
	}
	_ = tmpFile.Chmod(perm)
	if err := tmpFile.Close(); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	if err := os.Rename(tmp, path); err != nil {
		_ = os.Remove(tmp)
		return os.WriteFile(path, data, perm)
	}
	return nil
}

// readState reads the current marker, falling back to a pre-rename marker and
// finally to the user-scoped setup-state mirror (which survives Antigravity
// updates that wipe resources/). A missing or unreadable marker means
// "unknown", never "English".
func readState(p *paths) *statePayload {
	candidates := append([]string{p.StatePath}, legacyPaths(p)...)
	if mirror := userStateMirrorPath(p.AppDir); mirror != "" {
		candidates = append(candidates, mirror)
	}
	for _, candidate := range candidates {
		if parsed := readStateFile(candidate); parsed != nil {
			return parsed
		}
	}
	return nil
}

func legacyPaths(p *paths) []string {
	out := make([]string, 0, len(legacyStateMarkerNames))
	for _, name := range legacyStateMarkerNames {
		out = append(out, filepath.Join(filepath.Dir(p.StatePath), name))
	}
	return out
}

// writeState records what language, Antigravity version, and archive features
// were just applied.
func writeState(p *paths, language, appVersion string, features archiveFeatures) {
	payload := statePayload{
		Language:   language,
		AppVersion: appVersion,
		Features: &stateFeatures{
			SessionMetrics: features.sessionMetrics,
			EffortSlider:   features.effortSlider,
			FloatingHud:    features.floatingHud,
			MessagePins:    features.messagePins,
			CursorStyle:    features.cursorStyle,
			AccountModels:  features.accountModels,
		},
		PatchedAt:   time.Now().UTC().Format(time.RFC3339),
		ToolVersion: Version,
	}
	if info, err := os.Stat(p.AsarPath); err == nil {
		size := info.Size()
		payload.AsarSize = &size
	}

	data, err := json.MarshalIndent(payload, "", "  ")
	if err != nil {
		return
	}
	data = append(data, '\n')
	if mirror := userStateMirrorPath(p.AppDir); mirror != "" {
		if err := os.MkdirAll(filepath.Dir(mirror), 0o755); err == nil {
			_ = writeStateFileAtomic(mirror, data, 0o600)
		}
	}
	if err := writeStateFileAtomic(p.StatePath, data, 0o644); err != nil {
		// A missing marker degrades detection but must never fail the patch.
		return
	}
	// A stale pre-rename marker beside the new one would keep being read as a
	// fallback, so it is removed once the new marker is safely written.
	for _, legacy := range legacyPaths(p) {
		if legacy != p.StatePath {
			_ = os.Remove(legacy)
		}
	}
}

// Version is the tool version reported by the CLI and the window. Release
// builds stamp the real number in with -ldflags (see build.ps1); an unstamped
// local build keeps "dev" rather than claiming a release number it is not.
var Version = "dev"

// launchAntigravity starts the app again after a patch.
func launchAntigravity(p *paths) error {
	if elevatedProcess() {
		return fmt.Errorf("open Antigravity as your regular Windows user after closing the elevated setup tool")
	}
	exe := filepath.Join(p.AppDir, antigravityExe)
	if !fileExists(exe) {
		return fmt.Errorf("Antigravity.exe was not found in %s", p.AppDir)
	}
	cmd := exec.Command(exe)
	cmd.Dir = p.AppDir
	if err := cmd.Start(); err != nil {
		return err
	}
	if cmd.Process != nil {
		_ = cmd.Process.Release()
	}
	return nil
}
