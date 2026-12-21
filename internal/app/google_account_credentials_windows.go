//go:build amd64

package app

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

const (
	credentialLimit           = 2560
	nativeGoogleTarget        = "gemini:antigravity"
	nativeGoogleUnifiedTarget = "gemini:antigravity-unified"
)

type googleSnapshot struct {
	System   []byte
	Fallback []byte
	Unified  bool `json:"Unified,omitempty"`
}

func sameSnapshot(a, b googleSnapshot) bool {
	return a.Unified == b.Unified && bytes.Equal(a.System, b.System) && bytes.Equal(a.Fallback, b.Fallback)
}

type googleNativeToken struct {
	Access  string    `json:"access_token"`
	Refresh string    `json:"refresh_token"`
	Expiry  time.Time `json:"expiry"`
}

func defaultGoogleNativeStore() (googleNativeStore, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return googleNativeStore{}, err
	}
	geminiDir := filepath.Join(home, ".gemini")
	var userScope string
	if configDir, cerr := os.UserConfigDir(); cerr == nil && configDir != "" {
		userScope = filepath.Join(configDir, "Antigravity", "credential-user-scope")
	}
	return googleNativeStore{
		target:          nativeGoogleTarget,
		fallback:        filepath.Join(geminiDir, "jetski-standalone-oauth-token"),
		unifiedTarget:   nativeGoogleUnifiedTarget,
		unifiedFallback: filepath.Join(geminiDir, "jetski-standalone-oauth-token-unified"),
		unifiedFlag:     filepath.Join(geminiDir, "antigravity-unified-session"),
		userScope:       userScope,
	}, nil
}

type googleJWTClaims struct {
	Email string `json:"email"`
	Aud   string `json:"aud"`
}

func decodeGoogleJWTClaims(idToken string) (googleJWTClaims, error) {
	pieces := strings.Split(idToken, ".")
	if len(pieces) != 3 {
		return googleJWTClaims{}, errors.New("unrecognized identity data in the native authorization")
	}
	data, err := base64.RawURLEncoding.DecodeString(pieces[1])
	if err != nil {
		return googleJWTClaims{}, err
	}
	var claims googleJWTClaims
	if err := json.Unmarshal(data, &claims); err != nil {
		return googleJWTClaims{}, err
	}
	return claims, nil
}

func readGoogleTokenDetails(blob []byte, email string) (googleNativeToken, string, error) {
	if len(blob) == 0 {
		return googleNativeToken{}, "", errors.New("no native Google credentials found")
	}
	var value struct {
		Token googleNativeToken `json:"token"`
		ID    string            `json:"id_token"`
	}
	if json.Unmarshal(blob, &value) != nil || value.Token.Access == "" ||
		value.Token.Refresh == "" || value.Token.Expiry.IsZero() {
		return value.Token, "", errors.New("unrecognized native authorization")
	}
	if value.ID != "" {
		// This checks consistency with the native session, not token authenticity.
		claims, err := decodeGoogleJWTClaims(value.ID)
		if err != nil {
			if strings.Contains(err.Error(), "unrecognized identity data") {
				return value.Token, "", err
			}
			return value.Token, "", errors.New("native authorization disagrees with the running account")
		}
		if claims.Email != "" && !strings.EqualFold(claims.Email, email) {
			return value.Token, "", errors.New("native authorization disagrees with the running account")
		}
	}
	return value.Token, value.ID, nil
}

func readGoogleToken(blob []byte, email string) (googleNativeToken, error) {
	tok, _, err := readGoogleTokenDetails(blob, email)
	return tok, err
}

func sameGoogleAuthorization(blob, expected []byte, email string) bool {
	if bytes.Equal(blob, expected) {
		return true
	}
	a, aErr := readGoogleToken(blob, email)
	b, bErr := readGoogleToken(expected, email)
	return aErr == nil && bErr == nil && a.Refresh == b.Refresh
}

func (s googleSnapshot) active() []byte {
	if s.System != nil {
		return s.System
	}
	return s.Fallback
}

func (s googleSnapshot) token(email string) (googleNativeToken, error) {
	native, err := readGoogleToken(s.active(), email)
	if err != nil {
		return googleNativeToken{}, err
	}
	if s.System != nil && s.Fallback != nil {
		fallback, err := readGoogleToken(s.Fallback, email)
		if err != nil || fallback.Refresh != native.Refresh {
			return googleNativeToken{}, errors.New("the system credential and desktop fallback disagree")
		}
	}
	return native, nil
}

