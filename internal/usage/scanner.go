package usage

import (
	"cmp"
	"encoding/json"
	"math"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"

	"regravity/internal/agdata"
)

const cacheSchemaVersion = 3

type TokenTotals struct {
	Input      uint64 `json:"input"`
	Thinking   uint64 `json:"thinking"`
	Output     uint64 `json:"output"`
	CacheRead  uint64 `json:"cacheRead"`
	CacheWrite uint64 `json:"cacheWrite"`
	Cache      uint64 `json:"cache"`
	Total      uint64 `json:"total"`
	Turns      int    `json:"turns"`
}

func (t *TokenTotals) add(other TokenTotals) {
	t.Input += other.Input
	t.Thinking += other.Thinking
	t.Output += other.Output
	t.CacheRead += other.CacheRead
	t.CacheWrite += other.CacheWrite
	t.Cache += other.Cache
	t.Total += other.Total
	t.Turns += other.Turns
}

type SummaryStats struct {
	TokenTotals
	Conversations    int     `json:"conversations"`
	EstimatedCostUSD float64 `json:"estimatedCostUsd"`
}

type DailyActivity struct {
	Date  string `json:"date"`
	Total uint64 `json:"total"`
	Turns int    `json:"turns"`
}

type DailyTrend struct {
	Date string `json:"date"`
	TokenTotals
}

type ResponseModelUsage struct {
	ID    string `json:"id"`
	Turns int    `json:"turns"`
	Total uint64 `json:"total"`
}

type ModelUsage struct {
	Model string `json:"model"`
	TokenTotals
	EstimatedCostUSD float64              `json:"estimatedCostUsd"`
	ResponseModels   []ResponseModelUsage `json:"responseModels,omitempty"`
}

type WorkspaceUsage struct {
	Workspace     string `json:"workspace"`
	Conversations int    `json:"conversations"`
	TokenTotals
	EstimatedCostUSD float64 `json:"estimatedCostUsd"`
}

type CacheAlert struct {
	ID           string   `json:"id"`
	Title        string   `json:"title"`
	Workspace    string   `json:"workspace"`
	Turns        int      `json:"turns"`
	Total        uint64   `json:"total"`
	AvgCacheRate float64  `json:"avgCacheRate"`
	Drops        int      `json:"drops"`
	Switches     int      `json:"switches"`
	Issues       []string `json:"issues"`
}

type ConversationUsage struct {
	ID               string  `json:"id"`
	Title            string  `json:"title"`
	Workspace        string  `json:"workspace"`
	LastActiveMs     int64   `json:"lastActiveMs"`
	IsSubagent       bool    `json:"isSubagent,omitempty"`
	AgentName        string  `json:"agentName,omitempty"`
	EstimatedCostUSD float64 `json:"estimatedCostUsd"`
	TokenTotals
	Models []ModelUsage `json:"models"`
}

type ScanMeta struct {
	DataDir      string `json:"dataDir"`
	ScannedCount int    `json:"scannedCount"`
	CachedCount  int    `json:"cachedCount"`
	DurationMs   int64  `json:"durationMs"`
}

type Dashboard struct {
	Range         string              `json:"range"`
	Summary       SummaryStats        `json:"summary"`
	Activity      []DailyActivity     `json:"activity"`
	Trend         []DailyTrend        `json:"trend"`
	Models        []ModelUsage        `json:"models"`
	Workspaces    []WorkspaceUsage    `json:"workspaces"`
	CacheAlerts   []CacheAlert        `json:"cacheAlerts,omitempty"`
	Conversations []ConversationUsage `json:"conversations"`
	Meta          ScanMeta            `json:"meta"`
}

type fileFingerprint struct {
	DBSize     int64 `json:"dbSize"`
	DBMtimeMs  int64 `json:"dbMtimeMs"`
	WALSize    int64 `json:"walSize"`
	WALMtimeMs int64 `json:"walMtimeMs"`
}

type cachedBucket struct {
	Day           string `json:"day"`
	Model         string `json:"model"`
	ResponseModel string `json:"rm,omitempty"`
	TokenTotals
}

type cachedExactTurn struct {
	Day           string `json:"d"`
	Model         string `json:"m"`
	ResponseModel string `json:"rm,omitempty"`
	MsgID         string `json:"id"`
	TokenTotals
}

