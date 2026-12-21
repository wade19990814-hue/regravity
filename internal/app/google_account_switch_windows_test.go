//go:build amd64

package app

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

type fakeGoogleStore struct {
	state         googleSnapshot
	fallbackError error
	deleteError   error
	writes        int
	beforeRead    func()
}

func (s *fakeGoogleStore) read() (googleSnapshot, error) {
	if s.beforeRead != nil {
		s.beforeRead()
	}
	return s.state, nil
}
func (s *fakeGoogleStore) writeSystem(unified bool, blob []byte) error {
	s.writes++
	if unified == s.state.Unified {
		s.state.System = blob
	}
	return nil
}
func (s *fakeGoogleStore) deleteSystem(unified bool) error {
	s.writes++
	if s.deleteError != nil {
		err := s.deleteError
		s.deleteError = nil
		return err
	}
	if unified == s.state.Unified {
		s.state.System = nil
	}
	return nil
}
func (s *fakeGoogleStore) writeFallback(unified bool, blob []byte) error {
	s.writes++
	if s.fallbackError != nil {
		err := s.fallbackError
		s.fallbackError = nil
		return err
	}
	if unified == s.state.Unified {
		s.state.Fallback = blob
	}
	return nil
}
func (s *fakeGoogleStore) setUnified(unified bool) error {
	s.writes++
	s.state.Unified = unified
	return nil
}
func (s *fakeGoogleStore) readUserScope() ([]byte, error) { return nil, nil }
func (s *fakeGoogleStore) clearUserScope() error          { return nil }
func (s *fakeGoogleStore) restoreUserScope([]byte) error {
	return nil
}

func fakeGoogleAccount(id string, withFallback bool, expiry time.Time) googleSavedAccount {
	blob, err := json.Marshal(map[string]any{"token": googleNativeToken{
		Access: id + "-synthetic-access", Refresh: id + "-synthetic-refresh", Expiry: expiry,
	}})
	if err != nil {
		panic(err)
	}
	state := googleSnapshot{System: blob}
	if withFallback {
		state.Fallback = blob
	}
	return googleSavedAccount{Email: id + "@example.test", Credentials: state}
}

type fakeGoogleProcess struct {
	store             *fakeGoogleStore
	accounts          []googleSavedAccount
	running           bool
	generation, stops int
	launchError       error
}

func (f *fakeGoogleProcess) identity(context.Context) (string, string, error) {
	if !f.running {
		return "", "", nil
	}
	if f.store.state.System == nil && f.store.state.Fallback == nil {
		return fmt.Sprintf("process-%d", f.generation), "", errGoogleSignedOut
	}
	for _, account := range f.accounts {
		if sameSnapshot(f.store.state, account.Credentials) {
			return fmt.Sprintf("process-%d", f.generation), account.Email, nil
		}
	}
	return "", "", errors.New("mixed credentials")
}

func (f *fakeGoogleProcess) credentialEmail(_ context.Context, access string) (string, error) {
	for _, account := range f.accounts {
		token, err := account.Credentials.token(account.Email)
		if err == nil && token.Access == access {
			return account.Email, nil
		}
	}
	return "", errGoogleRejected
}

func (f *fakeGoogleProcess) stop() error {
	f.running = false
	f.stops++
	return nil
}

func (f *fakeGoogleProcess) launch() error {
	if f.launchError != nil {
		return f.launchError
	}
	f.running = true
	f.generation++
	return nil
}

func setupGoogleSwitch(t *testing.T, withFallback bool) (googleAccountSwitch, *fakeGoogleProcess, googleSavedAccount, googleSavedAccount) {
	t.Helper()
	expiry := time.Now().Add(time.Hour)
	a, b := fakeGoogleAccount("a", withFallback, expiry), fakeGoogleAccount("b", withFallback, expiry)
	store := &fakeGoogleStore{state: a.Credentials}
	host := &fakeGoogleProcess{running: true, store: store, accounts: []googleSavedAccount{a, b}}
	prototype := googleAccountSwitch{appDir: t.TempDir(), vault: t.TempDir(), store: store, credentialEmail: host.credentialEmail,
		process: googleAccountProcess{running: func() (bool, error) { return host.running, nil },
			stop: host.stop, launch: host.launch, identity: host.identity, currentIdentity: host.identity}}
	return prototype, host, a, b
}

func TestGoogleAccountSwitchReadsLiveIdentityBeforeRestart(t *testing.T) {
	for _, test := range []struct {
		name, wantEmail string
		replies         []string
		wantErr         error
	}{
		{name: "authorization query is temporarily unavailable", wantEmail: "active@example.test",
			replies: []string{"unavailable", "signed-in"}},
		{name: "no account is signed in", replies: []string{"signed-out"}, wantErr: errGoogleSignedOut},
	} {
		t.Run(test.name, func(t *testing.T) {
			t.Setenv("LOCALAPPDATA", t.TempDir())
			dir := t.TempDir()
			calls := make(chan string, 4)
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				var request struct{ Value string }
				if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
					t.Error(err)
					return
				}
				index := len(calls)
				calls <- request.Value
				if index >= len(test.replies) {
					t.Error("unexpected identity query")
					return
				}
				reply := map[string]any{"instanceId": "current", "googleAccountManagement": true,
					"googleIdentityState": test.replies[index],
					"googleIdentity":      map[string]string{"email": "active@example.test"}}
				if err := json.NewEncoder(w).Encode(reply); err != nil {
					t.Error(err)
				}
			}))
			defer server.Close()
			statePath, err := providerDirectory(dir)
			if err != nil {
				t.Fatal(err)
			}
			if err := os.MkdirAll(statePath, 0o700); err != nil {
				t.Fatal(err)
			}
			address, _ := url.Parse(server.URL)
			port, _ := strconv.Atoi(address.Port())
			descriptor, _ := json.Marshal(map[string]any{"port": port, "key": strings.Repeat("00", 32)})
			if err := os.WriteFile(filepath.Join(statePath, "control.json"), descriptor, 0o600); err != nil {
				t.Fatal(err)
			}
			instance, email, err := readCurrentGoogleIdentity(t.Context(), dir)
			if instance != "current" || email != test.wantEmail || !errors.Is(err, test.wantErr) {
				t.Fatalf("unexpected current identity result: %q, %q, %v", instance, email, err)
			}
			if count := len(calls); count != len(test.replies) {
				t.Fatalf("got %d identity queries, want %d", count, len(test.replies))
			}
			for range test.replies {
				if got := <-calls; got != "google-identity" {
					t.Fatalf("query mode = %q, want google-identity", got)
				}
			}
		})
	}
}

