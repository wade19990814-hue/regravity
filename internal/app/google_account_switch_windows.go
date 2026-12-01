//go:build amd64

package app

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"

	"regravity/internal/core"
)

type googleCredentialStore interface {
	read() (googleSnapshot, error)
	writeSystem([]byte) error
	deleteSystem() error
	writeFallback([]byte) error
}

type googleSavedAccount struct {
	Email            string
	Credentials      googleSnapshot
	IdentityVerified bool
}

type googleSwitchJournal struct {
	AppDir, OldInstance           string
	Previous, Target              googleSavedAccount
	Applied, Adding, AwaitingExit bool
	Restoring                     bool
}

type googleAccountProcess struct {
	running                   func() (bool, error)
	stop, launch              func() error
	identity, currentIdentity func(context.Context) (instance, email string, err error)
}

type googleAccountSwitch struct {
	appDir, vault   string
	store           googleCredentialStore
	process         googleAccountProcess
	credentialEmail func(context.Context, string) (string, error)
}

var googleAccountID = regexp.MustCompile(`^[a-f0-9]{32}$`)
var (
	errGoogleSignedOut             = accountError("google_signed_out", "Antigravity is signed out.", "")
	errGoogleRejected              = accountError("google_reauthorize", "Sign in to this Google account in Antigravity again, then save the account.", "")
	errGoogleMismatch              = accountError("google_identity_mismatch", "Antigravity signed in to a different Google account.", "")
	errGooglePending               = accountError("google_identity_pending", "Antigravity has not reported a Google account yet.", "")
	errGoogleCredentialUnavailable = accountError("google_credential_unavailable", "Could not verify the Google credentials. Try again.", "")
)

func savedGoogleID(email string) string {
	digest := sha256.Sum256([]byte(strings.ToLower(strings.TrimSpace(email))))
	return hex.EncodeToString(digest[:16])
}

func googleAccountVault() (string, error) {
	cache, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(cache, "Regravity", "google-accounts"), nil
}

func googleAccountAction(ctx context.Context, dir, action, id string) (map[string]any, error) {
	if (action == "google-switch" || action == "google-remove") && !googleAccountID.MatchString(id) {
		return nil, accountError("google_missing", "Google account not found.", "")
	}
	vault, err := googleAccountVault()
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(vault, 0o700); err != nil {
		return nil, err
	}
	lock, err := os.OpenFile(filepath.Join(vault, "transaction.lock"), os.O_RDWR|os.O_CREATE, 0o600)
	if err != nil {
		return nil, err
	}
	defer lock.Close()
	unlock, err := core.LockGoogleAccountSwitch(lock)
	if err != nil {
		return nil, accountError("busy", "Another account operation is running.", "")
	}
	defer unlock()
	home, err := os.UserHomeDir()
	if err != nil {
		return nil, err
	}
	err = core.WithGoogleAccountSwitch(dir, func(appDir string, running func() (bool, error), launch func() error) error {
		p := googleAccountSwitch{
			appDir: appDir, vault: vault, credentialEmail: googleCredentialEmail,
			store: googleNativeStore{target: nativeGoogleTarget, fallback: filepath.Join(home, ".gemini", "jetski-standalone-oauth-token")},
			process: googleAccountProcess{running: running, stop: func() error { return requestGoogleAccountShutdown(ctx, appDir, running) }, launch: launch,
				identity: func(ctx context.Context) (string, string, error) {
					return readLocalGoogleIdentity(ctx, appDir)
				},
				currentIdentity: func(ctx context.Context) (string, string, error) { return readCurrentGoogleIdentity(ctx, appDir) }},
		}
		return p.run(ctx, action, id)
	})
	if err != nil {
		return nil, err
	}
	state, err := modelAccountAction(ctx, dir, "status", "")
	if err == nil {
		addGoogleAccountStatus(dir, state)
	}
	return state, err
}

