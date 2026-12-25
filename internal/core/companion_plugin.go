package core

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"sort"
	"strings"
)

const (
	companionPluginDirName  = "regravity"
	companionManifestName   = ".regravity-managed.json"
	companionHooksFileName  = "hooks.json"
	companionPluginJSONName = "plugin.json"
)

// CompanionPluginStatus reports the on-disk state of the optional Antigravity
// companion plugin (~/.gemini/config/plugins/regravity) without mutating it.
type CompanionPluginStatus struct {
	Available        bool     `json:"available"`
	Installed        bool     `json:"installed"`
	InstallDir       string   `json:"installDir"`
	BundledVersion   string   `json:"bundledVersion"`
	InstalledVersion string   `json:"installedVersion"`
	AutoUpdate       bool     `json:"autoUpdate"`
	UpToDate         bool     `json:"upToDate"`
	UpdateAvailable  bool     `json:"updateAvailable"`
	UpdateConflict   bool     `json:"updateConflict,omitempty"`
	HasLocalEdits    bool     `json:"hasLocalEdits"`
	UnmanagedInstall bool     `json:"unmanagedInstall"`
	ModifiedFiles    []string `json:"modifiedFiles"`
	OutdatedFiles    []string `json:"outdatedFiles"`
}

type companionManifest struct {
	Version    string            `json:"version"`
	AutoUpdate bool              `json:"autoUpdate,omitempty"`
	Files      map[string]string `json:"files"`
}