type cachedConversation struct {
	Fingerprint  fileFingerprint   `json:"fp"`
	CreatedAtMs  int64             `json:"createdAtMs,omitempty"`
	LastActiveMs int64             `json:"lastActiveMs"`
	Buckets      []cachedBucket    `json:"buckets,omitempty"`
	ExactTurns   []cachedExactTurn `json:"exactTurns,omitempty"`
}

type diskCache struct {
	Version int                           `json:"version"`
	Entries map[string]cachedConversation `json:"entries"`
}

type Service struct {
	dataDir   string
	cachePath string
	now       func() time.Time

	mu       sync.Mutex
	entries  map[string]cachedConversation
	metas    map[string]agdata.ConversationSummary
	loaded   bool
	lastScan time.Time
}

func NewDefaultService() (*Service, error) {
	dataDir, cachePath, err := agdata.DefaultPaths("usage-cache-v1.json")
	if err != nil {
		return nil, err
	}
	return NewService(dataDir, cachePath), nil
}

func NewService(dataDir, cachePath string) *Service {
	return &Service{
		dataDir:   dataDir,
		cachePath: cachePath,
		now:       time.Now,
		entries:   make(map[string]cachedConversation),
		metas:     make(map[string]agdata.ConversationSummary),
	}
}

func (s *Service) Query(rangeKey string, forceRefresh bool) (*Dashboard, error) {
	switch rangeKey {
	case "today", "7d", "30d", "month", "all":
	default:
		rangeKey = "30d"
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	start := time.Now()
	if !s.loaded {
		s.loadDiskCache()
		s.loaded = true
	}

	scannedCount := 0
	cachedCount := 0
	if forceRefresh || s.lastScan.IsZero() || time.Since(s.lastScan) > 2500*time.Millisecond {
		scannedCount, cachedCount = s.scanLocked(forceRefresh)
		s.lastScan = time.Now()
	} else {
		cachedCount = len(s.entries)
	}

	dash := s.aggregateLocked(rangeKey)
	dash.Meta = ScanMeta{
		DataDir:      s.dataDir,
		ScannedCount: scannedCount,
		CachedCount:  cachedCount,
		DurationMs:   time.Since(start).Milliseconds(),
	}
	return dash, nil
}

func (s *Service) loadDiskCache() {
	if s.cachePath == "" {
		return
	}
	raw, err := os.ReadFile(s.cachePath)
	if err != nil {
		return
	}
	var dc diskCache
	if err := json.Unmarshal(raw, &dc); err != nil || dc.Version != cacheSchemaVersion || dc.Entries == nil {
		return
	}
	s.entries = dc.Entries
}

func (s *Service) saveDiskCache() {
	_ = agdata.WriteJSONAtomic(s.cachePath, diskCache{
		Version: cacheSchemaVersion,
		Entries: s.entries,
	}, false)
}

func (s *Service) scanLocked(forceRefresh bool) (scanned, cached int) {
	s.metas = agdata.ReadConversationSummaries(filepath.Join(s.dataDir, "conversation_summaries.db"))

	convDir := filepath.Join(s.dataDir, "conversations")
	dirEntries, err := os.ReadDir(convDir)
	if err != nil {
		return 0, len(s.entries)
	}

	type scanJob struct {
		id     string
		dbPath string
		fp     fileFingerprint
	}

	type dbFileEntry struct {
		name string
		info os.FileInfo
	}
	walStats := make(map[string]os.FileInfo)
	var dbFiles []dbFileEntry
	for _, de := range dirEntries {
		if de.IsDir() {
			continue
		}
		name := de.Name()
		if strings.HasSuffix(name, ".db-wal") {
			if info, err := de.Info(); err == nil {
				walStats[strings.TrimSuffix(name, ".db-wal")] = info
			}
		} else if strings.HasSuffix(name, ".db") {
			if info, err := de.Info(); err == nil {
				dbFiles = append(dbFiles, dbFileEntry{name: name, info: info})
			}
		}
	}

	present := make(map[string]struct{}, len(dbFiles))
	var jobs []scanJob
	for _, df := range dbFiles {
		id := strings.TrimSuffix(df.name, ".db")
		present[id] = struct{}{}
		dbPath := filepath.Join(convDir, df.name)
		fp := fileFingerprint{
			DBSize:    df.info.Size(),
			DBMtimeMs: df.info.ModTime().UnixMilli(),
		}
		if wi, ok := walStats[id]; ok {
			fp.WALSize = wi.Size()
			fp.WALMtimeMs = wi.ModTime().UnixMilli()
		}
		if !forceRefresh {
			if prev, ok := s.entries[id]; ok && prev.Fingerprint == fp {
				cached++
				continue
			}
		}
		jobs = append(jobs, scanJob{id: id, dbPath: dbPath, fp: fp})
	}

	changed := false
	for id := range s.entries {
		if _, ok := present[id]; !ok {
			delete(s.entries, id)
			changed = true
		}
	}

	if len(jobs) > 0 {
		workers := min(max(runtime.NumCPU(), 2), 6, len(jobs))

		jobCh := make(chan scanJob, len(jobs))
		for _, j := range jobs {
			jobCh <- j
		}
		close(jobCh)

		type scanRes struct {
			id    string
			entry cachedConversation
			ok    bool
		}
		resCh := make(chan scanRes, len(jobs))

		var wg sync.WaitGroup
		for range workers {
			wg.Add(1)
			go func() {
				defer wg.Done()
				for job := range jobCh {
					meta := s.metas[job.id]
					entry, ok := scanConversationDB(job.dbPath, job.fp, meta.LastActiveMs)
					resCh <- scanRes{id: job.id, entry: entry, ok: ok}
				}
			}()
		}
		wg.Wait()
		close(resCh)

		for r := range resCh {
			if !r.ok {
				continue
			}
			s.entries[r.id] = r.entry
			scanned++
			changed = true
		}
	}

	if changed {
		s.saveDiskCache()
	}
	return scanned, cached
}

func isMissingSQLiteTable(err error) bool {
	return err != nil && strings.Contains(strings.ToLower(err.Error()), "no such table")
}

func scanConversationDB(dbPath string, fp fileFingerprint, fallbackMetaMs int64) (cachedConversation, bool) {
	result := cachedConversation{
		Fingerprint:  fp,
		LastActiveMs: fallbackMetaMs,
	}
	if result.LastActiveMs <= 0 {
		result.LastActiveMs = fp.DBMtimeMs
	}

	db, err := agdata.OpenReadOnlySQLite(dbPath)
	if err != nil {
		return result, false
	}
	defer db.Close()

	var createdAtMs int64
	var step0Meta []byte
	if err := db.QueryRow("SELECT metadata FROM steps WHERE idx = 0").Scan(&step0Meta); err == nil && len(step0Meta) > 0 {
		createdAtMs = parseStepMetadataProto(step0Meta).TimestampMs
		result.CreatedAtMs = createdAtMs
	}

	type stepInfo struct {
		tsMs         int64
		usage        *parsedUsage
		fallbackEnum uint64
		consumed     bool
	}
	steps := make(map[int]*stepInfo)
	rows, err := db.Query("SELECT idx, metadata FROM steps WHERE step_type = 15")
	if err != nil {
		if !isMissingSQLiteTable(err) {
			return result, false
		}
	} else {
		for rows.Next() {
			var idx int
			var blob []byte
			if err := rows.Scan(&idx, &blob); err != nil {
				continue
			}
			parsed := parseStepMetadataProto(blob)
			steps[idx] = &stepInfo{
				tsMs:         parsed.TimestampMs,
				usage:        parsed.Usage,
				fallbackEnum: parsed.FallbackModelEnum,
			}
		}
		rowsErr := rows.Err()
		rows.Close()
		if rowsErr != nil {
			return result, false
		}
	}

	type bucketKey struct {
		day           string
		model         string
		responseModel string
	}
	buckets := make(map[bucketKey]*TokenTotals)
	seenLocalMsg := make(map[string]struct{})
	addTurn := func(tsMs int64, model, responseModel string, u *parsedUsage) {
		if u == nil || !u.HasUsageData {
			return
		}
		if u.MessageIDHash != "" {
			if _, dup := seenLocalMsg[u.MessageIDHash]; dup {
				return
			}
			seenLocalMsg[u.MessageIDHash] = struct{}{}
		}
		if tsMs <= 0 {
			if createdAtMs > 0 {
				tsMs = createdAtMs
			} else if fallbackMetaMs > 0 {
				tsMs = fallbackMetaMs
			} else {
				tsMs = fp.DBMtimeMs
			}
		}
		if result.CreatedAtMs == 0 || (tsMs > 0 && tsMs < result.CreatedAtMs) {
			result.CreatedAtMs = tsMs
		}
		if tsMs > result.LastActiveMs {
			result.LastActiveMs = tsMs
		}
		day := time.UnixMilli(tsMs).Local().Format("2006-01-02")
		totals := TokenTotals{
			Input:      u.Input,
			Thinking:   u.Thinking,
			Output:     u.Output,
			CacheRead:  u.CacheRead,
			CacheWrite: u.CacheWrite,
			Cache:      u.CacheRead + u.CacheWrite,
			Total:      u.Total,
			Turns:      1,
		}
		if u.MessageIDHash != "" {
			result.ExactTurns = append(result.ExactTurns, cachedExactTurn{
				Day:           day,
				Model:         model,
				ResponseModel: responseModel,
				MsgID:         u.MessageIDHash,
				TokenTotals:   totals,
			})
			return
		}
		addTotals(buckets, bucketKey{day: day, model: model, responseModel: responseModel}, totals)
	}

	// Prefer gen_metadata when it carries usage so we get full responseModel and avoid double-counting.
	gmRows, gmErr := db.Query("SELECT data FROM gen_metadata")
	if gmErr != nil {
		if !isMissingSQLiteTable(gmErr) {
			return result, false
		}
	} else {
		for gmRows.Next() {
			var blob []byte
			if err := gmRows.Scan(&blob); err != nil || len(blob) == 0 {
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
				addTurn(tsMs, model, rm, gm.Usage)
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
						addTurn(st.tsMs, model, rm, st.usage)
						st.consumed = true
					}
				}
			}
		}
		gmRowsErr := gmRows.Err()
		gmRows.Close()
		if gmRowsErr != nil {
			return result, false
		}
	}

	// Remaining step_type=15 turns that had no gen_metadata entry (ordered by idx for deterministic dedup).
	if len(steps) > 0 {
		stepIndices := make([]int, 0, len(steps))
		for idx := range steps {
			stepIndices = append(stepIndices, idx)
		}
		sort.Ints(stepIndices)
		for _, idx := range stepIndices {
			st := steps[idx]
			if st.consumed || st.usage == nil || !st.usage.HasUsageData {
				continue
			}
			model := resolveModelName("", "", cmp.Or(st.usage.ModelEnum, st.fallbackEnum))
			addTurn(st.tsMs, model, "", st.usage)
		}
	}

	if len(buckets) > 0 {
		result.Buckets = make([]cachedBucket, 0, len(buckets))
		for k, v := range buckets {
			result.Buckets = append(result.Buckets, cachedBucket{
				Day:           k.day,
				Model:         k.model,
				ResponseModel: k.responseModel,
				TokenTotals:   *v,
			})
		}
		sort.Slice(result.Buckets, func(i, j int) bool {
			if result.Buckets[i].Day != result.Buckets[j].Day {
				return result.Buckets[i].Day < result.Buckets[j].Day
			}
			if result.Buckets[i].Model != result.Buckets[j].Model {
				return result.Buckets[i].Model < result.Buckets[j].Model
			}
			return result.Buckets[i].ResponseModel < result.Buckets[j].ResponseModel
		})
	}
	return result, true
}

