package app

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"regravity/internal/core"
)

// Only fields explicitly projected here may leave the machine in a report.
func (a *App) GetDiagnostics() string {
	return diagnostics(a.ctx, a.svc, a.currentDir())
}

var versionNumber = regexp.MustCompile(`^[0-9]{1,5}(\.[0-9]{1,5}){1,3}$`)

func diagnostics(ctx context.Context, svc *core.Service, dir string) string {
	report := map[string]any{"regravityVersion": core.Version, "archive": "unavailable", "runtime": "unknown"}
	if st, err := svc.GetStatus(dir); err == nil {
		dir = st.AppDir
		if versionNumber.MatchString(st.AppVersion) {
			report["antigravityVersion"] = st.AppVersion
		}
		report["archive"] = map[string]any{"localized": st.CurrentLanguage != core.EnglishLocale,
			"providers": st.AccountModels, "metrics": st.SessionMetrics, "effortSlider": st.EffortSlider, "floatingHud": st.FloatingHud, "messagePins": st.MessagePins,
			"cleanBackup": st.CleanBackupStatus, "stateStale": st.StateIsStale}
	} else if resolved, err := core.ResolveAppDir(dir); err == nil {
		dir = resolved
	}
	if dir != "" {
		if root, err := providerDirectory(dir); err == nil {
			report["events"] = recentProviderEvents(root)
		}
		ctx, cancel := context.WithTimeout(ctx, 2*time.Second)
		defer cancel()
		state, err := modelAccountAction(ctx, dir, "status", "delivery")
		switch {
		case ctx.Err() != nil:
			report["runtime"] = "timeout"
		case err != nil:
			report["runtime"] = "unavailable"
		case state["offline"] == true:
			report["runtime"] = "offline"
		default:
			report["runtime"] = providerSummary(state)
		}
	}
	data, _ := json.MarshalIndent(report, "", "  ")
	return string(data)
}

func providerSummary(state map[string]any) map[string]any {
	rows := func(key string) []any { list, _ := state[key].([]any); return list }
	disabled := map[string]bool{}
	for _, item := range rows("disabledProviders") {
		if id, ok := item.(string); ok {
			disabled[id] = true
		}
	}
	custom := make([]map[string]any, 0)
	for _, row := range rows("customServices") {
		service, _ := row.(map[string]any)
		id, _ := service["id"].(string)
		protocol := "unknown"
		if service["protocol"] == "chat" || service["protocol"] == "responses" || service["protocol"] == "anthropic" {
			protocol = service["protocol"].(string)
		}
		custom = append(custom, map[string]any{"enabled": !disabled[id], "protocol": protocol})
	}
	result := map[string]any{"status": "online", "subscriptionEnabled": !disabled["chatgpt"], "customServices": custom,
		"selectedSubscriptionModels": len(rows("selectedModels")), "selectedCustomModels": len(rows("selectedCustom")),
		"registeredModels": len(rows("runningModels"))}
	for _, field := range []string{"bridgeReady", "serviceReady", "connected", "sharing", "runningExecutor", "runningCustomExecutor", "chatAccountsUnavailable"} {
		if value, ok := state[field].(bool); ok {
			result[field] = value
		}
	}
	for _, field := range []string{"catalogueError", "customError", "warning"} {
		message, _ := state[field].(string)
		result[field] = message != ""
	}
	return result
}

type diagnosticEvent struct {
	Time       time.Time `json:"time"`
	Event      string    `json:"event"`
	Count      *int      `json:"count,omitempty"`
	HTTPStatus *int      `json:"httpStatus,omitempty"`
}

func safeEvent(event string) string {
	switch event {
	case "custom-selection-unavailable", "authorization-link-copied", "authorization-browser-opened", "selection",
		"fast-preferences-unavailable", "models", "catalogue-upgrade-deferred", "tool-results", "tool-calls",
		"generation-completed", "google-login-link-copied", "google-login-link-failed", "google-login-link-pending", "catalogue", "native-generation", "request-failed",
		"routing-saved", "routing-cooldowns-cleared", "routing-bridge-activated", "smart-route", "smart-route-skip", "fallback":
		return event
	}
	for _, code := range []string{"ERR_CONNECTION_CLOSED", "ERR_CONNECTION_RESET", "ERR_NETWORK_CHANGED", "ERR_TIMED_OUT", "ERR_NAME_NOT_RESOLVED"} {
		if strings.HasSuffix(event, "-"+code) {
			return code
		}
	}
	return ""
}

func recentProviderEvents(dir string) []diagnosticEvent {
	const limit = 40
	events := make([]diagnosticEvent, 0, limit)
	for _, name := range []string{"events.jsonl.1", "events.jsonl"} {
		f, err := os.Open(filepath.Join(dir, name))
		if err != nil {
			continue
		}
		// The runtime rotates at 128 KiB. Bound reads even for a damaged or oversized log.
		const tail = 128 << 10
		end, err := f.Seek(0, io.SeekEnd)
		if err != nil {
			f.Close()
			continue
		}
		offset, err := f.Seek(max(0, end-tail), io.SeekStart)
		if err != nil {
			f.Close()
			continue
		}
		data, err := io.ReadAll(io.LimitReader(f, tail))
		f.Close()
		if err != nil {
			continue
		}
		if offset > 0 {
			_, data, _ = bytes.Cut(data, []byte{'\n'})
		}
		for _, line := range bytes.Split(data, []byte{'\n'}) {
			var event diagnosticEvent
			if json.Unmarshal(line, &event) != nil || event.Time.IsZero() {
				continue
			}
			event.Event = safeEvent(event.Event)
			if event.Event == "" {
				continue
			}
			event.Time = event.Time.UTC()
			event.HTTPStatus = nil
			if event.Event == "native-generation" || event.Event == "request-failed" {
				if event.Count != nil && *event.Count >= 100 && *event.Count < 600 {
					event.HTTPStatus = event.Count
				}
				event.Count = nil
			}
			events = append(events, event)
		}
	}
	if len(events) > limit {
		events = events[len(events)-limit:]
	}
	return events
}
