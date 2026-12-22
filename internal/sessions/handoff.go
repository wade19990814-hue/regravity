package sessions

import (
	"bufio"
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"regexp"
	"runtime"
	"slices"
	"strings"
)

const (
	handoffMaxPromptChars  = 2400
	handoffPromptLimit     = 240
	handoffAssistantLimit  = 600
	handoffMaxEditedFiles  = 15
	handoffMaxRecentErrors = 4
)

var (
	reHandoffPEM         = regexp.MustCompile(`-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----`)
	reHandoffBearer      = regexp.MustCompile(`(?i)\bBearer\s+[A-Za-z0-9._~+/=-]{12,}`)
	reHandoffToken       = regexp.MustCompile(`\b(?:ya29\.[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16})\b`)
	reHandoffAssign      = regexp.MustCompile(`(?i)\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|bot[_-]?token|password|passwd|secret)["']?\s*[:=]\s*)(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[^\s"',;}{]+)`)
	reHandoffQuerySecret = regexp.MustCompile(`(?i)([?&](?:api[_-]?key|access[_-]?token|token|client[_-]?secret|key|secret)=)[^&\s"'#]+`)
	reHandoffAckPunct    = regexp.MustCompile(`[.,!?;:。！？…~]+$`)
	reHandoffEphemeral   = regexp.MustCompile(`(?i)[\\/]\.gemini[\\/][^\\/]+[\\/]brain[\\/][^\\/]+[\\/](?:scratch|\.system_generated)(?:[\\/]|$)`)
	reHandoffExitCode    = regexp.MustCompile(`Command exited with code (-?\d+)\.`)
	reHandoffCreatedLine = regexp.MustCompile(`(?m)^Created At:.*$`)
	reHandoffDoneLine    = regexp.MustCompile(`(?m)^Completed At:.*$`)
	reHandoffStepPrefix  = regexp.MustCompile(`(?i)^Encountered error in step execution:\s*`)
	reHandoffSpaces      = regexp.MustCompile(`\s+`)
)

var handoffTrivialAcks = map[string]struct{}{
	"ok": {}, "okay": {}, "yes": {}, "yep": {}, "yeah": {}, "yup": {},
	"sure": {}, "fine": {}, "go": {}, "go ahead": {}, "continue": {}, "proceed": {},
	"done": {}, "thanks": {}, "thank you": {}, "thx": {}, "lgtm": {},
	"sounds good": {}, "looks good": {}, "good": {}, "great": {}, "nice": {},
	"next": {}, "retry": {}, "try again": {},
	"好": {}, "好的": {}, "好吧": {}, "行": {}, "可以": {}, "嗯": {}, "嗯嗯": {},
	"继续": {}, "继续吧": {}, "按这个来": {}, "可以的": {}, "没问题": {}, "确认": {},
	"是的": {}, "对": {}, "对的": {}, "谢谢": {}, "感谢": {}, "收到": {}, "明白": {},
	"知道了": {}, "下一步": {}, "开始吧": {}, "动手吧": {}, "做吧": {},
}

var handoffWriteTools = map[string]struct{}{
	"write_file": {}, "edit_file": {}, "replace_file_content": {},
	"multi_replace_file_content": {}, "write_to_file": {},
}

var handoffPathKeys = []string{"Path", "TargetFile", "AbsolutePath", "path", "file_path", "filepath"}

func redactHandoffSecrets(text string) string {
	if text == "" {
		return ""
	}
	out := reHandoffPEM.ReplaceAllString(text, "[REDACTED_KEY]")
	out = reHandoffBearer.ReplaceAllString(out, "Bearer [REDACTED]")
	out = reHandoffToken.ReplaceAllString(out, "[REDACTED]")
	out = reHandoffAssign.ReplaceAllString(out, "${1}[REDACTED]")
	out = reHandoffQuerySecret.ReplaceAllString(out, "${1}[REDACTED]")
	return out
}