func requestGoogleAccountShutdown(ctx context.Context, dir string, running func() (bool, error)) error {
	active, err := running()
	if err != nil || !active {
		return err
	}
	manual := accountError("google_exit_manually", "Quit Antigravity from its menu or notification area, then click Retry and restart.", "")
	request, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	state, err := modelAccountAction(request, dir, "status", "delivery")
	if err != nil || state["googleGracefulQuit"] != true {
		return manual
	}
	reply, err := modelAccountAction(request, dir, "google-quit", "")
	if err != nil || reply["accepted"] != true {
		return manual
	}
	wait, stop := context.WithTimeout(ctx, 15*time.Second)
	defer stop()
	ticker := time.NewTicker(150 * time.Millisecond)
	defer ticker.Stop()
	var lastErr error
	for {
		active, err := running()
		if err == nil {
			if !active {
				return nil
			}
			lastErr = nil
		} else {
			lastErr = err
		}
		select {
		case <-wait.Done():
			if lastErr != nil {
				return lastErr
			}
			return manual
		case <-ticker.C:
		}
	}
}

func addGoogleAccountStatus(dir string, state map[string]any) {
	vault, err := googleAccountVault()
	if err != nil {
		return
	}
	var journal googleSwitchJournal
	pending := readProtectedGoogle(filepath.Join(vault, "switch.dpapi"), &journal) == nil && strings.EqualFold(dir, journal.AppDir)
	activeEmail := activeGoogleEmail(state)
	if pending {
		offline := state["offline"] == true
		instance, _ := state["instanceId"].(string)
		state["googleRecovery"] = map[string]bool{
			"resume":       !journal.Restoring && (journal.AwaitingExit || (journal.Applied && (!journal.Adding || offline))),
			"restoring":    journal.Restoring,
			"adding":       journal.Adding,
			"awaitingExit": journal.AwaitingExit,
			"applied":      journal.Applied,
			"ready":        journal.canCompleteAdd(instance, activeEmail),
		}
	}
	if state["googleAccountManagement"] != true {
		return
	}
	rows, _ := state["google"].([]any)
	saved := make([]map[string]any, 0)
	entries, _ := os.ReadDir(vault)
	for _, entry := range entries {
		id, prefix := strings.CutPrefix(entry.Name(), "account-")
		id, suffix := strings.CutSuffix(id, ".dpapi")
		if entry.IsDir() || !prefix || !suffix || !googleAccountID.MatchString(id) {
			continue
		}
		var account googleSavedAccount
		if readProtectedGoogle(filepath.Join(vault, entry.Name()), &account) != nil || account.Email == "" || savedGoogleID(account.Email) != id {
			continue
		}
		saved = append(saved, map[string]any{"id": id, "saved": true,
			"identity": map[string]string{"email": account.Email}, "active": strings.EqualFold(activeEmail, account.Email)})
	}
	sort.Slice(saved, func(i, j int) bool {
		leftActive := saved[i]["active"] == true
		rightActive := saved[j]["active"] == true
		if leftActive != rightActive {
			return leftActive
		}
		leftEmail := strings.ToLower(saved[i]["identity"].(map[string]string)["email"])
		rightEmail := strings.ToLower(saved[j]["identity"].(map[string]string)["email"])
		return leftEmail < rightEmail
	})
	activeSaved := false
	if activeEmail != "" {
		for _, row := range saved {
			activeSaved = activeSaved || row["active"] == true
		}
		if !activeSaved {
			for _, row := range rows {
				if active, ok := row.(map[string]any); ok && active["active"] == true {
					saved = append([]map[string]any{active}, saved...)
					break
				}
			}
		}
	}
	state["google"] = saved
	sameAccountDuringAdd := pending && journal.Adding && journal.Previous.Email != "" && strings.EqualFold(activeEmail, journal.Previous.Email)
	state["canSaveGoogleAccount"] = activeEmail != "" && !pending
	if sameAccountDuringAdd {
		state["canCancelGoogleAdd"] = true
	}
}

func (j googleSwitchJournal) canCompleteAdd(instance, email string) bool {
	return j.Adding && j.Applied && !j.AwaitingExit && !j.Restoring &&
		instance != "" && instance != j.OldInstance && email != "" && !strings.EqualFold(email, j.Previous.Email)
}

func activeGoogleEmail(state map[string]any) string {
	rows, _ := state["google"].([]any)
	for _, value := range rows {
		row, _ := value.(map[string]any)
		if row["active"] == true {
			identity, _ := row["identity"].(map[string]any)
			email, _ := identity["email"].(string)
			return email
		}
	}
	return ""
}

func readCurrentGoogleIdentity(ctx context.Context, appDir string) (string, string, error) {
	// Always verify native authorization (GetAuthStatus + GetUserStatus) so a
	// cached profile left after sign-out is never treated as an active session.
	instance, email, err := readLocalGoogleIdentity(ctx, appDir)
	if err != nil || email != "" {
		return instance, email, err
	}
	return readLocalGoogleIdentity(ctx, appDir)
}