func addTotals[K comparable](m map[K]*TokenTotals, key K, delta TokenTotals) {
	acc := m[key]
	if acc == nil {
		acc = &TokenTotals{}
		m[key] = acc
	}
	acc.add(delta)
}

type modelPrice struct {
	in, out, cacheRead, cacheWrite float64
}

// modelPricePer1M returns approximate public API pricing ($ per 1M tokens) for reference cost estimation.
func modelPricePer1M(modelName string) modelPrice {
	m := strings.ToLower(modelName)
	switch {
	case strings.Contains(m, "opus"):
		return modelPrice{in: 15, out: 75, cacheRead: 1.5, cacheWrite: 18.75}
	case strings.Contains(m, "sonnet"):
		return modelPrice{in: 3, out: 15, cacheRead: 0.3, cacheWrite: 3.75}
	case strings.Contains(m, "haiku"):
		return modelPrice{in: 0.8, out: 4, cacheRead: 0.08, cacheWrite: 1.0}
	case strings.Contains(m, "flash") && strings.Contains(m, "lite"):
		return modelPrice{in: 0.1, out: 0.4, cacheRead: 0.025, cacheWrite: 0.1}
	case strings.Contains(m, "flash") || strings.Contains(m, "worker"):
		return modelPrice{in: 0.3, out: 2.5, cacheRead: 0.075, cacheWrite: 0.3}
	case strings.Contains(m, "gemini") || strings.Contains(m, "orchestrator"):
		return modelPrice{in: 1.25, out: 10, cacheRead: 0.31, cacheWrite: 1.25}
	case strings.Contains(m, "gpt-5") || strings.Contains(m, "o3") || strings.Contains(m, "o4"):
		return modelPrice{in: 2.5, out: 10, cacheRead: 0.625, cacheWrite: 2.5}
	case strings.Contains(m, "gpt"):
		return modelPrice{in: 2, out: 8, cacheRead: 0.5, cacheWrite: 2}
	default:
		return modelPrice{in: 1.5, out: 6, cacheRead: 0.3, cacheWrite: 1.5}
	}
}