func truncateHandoffRunes(text string, limit int) string {
	text = strings.TrimSpace(text)
	runes := []rune(text)
	if len(runes) <= limit {
		return text
	}
	if limit <= 1 {
		return "…"
	}
	return strings.TrimRight(string(runes[:limit-1]), " \t\r\n") + "…"
}

func sortHandoffPins(items []Bookmark) []Bookmark {
	sorted := slices.Clone(items)
	slices.SortStableFunc(sorted, func(a, b Bookmark) int {
		aNote, bNote := 1, 1
		if a.Role == "note" {
			aNote = 0
		}
		if b.Role == "note" {
			bNote = 0
		}
		if aNote != bNote {
			return aNote - bNote
		}
		aStep, bStep := int(^uint(0)>>1), int(^uint(0)>>1)
		if a.StepIndex >= 0 {
			aStep = a.StepIndex
		}
		if b.StepIndex >= 0 {
			bStep = b.StepIndex
		}
		if aStep != bStep {
			if aStep < bStep {
				return -1
			}
			return 1
		}
		aOrd, bOrd := int(^uint(0)>>1), int(^uint(0)>>1)
		if a.TurnOrdinal > 0 {
			aOrd = a.TurnOrdinal
		}
		if b.TurnOrdinal > 0 {
			bOrd = b.TurnOrdinal
		}
		if aOrd != bOrd {
			if aOrd < bOrd {
				return -1
			}
			return 1
		}
		if a.CreatedAtMs < b.CreatedAtMs {
			return -1
		}
		if a.CreatedAtMs > b.CreatedAtMs {
			return 1
		}
		return 0
	})
	return sorted
}

func collapseHandoffSpaces(text string) string {
	return strings.TrimSpace(reHandoffSpaces.ReplaceAllString(text, " "))
}

func isHandoffTrivialAck(text string) bool {
	norm := strings.ToLower(strings.TrimSpace(text))
	norm = strings.TrimSpace(reHandoffAckPunct.ReplaceAllString(norm, ""))
	if norm == "" {
		return false
	}
	_, ok := handoffTrivialAcks[norm]
	return ok
}

func selectHandoffPromptLines(prompts []string) []string {
	n := len(prompts)
	if n == 0 {
		return nil
	}
	trimmed := make([]string, n)
	// Include room for numbering and separators, as in the plugin and recovery hook.
	costs := make([]int, n)
	totalChars := 0
	for i, p := range prompts {
		trimmed[i] = truncateHandoffRunes(p, handoffPromptLimit)
		costs[i] = len([]rune(trimmed[i])) + 16
		totalChars += costs[i]
	}

	var keptIndices []int
	if totalChars <= handoffMaxPromptChars {
		keptIndices = make([]int, n)
		for i := range n {
			keptIndices[i] = i
		}
	} else {
		kept := map[int]struct{}{0: {}, n - 1: {}}
		usedChars := costs[0] + costs[n-1]
		for i := n - 2; i >= 1; i-- {
			if isHandoffTrivialAck(prompts[i]) {
				continue
			}
			cost := costs[i]
			if usedChars+cost > handoffMaxPromptChars {
				continue
			}
			kept[i] = struct{}{}
			usedChars += cost
		}
		for i := n - 2; i >= 1; i-- {
			if _, ok := kept[i]; ok {
				continue
			}
			cost := costs[i]
			if usedChars+cost > handoffMaxPromptChars {
				continue
			}
			kept[i] = struct{}{}
			usedChars += cost
		}
		keptIndices = make([]int, 0, len(kept))
		for idx := range kept {
			keptIndices = append(keptIndices, idx)
		}
		slices.Sort(keptIndices)
	}

	lines := make([]string, 0, len(keptIndices)+3)
	if n > 1 {
		notice := "> Chronological order — later explicit instructions supersede earlier ones."
		if len(keptIndices) < n {
			notice += " Verify any missing instructions before acting."
		}
		lines = append(lines, notice)
	}
	prev := -1
	for _, idx := range keptIndices {
		if prev >= 0 && idx > prev+1 {
			if idx == prev+2 {
				lines = append(lines, fmt.Sprintf("- (… #%d omitted …)", prev+2))
			} else {
				lines = append(lines, fmt.Sprintf("- (… #%d–#%d omitted …)", prev+2, idx))
			}
		}
		label := fmt.Sprintf("#%d", idx+1)
		if idx == 0 && n > 1 {
			label = "#1, Initial"
		}
		lines = append(lines, fmt.Sprintf("- (%s) %s", label, trimmed[idx]))
		prev = idx
	}
	return lines
}

