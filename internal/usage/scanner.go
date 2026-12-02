package usage

import (
	"database/sql"
	"encoding/json"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"

	_ "modernc.org/sqlite"
)

const cacheSchemaVersion = 1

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
	Conversations int `json:"conversations"`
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

type ModelUsage struct {
	Model string `json:"model"`
	TokenTotals
}

type ConversationUsage struct {
	ID           string       `json:"id"`
	Title        string       `json:"title"`
	Workspace    string       `json:"workspace"`
	LastActiveMs int64        `json:"lastActiveMs"`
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
	Day   string `json:"day"`
	Model string `json:"model"`
	TokenTotals
}

type cachedConversation struct {
	Fingerprint  fileFingerprint `json:"fp"`
	LastActiveMs int64           `json:"lastActiveMs"`
	Buckets      []cachedBucket  `json:"buckets"`
}

type diskCache struct {
	Version int                           `json:"version"`
	Entries map[string]cachedConversation `json:"entries"`
}

type conversationMeta struct {
	Title        string
	Workspace    string
	LastActiveMs int64
}

type Service struct {
	dataDir   string
	cachePath string
	now       func() time.Time

	mu       sync.Mutex
	entries  map[string]cachedConversation
	metas    map[string]conversationMeta
	loaded   bool
	lastScan time.Time
}

func NewDefaultService() (*Service, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return nil, err
	}
	cacheDir, err := os.UserCacheDir()
	if err != nil {
		return nil, err
	}
	return NewService(
		filepath.Join(home, ".gemini", "antigravity"),
		filepath.Join(cacheDir, "Regravity", "usage-cache-v1.json"),
	), nil
}