func sha256Hex(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

func (s *Service) resolveCompanionPluginDir() (string, error) {
	cfgDir, err := s.resolveHooksConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(cfgDir, "plugins", companionPluginDirName), nil
}

func (s *Service) readBundledPluginFiles() (map[string][]byte, error) {
	if s.PluginFS == nil {
		return nil, nil
	}
	root := strings.Trim(strings.ReplaceAll(strings.TrimSpace(s.PluginRoot), "\\", "/"), "/")
	if root == "" {
		root = "."
	}
	files := map[string][]byte{}
	err := fs.WalkDir(s.PluginFS, root, func(p string, d fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		rel := p
		if root != "." {
			rel = strings.TrimPrefix(p, root)
			rel = strings.TrimPrefix(rel, "/")
		}
		if rel == "" || rel == "." {
			return nil
		}
		base := path.Base(rel)
		if strings.HasPrefix(base, ".") {
			if d.IsDir() {
				return fs.SkipDir
			}
			return nil
		}
		if d.IsDir() {
			return nil
		}
		data, err := fs.ReadFile(s.PluginFS, p)
		if err != nil {
			return err
		}
		files[rel] = data
		return nil
	})
	if err != nil {
		return nil, err
	}
	return files, nil
}

func readCompanionManifest(dir string) (*companionManifest, bool) {
	mp := filepath.Join(dir, companionManifestName)
	st, err := os.Lstat(mp)
	if err != nil || !st.Mode().IsRegular() {
		return nil, false
	}
	raw, err := os.ReadFile(mp)
	if err != nil {
		return nil, false
	}
	var m companionManifest
	if err := json.Unmarshal(raw, &m); err != nil || m.Files == nil {
		return nil, false
	}
	return &m, true
}

// canonicalHooksHash strips each hook entry's "enabled" toggle before hashing so
// toggling a hook inside Antigravity's plugin UI is not misclassified as a user
// code modification.
func canonicalHooksHash(raw []byte) (string, bool) {
	var doc map[string]map[string]any
	if err := json.Unmarshal(raw, &doc); err != nil || doc == nil {
		return "", false
	}
	clean := make(map[string]map[string]any, len(doc))
	for name, entry := range doc {
		cp := make(map[string]any, len(entry))
		for k, v := range entry {
			if k == "enabled" {
				continue
			}
			cp[k] = v
		}
		clean[name] = cp
	}
	encoded, err := json.Marshal(clean)
	if err != nil {
		return "", false
	}
	return sha256Hex(encoded), true
}

func contentMatchesBundled(rel string, diskData, bundledData []byte) bool {
	if bytes.Equal(diskData, bundledData) {
		return true
	}
	if rel == companionHooksFileName {
		h1, ok1 := canonicalHooksHash(diskData)
		h2, ok2 := canonicalHooksHash(bundledData)
		return ok1 && ok2 && h1 == h2
	}
	return false
}

func contentMatchesRecordedHash(rel string, diskData []byte, recordedHash string) bool {
	if recordedHash == "" {
		return false
	}
	if rel == companionHooksFileName {
		if h, ok := canonicalHooksHash(diskData); ok && h == recordedHash {
			return true
		}
	}
	return sha256Hex(diskData) == recordedHash
}

func recordedHashForFile(rel string, data []byte) string {
	if rel == companionHooksFileName {
		if h, ok := canonicalHooksHash(data); ok {
			return h
		}
	}
	return sha256Hex(data)
}

func mergeHooksEnabledFlags(bundledRaw, existingRaw []byte) []byte {
	var existing map[string]map[string]any
	if err := json.Unmarshal(existingRaw, &existing); err != nil || len(existing) == 0 {
		return bundledRaw
	}
	var bundled map[string]map[string]any
	if err := json.Unmarshal(bundledRaw, &bundled); err != nil || len(bundled) == 0 {
		return bundledRaw
	}
	changed := false
	for name, entry := range bundled {
		prev, ok := existing[name]
		if !ok {
			continue
		}
		if en, ok := prev["enabled"].(bool); ok {
			if cur, hasCur := entry["enabled"].(bool); !hasCur || cur != en {
				entry["enabled"] = en
				changed = true
			}
		}
	}
	if !changed {
		return bundledRaw
	}
	out, err := json.MarshalIndent(bundled, "", "  ")
	if err != nil {
		return bundledRaw
	}
	return append(out, '\n')
}

func inspectCompanionPlugin(dir string, bundled map[string][]byte) *CompanionPluginStatus {
	st := &CompanionPluginStatus{
		Available:      len(bundled) > 0,
		InstallDir:     dir,
		BundledVersion: Version,
		ModifiedFiles:  []string{},
		OutdatedFiles:  []string{},
	}
	if len(bundled) == 0 {
		return st
	}
	info, err := os.Lstat(dir)
	if err != nil || !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
		return st
	}
	pluginJSONPath := filepath.Join(dir, companionPluginJSONName)
	if pj, err := os.Lstat(pluginJSONPath); err != nil || !pj.Mode().IsRegular() {
		return st
	}

	st.Installed = true
	manifest, hasManifest := readCompanionManifest(dir)
	if hasManifest {
		st.InstalledVersion = manifest.Version
		st.AutoUpdate = manifest.AutoUpdate
	} else {
		st.UnmanagedInstall = true
	}

	relNames := make([]string, 0, len(bundled))
	for rel := range bundled {
		relNames = append(relNames, rel)
	}
	sort.Strings(relNames)

	for _, rel := range relNames {
		bundledData := bundled[rel]
		full := filepath.Join(dir, filepath.FromSlash(rel))
		fi, err := os.Lstat(full)
		if err != nil {
			// File missing on disk (e.g. newly added in a newer Regravity build).
			st.OutdatedFiles = append(st.OutdatedFiles, rel)
			continue
		}
		if !fi.Mode().IsRegular() {
			st.ModifiedFiles = append(st.ModifiedFiles, rel)
			continue
		}
		diskData, err := os.ReadFile(full)
		if err != nil {
			st.ModifiedFiles = append(st.ModifiedFiles, rel)
			continue
		}
		if contentMatchesBundled(rel, diskData, bundledData) {
			continue
		}
		if hasManifest {
			recorded := manifest.Files[rel]
			if recorded != "" && contentMatchesRecordedHash(rel, diskData, recorded) {
				st.OutdatedFiles = append(st.OutdatedFiles, rel)
			} else {
				st.ModifiedFiles = append(st.ModifiedFiles, rel)
				// Keep conflicts separate from files eligible for a clean update.
				if recorded != "" && !contentMatchesRecordedHash(rel, bundledData, recorded) {
					st.UpdateConflict = true
				}
			}
		} else {
			// Manual/unmanaged installation: any file differing from the bundled
			// copy is treated conservatively as a local edit and never clobbered.
			st.ModifiedFiles = append(st.ModifiedFiles, rel)
		}
	}

	st.HasLocalEdits = len(st.ModifiedFiles) > 0
	st.UpdateAvailable = len(st.OutdatedFiles) > 0
	st.UpToDate = !st.HasLocalEdits && !st.UpdateAvailable
	return st
}