func estimateCostUSD(modelName string, t TokenTotals) float64 {
	p := modelPricePer1M(modelName)
	return (float64(t.Input)/1e6)*p.in +
		(float64(t.Output+t.Thinking)/1e6)*p.out +
		(float64(t.CacheRead)/1e6)*p.cacheRead +
		(float64(t.CacheWrite)/1e6)*p.cacheWrite
}

func roundUSD(v float64) float64 {
	return math.Round(v*100) / 100
}

func addResponseModelUsage(byModel map[string]map[string]*ResponseModelUsage, model, responseModel string, totals TokenTotals) {
	if responseModel == "" {
		return
	}
	sub := byModel[model]
	if sub == nil {
		sub = make(map[string]*ResponseModelUsage)
		byModel[model] = sub
	}
	acc := sub[responseModel]
	if acc == nil {
		acc = &ResponseModelUsage{ID: responseModel}
		sub[responseModel] = acc
	}
	acc.Turns += totals.Turns
	acc.Total += totals.Total
}

func sortedModelUsage(m map[string]*TokenTotals, costs map[string]float64, respModels map[string]map[string]*ResponseModelUsage) []ModelUsage {
	out := make([]ModelUsage, 0, len(m))
	for model, totals := range m {
		var rms []ResponseModelUsage
		if sub := respModels[model]; len(sub) > 0 {
			rms = make([]ResponseModelUsage, 0, len(sub))
			for _, rm := range sub {
				rms = append(rms, *rm)
			}
			sort.Slice(rms, func(i, j int) bool {
				if rms[i].Turns != rms[j].Turns {
					return rms[i].Turns > rms[j].Turns
				}
				if rms[i].Total != rms[j].Total {
					return rms[i].Total > rms[j].Total
				}
				return rms[i].ID < rms[j].ID
			})
		}
		out = append(out, ModelUsage{
			Model:            model,
			TokenTotals:      *totals,
			EstimatedCostUSD: roundUSD(costs[model]),
			ResponseModels:   rms,
		})
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].Total != out[j].Total {
			return out[i].Total > out[j].Total
		}
		return out[i].Model < out[j].Model
	})
	return out
}

