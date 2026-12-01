//go:build !windows || !amd64

package app

import "context"

func googleAccountAction(context.Context, string, string, string) (map[string]any, error) {
	return nil, accountError("google_disabled", "Google account switching is unavailable on this platform.", "")
}

func addGoogleAccountStatus(string, map[string]any) {}