type handoffTranscriptSignals struct {
	activeSteps []string
	editedFiles []string
	toolErrors  []string
}

type handoffRawLine struct {
	Type      string            `json:"type"`
	Status    string            `json:"status"`
	Error     string            `json:"error"`
	Content   string            `json:"content"`
	ToolCalls []handoffToolCall `json:"tool_calls"`
}

type handoffToolCall struct {
	Name string         `json:"name"`
	Args map[string]any `json:"args"`
}

func unwrapHandoffArg(val any) any {
	s, ok := val.(string)
	if !ok || len(s) < 2 {
		return val
	}
	f, l := s[0], s[len(s)-1]
	if (f == '"' && l == '"') || (f == '[' && l == ']') || (f == '{' && l == '}') {
		var parsed any
		if json.Unmarshal([]byte(s), &parsed) == nil {
			return parsed
		}
	}
	return val
}

func handoffPathKey(p string) string {
	norm := strings.ReplaceAll(p, "\\", "/")
	if runtime.GOOS == "windows" {
		return strings.ToLower(norm)
	}
	return norm
}

func extractHandoffStepFailure(obj handoffRawLine) string {
	if obj.Type != "GENERIC" {
		return ""
	}
	if obj.Status == "ERROR" {
		msg := strings.TrimSpace(obj.Error)
		if msg == "" {
			msg = obj.Content
		}
		msg = reHandoffCreatedLine.ReplaceAllString(msg, "")
		msg = reHandoffDoneLine.ReplaceAllString(msg, "")
		msg = reHandoffStepPrefix.ReplaceAllString(msg, "")
		msg = collapseHandoffSpaces(redactHandoffSecrets(msg))
		if msg == "" {
			return ""
		}
		return truncateHandoffRunes(msg, 180)
	}
	if obj.Status == "DONE" && obj.Content != "" {
		m := reHandoffExitCode.FindStringSubmatch(obj.Content)
		if len(m) < 2 || m[1] == "0" {
			return ""
		}
		code := m[1]
		detail := ""
		if idx := strings.Index(obj.Content, "Command output:"); idx >= 0 {
			tail := strings.Split(obj.Content[idx+len("Command output:"):], "\n")
			var kept []string
			for _, ln := range tail {
				if trimmed := strings.TrimSpace(ln); trimmed != "" {
					kept = append(kept, trimmed)
					if len(kept) == 2 {
						break
					}
				}
			}
			detail = collapseHandoffSpaces(strings.Join(kept, " "))
		}
		summary := "Command exited with code " + code
		if detail != "" {
			summary += ": " + detail
		}
		return truncateHandoffRunes(redactHandoffSecrets(summary), 180)
	}
	return ""
}

