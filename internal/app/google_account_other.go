//go:build !windows || !amd64

package app

import (
	"context"
	"errors"
)

func googleAccountAction(context.Context, string, string, string) (map[string]any, error) {
	return nil, accountError("google_disabled", "Google account switching is unavailable on this platform.", "")
}

func addGoogleAccountStatus(string, map[string]any) {}

func getGoogleAccountQuotas(context.Context, string, string, bool) (map[string]any, error) {
	return nil, errors.New("Google account quota query is only supported on Windows x64")
}