func readLocalGoogleIdentity(ctx context.Context, appDir string) (string, string, error) {
	request, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	result, err := modelAccountAction(request, appDir, "status", "google-identity")
	if err != nil {
		return "", "", err
	}
	instance, _ := result["instanceId"].(string)
	if result["googleAccountManagement"] != true {
		return instance, "", nil
	}
	switch result["googleIdentityState"] {
	case "signed-in":
		identity, _ := result["googleIdentity"].(map[string]any)
		email, _ := identity["email"].(string)
		return instance, email, nil
	case "signed-out":
		return instance, "", errGoogleSignedOut
	case "authorization-rejected":
		return instance, "", errGoogleRejected
	default:
		return instance, "", nil
	}
}

func (p googleAccountSwitch) journalPath() string {
	return filepath.Join(p.vault, "switch.dpapi")
}

func (p googleAccountSwitch) run(ctx context.Context, action, label string) error {
	var journal googleSwitchJournal
	err := readProtectedGoogle(p.journalPath(), &journal)
	pending := err == nil
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("reading pending switch: %w", err)
	}
	account := filepath.Join(p.vault, "account-"+label+".dpapi")
	switch action {
	case "google-resume", "google-rollback", "google-abandon":
		if !pending || !strings.EqualFold(journal.AppDir, p.appDir) {
			return errors.New("no pending switch for this installation")
		}
		if action == "google-resume" {
			if journal.Restoring {
				return errors.New("the previous login is being restored; use rollback")
			}
			if journal.Adding {
				if journal.AwaitingExit {
					return p.finishAddAfterExit(ctx, journal)
				}
				if journal.Applied {
					return p.resumeAdd(ctx, journal)
				}
				return errors.New("the operation was interrupted; use rollback")
			}
			if journal.AwaitingExit {
				return p.finishAfterExit(ctx, journal)
			}
			if !journal.Applied {
				return errors.New("the write was interrupted; use rollback")
			}
			return p.resume(ctx, journal)
		}
		if journal.AwaitingExit {
			return os.Remove(p.journalPath())
		}
		if action == "google-abandon" {
			if _, _, err := p.capture(ctx); err != nil {
				return err
			}
			return os.Remove(p.journalPath())
		}
		instance, _, _ := p.process.identity(ctx)
		return p.restore(ctx, journal, instance)
	}
	if action == "google-complete-add" && !pending {
		// Another Regravity window may already have completed or canceled the add.
		return nil
	}
	if pending {
		if journal.Adding && journal.Applied && !journal.AwaitingExit && !journal.Restoring && strings.EqualFold(journal.AppDir, p.appDir) &&
			(action == "google-complete-add" || action == "google-capture") {
			return p.completeAdd(ctx, journal)
		}
		return accountError("google_identity_pending", "Finish the Google account switch before starting another operation.", "")
	}
	switch action {
	case "google-remove":
		err := os.Remove(account)
		if errors.Is(err, os.ErrNotExist) {
			return accountError("google_missing", "Google account not found.", "")
		}
		return err
	case "google-capture":
		_, current, err := p.capture(ctx)
		if err != nil {
			return err
		}
		return p.saveAccount(current)
	case "google-add":
		return p.startAdd(ctx)
	case "google-switch":
		var target googleSavedAccount
		if err := readProtectedGoogle(account, &target); err != nil {
			if errors.Is(err, os.ErrNotExist) {
				return accountError("google_missing", "Google account not found.", "")
			}
			return fmt.Errorf("loading the target account: %w", err)
		}
		return p.switchTo(ctx, target)
	}
	return errors.New("unknown Google account action")
}

func (p googleAccountSwitch) saveAccount(account googleSavedAccount) error {
	path := filepath.Join(p.vault, "account-"+savedGoogleID(account.Email)+".dpapi")
	return saveProtectedGoogle(path, account)
}