func extractHandoffSignals(path string) handoffTranscriptSignals {
	if path == "" {
		return handoffTranscriptSignals{}
	}
	f, err := os.Open(path)
	if err != nil {
		return handoffTranscriptSignals{}
	}
	defer f.Close()

	var latestSteps []string
	var editedOrder []string
	seenEdited := make(map[string]struct{})
	var allErrors []string
	seenErrors := make(map[string]struct{})

	reader := bufio.NewReaderSize(f, 64*1024)
	for {
		line, readErr := reader.ReadBytes('\n')
		if len(line) > 0 {
			if bytes.Contains(line, []byte(`"tool_calls"`)) ||
				bytes.Contains(line, []byte(`"ERROR"`)) ||
				bytes.Contains(line, []byte(`Command exited with code `)) {
				var obj handoffRawLine
				if json.Unmarshal(bytes.TrimSpace(line), &obj) == nil {
					if fail := extractHandoffStepFailure(obj); fail != "" {
						if _, dup := seenErrors[fail]; !dup {
							seenErrors[fail] = struct{}{}
							allErrors = append(allErrors, fail)
						}
					}
					for _, call := range obj.ToolCalls {
						if call.Name == "update_steps" {
							rawSteps, ok := unwrapHandoffArg(call.Args["steps"]).([]any)
							if ok {
								hasActive := false
								var candidate []string
								for _, item := range rawSteps {
									m, ok := item.(map[string]any)
									if !ok {
										continue
									}
									st := strings.TrimSpace(fmt.Sprint(m["status"]))
									if st == "" || st == "<nil>" {
										st = "pending"
									}
									if st == "in_progress" || st == "pending" || st == "failed" {
										hasActive = true
									}
									title := collapseHandoffSpaces(redactHandoffSecrets(fmt.Sprint(m["title"])))
									if title != "" && title != "<nil>" {
										candidate = append(candidate, fmt.Sprintf("- [%s] %s", st, truncateHandoffRunes(title, 140)))
									}
								}
								if hasActive {
									latestSteps = candidate
								} else {
									latestSteps = nil
								}
							}
						}
						if _, isWrite := handoffWriteTools[call.Name]; isWrite {
							for _, key := range handoffPathKeys {
								v, ok := unwrapHandoffArg(call.Args[key]).(string)
								v = strings.TrimSpace(v)
								if !ok || v == "" || reHandoffEphemeral.MatchString(v) {
									continue
								}
								pk := handoffPathKey(v)
								if _, exists := seenEdited[pk]; !exists {
									seenEdited[pk] = struct{}{}
									editedOrder = append(editedOrder, redactHandoffSecrets(v))
								}
								break
							}
						}
					}
				}
			}
		}
		if readErr != nil {
			if errors.Is(readErr, io.EOF) {
				break
			}
			break
		}
	}

	if len(editedOrder) > handoffMaxEditedFiles {
		editedOrder = editedOrder[len(editedOrder)-handoffMaxEditedFiles:]
	}
	if len(allErrors) > handoffMaxRecentErrors {
		allErrors = allErrors[len(allErrors)-handoffMaxRecentErrors:]
	}
	return handoffTranscriptSignals{
		activeSteps: latestSteps,
		editedFiles: editedOrder,
		toolErrors:  allErrors,
	}
}