func googleCredentialEmail(ctx context.Context, access string) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, 12*time.Second)
	defer cancel()
	client := &http.Client{
		Timeout:       8 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}
	return lookupGoogleCredentialEmail(ctx, client, "https://www.googleapis.com/oauth2/v2/userinfo", access)
}

func lookupGoogleCredentialEmail(ctx context.Context, client *http.Client, endpoint, access string) (string, error) {
	email, retry, err := requestGoogleCredentialEmail(ctx, client, endpoint, access)
	if !retry {
		return email, err
	}
	// UserInfo is a read. One retry can recover an interrupted connection or
	// temporary service error before asking the user to repeat the action.
	delay := time.NewTimer(350 * time.Millisecond)
	defer delay.Stop()
	select {
	case <-ctx.Done():
		return "", errGoogleCredentialUnavailable
	case <-delay.C:
		email, _, err = requestGoogleCredentialEmail(ctx, client, endpoint, access)
		return email, err
	}
}

func requestGoogleCredentialEmail(ctx context.Context, client *http.Client, endpoint, access string) (email string, retry bool, err error) {
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return "", false, errGoogleCredentialUnavailable
	}
	request.Header.Set("Authorization", "Bearer "+access)
	request.Header.Set("Accept", "application/json")
	response, err := client.Do(request)
	if err != nil {
		return "", ctx.Err() == nil, errGoogleCredentialUnavailable
	}
	defer response.Body.Close()
	switch response.StatusCode {
	case http.StatusUnauthorized, http.StatusForbidden:
		return "", false, errGoogleRejected
	case http.StatusRequestTimeout, http.StatusTooManyRequests, http.StatusInternalServerError,
		http.StatusBadGateway, http.StatusServiceUnavailable, http.StatusGatewayTimeout:
		// Leave server-directed throttling to the next explicit attempt.
		return "", response.Header.Get("Retry-After") == "", errGoogleCredentialUnavailable
	case http.StatusOK:
	default:
		return "", false, errGoogleCredentialUnavailable
	}
	var account struct {
		Email    string `json:"email"`
		Verified bool   `json:"verified_email"`
	}
	if err := json.NewDecoder(io.LimitReader(response.Body, 16<<10)).Decode(&account); err != nil {
		return "", errors.Is(err, io.EOF) || errors.Is(err, io.ErrUnexpectedEOF), errGoogleCredentialUnavailable
	}
	if !account.Verified || strings.TrimSpace(account.Email) == "" {
		return "", false, errGoogleCredentialUnavailable
	}
	return strings.TrimSpace(account.Email), false, nil
}

func (s googleSnapshot) validate(email string) error {
	_, err := s.token(email)
	return err
}

type googleNativeStore struct {
	target          string
	fallback        string
	unifiedTarget   string
	unifiedFallback string
	unifiedFlag     string
	userScope       string
}

func (s googleNativeStore) hasUnifiedSlot() bool {
	return s.unifiedTarget != "" || s.unifiedFallback != "" || s.unifiedFlag != ""
}

func (s googleNativeStore) slotTarget(unified bool) string {
	if unified {
		return s.unifiedTarget
	}
	return s.target
}

func (s googleNativeStore) slotFallback(unified bool) string {
	if unified {
		return s.unifiedFallback
	}
	return s.fallback
}

func readGoogleSlot(target, fallback string) (system, fb []byte, err error) {
	if target != "" {
		system, err = readNativeGoogleCredential(target)
		if err != nil && !errors.Is(err, windows.ERROR_NOT_FOUND) {
			return nil, nil, fmt.Errorf("reading Windows credential: %w", err)
		}
	}
	if fallback != "" {
		fb, err = os.ReadFile(fallback)
		if err != nil && !errors.Is(err, os.ErrNotExist) {
			return nil, nil, fmt.Errorf("reading desktop fallback: %w", err)
		}
	}
	return system, fb, nil
}

