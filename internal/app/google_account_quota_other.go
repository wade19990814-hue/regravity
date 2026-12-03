//go:build !amd64

package app

import (
	"context"
	"errors"
)

func getGoogleAccountQuotas(context.Context, string, string, bool) (map[string]any, error) {
	return nil, errors.New("Google account quota query is only supported on Windows x64")
}
