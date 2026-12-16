package sessions

import (
	"bufio"
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"regravity/internal/agdata"
)

var (
	reUserRequest      = regexp.MustCompile(`(?is)<USER_REQUEST>\s*([\s\S]*?)\s*</USER_REQUEST>`)
	reAdditionalMeta   = regexp.MustCompile(`(?is)<ADDITIONAL_METADATA>[\s\S]*?</ADDITIONAL_METADATA>`)
	reUserSettingsChg  = regexp.MustCompile(`(?is)<USER_SETTINGS_CHANGE>[\s\S]*?</USER_SETTINGS_CHANGE>`)
	reContextSummary   = regexp.MustCompile(`(?is)<CONTEXT_SUMMARY>[\s\S]*?</CONTEXT_SUMMARY>`)
	reMultiBlankLines  = regexp.MustCompile(`\n{3,}`)
	validSessionIDExpr = regexp.MustCompile(`^[A-Za-z0-9_-]{8,128}$`)
)

// Message represents one clean user or assistant turn extracted from a transcript.
type Message struct {
	StepIndex      int      `json:"stepIndex"`
	Role           string   `json:"role"` // "user" or "assistant"
	TimestampMs    int64    `json:"timestampMs"`
	Model          string   `json:"model,omitempty"`
	Content        string   `json:"content"`
	Thinking       string   `json:"thinking,omitempty"`
	ToolNames      []string `json:"toolNames,omitempty"`
	Bookmarked     bool     `json:"bookmarked,omitempty"`
	BookmarkID     string   `json:"bookmarkId,omitempty"`
	Note           string   `json:"note,omitempty"`
	PinnedToMemory bool     `json:"pinnedToMemory,omitempty"`
}

type rawTranscriptEntry struct {
	StepIndex int           `json:"step_index"`
	Type      string        `json:"type"`
	CreatedAt string        `json:"created_at"`
	Model     string        `json:"model"`
	Content   string        `json:"content"`
	Thinking  string        `json:"thinking"`
	ToolCalls []rawToolCall `json:"tool_calls"`
}

type rawToolCall struct {
	Name string `json:"name"`
}

type parsedTranscript struct {
	Messages       []Message
	FirstUserText  string
	LastActivityMs int64
	SearchText     string // lowercased combined text for fast substring search
}

// ValidateSessionID ensures an ID cannot escape the Antigravity data directory.
func ValidateSessionID(id string) error {
	if !validSessionIDExpr.MatchString(id) {
		return errors.New("invalid session id")
	}
	return nil
}

func transcriptPathFor(dataDir, id string) string {
	logsDir := filepath.Join(dataDir, "brain", id, ".system_generated", "logs")
	full := filepath.Join(logsDir, "transcript_full.jsonl")
	if info, err := os.Stat(full); err == nil && !info.IsDir() {
		return full
	}
	compact := filepath.Join(logsDir, "transcript.jsonl")
	if info, err := os.Stat(compact); err == nil && !info.IsDir() {
		return compact
	}
	return ""
}

func cleanUserContent(raw string) string {
	if raw == "" {
		return ""
	}
	body := raw
	if m := reUserRequest.FindStringSubmatch(raw); len(m) >= 2 {
		body = m[1]
	} else {
		body = reContextSummary.ReplaceAllString(body, "")
	}
	body = reAdditionalMeta.ReplaceAllString(body, "")
	body = reUserSettingsChg.ReplaceAllString(body, "")
	body = strings.ReplaceAll(body, "\r\n", "\n")
	body = reMultiBlankLines.ReplaceAllString(body, "\n\n")
	return strings.TrimSpace(body)
}

func parseTranscriptFile(path string) (*parsedTranscript, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()

	// Deduplicate by step_index keeping the latest line in file order.
	byStep := make(map[int]rawTranscriptEntry)
	var stepOrder []int
	reader := bufio.NewReaderSize(f, 64*1024)

	for {
		line, readErr := reader.ReadBytes('\n')
		if len(line) > 0 {
			if bytes.Contains(line, []byte(`"USER_INPUT"`)) || bytes.Contains(line, []byte(`"PLANNER_RESPONSE"`)) {
				var e rawTranscriptEntry
				if json.Unmarshal(bytes.TrimSpace(line), &e) == nil {
					if e.Type == "USER_INPUT" || e.Type == "PLANNER_RESPONSE" {
						if _, exists := byStep[e.StepIndex]; !exists {
							stepOrder = append(stepOrder, e.StepIndex)
						}
						byStep[e.StepIndex] = e
					}
				}
			}
		}
		if readErr != nil {
			if errors.Is(readErr, io.EOF) {
				break
			}
			return nil, readErr
		}
	}

	out := &parsedTranscript{}
	var searchParts []string

	for _, stepIdx := range stepOrder {
		e := byStep[stepIdx]
		ts := agdata.ParseTimeMs(e.CreatedAt)
		if ts > out.LastActivityMs {
			out.LastActivityMs = ts
		}
		switch e.Type {
		case "USER_INPUT":
			text := cleanUserContent(e.Content)
			if text == "" {
				continue
			}
			if out.FirstUserText == "" {
				out.FirstUserText = text
			}
			out.Messages = append(out.Messages, Message{
				StepIndex:   e.StepIndex,
				Role:        "user",
				TimestampMs: ts,
				Content:     text,
			})
			searchParts = append(searchParts, text)

		case "PLANNER_RESPONSE":
			text := strings.TrimSpace(strings.ReplaceAll(e.Content, "\r\n", "\n"))
			thinking := strings.TrimSpace(strings.ReplaceAll(e.Thinking, "\r\n", "\n"))
			var tools []string
			seenTools := make(map[string]struct{})
			for _, tc := range e.ToolCalls {
				name := strings.TrimSpace(tc.Name)
				if name == "" {
					continue
				}
				if _, dup := seenTools[name]; !dup {
					seenTools[name] = struct{}{}
					tools = append(tools, name)
				}
			}
			if text == "" && thinking == "" && len(tools) == 0 {
				continue
			}
			out.Messages = append(out.Messages, Message{
				StepIndex:   e.StepIndex,
				Role:        "assistant",
				TimestampMs: ts,
				Model:       strings.TrimSpace(e.Model),
				Content:     text,
				Thinking:    thinking,
				ToolNames:   tools,
			})
			if text != "" {
				searchParts = append(searchParts, text)
			}
		}
	}

	out.SearchText = strings.ToLower(strings.Join(searchParts, "\n"))
	return out, nil
}
