package usage

import (
	"cmp"
	"errors"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"regravity/internal/agdata"
)

var validConversationIDRe = regexp.MustCompile(`^[A-Za-z0-9_-]{1,128}$`)

// TurnUsage describes token consumption and cache hit rate for one model turn.
type TurnUsage struct {
	Index         int     `json:"index"`
	TimestampMs   int64   `json:"timestampMs"`
	Model         string  `json:"model"`
	ResponseModel string  `json:"responseModel,omitempty"`
	Input         uint64  `json:"input"`
	Thinking      uint64  `json:"thinking"`
	Output        uint64  `json:"output"`
	CacheRead     uint64  `json:"cacheRead"`
	CacheWrite    uint64  `json:"cacheWrite"`
	Total         uint64  `json:"total"`
	CacheRate     float64 `json:"cacheRate"` // -1 when no input tokens were reported
}

// GetConversationTurns reads a single conversation's SQLite database read-only
// and returns up to limit recent model turns in chronological order.
func (s *Service) GetConversationTurns(sessionID string, limit int) ([]TurnUsage, error) {
	id := strings.TrimSpace(sessionID)
	if !validConversationIDRe.MatchString(id) {
		return nil, errors.New("invalid conversation id")
	}
	if limit <= 0 || limit > 50 {
		limit = 12
	}

	dbPath := filepath.Join(s.dataDir, "conversations", id+".db")
	db, err := agdata.OpenReadOnlySQLite(dbPath)
	if err != nil {
		return nil, err
	}
	defer db.Close()

	var createdAtMs int64
	var step0Meta []byte
	if err := db.QueryRow("SELECT metadata FROM steps WHERE idx = 0").Scan(&step0Meta); err == nil && len(step0Meta) > 0 {
		createdAtMs = parseStepMetadataProto(step0Meta).TimestampMs
	}

	type stepInfo struct {
		idx          int
		tsMs         int64
		usage        *parsedUsage
		fallbackEnum uint64
		consumed     bool
	}
	steps := make(map[int]*stepInfo)
	if rows, err := db.Query("SELECT idx, metadata FROM steps WHERE step_type = 15 ORDER BY idx ASC"); err == nil {
		for rows.Next() {
			var idx int
			var blob []byte
			if err := rows.Scan(&idx, &blob); err != nil {
				continue
			}
			parsed := parseStepMetadataProto(blob)
			steps[idx] = &stepInfo{
				idx:          idx,
				tsMs:         parsed.TimestampMs,
				usage:        parsed.Usage,
				fallbackEnum: parsed.FallbackModelEnum,
			}
		}
		rows.Close()
	}

	var turns []TurnUsage
	// Keep the source step until both tables have been merged. Generations
	// without a linked step keep their position relative to the preceding row.
	stepIndex := 0
	appendTurn := func(tsMs int64, model, responseModel string, u *parsedUsage) {
		if u == nil || !u.HasUsageData {
			return
		}
		if tsMs <= 0 {
			tsMs = createdAtMs
		}
		totalInput := u.Input + u.CacheRead + u.CacheWrite
		cacheRate := -1.0
		if totalInput > 0 {
			cacheRate = float64(u.CacheRead) / float64(totalInput)
		}
		turns = append(turns, TurnUsage{
			Index:         stepIndex,
			TimestampMs:   tsMs,
			Model:         model,
			ResponseModel: responseModel,
			Input:         u.Input,
			Thinking:      u.Thinking,
			Output:        u.Output,
			CacheRead:     u.CacheRead,
			CacheWrite:    u.CacheWrite,
			Total:         u.Total,
			CacheRate:     cacheRate,
		})
	}

	if rows, err := db.Query("SELECT data FROM gen_metadata ORDER BY rowid ASC"); err == nil {
		for rows.Next() {
			var blob []byte
			if err := rows.Scan(&blob); err != nil || len(blob) == 0 {
				continue
			}
			gm := parseGenMetadataProto(blob)
			var tsMs int64
			var stepFallbackEnum uint64
			for _, idx := range gm.StepIndices {
				if st, ok := steps[idx]; ok {
					if tsMs == 0 && st.tsMs > 0 {
						tsMs = st.tsMs
					}
					if stepFallbackEnum == 0 && st.fallbackEnum > 0 {
						stepFallbackEnum = st.fallbackEnum
					}
				}
			}
			rm := formatResponseModel(gm.ResponseModel)
			if gm.Usage != nil && gm.Usage.HasUsageData {
				enumNum := cmp.Or(gm.ModelEnumNumeric, gm.Usage.ModelEnum, stepFallbackEnum)
				model := resolveModelName(gm.ResponseModel, gm.ModelEnumPlaceholder, enumNum)
				if len(gm.StepIndices) > 0 {
					stepIndex = gm.StepIndices[0]
				}
				appendTurn(tsMs, model, rm, gm.Usage)
				for _, idx := range gm.StepIndices {
					if st, ok := steps[idx]; ok {
						st.consumed = true
					}
				}
			} else {
				for _, idx := range gm.StepIndices {
					if st, ok := steps[idx]; ok && !st.consumed && st.usage != nil && st.usage.HasUsageData {
						enumNum := cmp.Or(gm.ModelEnumNumeric, st.usage.ModelEnum, st.fallbackEnum)
						model := resolveModelName(gm.ResponseModel, gm.ModelEnumPlaceholder, enumNum)
						stepIndex = idx
						appendTurn(st.tsMs, model, rm, st.usage)
						st.consumed = true
					}
				}
			}
		}
		rows.Close()
	}

	for idx, st := range steps {
		if st == nil || st.consumed || st.usage == nil || !st.usage.HasUsageData {
			continue
		}
		model := resolveModelName("", "", cmp.Or(st.usage.ModelEnum, st.fallbackEnum))
		stepIndex = idx
		appendTurn(st.tsMs, model, "", st.usage)
	}

	sort.SliceStable(turns, func(i, j int) bool { return turns[i].Index < turns[j].Index })
	for i := range turns {
		turns[i].Index = i + 1
	}
	if len(turns) > limit {
		turns = turns[len(turns)-limit:]
	}
	return turns, nil
}
