package agdata

import (
	"database/sql"
	"encoding/json"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

// ConversationSummary holds common metadata from Antigravity's conversation_summaries.db.
type ConversationSummary struct {
	Title        string
	Workspace    string
	LastActiveMs int64
	IsSubagent   bool
	AgentName    string
}

// DefaultPaths returns ~/.gemini/antigravity and %LOCALAPPDATA%/Regravity/<cacheFile>.
func DefaultPaths(cacheFile string) (dataDir, cachePath string, err error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", "", err
	}
	cacheDir, err := os.UserCacheDir()
	if err != nil {
		return "", "", err
	}
	return filepath.Join(home, ".gemini", "antigravity"),
		filepath.Join(cacheDir, "Regravity", cacheFile),
		nil
}

// OpenReadOnlySQLite opens a local SQLite database in read-only mode with a busy timeout.
func OpenReadOnlySQLite(path string) (*sql.DB, error) {
	slashed := filepath.ToSlash(path)
	if len(slashed) >= 2 && slashed[1] == ':' {
		slashed = "/" + slashed
	}
	u := url.URL{Scheme: "file", Path: slashed}
	return sql.Open("sqlite", u.String()+"?mode=ro&_pragma=busy_timeout(2000)")
}

// ReadConversationSummaries loads conversation metadata from conversation_summaries.db.
func ReadConversationSummaries(dbPath string) map[string]ConversationSummary {
	out := make(map[string]ConversationSummary)
	if _, err := os.Stat(dbPath); err != nil {
		return out
	}
	db, err := OpenReadOnlySQLite(dbPath)
	if err != nil {
		return out
	}
	defer db.Close()

	hasSubagentCols := true
	rows, err := db.Query("SELECT conversation_id, title, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, agent_name FROM conversation_summaries")
	if err != nil {
		hasSubagentCols = false
		rows, err = db.Query("SELECT conversation_id, title, last_modified_time, workspace_uris FROM conversation_summaries")
		if err != nil {
			return out
		}
	}
	defer rows.Close()

	for rows.Next() {
		var id, title, lastMod, workspaces, parentID, agentName sql.NullString
		var nestingDepth sql.NullInt64
		if hasSubagentCols {
			if err := rows.Scan(&id, &title, &lastMod, &workspaces, &parentID, &nestingDepth, &agentName); err != nil || !id.Valid || id.String == "" {
				continue
			}
		} else {
			if err := rows.Scan(&id, &title, &lastMod, &workspaces); err != nil || !id.Valid || id.String == "" {
				continue
			}
		}
		out[id.String] = ConversationSummary{
			Title:        strings.TrimSpace(title.String),
			Workspace:    DecodeWorkspaceName(workspaces.String),
			LastActiveMs: ParseTimeMs(lastMod.String),
			IsSubagent:   strings.TrimSpace(parentID.String) != "" || nestingDepth.Int64 > 0,
			AgentName:    strings.TrimSpace(agentName.String),
		}
	}
	return out
}

// DecodeWorkspaceName extracts a readable workspace folder name from JSON array or file URI text.
func DecodeWorkspaceName(raw string) string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return ""
	}
	var uris []string
	if strings.HasPrefix(raw, "[") {
		_ = json.Unmarshal([]byte(raw), &uris)
	} else {
		uris = []string{raw}
	}
	for _, item := range uris {
		item = strings.TrimSpace(item)
		if item == "" {
			continue
		}
		if u, err := url.Parse(item); err == nil && u.Scheme == "file" {
			p := u.Path
			if decoded, err := url.PathUnescape(p); err == nil {
				p = decoded
			}
			p = strings.TrimRight(p, "/\\")
			if base := filepath.Base(p); base != "" && base != "." && base != "/" {
				return base
			}
		}
		trimmed := strings.TrimRight(item, "/\\")
		if base := filepath.Base(trimmed); base != "" && base != "." && base != "/" {
			return base
		}
	}
	return ""
}

// ParseTimeMs parses Antigravity RFC3339 or SQLite timestamp strings into Unix milliseconds.
func ParseTimeMs(raw string) int64 {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return 0
	}
	for _, layout := range []string{time.RFC3339Nano, time.RFC3339, "2006-01-02 15:04:05"} {
		if t, err := time.Parse(layout, raw); err == nil {
			return t.UnixMilli()
		}
	}
	return 0
}

// WriteJSONAtomic writes JSON to path via a sibling temp file, cleaning up on failure.
func WriteJSONAtomic(path string, v any, indent bool) error {
	if path == "" {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return err
	}
	var (
		raw []byte
		err error
	)
	if indent {
		raw, err = json.MarshalIndent(v, "", "  ")
		if err == nil {
			raw = append(raw, '\n')
		}
	} else {
		raw, err = json.Marshal(v)
	}
	if err != nil {
		return err
	}
	dir := filepath.Dir(path)
	tmpFile, err := os.CreateTemp(dir, filepath.Base(path)+".*.tmp")
	if err != nil {
		return err
	}
	tmp := tmpFile.Name()
	if _, err := tmpFile.Write(raw); err != nil {
		_ = tmpFile.Close()
		_ = os.Remove(tmp)
		return err
	}
	if err := tmpFile.Chmod(0o600); err != nil {
		// Best-effort on Windows.
		_ = err
	}
	if err := tmpFile.Close(); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	var renameErr error
	for attempt := 0; attempt < 5; attempt++ {
		renameErr = os.Rename(tmp, path)
		if renameErr == nil {
			return nil
		}
		time.Sleep(time.Duration(attempt+1) * 15 * time.Millisecond)
	}
	_ = os.Remove(tmp)
	return renameErr
}