func TestGoogleAccountNativeAddRoundTrip(t *testing.T) {
	for _, fallback := range []bool{false, true} {
		t.Run(fmt.Sprintf("fallback=%t", fallback), func(t *testing.T) {
			p, host, a, b := setupGoogleSwitch(t, fallback)
			ctx := t.Context()
			if err := p.run(ctx, "google-complete-add", ""); err != nil {
				t.Fatal(err)
			}
			aPath := filepath.Join(p.vault, "account-"+savedGoogleID(a.Email)+".dpapi")
			if _, err := os.Stat(aPath); !errors.Is(err, os.ErrNotExist) {
				t.Fatalf("automatic capture without an add must leave the current account alone: %v", err)
			}
			if err := p.run(ctx, "google-add", ""); err != nil {
				t.Fatal(err)
			}
			if !host.running || host.stops != 1 || host.generation != 1 {
				t.Fatalf("add must stop and relaunch Antigravity once, got %+v", host)
			}
			if host.store.state.System != nil || host.store.state.Fallback != nil {
				t.Fatal("add must clear native credentials before restarting into login screen")
			}
			var savedA googleSavedAccount
			if err := readProtectedGoogle(filepath.Join(p.vault, "account-"+savedGoogleID(a.Email)+".dpapi"), &savedA); err != nil {
				t.Fatalf("previous account must be backed up before clearing native credentials: %v", err)
			}
			var journal googleSwitchJournal
			if err := readProtectedGoogle(p.journalPath(), &journal); err != nil || !journal.Adding || !journal.Applied {
				t.Fatalf("expected active add journal, got err=%v journal=%+v", err, journal)
			}

			// Automatic capture while still signed out fails cleanly.
			if err := p.run(ctx, "google-complete-add", ""); !errors.Is(err, errGoogleSignedOut) {
				t.Fatalf("expected signed out error while user has not signed in, got %v", err)
			}
			// Signing back into the same previous account is rejected with google_add_different.
			host.store.state = a.Credentials
			err := p.run(ctx, "google-complete-add", "")
			var diag *accountDiagnostic
			if !errors.As(err, &diag) || diag.fields["key"] != "google_add_different" {
				t.Fatalf("expected google_add_different when signing into previous account, got %v", err)
			}
			// Signing into B allows Regravity to complete the add without a manual save.
			host.store.state = b.Credentials
			if err := p.run(ctx, "google-complete-add", ""); err != nil {
				t.Fatal(err)
			}
			if _, err := os.Stat(p.journalPath()); !errors.Is(err, os.ErrNotExist) {
				t.Fatalf("completed add left a journal: %v", err)
			}
			if err := p.run(ctx, "google-switch", savedGoogleID(a.Email)); err != nil {
				t.Fatal(err)
			}
			_, email, err := host.identity(ctx)
			if err != nil || email != a.Email {
				t.Fatalf("expected switched back to A, got %q (%v)", email, err)
			}
		})
	}
}

func TestGoogleAccountAddManualExitLaunchRetryAndRollback(t *testing.T) {
	t.Run("manual exit and resume", func(t *testing.T) {
		p, host, a, _ := setupGoogleSwitch(t, true)
		p.process.stop = func() error {
			if host.running {
				return accountError("google_exit_manually", "Quit Antigravity.", "")
			}
			return nil
		}
		if err := p.run(t.Context(), "google-add", ""); err == nil {
			t.Fatal("expected manual exit request")
		}
		var journal googleSwitchJournal
		if err := readProtectedGoogle(p.journalPath(), &journal); err != nil || !journal.Adding || !journal.AwaitingExit || journal.Applied {
			t.Fatalf("expected awaitingExit add journal, got %v %+v", err, journal)
		}
		if !sameSnapshot(host.store.state, a.Credentials) {
			t.Fatal("native credentials must stay intact while waiting for manual exit")
		}
		host.running = false
		if err := p.run(t.Context(), "google-resume", ""); err != nil {
			t.Fatal(err)
		}
		if !host.running || host.store.state.System != nil || host.store.state.Fallback != nil {
			t.Fatal("resuming add after manual exit must clear credentials and start Antigravity")
		}
	})

	t.Run("rollback after intermediate sign-in", func(t *testing.T) {
		p, host, a, b := setupGoogleSwitch(t, true)
		if err := p.run(t.Context(), "google-add", ""); err != nil {
			t.Fatal(err)
		}
		// Even if the user signed into B inside Antigravity, Restore previous account must restore A.
		host.store.state = b.Credentials
		if err := p.run(t.Context(), "google-rollback", ""); err != nil {
			t.Fatal(err)
		}
		if !host.running || !sameSnapshot(host.store.state, a.Credentials) {
			t.Fatal("rollback during add must restore previous account and relaunch")
		}
		if _, err := os.Stat(p.journalPath()); !errors.Is(err, os.ErrNotExist) {
			t.Fatalf("completed rollback left a journal: %v", err)
		}
	})

	t.Run("already signed out rejects google-add", func(t *testing.T) {
		p, host, _, _ := setupGoogleSwitch(t, false)
		host.store.state = googleSnapshot{}
		err := p.run(t.Context(), "google-add", "")
		var diag *accountDiagnostic
		if !errors.As(err, &diag) || diag.fields["key"] != "google_signed_out_add" {
			t.Fatalf("expected google_signed_out_add, got %v", err)
		}
	})
}