func (s *Service) analyzeCacheAlerts(conversations []ConversationUsage, cutoffDay string) []CacheAlert {
	if len(conversations) == 0 {
		return nil
	}
	var alerts []CacheAlert
	inspected := 0
	for _, c := range conversations {
		if c.IsSubagent || c.Turns < 4 {
			continue
		}
		inspected++
		if inspected > 14 {
			break
		}
		totalIn := c.Input + c.CacheRead + c.CacheWrite
		if totalIn < 40000 {
			continue
		}
		avgCacheRate := float64(c.CacheRead) / float64(totalIn)
		var issues []string
		if avgCacheRate < 0.42 {
			issues = append(issues, "low_cache")
		}

		switches := 0
		drops := 0
		if turns, err := s.GetConversationTurns(c.ID, 14); err == nil {
			prevModel := ""
			prevRate := -1.0
			var prevIn uint64
			for _, t := range turns {
				if cutoffDay != "" && t.TimestampMs > 0 {
					day := time.UnixMilli(t.TimestampMs).Local().Format("2006-01-02")
					if day < cutoffDay {
						continue
					}
				}
				tIn := t.Input + t.CacheRead + t.CacheWrite
				if prevModel != "" && t.Model != prevModel {
					switches++
				}
				compacted := prevIn >= 30000 && tIn > 0 && float64(tIn) <= float64(prevIn)*0.65
				if !compacted && prevRate >= 0.65 && t.CacheRate >= 0 && t.CacheRate < 0.25 {
					drops++
				}
				prevModel = t.Model
				if t.CacheRate >= 0 {
					prevRate = t.CacheRate
				}
				if tIn > 0 {
					prevIn = tIn
				}
			}
		}
		if drops >= 1 {
			issues = append(issues, "cache_drop")
		}
		if switches >= 2 {
			issues = append(issues, "model_switch")
		}
		if len(issues) > 0 {
			alerts = append(alerts, CacheAlert{
				ID:           c.ID,
				Title:        c.Title,
				Workspace:    c.Workspace,
				Turns:        c.Turns,
				Total:        c.Total,
				AvgCacheRate: avgCacheRate,
				Drops:        drops,
				Switches:     switches,
				Issues:       issues,
			})
			if len(alerts) >= 6 {
				break
			}
		}
	}
	return alerts
}