func (p googleAccountSwitch) capture(ctx context.Context) (string, googleSavedAccount, error) {
	instance, email, err := p.process.currentIdentity(ctx)
	if err != nil {
		return instance, googleSavedAccount{}, err
	}
	if instance == "" || email == "" {
		return "", googleSavedAccount{}, accountError("google_identity_pending", "Antigravity has not reported a Google account yet.", "")
	}
	state, err := p.store.read()
	if err != nil {
		return "", googleSavedAccount{}, err
	}
	for attempt := 0; ; attempt++ {
		token, err := state.token(email)
		if err != nil {
			return "", googleSavedAccount{}, err
		}
		if !p.hasVerifiedAuthorization(email, state) {
			owner, err := p.credentialEmail(ctx, token.Access)
			if err == nil && !strings.EqualFold(owner, email) {
				err = errGoogleMismatch
			}
			if attempt == 0 && (errors.Is(err, errGoogleRejected) || errors.Is(err, errGoogleMismatch)) {
				// Antigravity can renew the credential before writing it back.
				if latest, ok := p.waitForGoogleWriteback(ctx, state); ok {
					state = latest
					continue
				}
			}
			if err != nil {
				return "", googleSavedAccount{}, err
			}
		}
		latestInstance, latestEmail, err := p.process.currentIdentity(ctx)
		if err != nil {
			return "", googleSavedAccount{}, err
		}
		if latestInstance != instance || !strings.EqualFold(latestEmail, email) {
			return "", googleSavedAccount{}, errGoogleMismatch
		}
		return instance, googleSavedAccount{Email: email, Credentials: state, IdentityVerified: true}, nil
	}
}

func (p googleAccountSwitch) hasVerifiedAuthorization(email string, current googleSnapshot) bool {
	var saved googleSavedAccount
	path := filepath.Join(p.vault, "account-"+savedGoogleID(email)+".dpapi")
	return readProtectedGoogle(path, &saved) == nil && saved.IdentityVerified && strings.EqualFold(saved.Email, email) &&
		sameGoogleAuthorization(current.active(), saved.Credentials.active(), email)
}

func (p googleAccountSwitch) waitForGoogleWriteback(ctx context.Context, previous googleSnapshot) (googleSnapshot, bool) {
	wait, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()
	ticker := time.NewTicker(200 * time.Millisecond)
	defer ticker.Stop()
	for {
		current, err := p.store.read()
		if err != nil {
			return googleSnapshot{}, false
		}
		if !sameSnapshot(current, previous) {
			return current, true
		}
		select {
		case <-wait.Done():
			return googleSnapshot{}, false
		case <-ticker.C:
		}
	}
}

func (p googleAccountSwitch) startAdd(ctx context.Context) error {
	instance, current, err := p.capture(ctx)
	if err != nil {
		if errors.Is(err, errGoogleSignedOut) {
			return accountError("google_signed_out_add", "Antigravity is already signed out. Sign in inside Antigravity, then save the account.", "")
		}
		return err
	}
	if err := p.saveAccount(current); err != nil {
		return err
	}
	journal := googleSwitchJournal{
		AppDir: p.appDir, OldInstance: instance, Previous: current, Adding: true, AwaitingExit: true,
	}
	if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
		return fmt.Errorf("saving rollback data: %w", err)
	}
	return p.finishAddAfterExit(ctx, journal)
}

func (p googleAccountSwitch) finishAddAfterExit(ctx context.Context, journal googleSwitchJournal) error {
	current := journal.Previous
	if err := p.process.stop(); err != nil {
		return err
	}
	afterExit, err := p.store.read()
	if err != nil {
		return errors.Join(err, p.process.launch())
	}
	if !sameSnapshot(afterExit, current.Credentials) {
		if !sameGoogleAuthorization(afterExit.active(), current.Credentials.active(), current.Email) ||
			afterExit.validate(current.Email) != nil {
			return errors.Join(errors.New("native credentials changed during shutdown; add canceled"),
				os.Remove(p.journalPath()), p.process.launch())
		}
		current.Credentials = afterExit
		journal.Previous = current
		if err := p.saveAccount(current); err != nil {
			return errors.Join(err, p.process.launch())
		}
	}
	journal.AwaitingExit = false
	if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
		return errors.Join(fmt.Errorf("saving rollback data: %w", err), p.process.launch())
	}
	if err := p.clearNative(); err != nil {
		if restoreErr := p.rollback(journal); restoreErr != nil {
			return errors.Join(fmt.Errorf("clearing native credentials: %w", err), fmt.Errorf("rollback is pending: %w", restoreErr))
		}
		return errors.Join(fmt.Errorf("clearing native credentials failed; previous credentials restored: %w", err), p.finishRollback())
	}
	journal.Applied = true
	if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
		if restoreErr := p.rollback(journal); restoreErr != nil {
			return errors.Join(fmt.Errorf("saving rollback data: %w", err), fmt.Errorf("rollback is pending: %w", restoreErr))
		}
		return errors.Join(fmt.Errorf("saving rollback data failed; previous credentials restored: %w", err), p.finishRollback())
	}
	return p.resumeAdd(ctx, journal)
}