func TestGoogleAccountSwitchRoundTrip(t *testing.T) {
	for _, fallback := range []bool{false, true} {
		t.Run(fmt.Sprintf("fallback=%t", fallback), func(t *testing.T) {
			p, host, a, b := setupGoogleSwitch(t, fallback)
			ctx := t.Context()
			if err := p.run(ctx, "google-capture", ""); err != nil {
				t.Fatal(err)
			}
			host.store.state = b.Credentials // The test account signs in natively.
			if err := p.run(ctx, "google-capture", ""); err != nil {
				t.Fatal(err)
			}
			host.store.state = a.Credentials
			for _, target := range []string{"b", "a"} {
				if err := p.run(ctx, "google-switch", savedGoogleID(target+"@example.test")); err != nil {
					t.Fatal(err)
				}
				_, email, err := host.identity(ctx)
				if err != nil || email != target+"@example.test" {
					t.Fatalf("unexpected active identity: %q (%v)", email, err)
				}
			}
			if host.stops != 2 || host.generation != 2 {
				t.Fatalf("want one shutdown and restart per switch, got %+v", host)
			}
			data, err := os.ReadFile(filepath.Join(p.vault, "account-"+savedGoogleID(a.Email)+".dpapi"))
			if err != nil || bytes.Contains(data, []byte("a-synthetic-access")) || bytes.Contains(data, []byte(a.Email)) {
				t.Fatal("the saved account must be readable only after DPAPI decryption")
			}
		})
	}
}

func TestGoogleAccountSwitchFromSignedOutAndRollbackToSignedOut(t *testing.T) {
	p, host, a, _ := setupGoogleSwitch(t, true)
	ctx := t.Context()
	if err := p.saveAccount(a); err != nil {
		t.Fatal(err)
	}
	// Sign out Antigravity, then switch into saved account A.
	host.store.state = googleSnapshot{}
	if err := p.run(ctx, "google-switch", savedGoogleID(a.Email)); err != nil {
		t.Fatal(err)
	}
	if !host.running || !sameSnapshot(host.store.state, a.Credentials) {
		t.Fatal("switching from signed-out state must restore target credentials and launch")
	}

	// If switching from signed-out state fails before confirmation, rollback clears back to signed-out.
	journal := googleSwitchJournal{
		AppDir: p.appDir, OldInstance: "process-1",
		Previous: googleSavedAccount{}, Target: a, Applied: true,
	}
	if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
		t.Fatal(err)
	}
	if err := p.run(ctx, "google-rollback", ""); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(p.journalPath()); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("completed rollback left a journal: %v", err)
	}
	if !host.running || host.store.state.System != nil || host.store.state.Fallback != nil {
		t.Fatalf("rollback to signed-out must delete both stores, got %+v", host.store.state)
	}
}

func TestGoogleAccountManualRollbackRequiresNativeIdentity(t *testing.T) {
	p, host, previous, target := setupGoogleSwitch(t, true)
	host.store.state = target.Credentials
	journal := googleSwitchJournal{AppDir: p.appDir, OldInstance: "original", Previous: previous, Target: target, Applied: true}
	if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
		t.Fatal(err)
	}
	p.process.identity = func(ctx context.Context) (string, string, error) {
		if host.generation == 1 {
			return "process-1", "", errGoogleRejected
		}
		return host.identity(ctx)
	}
	ctx := t.Context()
	if err := p.run(ctx, "google-rollback", ""); err == nil {
		t.Fatal("rollback reported success without native authorization")
	}
	if err := readProtectedGoogle(p.journalPath(), &journal); err != nil || !journal.Restoring {
		t.Fatalf("rollback must remain pending for a retry: %v", err)
	}
	if err := p.run(ctx, "google-resume", ""); err == nil {
		t.Fatal("retry must not reapply the rejected switch")
	}
	if err := p.run(ctx, "google-rollback", ""); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(p.journalPath()); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("confirmed rollback left a journal: %v", err)
	}
}

func TestGoogleAccountRemoveMissingReturnsDiagnostic(t *testing.T) {
	p, _, _, _ := setupGoogleSwitch(t, false)
	err := p.run(t.Context(), "google-remove", strings.Repeat("a", 32))
	var diag *accountDiagnostic
	if !errors.As(err, &diag) || diag.fields["key"] != "google_missing" {
		t.Fatalf("expected google_missing diagnostic without path leak, got %v", err)
	}
}

func TestGoogleAccountSwitchContinuesAfterManualExit(t *testing.T) {
	p, host, a, b := setupGoogleSwitch(t, true)
	if err := p.saveAccount(b); err != nil {
		t.Fatal(err)
	}
	p.process.stop = func() error {
		if host.running {
			return accountError("google_exit_manually", "Quit Antigravity.", "")
		}
		return nil
	}
	ctx := t.Context()
	if err := p.run(ctx, "google-switch", savedGoogleID(b.Email)); err == nil {
		t.Fatal("an older controller should ask the user to exit")
	}
	var pending googleSwitchJournal
	err := readProtectedGoogle(p.journalPath(), &pending)
	if err != nil || !pending.AwaitingExit || pending.Adding || pending.Applied {
		t.Fatalf("the operation must be suspended before writing credentials: %v", err)
	}
	if !host.running || host.store.writes != 0 || !sameSnapshot(host.store.state, a.Credentials) {
		t.Fatal("waiting for manual exit must preserve the current session")
	}
	host.running = false
	if err := p.run(ctx, "google-resume", ""); err != nil {
		t.Fatal(err)
	}
	if !host.running || !sameSnapshot(host.store.state, b.Credentials) {
		t.Fatal("continuing after manual exit must open the selected saved account")
	}
}