func NewService(dataDir, cachePath string) *Service {
	return &Service{
		dataDir:   dataDir,
		cachePath: cachePath,
		now:       time.Now,
		entries:   make(map[string]cachedConversation),
		metas:     make(map[string]conversationMeta),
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
	if s.cachePath == "" {
		return
	}
	if err := os.MkdirAll(filepath.Dir(s.cachePath), 0o700); err != nil {
		return
	}
	raw, err := json.Marshal(diskCache{
		Version: cacheSchemaVersion,
		Entries: s.entries,
	})
	if err != nil {
		return
	}
	tmp := s.cachePath + ".tmp"
	if err := os.WriteFile(tmp, raw, 0o600); err != nil {
		return
	}
	_ = os.Rename(tmp, s.cachePath)
}

func openReadOnlySQLite(path string) (*sql.DB, error) {
	slashed := filepath.ToSlash(path)
	if len(slashed) >= 2 && slashed[1] == ':' {
		slashed = "/" + slashed
	}
	u := url.URL{Scheme: "file", Path: slashed}
	dsn := u.String() + "?mode=ro&_pragma=busy_timeout(2000)"
	return sql.Open("sqlite", dsn)
}

func (s *Service) scanLocked(forceRefresh bool) (scanned, cached int) {
	s.metas = readConversationSummaries(filepath.Join(s.dataDir, "conversation_summaries.db"))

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

	walStats := make(map[string]os.FileInfo)
	var dbNames []string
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
			dbNames = append(dbNames, name)
		}
	}

	present := make(map[string]struct{}, len(dbNames))
	var jobs []scanJob
	for _, name := range dbNames {
		id := strings.TrimSuffix(name, ".db")
		present[id] = struct{}{}
		dbPath := filepath.Join(convDir, name)
		info, err := os.Stat(dbPath)
		if err != nil {
			continue
		}
		fp := fileFingerprint{
			DBSize:    info.Size(),
			DBMtimeMs: info.ModTime().UnixMilli(),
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
		workers := runtime.NumCPU()
		if workers > 6 {
			workers = 6
		}
		if workers < 2 {
			workers = 2
		}
		if workers > len(jobs) {
			workers = len(jobs)
		}

		jobCh := make(chan scanJob, len(jobs))
		for _, j := range jobs {
			jobCh <- j
		}
		close(jobCh)

		type scanRes struct {
			id    string
			entry cachedConversation
		}
		resCh := make(chan scanRes, len(jobs))

		var wg sync.WaitGroup
		for range workers {
			wg.Add(1)
			go func() {
				defer wg.Done()
				for job := range jobCh {
					meta := s.metas[job.id]
					entry := scanConversationDB(job.dbPath, job.fp, meta.LastActiveMs)
					resCh <- scanRes{id: job.id, entry: entry}
				}
			}()
		}
		wg.Wait()
		close(resCh)

		for r := range resCh {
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

func readConversationSummaries(dbPath string) map[string]conversationMeta {
	out := make(map[string]conversationMeta)
	if _, err := os.Stat(dbPath); err != nil {
		return out
	}
	db, err := openReadOnlySQLite(dbPath)
	if err != nil {
		return out
	}
	defer db.Close()

	rows, err := db.Query("SELECT conversation_id, title, last_modified_time, workspace_uris FROM conversation_summaries")
	if err != nil {
		return out
	}
	defer rows.Close()

	for rows.Next() {
		var id sql.NullString
		var title sql.NullString
		var lastMod sql.NullString
		var workspaces sql.NullString
		if err := rows.Scan(&id, &title, &lastMod, &workspaces); err != nil || !id.Valid || id.String == "" {
			continue
		}
		meta := conversationMeta{
			Title:        strings.TrimSpace(title.String),
			Workspace:    decodeWorkspaceName(workspaces.String),
			LastActiveMs: parseSummaryTimeMs(lastMod.String),
		}
		out[id.String] = meta
	}
	return out
}

func decodeWorkspaceName(raw string) string {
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

func parseSummaryTimeMs(raw string) int64 {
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

func scanConversationDB(dbPath string, fp fileFingerprint, fallbackMetaMs int64) cachedConversation {
	result := cachedConversation{
		Fingerprint:  fp,
		LastActiveMs: fallbackMetaMs,
	}
	if result.LastActiveMs <= 0 {
		result.LastActiveMs = fp.DBMtimeMs
	}

	db, err := openReadOnlySQLite(dbPath)
	if err != nil {
		return result
	}
	defer db.Close()

	var createdAtMs int64
	var step0Meta []byte
	if err := db.QueryRow("SELECT metadata FROM steps WHERE idx = 0").Scan(&step0Meta); err == nil && len(step0Meta) > 0 {
		createdAtMs = parseStepMetadataProto(step0Meta).TimestampMs
	}

	type stepInfo struct {
		tsMs         int64
		usage        *parsedUsage
		fallbackEnum uint64
		consumed     bool
	}
	steps := make(map[int]*stepInfo)
	if rows, err := db.Query("SELECT idx, metadata FROM steps WHERE step_type = 15"); err == nil {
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
		rows.Close()
	}

	type bucketKey struct {
		day   string
		model string
	}
	buckets := make(map[bucketKey]*TokenTotals)
	addTurn := func(tsMs int64, model string, u *parsedUsage) {
		if u == nil || !u.HasUsageData {
			return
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
		if tsMs > result.LastActiveMs {
			result.LastActiveMs = tsMs
		}
		day := time.UnixMilli(tsMs).Local().Format("2006-01-02")
		key := bucketKey{day: day, model: model}
		acc := buckets[key]
		if acc == nil {
			acc = &TokenTotals{}
			buckets[key] = acc
		}
		acc.add(TokenTotals{
			Input:      u.Input,
			Thinking:   u.Thinking,
			Output:     u.Output,
			CacheRead:  u.CacheRead,
			CacheWrite: u.CacheWrite,
			Cache:      u.CacheRead + u.CacheWrite,
			Total:      u.Total,
			Turns:      1,
		})
	}

	// Prefer gen_metadata when it carries usage so we get full responseModel and avoid double-counting.
	if rows, err := db.Query("SELECT data FROM gen_metadata"); err == nil {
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
			if gm.Usage != nil && gm.Usage.HasUsageData {
				enumNum := gm.ModelEnumNumeric
				if enumNum == 0 {
					enumNum = gm.Usage.ModelEnum
				}
				if enumNum == 0 {
					enumNum = stepFallbackEnum
				}
				model := resolveModelName(gm.ResponseModel, gm.ModelEnumPlaceholder, enumNum)
				addTurn(tsMs, model, gm.Usage)
				for _, idx := range gm.StepIndices {
					if st, ok := steps[idx]; ok {
						st.consumed = true
					}
				}
			} else {
				for _, idx := range gm.StepIndices {
					if st, ok := steps[idx]; ok && !st.consumed && st.usage != nil && st.usage.HasUsageData {
						enumNum := gm.ModelEnumNumeric
						if enumNum == 0 {
							enumNum = st.usage.ModelEnum
						}
						if enumNum == 0 {
							enumNum = st.fallbackEnum
						}
						model := resolveModelName(gm.ResponseModel, gm.ModelEnumPlaceholder, enumNum)
						addTurn(st.tsMs, model, st.usage)
						st.consumed = true
					}
				}
			}
		}
		rows.Close()
	}

	// Remaining step_type=15 turns that had no gen_metadata entry.
	for _, st := range steps {
		if st.consumed || st.usage == nil || !st.usage.HasUsageData {
			continue
		}
		enumNum := st.usage.ModelEnum
		if enumNum == 0 {
			enumNum = st.fallbackEnum
		}
		model := resolveModelName("", "", enumNum)
		addTurn(st.tsMs, model, st.usage)
	}

	if len(buckets) > 0 {
		result.Buckets = make([]cachedBucket, 0, len(buckets))
		for k, v := range buckets {
			result.Buckets = append(result.Buckets, cachedBucket{
				Day:         k.day,
				Model:       k.model,
				TokenTotals: *v,
			})
		}
		sort.Slice(result.Buckets, func(i, j int) bool {
			if result.Buckets[i].Day != result.Buckets[j].Day {
				return result.Buckets[i].Day < result.Buckets[j].Day
			}
			return result.Buckets[i].Model < result.Buckets[j].Model
		})
	}
	return result
}

func (s *Service) aggregateLocked(rangeKey string) *Dashboard {
	now := s.now().Local()
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())

	var cutoffDay string
	switch rangeKey {
	case "today":
		cutoffDay = today.Format("2006-01-02")
	case "7d":
		cutoffDay = today.AddDate(0, 0, -6).Format("2006-01-02")
	case "30d":
		cutoffDay = today.AddDate(0, 0, -29).Format("2006-01-02")
	case "month":
		cutoffDay = time.Date(today.Year(), today.Month(), 1, 0, 0, 0, 0, today.Location()).Format("2006-01-02")
	case "all":
		cutoffDay = ""
	}

	activityByDay := make(map[string]*DailyActivity)
	trendByDay := make(map[string]*TokenTotals)
	modelMap := make(map[string]*TokenTotals)
	var conversations []ConversationUsage
	var summary SummaryStats
	earliestTrendDay := ""

	for id, entry := range s.entries {
		var convTotals TokenTotals
		convModels := make(map[string]*TokenTotals)
		matched := false

		for _, b := range entry.Buckets {
			// Full activity heatmap always spans all recorded days.
			act := activityByDay[b.Day]
			if act == nil {
				act = &DailyActivity{Date: b.Day}
				activityByDay[b.Day] = act
			}
			act.Total += b.Total
			act.Turns += b.Turns

			if cutoffDay != "" && b.Day < cutoffDay {
				continue
			}
			matched = true
			if earliestTrendDay == "" || b.Day < earliestTrendDay {
				earliestTrendDay = b.Day
			}

			summary.add(b.TokenTotals)
			convTotals.add(b.TokenTotals)

			tr := trendByDay[b.Day]
			if tr == nil {
				tr = &TokenTotals{}
				trendByDay[b.Day] = tr
			}
			tr.add(b.TokenTotals)

			mm := modelMap[b.Model]
			if mm == nil {
				mm = &TokenTotals{}
				modelMap[b.Model] = mm
			}
			mm.add(b.TokenTotals)

			cm := convModels[b.Model]
			if cm == nil {
				cm = &TokenTotals{}
				convModels[b.Model] = cm
			}
			cm.add(b.TokenTotals)
		}

		if !matched {
			continue
		}
		summary.Conversations++
		meta := s.metas[id]
		title := meta.Title
		if title == "" {
			if len(id) > 8 {
				title = id[:8]
			} else {
				title = id
			}
		}
		models := make([]ModelUsage, 0, len(convModels))
		for m, t := range convModels {
			models = append(models, ModelUsage{Model: m, TokenTotals: *t})
		}
		sort.Slice(models, func(i, j int) bool {
			if models[i].Total != models[j].Total {
				return models[i].Total > models[j].Total
			}
			return models[i].Model < models[j].Model
		})
		conversations = append(conversations, ConversationUsage{
			ID:           id,
			Title:        title,
			Workspace:    meta.Workspace,
			LastActiveMs: entry.LastActiveMs,
			TokenTotals:  convTotals,
			Models:       models,
		})
	}

	sort.Slice(conversations, func(i, j int) bool {
		if conversations[i].LastActiveMs != conversations[j].LastActiveMs {
			return conversations[i].LastActiveMs > conversations[j].LastActiveMs
		}
		return conversations[i].Total > conversations[j].Total
	})
	if len(conversations) > 200 {
		conversations = conversations[:200]
	}

	models := make([]ModelUsage, 0, len(modelMap))
	for m, t := range modelMap {
		models = append(models, ModelUsage{Model: m, TokenTotals: *t})
	}
	sort.Slice(models, func(i, j int) bool {
		if models[i].Total != models[j].Total {
			return models[i].Total > models[j].Total
		}
		return models[i].Model < models[j].Model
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
	var trendStart time.Time
	switch rangeKey {
	case "today":
		trendStart = today
	case "7d":
		trendStart = today.AddDate(0, 0, -6)
	case "30d":
		trendStart = today.AddDate(0, 0, -29)
	case "month":
		trendStart = time.Date(today.Year(), today.Month(), 1, 0, 0, 0, 0, today.Location())
	case "all":
		if earliestTrendDay != "" {
			if parsed, err := time.ParseInLocation("2006-01-02", earliestTrendDay, today.Location()); err == nil {
				trendStart = parsed
			} else {
				trendStart = today.AddDate(0, 0, -29)
			}
		} else {
			trendStart = today.AddDate(0, 0, -29)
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
		Conversations: conversations,
	}
}