func (s googleNativeStore) read() (googleSnapshot, error) {
	flagPresent := false
	if s.unifiedFlag != "" {
		_, err := os.Stat(s.unifiedFlag)
		if err == nil {
			flagPresent = true
		} else if !errors.Is(err, os.ErrNotExist) {
			return googleSnapshot{}, fmt.Errorf("checking unified session flag: %w", err)
		}
	}
	if flagPresent {
		system, fallback, err := readGoogleSlot(s.unifiedTarget, s.unifiedFallback)
		if err != nil {
			return googleSnapshot{}, err
		}
		return googleSnapshot{System: system, Fallback: fallback, Unified: true}, nil
	}
	system, fallback, err := readGoogleSlot(s.target, s.fallback)
	if err != nil {
		return googleSnapshot{}, err
	}
	if system != nil || fallback != nil || !s.hasUnifiedSlot() {
		return googleSnapshot{System: system, Fallback: fallback}, nil
	}
	// Fall back to the unified slot if legacy is empty and unified holds credentials
	// (e.g., if the unified session flag file was removed or skipped).
	uSystem, uFallback, err := readGoogleSlot(s.unifiedTarget, s.unifiedFallback)
	if err != nil {
		return googleSnapshot{}, err
	}
	if uSystem != nil || uFallback != nil {
		return googleSnapshot{System: uSystem, Fallback: uFallback, Unified: true}, nil
	}
	return googleSnapshot{}, nil
}

func (s googleNativeStore) writeSystem(unified bool, blob []byte) error {
	target := s.slotTarget(unified)
	if target == "" {
		if blob == nil {
			return nil
		}
		return errors.New("native credential target is not configured")
	}
	if blob == nil {
		return deleteNativeGoogleCredential(target)
	}
	return writeNativeGoogleCredential(target, blob)
}

func (s googleNativeStore) deleteSystem(unified bool) error {
	target := s.slotTarget(unified)
	if target == "" {
		return nil
	}
	return deleteNativeGoogleCredential(target)
}

func (s googleNativeStore) writeFallback(unified bool, blob []byte) error {
	fallback := s.slotFallback(unified)
	if fallback == "" {
		if blob == nil {
			return nil
		}
		return errors.New("desktop fallback path is not configured")
	}
	if blob == nil {
		err := os.Remove(fallback)
		if errors.Is(err, os.ErrNotExist) {
			return nil
		}
		return err
	}
	if err := os.MkdirAll(filepath.Dir(fallback), 0o700); err != nil {
		return err
	}
	return replacePrivateFile(fallback, blob)
}

func (s googleNativeStore) setUnified(unified bool) error {
	if s.unifiedFlag == "" {
		if unified {
			return errors.New("unified session flag path is not configured")
		}
		return nil
	}
	if !unified {
		err := os.Remove(s.unifiedFlag)
		if errors.Is(err, os.ErrNotExist) {
			return nil
		}
		return err
	}
	if err := os.MkdirAll(filepath.Dir(s.unifiedFlag), 0o700); err != nil {
		return err
	}
	return replacePrivateFile(s.unifiedFlag, []byte("1\n"))
}

func (s googleNativeStore) readUserScope() ([]byte, error) {
	if s.userScope == "" {
		return nil, nil
	}
	data, err := os.ReadFile(s.userScope)
	if errors.Is(err, os.ErrNotExist) {
		return nil, nil
	}
	return data, err
}

func (s googleNativeStore) clearUserScope() error {
	if s.userScope == "" {
		return nil
	}
	err := os.Remove(s.userScope)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	return err
}

func (s googleNativeStore) restoreUserScope(data []byte) error {
	if s.userScope == "" || len(data) == 0 {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(s.userScope), 0o700); err != nil {
		return err
	}
	return replacePrivateFile(s.userScope, data)
}

var (
	advapi     = windows.NewLazySystemDLL("advapi32.dll")
	credRead   = advapi.NewProc("CredReadW")
	credWrite  = advapi.NewProc("CredWriteW")
	credDelete = advapi.NewProc("CredDeleteW")
	credFree   = advapi.NewProc("CredFree")
)

type windowsCredential struct {
	flags, kind             uint32
	target, comment         *uint16
	lastWritten             windows.Filetime
	size                    uint32
	blob                    *byte
	persist, attributeCount uint32
	attributes              unsafe.Pointer
	alias, username         *uint16
}