func TestGoogleAccountCaptureKeepsBackupWhenSharedCredentialBelongsToAnotherAccount(t *testing.T) {
	p, host, a, b := setupGoogleSwitch(t, true)
	if err := p.saveAccount(a); err != nil {
		t.Fatal(err)
	}
	host.store.state = b.Credentials
	p.process.currentIdentity = func(context.Context) (string, string, error) {
		return "process-0", a.Email, nil
	}
	wait, cancel := context.WithTimeout(t.Context(), 100*time.Millisecond)
	defer cancel()
	if err := p.run(wait, "google-capture", ""); !errors.Is(err, errGoogleMismatch) {
		t.Fatalf("expected a credential mismatch, got %v", err)
	}
	var saved googleSavedAccount
	if err := readProtectedGoogle(filepath.Join(p.vault, "account-"+savedGoogleID(a.Email)+".dpapi"), &saved); err != nil ||
		!sameSnapshot(saved.Credentials, a.Credentials) || host.stops != 0 {
		t.Fatalf("capture must preserve A's backup and session: %v", err)
	}
}

func TestGoogleAccountCaptureWaitsForNativeWriteback(t *testing.T) {
	p, host, _, _ := setupGoogleSwitch(t, false)
	renewed := fakeGoogleAccount("a", false, time.Now().Add(2*time.Hour))
	renewed.Credentials.System = bytes.Replace(renewed.Credentials.System,
		[]byte("a-synthetic-access"), []byte("a-renewed-access"), 1)
	host.accounts = append(host.accounts, renewed)
	var reads int
	host.store.beforeRead = func() {
		reads++
		if reads == 3 {
			host.store.state = renewed.Credentials
		}
	}
	var lookups int
	p.credentialEmail = func(ctx context.Context, access string) (string, error) {
		lookups++
		if lookups == 1 {
			return "", errGoogleRejected
		}
		return host.credentialEmail(ctx, access)
	}
	_, saved, err := p.capture(t.Context())
	if err != nil || !sameSnapshot(saved.Credentials, renewed.Credentials) || lookups != 2 {
		t.Fatalf("capture must wait for the native writeback and verify it once: %v", err)
	}
}

func TestGoogleAccountCaptureReusesVerifiedAuthorization(t *testing.T) {
	p, host, _, _ := setupGoogleSwitch(t, false)
	lookups := 0
	p.credentialEmail = func(ctx context.Context, access string) (string, error) {
		lookups++
		return host.credentialEmail(ctx, access)
	}
	if err := p.run(t.Context(), "google-capture", ""); err != nil {
		t.Fatal(err)
	}
	renewed := fakeGoogleAccount("a", false, time.Now().Add(2*time.Hour))
	renewed.Credentials.System = bytes.Replace(renewed.Credentials.System,
		[]byte("a-synthetic-access"), []byte("a-renewed-access"), 1)
	host.accounts = append(host.accounts, renewed)
	host.store.state = renewed.Credentials
	if err := p.run(t.Context(), "google-capture", ""); err != nil {
		t.Fatal(err)
	}
	if lookups != 1 {
		t.Fatalf("the same verified authorization should only be looked up once, got %d", lookups)
	}
}

func TestGoogleAccountCredentialLookupRequiresVerifiedEmail(t *testing.T) {
	const verified = `{"email":"account@example.test","verified_email":true}`
	for _, test := range []struct {
		name, body, retryAfter string
		status, attempts       int
		recovers               bool
		wantErr                error
	}{
		{name: "verified", status: 200, body: verified, attempts: 1},
		{name: "unverified", status: 200, body: `{"email":"account@example.test","verified_email":false}`, attempts: 1, wantErr: errGoogleCredentialUnavailable},
		{name: "rejected", status: 401, attempts: 1, wantErr: errGoogleRejected},
		{name: "forbidden", status: 403, attempts: 1, wantErr: errGoogleRejected},
		{name: "interrupted connection", attempts: 2, recovers: true},
		{name: "temporary failure", status: 503, attempts: 2, recovers: true},
		{name: "service remains unavailable", status: 503, attempts: 2, wantErr: errGoogleCredentialUnavailable},
		{name: "server directs a later retry", status: 429, retryAfter: "30", attempts: 1, wantErr: errGoogleCredentialUnavailable},
		{name: "truncated response", status: 200, body: `{"email":`, attempts: 2, recovers: true},
	} {
		t.Run(test.name, func(t *testing.T) {
			var attempts atomic.Int32
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.Method != http.MethodGet || r.Header.Get("Authorization") != "Bearer synthetic" {
					t.Error("expected the saved access token in the authorization header")
				}
				if attempts.Add(1) == 2 && test.recovers {
					_, _ = w.Write([]byte(verified))
					return
				}
				if test.status == 0 {
					conn, _, err := http.NewResponseController(w).Hijack()
					if err != nil {
						t.Error("could not interrupt the fixture connection")
						return
					}
					_ = conn.Close()
					return
				}
				if test.retryAfter != "" {
					w.Header().Set("Retry-After", test.retryAfter)
				}
				w.WriteHeader(test.status)
				_, _ = w.Write([]byte(test.body))
			}))
			defer srv.Close()
			wantEmail := ""
			if test.wantErr == nil {
				wantEmail = "account@example.test"
			}
			email, err := lookupGoogleCredentialEmail(t.Context(), srv.Client(), srv.URL, "synthetic")
			if email != wantEmail || !errors.Is(err, test.wantErr) || int(attempts.Load()) != test.attempts {
				t.Fatalf("unexpected credential result %q, %v, requests=%d", email, err, attempts.Load())
			}
		})
	}
}