func (p googleAccountSwitch) clearNative() error {
	if err := p.store.deleteSystem(); err != nil {
		return err
	}
	if err := p.store.writeFallback(nil); err != nil {
		return err
	}
	actual, err := p.store.read()
	if err != nil {
		return err
	}
	if actual.System != nil || actual.Fallback != nil {
		return errors.New("native credentials could not be cleared")
	}
	return nil
}

func (p googleAccountSwitch) resumeAdd(ctx context.Context, journal googleSwitchJournal) error {
	running, err := p.process.running()
	if err != nil {
		return err
	}
	if !running {
		actual, err := p.store.read()
		if err != nil {
			return err
		}
		if journal.Previous.Email != "" &&
			sameGoogleAuthorization(actual.active(), journal.Previous.Credentials.active(), journal.Previous.Email) {
			return errors.New("native credentials still point to the previous account; use Antigravity to verify your current login")
		}
		if err := p.process.launch(); err != nil {
			return accountError("google_start_failed", "Previous account saved. Antigravity could not start.", "")
		}
	}
	wait, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()
	for {
		instance, email, err := p.process.identity(wait)
		if instance != "" && instance != journal.OldInstance && (err == nil || errors.Is(err, errGoogleSignedOut)) {
			if journal.canCompleteAdd(instance, email) {
				return p.completeAdd(wait, journal)
			}
			return nil
		}
		select {
		case <-wait.Done():
			return accountError("google_identity_pending", "Antigravity has not reported a Google account yet.", "")
		case <-ticker.C:
		}
	}
}

func (p googleAccountSwitch) completeAdd(ctx context.Context, journal googleSwitchJournal) error {
	instance, current, err := p.capture(ctx)
	if err != nil {
		return err
	}
	if !journal.canCompleteAdd(instance, current.Email) {
		return accountError("google_add_different", "Sign in to a different Google account in Antigravity.", "")
	}
	if err := p.saveAccount(current); err != nil {
		return err
	}
	return os.Remove(p.journalPath())
}

func (p googleAccountSwitch) switchTo(ctx context.Context, target googleSavedAccount) error {
	if target.Email == "" {
		return errors.New("the target account has no saved identity")
	}
	if err := target.Credentials.validate(target.Email); err != nil {
		return accountError("google_reauthorize", "Sign in to this Google account in Antigravity again, then save the account.", "")
	}
	instance, current, err := p.capture(ctx)
	if err != nil {
		if !errors.Is(err, errGoogleSignedOut) {
			return err
		}
		if instance == "" {
			return accountError("google_identity_pending", "Antigravity has not reported a Google account yet.", "")
		}
		storeState, storeErr := p.store.read()
		if storeErr != nil {
			return storeErr
		}
		current = googleSavedAccount{Credentials: storeState}
	} else if strings.EqualFold(current.Email, target.Email) {
		return errors.New("the target account is already running")
	}
	return p.replaceAndRestart(ctx, googleSwitchJournal{AppDir: p.appDir, OldInstance: instance, Previous: current, Target: target})
}

func (p googleAccountSwitch) replaceAndRestart(ctx context.Context, journal googleSwitchJournal) error {
	journal.AwaitingExit = true
	if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
		return fmt.Errorf("saving rollback data: %w", err)
	}
	return p.finishAfterExit(ctx, journal)
}