func (s *Service) aggregateLocked(rangeKey string) *Dashboard {
	now := s.now().Local()
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())

	var trendStart time.Time
	var cutoffDay string
	switch rangeKey {
	case "today":
		trendStart = today
	case "7d":
		trendStart = today.AddDate(0, 0, -6)
	case "30d":
		trendStart = today.AddDate(0, 0, -29)
	case "month":
		trendStart = time.Date(today.Year(), today.Month(), 1, 0, 0, 0, 0, today.Location())
	}
	if !trendStart.IsZero() {
		cutoffDay = trendStart.Format("2006-01-02")
	}

	activityByDay := make(map[string]*DailyActivity)
	trendByDay := make(map[string]*TokenTotals)
	modelMap := make(map[string]*TokenTotals)
	modelCosts := make(map[string]float64)
	modelRespMap := make(map[string]map[string]*ResponseModelUsage)
	workspaceMap := make(map[string]*WorkspaceUsage)
	var conversations []ConversationUsage
	var summary SummaryStats
	var totalCostUSD float64
	earliestTrendDay := ""

	// Process conversations in deterministic chronological order so an original
	// conversation retains ownership of shared message_ids over any later fork.
	orderedIDs := make([]string, 0, len(s.entries))
	for id := range s.entries {
		orderedIDs = append(orderedIDs, id)
	}
	sort.Slice(orderedIDs, func(i, j int) bool {
		ei, ej := s.entries[orderedIDs[i]], s.entries[orderedIDs[j]]
		ti := cmp.Or(ei.CreatedAtMs, ei.LastActiveMs)
		tj := cmp.Or(ej.CreatedAtMs, ej.LastActiveMs)
		if ti != tj {
			return ti < tj
		}
		return orderedIDs[i] < orderedIDs[j]
	})

	seenMsgIDs := make(map[string]struct{})
	for _, id := range orderedIDs {
		entry := s.entries[id]
		var convTotals TokenTotals
		convModels := make(map[string]*TokenTotals)
		convModelCosts := make(map[string]float64)
		convModelResp := make(map[string]map[string]*ResponseModelUsage)
		var convCostUSD float64
		matched := false

		fold := func(day, model, responseModel string, totals TokenTotals) {
			// Full activity heatmap always spans all recorded days.
			act := activityByDay[day]
			if act == nil {
				act = &DailyActivity{Date: day}
				activityByDay[day] = act
			}
			act.Total += totals.Total
			act.Turns += totals.Turns

			if cutoffDay != "" && day < cutoffDay {
				return
			}
			matched = true
			if earliestTrendDay == "" || day < earliestTrendDay {
				earliestTrendDay = day
			}

			bucketCost := estimateCostUSD(model, totals)
			totalCostUSD += bucketCost
			convCostUSD += bucketCost
			modelCosts[model] += bucketCost
			convModelCosts[model] += bucketCost

			summary.add(totals)
			convTotals.add(totals)
			addTotals(trendByDay, day, totals)
			addTotals(modelMap, model, totals)
			addTotals(convModels, model, totals)
			addResponseModelUsage(modelRespMap, model, responseModel, totals)
			addResponseModelUsage(convModelResp, model, responseModel, totals)
		}

		for _, b := range entry.Buckets {
			fold(b.Day, b.Model, b.ResponseModel, b.TokenTotals)
		}
		for _, t := range entry.ExactTurns {
			if t.MsgID != "" {
				if _, dup := seenMsgIDs[t.MsgID]; dup {
					continue
				}
				seenMsgIDs[t.MsgID] = struct{}{}
			}
			fold(t.Day, t.Model, t.ResponseModel, t.TokenTotals)
		}

		if !matched {
			continue
		}
		summary.Conversations++
		meta := s.metas[id]
		wsAgg := workspaceMap[meta.Workspace]
		if wsAgg == nil {
			wsAgg = &WorkspaceUsage{Workspace: meta.Workspace}
			workspaceMap[meta.Workspace] = wsAgg
		}
		wsAgg.Conversations++
		wsAgg.EstimatedCostUSD += convCostUSD
		wsAgg.add(convTotals)

		title := meta.Title
		if title == "" {
			if len(id) > 8 {
				title = id[:8]
			} else {
				title = id
			}
		}
		lastActiveMs := max(meta.LastActiveMs, entry.LastActiveMs)
		conversations = append(conversations, ConversationUsage{
			ID:               id,
			Title:            title,
			Workspace:        meta.Workspace,
			LastActiveMs:     lastActiveMs,
			IsSubagent:       meta.IsSubagent,
			AgentName:        meta.AgentName,
			EstimatedCostUSD: roundUSD(convCostUSD),
			TokenTotals:      convTotals,
			Models:           sortedModelUsage(convModels, convModelCosts, convModelResp),
		})
	}
	summary.EstimatedCostUSD = roundUSD(totalCostUSD)

	sort.Slice(conversations, func(i, j int) bool {
		if conversations[i].LastActiveMs != conversations[j].LastActiveMs {
			return conversations[i].LastActiveMs > conversations[j].LastActiveMs
		}
		return conversations[i].Total > conversations[j].Total
	})
	cacheAlerts := s.analyzeCacheAlerts(conversations, cutoffDay)
	if len(conversations) > 200 {
		conversations = conversations[:200]
	}

	models := sortedModelUsage(modelMap, modelCosts, modelRespMap)
	workspaces := make([]WorkspaceUsage, 0, len(workspaceMap))
	for _, w := range workspaceMap {
		w.EstimatedCostUSD = roundUSD(w.EstimatedCostUSD)
		workspaces = append(workspaces, *w)
	}
	sort.Slice(workspaces, func(i, j int) bool {
		if workspaces[i].Total != workspaces[j].Total {
			return workspaces[i].Total > workspaces[j].Total
		}
		return workspaces[i].Workspace < workspaces[j].Workspace
	})

	// Build calendar-year activity grid (Jan 1 to Dec 31 of current year, aligned to Sunday-Saturday weeks).
	yearStart := time.Date(today.Year(), time.January, 1, 0, 0, 0, 0, today.Location())
	yearEnd := time.Date(today.Year(), time.December, 31, 0, 0, 0, 0, today.Location())
	gridStart := yearStart.AddDate(0, 0, -int(yearStart.Weekday()))
	gridEnd := yearEnd.AddDate(0, 0, 6-int(yearEnd.Weekday()))
	var activity []DailyActivity
	for d := gridStart; !d.After(gridEnd); d = d.AddDate(0, 0, 1) {
		if d.Year() != today.Year() {
			activity = append(activity, DailyActivity{Date: ""})
			continue
		}
		key := d.Format("2006-01-02")
		if existing, ok := activityByDay[key]; ok {
			activity = append(activity, *existing)
		} else {
			activity = append(activity, DailyActivity{Date: key})
		}
	}

	// Build continuous daily trend series for the selected range.
	if trendStart.IsZero() {
		trendStart = today.AddDate(0, 0, -29)
		if earliestTrendDay != "" {
			if parsed, err := time.ParseInLocation("2006-01-02", earliestTrendDay, today.Location()); err == nil {
				trendStart = parsed
			}
		}
	}
	var trend []DailyTrend
	for d := trendStart; !d.After(today); d = d.AddDate(0, 0, 1) {
		key := d.Format("2006-01-02")
		item := DailyTrend{Date: key}
		if t, ok := trendByDay[key]; ok {
			item.TokenTotals = *t
		}
		trend = append(trend, item)
	}

	return &Dashboard{
		Range:         rangeKey,
		Summary:       summary,
		Activity:      activity,
		Trend:         trend,
		Models:        models,
		Workspaces:    workspaces,
		CacheAlerts:   cacheAlerts,
		Conversations: conversations,
	}
}