func TestGoogleAccountSwitchSupportsFallbackOnly(t *testing.T) {
	p, host, a, b := setupGoogleSwitch(t, true)
	b.Credentials.System = nil
	host.accounts = []googleSavedAccount{a, b}
	if err := p.run(t.Context(), "google-capture", ""); err != nil {
		t.Fatal(err)
	}
	if err := p.switchTo(t.Context(), b); err != nil {
		t.Fatal(err)
	}
	if !sameSnapshot(host.store.state, b.Credentials) {
		t.Fatal("switch must preserve the fallback-only layout")
	}
	if err := p.run(t.Context(), "google-capture", ""); err != nil {
		t.Fatal(err)
	}
	if err := p.run(t.Context(), "google-switch", savedGoogleID(a.Email)); err != nil {
		t.Fatal(err)
	}
	if !sameSnapshot(host.store.state, a.Credentials) {
		t.Fatal("switching back must restore the system credential and fallback")
	}
}

func TestGoogleAccountSwitchRestoresAfterAuthorizationRejection(t *testing.T) {
	p, host, a, b := setupGoogleSwitch(t, true)
	var restoredIdentityChecked bool
	p.process.identity = func(ctx context.Context) (string, string, error) {
		if host.running && host.generation == 1 {
			return "process-1", "", errGoogleRejected
		}
		instance, email, err := host.identity(ctx)
		restoredIdentityChecked = host.generation == 2 && email == a.Email && err == nil
		return instance, email, err
	}
	if err := p.switchTo(t.Context(), b); !errors.Is(err, errGoogleRejected) {
		t.Fatalf("expected rejected authorization, got %v", err)
	}
	if !restoredIdentityChecked || !sameSnapshot(host.store.state, a.Credentials) {
		t.Fatal("the previous authorization must be restored and confirmed by the new process")
	}
	if _, err := os.Stat(p.journalPath()); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("completed recovery left a journal: %v", err)
	}
}

func TestGoogleAccountSwitchInvalidTargetLeavesCurrentAppRunning(t *testing.T) {
	p, host, a, _ := setupGoogleSwitch(t, false)
	target := googleSavedAccount{Email: "missing@example.test", Credentials: googleSnapshot{System: []byte(`{"token":{}}`)}}
	if err := p.switchTo(t.Context(), target); err == nil || !strings.Contains(strings.ToLower(err.Error()), "sign in to this google account") {
		t.Fatalf("expected preparation failure, got %v", err)
	}
	if host.stops != 0 || !host.running || host.store.writes != 0 || !sameSnapshot(host.store.state, a.Credentials) {
		t.Fatal("a failed preparation must leave the current client and credentials intact")
	}
}

func TestGoogleAccountSwitchSavesNativeRenewal(t *testing.T) {
	p, host, _, _ := setupGoogleSwitch(t, true)
	expired := fakeGoogleAccount("target", true, time.Now().Add(-time.Minute))
	renewed := fakeGoogleAccount("target", true, time.Now().Add(time.Hour))
	host.accounts = append(host.accounts, renewed)
	p.process.launch = func() error {
		if !sameSnapshot(host.store.state, expired.Credentials) {
			t.Fatal("the stored authorization must be passed to the native client intact")
		}
		host.store.state = renewed.Credentials
		return host.launch()
	}
	if err := p.switchTo(t.Context(), expired); err != nil {
		t.Fatal(err)
	}
	var saved googleSavedAccount
	path := filepath.Join(p.vault, "account-"+savedGoogleID(renewed.Email)+".dpapi")
	if err := readProtectedGoogle(path, &saved); err != nil || !sameSnapshot(saved.Credentials, renewed.Credentials) {
		t.Fatalf("authorization renewed by Antigravity was not retained: %v", err)
	}
}

func TestGoogleAccountSwitchRollsBackPartialWrite(t *testing.T) {
	p, host, a, b := setupGoogleSwitch(t, true)
	host.store.fallbackError = errors.New("injected fallback failure")
	if err := p.switchTo(t.Context(), b); err == nil || !strings.Contains(err.Error(), "previous credentials restored") {
		t.Fatalf("expected restored credentials, got %v", err)
	}
	if !host.running || !sameSnapshot(host.store.state, a.Credentials) {
		t.Fatal("rollback must restore both stores and reopen the app")
	}
	if _, err := os.Stat(p.journalPath()); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("completed rollback left a journal: %v", err)
	}
}

func TestGoogleAccountSwitchKeepsAppliedJournalInSync(t *testing.T) {
	p, _, a, b := setupGoogleSwitch(t, true)
	journal := googleSwitchJournal{Previous: a, Target: b}
	if err := p.apply(&journal); err != nil {
		t.Fatal(err)
	}
	var saved googleSwitchJournal
	if err := readProtectedGoogle(p.journalPath(), &saved); err != nil || !saved.Applied || !journal.Applied {
		t.Fatalf("both journals must reflect the verified write: %v", err)
	}
}

func TestGoogleAccountSwitchResumesLaunchWithoutRewriting(t *testing.T) {
	p, host, _, b := setupGoogleSwitch(t, true)
	host.launchError = errors.New("injected launch failure")
	if err := p.switchTo(t.Context(), b); err == nil || !strings.Contains(err.Error(), "Antigravity could not start") {
		t.Fatalf("expected recoverable launch failure, got %v", err)
	}
	if !sameSnapshot(host.store.state, b.Credentials) {
		t.Fatal("both stores should already point to the target")
	}
	writes := host.store.writes
	host.launchError = nil
	if err := p.run(t.Context(), "google-resume", ""); err != nil {
		t.Fatal(err)
	}
	if host.store.writes != writes || !host.running {
		t.Fatal("resume should start without touching either credential store")
	}
}