// RenderHandoff formats a concise, redacted Markdown summary suitable for
// pasting into a fresh Antigravity conversation to continue the task.
func (s *Service) RenderHandoff(sessionID string) (string, error) {
	detail, err := s.GetDetail(sessionID)
	if err != nil {
		return "", err
	}
	if len(detail.Messages) == 0 {
		return "", errors.New("该会话暂无可导出的对话记录。")
	}
	signals := extractHandoffSignals(transcriptPathFor(s.dataDir, strings.TrimSpace(sessionID)))

	var prompts []string
	var pinnedLines []string
	var bookmarkLines []string
	var latestAssistant string

	if detail.SessionBookmarked && strings.TrimSpace(detail.SessionNote) != "" {
		bookmarkLines = append(bookmarkLines, "- **Session note**: "+truncateHandoffRunes(collapseHandoffSpaces(redactHandoffSecrets(detail.SessionNote)), 240))
	}

	seenPinnedIDs := make(map[string]struct{})
	for _, item := range sortHandoffPins(detail.PinnedItems) {
		if item.ID != "" {
			seenPinnedIDs[item.ID] = struct{}{}
		}
		active := isBookmarkActiveInject(item)
		excerptLimit := 240
		if active {
			excerptLimit = 420
		}
		excerpt := truncateHandoffRunes(collapseHandoffSpaces(redactHandoffSecrets(item.Excerpt)), excerptLimit)
		note := truncateHandoffRunes(collapseHandoffSpaces(redactHandoffSecrets(item.Note)), 180)
		var line string
		if note != "" && excerpt != "" {
			line = fmt.Sprintf("- **%s**: %s", note, excerpt)
		} else if note != "" {
			line = "- " + note
		} else if excerpt != "" {
			if active {
				line = "- " + excerpt
			} else {
				line = fmt.Sprintf("- \"%s\"", excerpt)
			}
		}
		if line == "" {
			continue
		}
		if active {
			pinnedLines = append(pinnedLines, line)
		} else {
			bookmarkLines = append(bookmarkLines, line)
		}
	}

	for _, msg := range detail.Messages {
		cleaned := collapseHandoffSpaces(redactHandoffSecrets(msg.Content))
		if msg.Role == "user" {
			if cleaned != "" && !strings.EqualFold(cleaned, "/compact") {
				prompts = append(prompts, cleaned)
			}
		} else if cleaned != "" {
			latestAssistant = cleaned
		}
		if msg.Bookmarked {
			if _, already := seenPinnedIDs[msg.BookmarkID]; already {
				continue
			}
			excerpt := truncateHandoffRunes(cleaned, 180)
			note := truncateHandoffRunes(collapseHandoffSpaces(redactHandoffSecrets(msg.Note)), 180)
			if note != "" && excerpt != "" {
				bookmarkLines = append(bookmarkLines, fmt.Sprintf("- **Note**: %s — \"%s\"", note, excerpt))
			} else if note != "" {
				bookmarkLines = append(bookmarkLines, "- **Note**: "+note)
			} else if excerpt != "" {
				bookmarkLines = append(bookmarkLines, fmt.Sprintf("- \"%s\"", excerpt))
			}
		}
	}

	var b strings.Builder
	b.WriteString("# Session Handoff: ")
	b.WriteString(redactHandoffSecrets(detail.Title))
	b.WriteString("\n\nContinue this task from the previous conversation snapshot below.\n")
	if detail.Workspace != "" {
		b.WriteString("\n- **Workspace**: ")
		b.WriteString(redactHandoffSecrets(detail.Workspace))
	}
	b.WriteString("\n- **Source session**: `")
	b.WriteString(detail.ID)
	b.WriteString("`\n")

	if len(pinnedLines) > 0 {
		b.WriteString("\n## Pinned Constraints & Decisions\n")
		for _, ln := range pinnedLines {
			b.WriteString(ln)
			b.WriteByte('\n')
		}
	}
	if promptLines := selectHandoffPromptLines(prompts); len(promptLines) > 0 {
		b.WriteString("\n## User Requests\n")
		for _, ln := range promptLines {
			b.WriteString(ln)
			b.WriteByte('\n')
		}
	}
	if len(bookmarkLines) > 0 {
		b.WriteString("\n## Bookmarked Notes\n")
		for _, ln := range bookmarkLines {
			b.WriteString(ln)
			b.WriteByte('\n')
		}
	}
	if len(signals.activeSteps) > 0 {
		b.WriteString("\n## Active Plan & Steps\n")
		for _, ln := range signals.activeSteps {
			b.WriteString(ln)
			b.WriteByte('\n')
		}
	}
	if len(signals.editedFiles) > 0 {
		b.WriteString("\n## Recently Modified Files\n")
		for _, p := range signals.editedFiles {
			b.WriteString("- ")
			b.WriteString(p)
			b.WriteByte('\n')
		}
	}
	if len(signals.toolErrors) > 0 {
		b.WriteString("\n## Recent Errors\n")
		for _, e := range signals.toolErrors {
			b.WriteString("- ")
			b.WriteString(e)
			b.WriteByte('\n')
		}
	}
	if latestAssistant != "" {
		b.WriteString("\n## Latest Assistant Response (Excerpt)\n")
		b.WriteString(truncateHandoffRunes(latestAssistant, handoffAssistantLimit))
		b.WriteByte('\n')
	}

	return strings.TrimRight(b.String(), "\n") + "\n", nil
}