// GetCompanionPluginStatus inspects the optional Antigravity companion plugin
// without creating, modifying, or removing any files.
func (s *Service) GetCompanionPluginStatus() (*CompanionPluginStatus, error) {
	dir, err := s.resolveCompanionPluginDir()
	if err != nil {
		return nil, err
	}
	bundled, err := s.readBundledPluginFiles()
	if err != nil {
		return nil, err
	}
	return inspectCompanionPlugin(dir, bundled), nil
}

func ensureNoSymlinkSegments(baseDir, rel string) error {
	parts := strings.Split(strings.Trim(rel, "/"), "/")
	cur := baseDir
	for _, part := range parts {
		if part == "" || part == "." {
			continue
		}
		if part == ".." {
			return fmt.Errorf("invalid plugin relative path %q", rel)
		}
		cur = filepath.Join(cur, part)
		if st, err := os.Lstat(cur); err == nil {
			if st.Mode()&os.ModeSymlink != 0 {
				return fmt.Errorf("refusing to traverse or overwrite symlink %s", rel)
			}
		} else if !os.IsNotExist(err) {
			return err
		}
	}
	return nil
}

func writePluginFile(dir, rel string, data []byte) error {
	if err := ensureNoSymlinkSegments(dir, rel); err != nil {
		return err
	}
	full := filepath.Join(dir, filepath.FromSlash(rel))
	return writeBytesAtomically(full, data, 0o644)
}

func writeCompanionManifest(dir string, m *companionManifest) error {
	raw, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		return err
	}
	raw = append(raw, '\n')
	return writePluginFile(dir, companionManifestName, raw)
}

func companionPluginHookEnabled(pluginDir, hookName string) bool {
	if pluginDir == "" || hookName == "" {
		return false
	}
	raw, err := os.ReadFile(filepath.Join(pluginDir, companionHooksFileName))
	if err != nil {
		return false
	}
	var doc map[string]map[string]any
	if err := json.Unmarshal(raw, &doc); err != nil || doc == nil {
		return false
	}
	entry, ok := doc[hookName]
	if !ok || entry == nil {
		return false
	}
	if enabled, ok := entry["enabled"].(bool); ok {
		return enabled
	}
	return true
}

func setCompanionPluginHookEnabled(pluginDir, hookName string, enabled bool) {
	if pluginDir == "" || hookName == "" {
		return
	}
	hooksPath := filepath.Join(pluginDir, companionHooksFileName)
	st, err := os.Lstat(hooksPath)
	if err != nil || !st.Mode().IsRegular() {
		return
	}
	raw, err := os.ReadFile(hooksPath)
	if err != nil {
		return
	}
	var doc map[string]map[string]any
	if err := json.Unmarshal(raw, &doc); err != nil || doc == nil {
		return
	}
	entry, ok := doc[hookName]
	if !ok || entry == nil {
		return
	}
	if cur, ok := entry["enabled"].(bool); ok && cur == enabled {
		return
	}
	entry["enabled"] = enabled
	encoded, err := json.MarshalIndent(doc, "", "  ")
	if err != nil {
		return
	}
	encoded = append(encoded, '\n')
	_ = writeBytesAtomically(hooksPath, encoded, 0o644)
}