func TestGoogleAccountSwitchRejectsStaleOrWrongIdentity(t *testing.T) {
	for _, test := range []struct{ instance, email, want string }{
		{"old", "b@example.test", "has not reported a Google account"},
		{"new", "a@example.test", "signed in to a different Google account"},
		{"signed-out", "", "Sign in to this Google account"},
	} {
		t.Run(test.instance, func(t *testing.T) {
			p, _, a, b := setupGoogleSwitch(t, false)
			p.process.identity = func(context.Context) (string, string, error) {
				if test.instance == "signed-out" {
					return "new", "", errGoogleSignedOut
				}
				return test.instance, test.email, nil
			}
			ctx, cancel := context.WithCancel(t.Context())
			cancel()
			journal := googleSwitchJournal{AppDir: p.appDir, OldInstance: "old", Previous: a, Target: b, Applied: true}
			if err := saveProtectedGoogle(p.journalPath(), journal); err != nil {
				t.Fatal(err)
			}
			if err := p.resume(ctx, journal); err == nil || !strings.Contains(err.Error(), test.want) {
				t.Fatalf("wrong reply for stale or mismatched process: %v", err)
			}
			if _, err := os.Stat(p.journalPath()); err != nil {
				t.Fatalf("recovery data must be retained: %v", err)
			}
		})
	}
}

func TestGoogleAccountSwitchWindowsStoreWithSyntheticCredential(t *testing.T) {
	target := "Regravity:GoogleAccountSwitchTest:" + rand.Text()
	store := googleNativeStore{target: target, fallback: filepath.Join(t.TempDir(), "fallback.json")}
	t.Cleanup(func() {
		name, _ := windows.UTF16PtrFromString(target)
		deleteCredential := advapi.NewProc("CredDeleteW")
		if ok, _, err := deleteCredential.Call(uintptr(unsafe.Pointer(name)), 1, 0); ok == 0 && !errors.Is(err, windows.ERROR_NOT_FOUND) {
			t.Errorf("could not remove the synthetic credential: %v", err)
		}
	})
	expiry := time.Now().Add(time.Hour)
	a, b := fakeGoogleAccount("a", true, expiry), fakeGoogleAccount("b", true, expiry)
	if err := store.writeSystem(false, a.Credentials.System); err != nil {
		t.Fatal(err)
	}
	initial, err := store.read()
	if err != nil || initial.Fallback != nil || initial.Unified || !bytes.Equal(initial.System, a.Credentials.System) {
		t.Fatalf("initial synthetic credential could not be read: %v", err)
	}
	if err := store.writeFallback(false, a.Credentials.Fallback); err != nil {
		t.Fatal(err)
	}
	if err := store.writeSystem(false, b.Credentials.System); err != nil {
		t.Fatal(err)
	}
	if err := store.writeFallback(false, b.Credentials.Fallback); err != nil {
		t.Fatal(err)
	}
	final, err := store.read()
	if err != nil || !sameSnapshot(final, b.Credentials) {
		t.Fatalf("synthetic credential and fallback did not switch together: %v", err)
	}
	if err := store.deleteSystem(false); err != nil {
		t.Fatal(err)
	}
	if err := store.writeFallback(false, nil); err != nil {
		t.Fatal(err)
	}
	cleared, err := store.read()
	if err != nil || cleared.System != nil || cleared.Fallback != nil {
		t.Fatalf("synthetic stores were not cleared: err=%v state=%+v", err, cleared)
	}
}

type fakeSlottedGoogleStore struct {
	legacy          googleSnapshot
	unified         googleSnapshot
	unifiedFlag     bool
	userScope       []byte
	fallbackError   error
	writes          int
	afterScopeClear func()
}

func (s *fakeSlottedGoogleStore) read() (googleSnapshot, error) {
	if s.unifiedFlag {
		return googleSnapshot{System: s.unified.System, Fallback: s.unified.Fallback, Unified: true}, nil
	}
	if s.legacy.System != nil || s.legacy.Fallback != nil {
		return googleSnapshot{System: s.legacy.System, Fallback: s.legacy.Fallback, Unified: false}, nil
	}
	if s.unified.System != nil || s.unified.Fallback != nil {
		return googleSnapshot{System: s.unified.System, Fallback: s.unified.Fallback, Unified: true}, nil
	}
	return googleSnapshot{}, nil
}

func (s *fakeSlottedGoogleStore) writeSystem(unified bool, blob []byte) error {
	s.writes++
	if unified {
		s.unified.System = bytes.Clone(blob)
	} else {
		s.legacy.System = bytes.Clone(blob)
	}
	return nil
}

func (s *fakeSlottedGoogleStore) deleteSystem(unified bool) error {
	s.writes++
	if unified {
		s.unified.System = nil
	} else {
		s.legacy.System = nil
	}
	return nil
}

func (s *fakeSlottedGoogleStore) writeFallback(unified bool, blob []byte) error {
	s.writes++
	if s.fallbackError != nil {
		err := s.fallbackError
		s.fallbackError = nil
		return err
	}
	if unified {
		s.unified.Fallback = bytes.Clone(blob)
	} else {
		s.legacy.Fallback = bytes.Clone(blob)
	}
	return nil
}

func (s *fakeSlottedGoogleStore) setUnified(unified bool) error {
	s.writes++
	s.unifiedFlag = unified
	return nil
}

func (s *fakeSlottedGoogleStore) readUserScope() ([]byte, error) {
	return bytes.Clone(s.userScope), nil
}

func (s *fakeSlottedGoogleStore) clearUserScope() error {
	if len(s.userScope) == 0 {
		return nil
	}
	s.userScope = nil
	s.writes++
	if s.afterScopeClear != nil {
		s.afterScopeClear()
	}
	return nil
}

func (s *fakeSlottedGoogleStore) restoreUserScope(data []byte) error {
	if len(data) == 0 {
		return nil
	}
	s.userScope = bytes.Clone(data)
	s.writes++
	return nil
}

func fakeUnifiedGoogleAccount(id string, withFallback bool, expiry time.Time) googleSavedAccount {
	blob, err := json.Marshal(map[string]any{
		"token":   googleNativeToken{Access: id + "-unified-access", Refresh: id + "-unified-refresh", Expiry: expiry},
		"unified": true,
	})
	if err != nil {
		panic(err)
	}
	state := googleSnapshot{System: blob, Unified: true}
	if withFallback {
		state.Fallback = blob
	}
	return googleSavedAccount{Email: id + "@example.test", Credentials: state}
}