func readNativeGoogleCredential(targetName string) ([]byte, error) {
	target, _ := windows.UTF16PtrFromString(targetName)
	var cred *windowsCredential
	ok, _, err := credRead.Call(uintptr(unsafe.Pointer(target)), 1, 0, uintptr(unsafe.Pointer(&cred)))
	if ok == 0 {
		return nil, err
	}
	defer credFree.Call(uintptr(unsafe.Pointer(cred)))
	if cred.size == 0 || cred.size > credentialLimit {
		return nil, errors.New("unexpected Windows credential size")
	}
	return bytes.Clone(unsafe.Slice(cred.blob, cred.size)), nil
}

func writeNativeGoogleCredential(targetName string, blob []byte) error {
	if len(blob) == 0 || len(blob) > credentialLimit {
		return errors.New("unexpected Windows credential size")
	}
	target, _ := windows.UTF16PtrFromString(targetName)
	user := "antigravity"
	if _, after, ok := strings.Cut(targetName, ":"); ok && after != "" {
		user = after
	}
	username, _ := windows.UTF16PtrFromString(user)
	cred := windowsCredential{kind: 1, target: target, username: username, size: uint32(len(blob)), blob: &blob[0], persist: 2}
	ok, _, err := credWrite.Call(uintptr(unsafe.Pointer(&cred)), 0)
	runtime.KeepAlive(cred)
	if ok == 0 {
		return err
	}
	return nil
}

func deleteNativeGoogleCredential(targetName string) error {
	target, _ := windows.UTF16PtrFromString(targetName)
	ok, _, err := credDelete.Call(uintptr(unsafe.Pointer(target)), 1, 0)
	if ok == 0 && !errors.Is(err, windows.ERROR_NOT_FOUND) {
		return err
	}
	return nil
}

func protectGoogleData(data []byte, encrypt bool) ([]byte, error) {
	if len(data) == 0 {
		return nil, errors.New("empty protected data")
	}
	input := windows.DataBlob{Size: uint32(len(data)), Data: &data[0]}
	var output windows.DataBlob
	var err error
	if encrypt {
		err = windows.CryptProtectData(&input, nil, nil, 0, nil, windows.CRYPTPROTECT_UI_FORBIDDEN, &output)
	} else {
		err = windows.CryptUnprotectData(&input, nil, nil, 0, nil, windows.CRYPTPROTECT_UI_FORBIDDEN, &output)
	}
	if err != nil {
		return nil, err
	}
	plain := unsafe.Slice(output.Data, output.Size)
	result := bytes.Clone(plain)
	clear(plain)
	_, _ = windows.LocalFree(windows.Handle(uintptr(unsafe.Pointer(output.Data))))
	return result, nil
}

func replacePrivateFile(path string, data []byte) error {
	file, err := os.CreateTemp(filepath.Dir(path), ".regravity-google-*")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())
	// Apply a restricted DACL before writing the file, including a native fallback.
	user, err := windows.GetCurrentProcessToken().GetTokenUser()
	if err == nil {
		var descriptor *windows.SECURITY_DESCRIPTOR
		descriptor, err = windows.SecurityDescriptorFromString("D:P(A;;FA;;;SY)(A;;FA;;;" + user.User.Sid.String() + ")")
		if err == nil {
			var dacl *windows.ACL
			dacl, _, err = descriptor.DACL()
			if err == nil {
				err = windows.SetNamedSecurityInfo(file.Name(), windows.SE_FILE_OBJECT,
					windows.DACL_SECURITY_INFORMATION|windows.PROTECTED_DACL_SECURITY_INFORMATION, nil, nil, dacl, nil)
			}
		}
	}
	if err == nil {
		_, err = file.Write(data)
	}
	if err == nil {
		err = file.Sync()
	}
	if closeErr := file.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return err
	}
	from, err := windows.UTF16PtrFromString(file.Name())
	if err != nil {
		return err
	}
	to, err := windows.UTF16PtrFromString(path)
	if err != nil {
		return err
	}
	return windows.MoveFileEx(from, to, windows.MOVEFILE_REPLACE_EXISTING|windows.MOVEFILE_WRITE_THROUGH)
}

func saveProtectedGoogle(path string, value any) error {
	raw, err := json.Marshal(value)
	if err != nil {
		return err
	}
	defer clear(raw)
	protected, err := protectGoogleData(raw, true)
	if err != nil {
		return err
	}
	return replacePrivateFile(path, protected)
}

func readProtectedGoogle(path string, dest any) error {
	protected, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	raw, err := protectGoogleData(protected, false)
	if err != nil {
		return err
	}
	defer clear(raw)
	return json.Unmarshal(raw, dest)
}