func (s *Service) deduplicateGlobalHooksForPlugin(pluginDir string) {
	if companionPluginHookEnabled(pluginDir, RehydrateHookName) {
		if st, err := s.GetRehydrateStatus(); err == nil && st != nil && st.Enabled {
			_, _ = s.SetRehydrateEnabled(false)
		}
	}
	if companionPluginHookEnabled(pluginDir, SafetyGuardHookName) {
		if st, err := s.GetHookExtrasStatus(); err == nil && st != nil && (st.GuardDangerousCommands || st.GuardSensitiveFiles) {
			_, _ = s.SetHookExtras(HookExtrasConfig{})
		}
	}
}

// InstallCompanionPlugin installs the bundled companion plugin into
// ~/.gemini/config/plugins/regravity. It refuses to overwrite an existing
// installation so manually maintained plugins are never silently clobbered.
func (s *Service) InstallCompanionPlugin() (*CompanionPluginStatus, error) {
	dir, err := s.resolveCompanionPluginDir()
	if err != nil {
		return nil, err
	}
	bundled, err := s.readBundledPluginFiles()
	if err != nil {
		return nil, err
	}
	if len(bundled) == 0 {
		return nil, errors.New("companion plugin bundle is not available in this build")
	}
	if fi, err := os.Lstat(dir); err == nil {
		if fi.Mode()&os.ModeSymlink != 0 {
			return nil, errors.New("refusing to install into a symlinked plugin directory")
		}
		if fi.IsDir() {
			entries, readErr := os.ReadDir(dir)
			if readErr == nil && len(entries) > 0 {
				return nil, errors.New("companion plugin directory already exists; use update instead")
			}
		} else {
			return nil, errors.New("target plugin path already exists and is not a directory")
		}
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}
	manifest := &companionManifest{
		Version:    Version,
		AutoUpdate: true,
		Files:      make(map[string]string, len(bundled)),
	}
	relNames := make([]string, 0, len(bundled))
	for rel := range bundled {
		relNames = append(relNames, rel)
	}
	sort.Strings(relNames)
	for _, rel := range relNames {
		data := bundled[rel]
		if err := writePluginFile(dir, rel, data); err != nil {
			return nil, err
		}
		manifest.Files[rel] = recordedHashForFile(rel, data)
	}
	if err := writeCompanionManifest(dir, manifest); err != nil {
		return nil, err
	}
	s.deduplicateGlobalHooksForPlugin(dir)
	return inspectCompanionPlugin(dir, bundled), nil
}