func TestGoogleUserScopeSurvivesInterruptionBeforeSwitchCommit(t *testing.T) {
	for _, adding := range []bool{false, true} {
		t.Run(fmt.Sprintf("adding=%t", adding), func(t *testing.T) {
			expiry := time.Now().Add(time.Hour)
			old := fakeGoogleAccount("before", false, expiry)
			journal := googleSwitchJournal{Previous: old, Adding: adding}
			if !adding {
				journal.Target = fakeUnifiedGoogleAccount("after", false, expiry)
			}
			want := []byte("scope-before-switch")
			store := &fakeSlottedGoogleStore{legacy: old.Credentials, userScope: bytes.Clone(want)}
			process := googleAccountProcess{
				stop: func() error { return nil }, running: func() (bool, error) { return false, nil },
				launch: func() error { return nil },
			}
			p := googleAccountSwitch{appDir: t.TempDir(), vault: t.TempDir(), store: store, process: process}
			journal.AppDir = p.appDir

			// Stop after the destructive operation, without running the normal in-process rollback.
			stop := errors.New("simulated process exit")
			store.afterScopeClear = func() { panic(stop) }
			func() {
				defer func() {
					if got := recover(); got != stop {
						t.Fatalf("did not interrupt at scope removal: %v", got)
					}
				}()
				if err := p.replaceAndRestart(t.Context(), journal); err != nil {
					t.Fatalf("switch failed before scope removal: %v", err)
				}
			}()
			store.afterScopeClear = nil
			if len(store.userScope) != 0 {
				t.Fatal("test did not interrupt after scope removal")
			}

			// Start fresh: the running operation's journal is no longer available.
			restarted := googleAccountSwitch{appDir: p.appDir, vault: p.vault, store: store, process: process}
			var pending googleSwitchJournal
			if err := readProtectedGoogle(restarted.journalPath(), &pending); err != nil {
				t.Fatal(err)
			}
			if pending.Applied || pending.AwaitingExit {
				t.Fatal("expected a switch interrupted before the applied checkpoint")
			}
			if err := restarted.rollback(pending); err != nil {
				t.Fatal(err)
			}
			if !bytes.Equal(store.userScope, want) {
				t.Fatal("rollback from the saved journal did not restore the previous user scope")
			}
		})
	}
}

func TestGoogleAccountUnifiedAndLegacyCrossSlotSwitchAndRollback(t *testing.T) {
	expiry := time.Now().Add(time.Hour)
	legacyAcct := fakeGoogleAccount("legacy", true, expiry)
	unifiedAcct := fakeUnifiedGoogleAccount("unified", false, expiry)

	store := &fakeSlottedGoogleStore{
		legacy:      legacyAcct.Credentials,
		unified:     unifiedAcct.Credentials,
		unifiedFlag: true,
		userScope:   []byte("unified-scope-pointer"),
	}
	running := true
	generation := 1
	accounts := []googleSavedAccount{legacyAcct, unifiedAcct}
	identity := func(context.Context) (string, string, error) {
		if !running {
			return "", "", nil
		}
		snap, _ := store.read()
		if snap.System == nil && snap.Fallback == nil {
			return fmt.Sprintf("proc-%d", generation), "", errGoogleSignedOut
		}
		for _, acct := range accounts {
			if sameSnapshot(snap, acct.Credentials) {
				return fmt.Sprintf("proc-%d", generation), acct.Email, nil
			}
		}
		return "", "", errors.New("unexpected credentials")
	}
	credEmail := func(_ context.Context, access string) (string, error) {
		for _, acct := range accounts {
			tok, err := acct.Credentials.token(acct.Email)
			if err == nil && tok.Access == access {
				return acct.Email, nil
			}
		}
		return "", errGoogleRejected
	}
	p := googleAccountSwitch{
		appDir: t.TempDir(), vault: t.TempDir(), store: store, credentialEmail: credEmail,
		process: googleAccountProcess{
			running:         func() (bool, error) { return running, nil },
			stop:            func() error { running = false; return nil },
			launch:          func() error { running = true; generation++; return nil },
			identity:        identity,
			currentIdentity: identity,
		},
	}

	// Capture unified account even when leftover legacy credentials exist.
	if err := p.run(t.Context(), "google-capture", ""); err != nil {
		t.Fatalf("capturing unified account failed: %v", err)
	}
	var savedUnified googleSavedAccount
	if err := readProtectedGoogle(p.accountPath(savedGoogleID(unifiedAcct.Email)), &savedUnified); err != nil {
		t.Fatalf("saved unified account missing: %v", err)
	}
	if !savedUnified.Credentials.Unified || !sameSnapshot(savedUnified.Credentials, unifiedAcct.Credentials) {
		t.Fatalf("saved unified snapshot mismatch: %+v", savedUnified.Credentials)
	}

	// Save legacy account into vault, then switch Unified -> Legacy.
	if err := p.saveAccount(legacyAcct); err != nil {
		t.Fatal(err)
	}
	if err := p.run(t.Context(), "google-switch", savedGoogleID(legacyAcct.Email)); err != nil {
		t.Fatalf("switching unified -> legacy failed: %v", err)
	}
	if store.unifiedFlag || store.unified.System != nil || store.unified.Fallback != nil || len(store.userScope) != 0 {
		t.Fatalf("unified slot, flag, and userScope must be cleared after switching to legacy: flag=%v scope=%q unified=%+v", store.unifiedFlag, store.userScope, store.unified)
	}
	got, err := store.read()
	if err != nil || !sameSnapshot(got, legacyAcct.Credentials) {
		t.Fatalf("expected legacy credentials after switch, got err=%v snap=%+v", err, got)
	}

	// Inject a write failure during Legacy -> Unified switch and verify clean rollback (including userScope).
	store.userScope = []byte("legacy-scope-pointer")
	store.fallbackError = errors.New("injected unified fallback write failure")
	if err := p.run(t.Context(), "google-switch", savedGoogleID(unifiedAcct.Email)); err == nil {
		t.Fatalf("expected legacy -> unified switch to fail on injected error")
	}
	if store.unifiedFlag || store.unified.System != nil || store.unified.Fallback != nil || string(store.userScope) != "legacy-scope-pointer" {
		t.Fatalf("rollback must clean partial unified slot and restore userScope: flag=%v scope=%q unified=%+v", store.unifiedFlag, store.userScope, store.unified)
	}
	got, err = store.read()
	if err != nil || !sameSnapshot(got, legacyAcct.Credentials) {
		t.Fatalf("rollback did not restore legacy credentials: err=%v snap=%+v", err, got)
	}

	// Now switch Legacy -> Unified cleanly.
	if err := p.run(t.Context(), "google-switch", savedGoogleID(unifiedAcct.Email)); err != nil {
		t.Fatalf("switching legacy -> unified failed: %v", err)
	}
	if !store.unifiedFlag || store.legacy.System != nil || store.legacy.Fallback != nil {
		t.Fatalf("legacy slot must be cleared and flag set after switching to unified: flag=%v legacy=%+v", store.unifiedFlag, store.legacy)
	}
	got, err = store.read()
	if err != nil || !sameSnapshot(got, unifiedAcct.Credentials) {
		t.Fatalf("expected unified credentials after switch, got err=%v snap=%+v", err, got)
	}

	// Start add from Unified must clear both slots and remove the unified flag.
	if err := p.run(t.Context(), "google-add", ""); err != nil {
		t.Fatalf("starting add from unified failed: %v", err)
	}
	if store.unifiedFlag || store.unified.System != nil || store.unified.Fallback != nil || store.legacy.System != nil || store.legacy.Fallback != nil {
		t.Fatalf("google-add must clear both slots and unified flag: flag=%v legacy=%+v unified=%+v", store.unifiedFlag, store.legacy, store.unified)
	}
}

