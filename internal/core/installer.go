package core

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"sort"
	"strconv"
	"strings"
	"time"

	"regravity/internal/models"
)

// keepSafetyBackups is how many timestamped safety backups survive a
// successful apply or restore. app.asar.clean-backup is kept separately.
const keepSafetyBackups = 3

// Only rotate snapshots with names produced by createSafetyBackup. The
// broader restore search still accepts manually named copies.
var generatedSafetyBackupName = regexp.MustCompile(`^app\.asar\.bak-(?:before-restore-)?[0-9]{8}-[0-9]{6}(?:-[1-9][0-9]*)?$`)

// hashArchive returns the SHA-256 of a file, which is how changes to app.asar are
// detected across an operation. An automatic app update would otherwise swap the
// archive out from under a patch in progress.
func hashArchive(path string) (string, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()

	sum, err := hashReader(f)
	if err != nil {
		return "", fmt.Errorf("could not hash archive %s: %w", path, err)
	}
	return sum, nil
}

func hashReader(r io.Reader) (string, error) {
	h := sha256.New()
	if _, err := io.Copy(h, r); err != nil {
		return "", err
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}

var errArchiveChanged = errors.New("Antigravity archive changed during this operation, possibly because of an automatic update. Wait for the update to finish and re-run")

// assertArchiveUnchanged fails when the archive no longer hashes to expected.
func assertArchiveUnchanged(path, expected string) error {
	current, err := hashArchive(path)
	if err != nil || current != expected {
		return errArchiveChanged
	}
	return nil
}

// archiveLocaleRe parses the locale header of an installed patch. The engine
// declares its own locale, so an installed archive is authoritative about which
// language is active instead of a state marker having to be trusted.
var archiveLocaleRe = regexp.MustCompile(`(?s)const AG_LOCALE = (\{.*?\});\s*const agText`)

type archiveFeatures struct {
	accountModels  bool
	sessionMetrics bool
	effortSlider   bool
	floatingHud    bool
	messagePins    bool
	cursorStyle    string
}

type archiveState struct {
	identity   *Identity
	patched    bool
	language   string
	localeName string
	features   archiveFeatures
}

// readArchiveState reads all status fields from the same archive snapshot.
func readArchiveState(path string, includeLocale bool) (archiveState, error) {
	arc, file, err := openArchive(path)
	if err != nil {
		return archiveState{}, fmt.Errorf("could not read Antigravity archive %s: %w", path, err)
	}
	defer file.Close()
	id := arc.readIdentity(file)
	if id == nil || id.Name != "antigravity" {
		return archiveState{}, fmt.Errorf("could not verify Antigravity archive identity: %s", path)
	}
	patched, err := detectPatchInArchive(file)
	if err != nil {
		return archiveState{}, err
	}
	state := archiveState{identity: id, patched: patched}
	if patched && includeLocale {
		state.language, state.localeName, state.features = readArchiveLocale(arc, file)
	}
	return state, nil
}

// readArchiveLocale reads the locale and enabled features from the Hub preload.
func readArchiveLocale(arc *Archive, file *os.File) (code, name string, features archiveFeatures) {
	preload, err := arc.readFile(file, "dist/preload.js", arc.payloadSize)
	if err != nil {
		return "", "", archiveFeatures{}
	}
	features.accountModels = bytes.Contains(preload, []byte(models.Marker))
	features.sessionMetrics = bytes.Contains(preload, []byte(sessionMetricsMarker)) ||
		bytes.Contains(preload, []byte(legacySessionMetricsMarker))
	features.effortSlider = bytes.Contains(preload, []byte(effortSliderMarker))
	features.floatingHud = bytes.Contains(preload, []byte(floatingHudMarker))
	features.messagePins = bytes.Contains(preload, []byte(messagePinsMarker))
	features.cursorStyle = installedCursor(preload)
	m := archiveLocaleRe.FindSubmatch(preload)
	if m == nil {
		if features != (archiveFeatures{}) {
			return EnglishLocale, "English", features
		}
		return "", "", archiveFeatures{}
	}
	var header struct {
		Language string `json:"language"`
		Name     string `json:"name"`
	}
	if err := json.Unmarshal(m[1], &header); err != nil || header.Language == "" {
		return "", "", archiveFeatures{}
	}
	return header.Language, header.Name, features
}

// normalizeLanguage maps a recorded language onto a locale code. Markers written
// before locales were tracked stored a bare 'zh', so an existing install keeps
// reporting correctly instead of showing up as unknown.
func normalizeLanguage(language string) string {
	if language == "" {
		return "unknown"
	}
	if language == "zh" {
		return DefaultLocale
	}
	return language
}

// getStatus reports the state of an installation.
func (s *Service) GetStatus(appDir string) (*Status, error) {
	p, err := resolveAppPaths(appDir)
	if err != nil {
		return nil, err
	}

	installed, err := readArchiveState(p.AsarPath, true)
	if err != nil {
		return nil, err
	}
	backupState := inspectCleanBackup(p.CleanBackupPath, installed.identity)

	state := readState(p)
	currentLanguage := installed.language
	if !installed.patched {
		currentLanguage = EnglishLocale
	} else if currentLanguage == "" {
		// Archives patched before locale files only supported zh-CN.
		currentLanguage = DefaultLocale
	}

	stale := false
	var prevSetup *SavedSetup
	if state != nil {
		prevLang := normalizeLanguage(state.Language)
		prevSetup = &SavedSetup{
			Language:   prevLang,
			AppVersion: state.AppVersion,
		}
		if prevLang != currentLanguage {
			stale = true
		}
		if state.AppVersion != "" && installed.identity.Version != "" && state.AppVersion != installed.identity.Version {
			stale = true
		}
		if state.Features != nil {
			prevSetup.HasFeatures = true
			prevSetup.SessionMetrics = state.Features.SessionMetrics
			prevSetup.EffortSlider = state.Features.EffortSlider
			prevSetup.FloatingHud = state.Features.FloatingHud
			prevSetup.MessagePins = state.Features.MessagePins
			prevSetup.CursorStyle = state.Features.CursorStyle
			if prevSetup.CursorStyle == "" && state.Features.OrbitCursor {
				prevSetup.CursorStyle = "orbit"
			}
			prevSetup.AccountModels = state.Features.AccountModels
			if state.Features.SessionMetrics != installed.features.sessionMetrics ||
				state.Features.EffortSlider != installed.features.effortSlider ||
				state.Features.FloatingHud != installed.features.floatingHud ||
				state.Features.MessagePins != installed.features.messagePins ||
				prevSetup.CursorStyle != installed.features.cursorStyle ||
				state.Features.AccountModels != installed.features.accountModels {
				stale = true
			}
		}
	}

	rehydrate, _ := s.GetRehydrateStatus()
	rehydrateEnabled := rehydrate != nil && rehydrate.Enabled
	rehydrateRuntime := ""
	if rehydrate != nil {
		rehydrateRuntime = rehydrate.Runtime
	}
	hookExtras, _ := s.GetHookExtrasStatus()

	return &Status{
		AppDir:                  p.AppDir,
		ResourcesDir:            p.ResourcesDir,
		AsarPath:                p.AsarPath,
		CleanBackupPath:         p.CleanBackupPath,
		StatePath:               p.StatePath,
		AppVersion:              installed.identity.Version,
		CurrentLanguage:         currentLanguage,
		LocaleName:              installed.localeName,
		AccountModels:           installed.features.accountModels,
		AccountModelsSupported:  checkAccountModelsSupport(p, installed, backupState),
		SessionMetrics:          installed.features.sessionMetrics,
		EffortSlider:            installed.features.effortSlider,
		FloatingHud:             installed.features.floatingHud,
		MessagePins:             installed.features.messagePins,
		CursorStyle:             installed.features.cursorStyle,
		CompactRehydrate:        rehydrateEnabled,
		CompactRehydrateRuntime: rehydrateRuntime,
		HookExtras:              hookExtras,
		HasCleanBackup:          backupState == cleanBackupValid,
		CleanBackupStatus:       backupState,
		LastPatchedAt:           statePatchedAt(state),
		StateIsStale:            stale,
		PreviousSetup:           prevSetup,
	}, nil
}

// checkAccountModelsSupport checks whether the installation has the language
// server binary and compatible host module anchors for the provider runtime.
func checkAccountModelsSupport(p *paths, installed archiveState, backupState string) bool {
	if _, err := os.Stat(filepath.Join(p.ResourcesDir, "bin", "language_server.exe")); err != nil {
		return false
	}
	sourcePath := p.AsarPath
	if installed.features.accountModels {
		if backupState == cleanBackupValid {
			sourcePath = p.CleanBackupPath
		} else {
			return true
		}
	}
	return archiveSupportsAccountModels(sourcePath)
}

func archiveSupportsAccountModels(asarPath string) bool {
	arc, file, err := openArchive(asarPath)
	if err != nil {
		return false
	}
	defer file.Close()
	for _, rel := range models.HostModuleFiles {
		src, err := arc.readFile(file, rel, arc.payloadSize)
		if err != nil || !models.SupportsHostModule(rel, string(src)) {
			return false
		}
	}
	return true
}

func statePatchedAt(s *statePayload) *string {
	if s == nil || s.PatchedAt == "" {
		return nil
	}
	v := s.PatchedAt
	return &v
}

// clean backup states, ordered by how much rebuilding work each one implies.
const (
	cleanBackupValid       = "valid"
	cleanBackupMissing     = "missing"
	cleanBackupInvalid     = "invalid"
	cleanBackupPatched     = "patched"
	cleanBackupVersionDiff = "version-mismatch"
)

// inspectCleanBackup verifies a candidate clean archive rather than trusting its
// name. A backup taken after patching, or left over from a previous release,
// would restore the wrong thing.
func inspectCleanBackup(path string, expectedIdentity *Identity) string {
	if !fileExists(path) {
		return cleanBackupMissing
	}
	arc, file, err := openArchive(path)
	if err != nil {
		return cleanBackupInvalid
	}
	defer file.Close()
	identity := arc.readIdentity(file)
	if identity == nil || identity.Name != "antigravity" {
		return cleanBackupInvalid
	}
	if expectedIdentity != nil && !SameRelease(expectedIdentity, identity) {
		return cleanBackupVersionDiff
	}
	patched, err := detectPatchInArchive(file)
	if err != nil {
		return cleanBackupInvalid
	}
	if patched {
		return cleanBackupPatched
	}

	// Backups share app.asar.unpacked with the installation, so only packed
	// entries are checked; sidecar entries are not stored in the backup itself.
	buffer := make([]byte, 32<<10)
	hash := sha256.New()
	var sum [sha256.Size]byte
	for _, rel := range arc.FileEntries() {
		node := arc.lookup(rel)
		if node == nil || node.Size == nil || node.Offset == nil {
			return cleanBackupInvalid
		}
		if node.Link != nil {
			continue
		}
		if node.Unpacked != nil && *node.Unpacked {
			continue
		}
		offset, err := packedOffset(node, rel, arc.payloadSize)
		if err != nil {
			return cleanBackupInvalid
		}
		hash.Reset()
		entry := io.NewSectionReader(file, arc.Base+offset, *node.Size)
		if n, err := io.CopyBuffer(hash, entry, buffer); err != nil || n != *node.Size {
			return cleanBackupInvalid
		}
		if node.Integrity != nil && (node.Integrity.Algorithm != "SHA256" ||
			hex.EncodeToString(hash.Sum(sum[:0])) != node.Integrity.Hash) {
			return cleanBackupInvalid
		}
	}
	return cleanBackupValid
}

// backupStampRe extracts the yyyyMMdd-HHmmss stamp and optional collision
// suffix (-1, -2, ...) from a backup name.
var backupStampRe = regexp.MustCompile(`(\d{8}-\d{6})(?:-(\d+))?`)

type backupEntry struct {
	name    string
	stamp   string
	seq     int
	modTime time.Time
}

// listSafetyBackups returns app.asar.bak-* names in resourcesDir ordered newest
// first. Because restore writes bak-before-restore-<stamp> alongside
// bak-<stamp>, ordering uses the embedded timestamp first, then modification
// time and collision suffix for backups created within the same second.
func listSafetyBackups(resourcesDir string) ([]string, error) {
	dirEntries, err := os.ReadDir(resourcesDir)
	if err != nil {
		return nil, err
	}
	var backups []backupEntry
	for _, e := range dirEntries {
		if e.IsDir() || !strings.HasPrefix(e.Name(), "app.asar.bak-") {
			continue
		}
		entry := backupEntry{name: e.Name()}
		if m := backupStampRe.FindStringSubmatch(entry.name); m != nil {
			entry.stamp = m[1]
			if m[2] != "" {
				entry.seq, _ = strconv.Atoi(m[2])
			}
		}
		if info, infoErr := e.Info(); infoErr == nil {
			entry.modTime = info.ModTime()
		}
		backups = append(backups, entry)
	}
	sort.Slice(backups, func(i, j int) bool {
		a, b := backups[i], backups[j]
		if a.stamp != b.stamp {
			return a.stamp > b.stamp
		}
		if !a.modTime.Equal(b.modTime) {
			return a.modTime.After(b.modTime)
		}
		if a.seq != b.seq {
			return a.seq > b.seq
		}
		return a.name > b.name
	})
	names := make([]string, len(backups))
	for i, b := range backups {
		names[i] = b.name
	}
	return names, nil
}

// findPristineArchive looks for an unpatched archive among the timestamped
// backups.
//
// Installs that were patched by an older version, or had their clean backup
// deleted, can still hold a pristine copy in app.asar.bak-*. Each candidate is
// verified rather than trusted by name, since some backups were themselves taken
// after patching. The newest clean archive is preferred because an older one can
// belong to a previous Antigravity release and would silently downgrade app.asar
// out of sync with app.asar.unpacked and the native modules.
func findPristineArchive(resourcesDir string, expectedIdentity *Identity) (string, error) {
	names, err := listSafetyBackups(resourcesDir)
	if err != nil {
		return "", err
	}
	for _, name := range names {
		candidate := filepath.Join(resourcesDir, name)
		if inspectCleanBackup(candidate, expectedIdentity) == cleanBackupValid {
			return candidate, nil
		}
	}
	return "", nil
}

// formatTimestamp names a timestamped backup.
func formatTimestamp() string {
	now := time.Now()
	return fmt.Sprintf("%04d%02d%02d-%02d%02d%02d",
		now.Year(), now.Month(), now.Day(), now.Hour(), now.Minute(), now.Second())
}

// createUniqueBackupPath avoids colliding with an existing backup of the same
// name.
func createUniqueBackupPath(resourcesDir, fileName string) string {
	candidate := filepath.Join(resourcesDir, fileName)
	suffix := 1
	for fileExists(candidate) {
		candidate = filepath.Join(resourcesDir, fmt.Sprintf("%s-%d", fileName, suffix))
		suffix++
	}
	return candidate
}

// pruneSafetyBackups moves all but the newest keepSafetyBackups timestamped
// backups to the Recycle Bin, always preserving keepPath when set. Call it only
// after the operation has committed: ensureCleanBackup has then verified
// app.asar.clean-backup, which restore uses before falling back to these copies.
// A failure is reported as a note and never fails the completed operation.
func (s *Service) pruneSafetyBackups(resourcesDir, keepPath string) {
	names, err := listSafetyBackups(resourcesDir)
	if err != nil {
		return
	}
	names = slices.DeleteFunc(names, func(name string) bool {
		return !generatedSafetyBackupName.MatchString(name)
	})
	if len(names) <= keepSafetyBackups {
		return
	}
	keepName := filepath.Base(keepPath)
	quota := keepSafetyBackups
	if keepPath != "" && slices.Contains(names, keepName) {
		quota--
	}
	old := make([]string, 0, len(names)-keepSafetyBackups)
	for _, name := range names {
		if name == keepName {
			continue
		}
		if quota > 0 {
			quota--
			continue
		}
		old = append(old, filepath.Join(resourcesDir, name))
	}
	if len(old) == 0 {
		return
	}
	if err := s.recycleFiles(old); err != nil {
		s.notes = append(s.notes, fmt.Sprintf(
			"Could not move %d older safety backups in %s to the Recycle Bin: %v", len(old), resourcesDir, err))
		return
	}
	s.notes = append(s.notes, fmt.Sprintf(
		"Moved %d older safety backups to the Recycle Bin; kept the newest %d and app.asar.clean-backup.", len(old), keepSafetyBackups))
}