// UpdateCompanionPlugin updates an installed companion plugin. When
// overwriteModified is false, any user-modified files are left untouched. When
// overwriteModified is true, locally modified files are moved to the Recycle Bin
// before writing the new bundled versions so the user can recover them.
func (s *Service) UpdateCompanionPlugin(overwriteModified bool) (*CompanionPluginStatus, error) {
	dir, err := s.resolveCompanionPluginDir()
	if err != nil {
		return nil, err
	}
	bundled, err := s.readBundledPluginFiles()
	if err != nil {
		return nil, err
	}
	if len(bundled) == 0 {
		return nil, errors.New("companion plugin bundle is not available in this build")
	}
	cur := inspectCompanionPlugin(dir, bundled)
	if !cur.Installed {
		// If a partial/unmanaged non-empty directory exists without plugin.json,
		// inspect its existing files conservatively rather than bouncing into
		// InstallCompanionPlugin (which refuses non-empty directories).
		if fi, statErr := os.Lstat(dir); statErr == nil && fi.IsDir() && fi.Mode()&os.ModeSymlink == 0 {
			if entries, readErr := os.ReadDir(dir); readErr == nil && len(entries) > 0 {
				for rel, bundledData := range bundled {
					full := filepath.Join(dir, filepath.FromSlash(rel))
					diskData, readFileErr := os.ReadFile(full)
					if readFileErr != nil {
						if !os.IsNotExist(readFileErr) {
							cur.ModifiedFiles = append(cur.ModifiedFiles, rel)
						}
						continue
					}
					if !contentMatchesBundled(rel, diskData, bundledData) {
						cur.ModifiedFiles = append(cur.ModifiedFiles, rel)
					}
				}
				sort.Strings(cur.ModifiedFiles)
			} else {
				return s.InstallCompanionPlugin()
			}
		} else {
			return s.InstallCompanionPlugin()
		}
	}

	modifiedSet := make(map[string]bool, len(cur.ModifiedFiles))
	for _, rel := range cur.ModifiedFiles {
		modifiedSet[rel] = true
	}

	prevManifest, hasPrev := readCompanionManifest(dir)
	nextManifest := &companionManifest{
		Version:    Version,
		AutoUpdate: true,
		Files:      make(map[string]string, len(bundled)),
	}

	if overwriteModified && len(cur.ModifiedFiles) > 0 {
		toRecycle := make([]string, 0, len(cur.ModifiedFiles))
		for _, rel := range cur.ModifiedFiles {
			full := filepath.Join(dir, filepath.FromSlash(rel))
			if st, err := os.Lstat(full); err == nil && st.Mode()&os.ModeSymlink == 0 {
				toRecycle = append(toRecycle, full)
			}
		}
		if len(toRecycle) > 0 {
			if s.recycleFiles == nil {
				return nil, errors.New("Recycle Bin backup is unavailable; refusing to overwrite modified plugin files")
			}
			if err := s.recycleFiles(toRecycle); err != nil {
				return nil, fmt.Errorf("backup modified plugin files to Recycle Bin: %w", err)
			}
		}
	}

	relNames := make([]string, 0, len(bundled))
	for rel := range bundled {
		relNames = append(relNames, rel)
	}
	sort.Strings(relNames)

	for _, rel := range relNames {
		bundledData := bundled[rel]
		if modifiedSet[rel] && !overwriteModified {
			// Keep user's file completely untouched and preserve baseline hash (if any)
			// so status continues to report the local modification truthfully.
			if hasPrev && prevManifest.Files[rel] != "" {
				nextManifest.Files[rel] = prevManifest.Files[rel]
			}
			continue
		}
		toWrite := bundledData
		if rel == companionHooksFileName && !modifiedSet[rel] {
			if existingRaw, err := os.ReadFile(filepath.Join(dir, companionHooksFileName)); err == nil {
				toWrite = mergeHooksEnabledFlags(bundledData, existingRaw)
			}
		}
		if err := writePluginFile(dir, rel, toWrite); err != nil {
			return nil, err
		}
		nextManifest.Files[rel] = recordedHashForFile(rel, bundledData)
	}

	// Prune retired managed files that were previously installed by Regravity but are no longer bundled.
	if hasPrev {
		var retired []string
		for rel, recordedHash := range prevManifest.Files {
			if _, stillBundled := bundled[rel]; stillBundled {
				continue
			}
			if err := ensureNoSymlinkSegments(dir, rel); err != nil {
				continue
			}
			full := filepath.Join(dir, filepath.FromSlash(rel))
			st, err := os.Lstat(full)
			if err != nil || !st.Mode().IsRegular() {
				continue
			}
			diskData, rerr := os.ReadFile(full)
			if rerr != nil {
				continue
			}
			if !overwriteModified && !contentMatchesRecordedHash(rel, diskData, recordedHash) {
				// Preserve user-edited retired files unless overwriteModified was confirmed.
				continue
			}
			retired = append(retired, full)
		}
		if len(retired) > 0 {
			sort.Strings(retired)
			var pruneErr error
			if s.recycleFiles != nil {
				pruneErr = s.recycleFiles(retired)
			} else {
				for _, p := range retired {
					if err := os.Remove(p); err != nil && !os.IsNotExist(err) {
						pruneErr = err
						break
					}
				}
			}
			if pruneErr != nil {
				for rel, recordedHash := range prevManifest.Files {
					if _, stillBundled := bundled[rel]; stillBundled {
						continue
					}
					if _, err := os.Lstat(filepath.Join(dir, filepath.FromSlash(rel))); err == nil {
						nextManifest.Files[rel] = recordedHash
					}
				}
				_ = writeCompanionManifest(dir, nextManifest)
				return nil, fmt.Errorf("failed to remove retired companion plugin files: %w", pruneErr)
			}
		}
	}

	if err := writeCompanionManifest(dir, nextManifest); err != nil {
		return nil, err
	}
	s.deduplicateGlobalHooksForPlugin(dir)
	return inspectCompanionPlugin(dir, bundled), nil
}