func TestGoogleAccountUnifiedWindowsStoreWithSyntheticCredential(t *testing.T) {
	suffix := rand.Text()
	legacyTarget := "Regravity:GoogleLegacyTest:" + suffix
	unifiedTarget := "Regravity:GoogleUnifiedTest:" + suffix
	dir := t.TempDir()
	store := googleNativeStore{
		target:          legacyTarget,
		fallback:        filepath.Join(dir, "jetski-standalone-oauth-token"),
		unifiedTarget:   unifiedTarget,
		unifiedFallback: filepath.Join(dir, "jetski-standalone-oauth-token-unified"),
		unifiedFlag:     filepath.Join(dir, "antigravity-unified-session"),
		userScope:       filepath.Join(dir, "credential-user-scope"),
	}
	t.Cleanup(func() {
		_ = deleteNativeGoogleCredential(legacyTarget)
		_ = deleteNativeGoogleCredential(unifiedTarget)
	})

	expiry := time.Now().Add(time.Hour)
	legacyAcct := fakeGoogleAccount("legacy", false, expiry)
	unifiedAcct := fakeUnifiedGoogleAccount("unified", false, expiry)

	// Empty store returns a specific "no native Google credentials found" error on token decode.
	emptySnap, err := store.read()
	if err != nil || emptySnap.System != nil || emptySnap.Fallback != nil || emptySnap.Unified {
		t.Fatalf("expected empty snapshot, got err=%v snap=%+v", err, emptySnap)
	}
	if _, err := emptySnap.token(unifiedAcct.Email); err == nil || !strings.Contains(err.Error(), "no native Google credentials found") {
		t.Fatalf("expected missing credentials diagnostic, got: %v", err)
	}

	// Unified credential present even without flag file is discovered when legacy is empty.
	if err := store.writeSystem(true, unifiedAcct.Credentials.System); err != nil {
		t.Fatal(err)
	}
	snap, err := store.read()
	if err != nil || !sameSnapshot(snap, unifiedAcct.Credentials) {
		t.Fatalf("expected unified fallback discovery without flag, got err=%v snap=%+v", err, snap)
	}

	// With both legacy and unified present, the unified flag selects the unified slot.
	if err := store.writeSystem(false, legacyAcct.Credentials.System); err != nil {
		t.Fatal(err)
	}
	if err := store.setUnified(true); err != nil {
		t.Fatal(err)
	}
	snap, err = store.read()
	if err != nil || !sameSnapshot(snap, unifiedAcct.Credentials) {
		t.Fatalf("unified flag must select unified slot over legacy: err=%v snap=%+v", err, snap)
	}

	// Removing the unified flag selects legacy again.
	if err := store.setUnified(false); err != nil {
		t.Fatal(err)
	}
	snap, err = store.read()
	if err != nil || !sameSnapshot(snap, legacyAcct.Credentials) {
		t.Fatalf("removing unified flag must select legacy slot: err=%v snap=%+v", err, snap)
	}

	// Clearing and restoring credential-user-scope preserves file contents.
	if err := os.WriteFile(store.userScope, []byte("scope-v1"), 0o600); err != nil {
		t.Fatal(err)
	}
	prevScope, err := store.readUserScope()
	if err != nil || string(prevScope) != "scope-v1" {
		t.Fatalf("readUserScope failed: err=%v prev=%q", err, prevScope)
	}
	if err := store.clearUserScope(); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(store.userScope); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("credential-user-scope should be removed after clear, err=%v", err)
	}
	if err := store.restoreUserScope(prevScope); err != nil {
		t.Fatal(err)
	}
	restoredScope, err := os.ReadFile(store.userScope)
	if err != nil || string(restoredScope) != "scope-v1" {
		t.Fatalf("restoreUserScope did not restore file: err=%v got=%q", err, restoredScope)
	}
}