func (p googleAccountSwitch) finishAfterExit(ctx context.Context, journal googleSwitchJournal) error {
	current := journal.Previous
	if err := p.process.stop(); err != nil {
		return err
	}
	afterExit, err := p.store.read()
	if err != nil {
		return errors.Join(err, p.process.launch())
	}
	if !sameSnapshot(afterExit, current.Credentials) {
		if current.Email == "" {
			if afterExit.System != nil || afterExit.Fallback != nil {
				return errors.Join(errors.New("native credentials changed during shutdown; switch canceled"),
					os.Remove(p.journalPath()), p.process.launch())
			}
		} else {
			// The native client can persist a renewed token as it exits.
			if !sameGoogleAuthorization(afterExit.active(), current.Credentials.active(), current.Email) ||
				afterExit.validate(current.Email) != nil {
				return errors.Join(errors.New("native credentials changed during shutdown; switch canceled"),
					os.Remove(p.journalPath()), p.process.launch())
			}
			current.Credentials = afterExit
			journal.Previous = current
		}
	}
	if current.Email != "" {
		// Keep the latest native authorization when leaving a saved account.
		savedPath := filepath.Join(p.vault, "account-"+savedGoogleID(current.Email)+".dpapi")
		if _, err := os.Stat(savedPath); err == nil {
			if err := p.saveAccount(current); err != nil {
				return errors.Join(err, p.process.launch())
			}
		} else if !errors.Is(err, os.ErrNotExist) {
			return errors.Join(err, p.process.launch())
		}
	}
	journal.AwaitingExit = false
	if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
		return errors.Join(fmt.Errorf("saving rollback data: %w", err), p.process.launch())
	}
	if err := p.apply(&journal); err != nil {
		if restoreErr := p.rollback(journal); restoreErr != nil {
			return errors.Join(fmt.Errorf("writing native credentials: %w", err), fmt.Errorf("rollback is pending: %w", restoreErr))
		}
		return errors.Join(fmt.Errorf("credential write failed; previous credentials restored: %w", err), p.finishRollback())
	}
	return p.resume(ctx, journal)
}

func (p googleAccountSwitch) apply(journal *googleSwitchJournal) error {
	target := journal.Target.Credentials
	if err := p.store.writeSystem(target.System); err != nil {
		return err
	}
	if target.Fallback != nil || journal.Previous.Credentials.Fallback != nil {
		if err := p.store.writeFallback(target.Fallback); err != nil {
			return err
		}
	}
	actual, err := p.store.read()
	if err != nil {
		return err
	}
	if !sameSnapshot(actual, target) {
		return errors.New("the written credentials could not be verified")
	}
	applied := *journal
	applied.Applied = true
	if err := saveProtectedGoogle(p.journalPath(), applied); err != nil {
		return err
	}
	*journal = applied
	return nil
}

func (p googleAccountSwitch) resume(ctx context.Context, journal googleSwitchJournal) error {
	running, err := p.process.running()
	if err != nil {
		return err
	}
	if !running {
		actual, err := p.store.read()
		if err != nil {
			return err
		}
		if !sameSnapshot(actual, journal.Target.Credentials) {
			return errors.New("native credentials changed after the switch; use Antigravity to verify your current login")
		}
		if err := p.process.launch(); err != nil {
			return accountError("google_start_failed", "Google login updated. Antigravity could not start.", "")
		}
	}
	wait, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()
	var lastEmail, signedOutInstance string
	for {
		instance, email, err := p.process.identity(wait)
		if instance != "" && instance != journal.OldInstance {
			switch {
			case errors.Is(err, errGoogleRejected):
				return p.restoreRejectedSwitch(ctx, journal, instance)
			case errors.Is(err, errGoogleSignedOut):
				signedOutInstance = instance
				lastEmail = ""
			case err == nil && email != "":
				signedOutInstance = ""
				lastEmail = email
				if strings.EqualFold(email, journal.Target.Email) {
					// A native renewal can update the saved record only if the current
					// client still owns the credentials in the shared store.
					if current, err := p.store.read(); err == nil && !sameSnapshot(current, journal.Target.Credentials) {
						if liveInstance, saved, err := p.capture(wait); err == nil &&
							liveInstance == instance && strings.EqualFold(saved.Email, email) {
							if err := p.saveAccount(saved); err != nil {
								return err
							}
						}
					}
					return os.Remove(p.journalPath())
				}
			}
		}
		select {
		case <-wait.Done():
			if signedOutInstance != "" {
				return p.restoreRejectedSwitch(ctx, journal, signedOutInstance)
			}
			if lastEmail != "" {
				return errGoogleMismatch
			}
			return errGooglePending
		case <-ticker.C:
		}
	}
}

func (p googleAccountSwitch) restoreRejectedSwitch(ctx context.Context, journal googleSwitchJournal, failedInstance string) error {
	if ctx.Err() != nil {
		return errGoogleRejected
	}
	return errors.Join(errGoogleRejected, p.restore(ctx, journal, failedInstance))
}