// SetCompanionPluginAutoUpdate toggles opt-in automatic updates for unmodified
// companion plugin files. Locally modified files are never overwritten.
func (s *Service) SetCompanionPluginAutoUpdate(enabled bool) (*CompanionPluginStatus, error) {
	dir, err := s.resolveCompanionPluginDir()
	if err != nil {
		return nil, err
	}
	bundled, err := s.readBundledPluginFiles()
	if err != nil {
		return nil, err
	}
	if len(bundled) == 0 {
		return nil, errors.New("companion plugin bundle is not available in this build")
	}
	cur := inspectCompanionPlugin(dir, bundled)
	if !cur.Installed {
		return nil, errors.New("companion plugin is not installed")
	}

	manifest, hasManifest := readCompanionManifest(dir)
	if !hasManifest {
		// Unmanaged install: conservatively record hashes only for files that
		// already match the bundled copy so differing files stay flagged as
		// local edits and are never overwritten by automatic updates.
		manifest = &companionManifest{
			Version: Version,
			Files:   make(map[string]string, len(bundled)),
		}
		for rel, bundledData := range bundled {
			full := filepath.Join(dir, filepath.FromSlash(rel))
			diskData, readErr := os.ReadFile(full)
			if readErr == nil && contentMatchesBundled(rel, diskData, bundledData) {
				manifest.Files[rel] = recordedHashForFile(rel, bundledData)
			}
		}
	}
	manifest.AutoUpdate = enabled
	if err := writeCompanionManifest(dir, manifest); err != nil {
		return nil, err
	}
	if enabled && cur.UpdateAvailable && !cur.HasLocalEdits {
		return s.UpdateCompanionPlugin(true)
	}
	return inspectCompanionPlugin(dir, bundled), nil
}

// RefreshCompanionPluginIfAutoUpdate updates unmodified files of a managed
// companion plugin installation when the bundled copy is newer. Unmanaged
// installations and installations with local edits are left untouched so the
// GUI can prompt the user for confirmation before overwriting.
func (s *Service) RefreshCompanionPluginIfAutoUpdate() (*CompanionPluginStatus, error) {
	st, err := s.GetCompanionPluginStatus()
	if err != nil || !st.Installed || st.UnmanagedInstall || !st.UpdateAvailable || st.HasLocalEdits {
		return st, err
	}
	return s.UpdateCompanionPlugin(true)
}

// RemoveCompanionPlugin moves ~/.gemini/config/plugins/regravity to the Recycle
// Bin without touching ~/.gemini/config/config.json or persistent plugin data.
func (s *Service) RemoveCompanionPlugin() (*CompanionPluginStatus, error) {
	dir, err := s.resolveCompanionPluginDir()
	if err != nil {
		return nil, err
	}
	bundled, err := s.readBundledPluginFiles()
	if err != nil {
		return nil, err
	}
	if fi, err := os.Lstat(dir); err == nil {
		if fi.Mode()&os.ModeSymlink != 0 {
			return nil, errors.New("refusing to remove a symlinked plugin directory")
		}
		if s.recycleFiles != nil {
			if err := s.recycleFiles([]string{dir}); err != nil {
				return nil, err
			}
		} else if err := os.RemoveAll(dir); err != nil {
			return nil, err
		}
	}
	return inspectCompanionPlugin(dir, bundled), nil
}