func (p googleAccountSwitch) confirmRestoredLogin(ctx context.Context, journal googleSwitchJournal, failedInstance string) error {
	wait, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()
	for {
		instance, email, err := p.process.identity(wait)
		if instance != "" && instance != failedInstance && instance != journal.OldInstance {
			if (journal.Previous.Email == "" && errors.Is(err, errGoogleSignedOut)) ||
				(err == nil && email != "" && strings.EqualFold(email, journal.Previous.Email)) {
				return os.Remove(p.journalPath())
			}
			if errors.Is(err, errGoogleRejected) || (err == nil && email != "") {
				return errors.New("Antigravity did not restore the previous login")
			}
		}
		select {
		case <-wait.Done():
			return errors.New("could not confirm the restored Antigravity login")
		case <-ticker.C:
		}
	}
}

func (p googleAccountSwitch) restore(ctx context.Context, journal googleSwitchJournal, failedInstance string) error {
	if _, err := p.rollbackState(journal); err != nil {
		return err
	}
	if err := p.process.stop(); err != nil {
		var diagnostic *accountDiagnostic
		if errors.As(err, &diagnostic) && diagnostic.fields["key"] == "google_exit_manually" {
			return accountError("google_restore_exit", "Quit Antigravity, then click Restore previous account.", "")
		}
		return err
	}
	if !journal.Restoring {
		journal.Restoring = true
		if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
			return fmt.Errorf("saving rollback data: %w", err)
		}
	}
	if err := p.rollback(journal); err != nil {
		return err
	}
	if err := p.process.launch(); err != nil {
		return fmt.Errorf("previous credentials restored; open Antigravity manually: %w", err)
	}
	return p.confirmRestoredLogin(ctx, journal, failedInstance)
}

func (p googleAccountSwitch) rollbackState(journal googleSwitchJournal) (googleSnapshot, error) {
	current, err := p.store.read()
	if err != nil {
		return googleSnapshot{}, err
	}
	if journal.Adding {
		// During an add flow, any signed-out or intermediate credential state can be
		// replaced with the previously backed-up account.
		return current, nil
	}
	previous, target := journal.Previous.Credentials, journal.Target.Credentials
	matchesPrevious := func(blob, old []byte) bool {
		if journal.Previous.Email == "" {
			return bytes.Equal(blob, old)
		}
		return blob == nil || sameGoogleAuthorization(blob, old, journal.Previous.Email)
	}
	matchesTarget := func(blob, next []byte) bool {
		return blob == nil || sameGoogleAuthorization(blob, next, journal.Target.Email)
	}
	belongsToSwitch := func(blob, old, next []byte) bool {
		return matchesPrevious(blob, old) || matchesTarget(blob, next)
	}
	previousSystem, previousFile := previous.System, previous.Fallback
	if journal.Previous.Email != "" {
		if previousSystem == nil {
			previousSystem = previous.active()
		}
		if previousFile == nil {
			previousFile = previous.active()
		}
	}
	if !belongsToSwitch(current.Fallback, previousFile, target.active()) ||
		!belongsToSwitch(current.System, previousSystem, target.active()) {
		return googleSnapshot{}, errors.New("native credentials changed independently; automatic rollback stopped")
	}
	return current, nil
}

func (p googleAccountSwitch) rollback(journal googleSwitchJournal) error {
	running, err := p.process.running()
	if err != nil {
		return err
	}
	if running {
		return errors.New("close Antigravity before restoring credentials")
	}
	current, err := p.rollbackState(journal)
	if err != nil {
		return err
	}
	previous := journal.Previous.Credentials
	if !bytes.Equal(current.Fallback, previous.Fallback) {
		if err := p.store.writeFallback(previous.Fallback); err != nil {
			return err
		}
	}
	if !bytes.Equal(current.System, previous.System) {
		if previous.System == nil {
			if err := p.store.deleteSystem(); err != nil {
				return err
			}
		} else if err := p.store.writeSystem(previous.System); err != nil {
			return err
		}
	}
	restored, err := p.store.read()
	if err != nil {
		return err
	}
	if !sameSnapshot(restored, previous) {
		return errors.New("could not verify the restored credentials")
	}
	return nil
}

func (p googleAccountSwitch) finishRollback() error {
	if err := os.Remove(p.journalPath()); err != nil {
		return err
	}
	if err := p.process.launch(); err != nil {
		return fmt.Errorf("previous credentials restored; open Antigravity manually: %w", err)
	}
	return nil
}
