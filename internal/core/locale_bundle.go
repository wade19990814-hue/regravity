package core

import (
	"archive/zip"
	"compress/flate"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"maps"
	"reflect"
	"slices"
)

const (
	localeIndexFile  = "_index.json"
	localeSchemaFile = "_schema.json"
)

type packedLocaleSchema struct {
	TextKeys       []string                    `json:"textKeys"`
	MenuKeys       []string                    `json:"menuKeys"`
	DialogKeys     []string                    `json:"dialogKeys"`
	Patterns       map[string]packedPatternDef `json:"patterns,omitempty"`
	InlineMessages map[string]packedInlineDef  `json:"inlineMessages,omitempty"`
}

type packedPatternDef struct {
	Pattern     string            `json:"pattern"`
	Flags       string            `json:"flags,omitempty"`
	Sample      string            `json:"sample,omitempty"`
	PluralGroup *int              `json:"pluralGroup,omitempty"`
	Replace     map[string]string `json:"replace,omitempty"`
	TrimGroups  []int             `json:"trimGroups,omitempty"`
}

type packedInlineDef struct {
	Selector string       `json:"selector"`
	Source   string       `json:"source"`
	Slots    []InlineSlot `json:"slots"`
}

type packedPattern struct {
	ID               string            `json:"id"`
	Pattern          string            `json:"pattern,omitempty"`
	Flags            string            `json:"flags,omitempty"`
	ClearFlags       bool              `json:"clearFlags,omitempty"`
	Template         string            `json:"template,omitempty"`
	Templates        map[string]string `json:"templates,omitempty"`
	Sample           string            `json:"sample,omitempty"`
	PluralGroup      *int              `json:"pluralGroup,omitempty"`
	ClearPluralGroup bool              `json:"clearPluralGroup,omitempty"`
	Replace          map[string]string `json:"replace,omitempty"`
	ClearReplace     bool              `json:"clearReplace,omitempty"`
	TrimGroups       []int             `json:"trimGroups,omitempty"`
	ClearTrimGroups  bool              `json:"clearTrimGroups,omitempty"`
}

type packedInline struct {
	ID       string       `json:"id"`
	Selector string       `json:"selector,omitempty"`
	Source   string       `json:"source,omitempty"`
	Template string       `json:"template"`
	Slots    []InlineSlot `json:"slots,omitempty"`
}

type packedLocale struct {
	Language                string                       `json:"language"`
	Name                    string                       `json:"name"`
	EnglishName             string                       `json:"englishName"`
	HTMLLang                string                       `json:"htmlLang"`
	ChromiumLang            string                       `json:"chromiumLang"`
	Dir                     string                       `json:"dir"`
	PluralLocale            string                       `json:"pluralLocale"`
	TextValues              []string                     `json:"textValues"`
	TextMissing             []int                        `json:"textMissing,omitempty"`
	Polish                  map[string]string            `json:"polish,omitempty"`
	MenuValues              []string                     `json:"menuValues"`
	MenuMissing             []int                        `json:"menuMissing,omitempty"`
	DialogValues            []string                     `json:"dialogValues"`
	DialogMissing           []int                        `json:"dialogMissing,omitempty"`
	Punctuation             map[string]string            `json:"punctuation,omitempty"`
	PunctuationSkipSuffixes []string                     `json:"punctuationSkipSuffixes,omitempty"`
	ValueMaps               map[string]map[string]string `json:"valueMaps,omitempty"`
	ValueRules              map[string][]ValueRule       `json:"valueRules,omitempty"`
	Patterns                []packedPattern              `json:"patterns,omitempty"`
	InlineMessages          []packedInline               `json:"inlineMessages,omitempty"`
	AllowSourceEqual        []string                     `json:"allowSourceEqual,omitempty"`
}

// WriteLocaleBundle validates the source dictionaries and packages them into a
// compressed ZIP archive with a shared key/pattern/inline schema so repeated
// English source keys and rule metadata are stored once instead of 18 times.
func (s *LocaleStore) WriteLocaleBundle(out io.Writer) error {
	locales, err := s.describeLocaleFiles()
	if err != nil {
		return err
	}
	loaded := make([]*Locale, len(locales))
	textSet := map[string]struct{}{}
	menuSet := map[string]struct{}{}
	dialogSet := map[string]struct{}{}
	patternDefs := map[string]packedPatternDef{}
	inlineDefs := map[string]packedInlineDef{}

	for i, info := range locales {
		loc, err := s.LoadLocale(info.Code)
		if err != nil {
			return err
		}
		loaded[i] = loc
		for k := range loc.Text {
			textSet[k] = struct{}{}
		}
		for k := range loc.Menu {
			menuSet[k] = struct{}{}
		}
		for k := range loc.Dialogs {
			dialogSet[k] = struct{}{}
		}
	}
	// Seed pattern and inline bases from DefaultLocale first so common defaults win.
	if ref, err := s.LoadLocale(DefaultLocale); err == nil {
		seedSchemaDefs(ref, patternDefs, inlineDefs)
	}
	for _, loc := range loaded {
		seedSchemaDefs(loc, patternDefs, inlineDefs)
	}

	schema := packedLocaleSchema{
		TextKeys:       slices.Sorted(maps.Keys(textSet)),
		MenuKeys:       slices.Sorted(maps.Keys(menuSet)),
		DialogKeys:     slices.Sorted(maps.Keys(dialogSet)),
		Patterns:       patternDefs,
		InlineMessages: inlineDefs,
	}

	archive := zip.NewWriter(out)
	archive.RegisterCompressor(zip.Deflate, func(w io.Writer) (io.WriteCloser, error) {
		return flate.NewWriter(w, flate.BestCompression)
	})

	writeJSONEntry := func(name string, value any) error {
		entry, err := archive.Create(name)
		if err != nil {
			return err
		}
		enc := json.NewEncoder(entry)
		enc.SetEscapeHTML(false)
		return enc.Encode(value)
	}

	if err := writeJSONEntry(s.localeDir+"/"+localeSchemaFile, schema); err != nil {
		return err
	}
	for i, info := range locales {
		packed := encodePackedLocale(loaded[i], &schema)
		if err := writeJSONEntry(s.localeDir+"/"+info.Code+".json", packed); err != nil {
			return err
		}
	}
	if err := writeJSONEntry(s.localeDir+"/"+localeIndexFile, locales); err != nil {
		return err
	}
	return archive.Close()
}

func seedSchemaDefs(loc *Locale, patternDefs map[string]packedPatternDef, inlineDefs map[string]packedInlineDef) {
	for _, p := range loc.Patterns {
		if _, exists := patternDefs[p.ID]; !exists {
			patternDefs[p.ID] = packedPatternDef{
				Pattern:     p.Pattern,
				Flags:       p.Flags,
				Sample:      p.Sample,
				PluralGroup: p.PluralGroup,
				Replace:     p.Replace,
				TrimGroups:  p.TrimGroups,
			}
		}
	}
	for _, m := range loc.InlineMessages {
		if _, exists := inlineDefs[m.ID]; !exists {
			inlineDefs[m.ID] = packedInlineDef{
				Selector: m.Selector,
				Source:   m.Source,
				Slots:    m.Slots,
			}
		}
	}
}

func packStringMap(keys []string, src map[string]string) ([]string, []int) {
	values := make([]string, len(keys))
	var missing []int
	for i, k := range keys {
		v, ok := src[k]
		if !ok {
			missing = append(missing, i)
			continue
		}
		if v != k {
			values[i] = v
		}
	}
	return values, missing
}

func unpackStringMap(keys, values []string, missing []int) (map[string]string, error) {
	if len(values) != len(keys) {
		return nil, fmt.Errorf("packed map length mismatch: got %d, want %d", len(values), len(keys))
	}
	skip := make(map[int]bool, len(missing))
	for _, idx := range missing {
		skip[idx] = true
	}
	out := make(map[string]string, len(keys)-len(missing))
	for i, k := range keys {
		if skip[i] {
			continue
		}
		if values[i] == "" {
			out[k] = k
		} else {
			out[k] = values[i]
		}
	}
	return out, nil
}

func equalIntPtr(a, b *int) bool {
	if a == nil || b == nil {
		return a == b
	}
	return *a == *b
}

func encodePackedLocale(loc *Locale, schema *packedLocaleSchema) packedLocale {
	textVals, textMissing := packStringMap(schema.TextKeys, loc.Text)
	menuVals, menuMissing := packStringMap(schema.MenuKeys, loc.Menu)
	dialogVals, dialogMissing := packStringMap(schema.DialogKeys, loc.Dialogs)

	patterns := make([]packedPattern, len(loc.Patterns))
	for i, p := range loc.Patterns {
		base := schema.Patterns[p.ID]
		pp := packedPattern{
			ID:        p.ID,
			Template:  p.Template,
			Templates: p.Templates,
		}
		if p.Pattern != base.Pattern {
			pp.Pattern = p.Pattern
		}
		if p.Flags != base.Flags {
			if p.Flags == "" {
				pp.ClearFlags = true
			} else {
				pp.Flags = p.Flags
			}
		}
		if p.Sample != base.Sample {
			pp.Sample = p.Sample
		}
		if !equalIntPtr(p.PluralGroup, base.PluralGroup) {
			if p.PluralGroup == nil {
				pp.ClearPluralGroup = true
			} else {
				pp.PluralGroup = p.PluralGroup
			}
		}
		if !reflect.DeepEqual(p.Replace, base.Replace) {
			if len(p.Replace) == 0 {
				pp.ClearReplace = true
			} else {
				pp.Replace = p.Replace
			}
		}
		if !slices.Equal(p.TrimGroups, base.TrimGroups) {
			if len(p.TrimGroups) == 0 {
				pp.ClearTrimGroups = true
			} else {
				pp.TrimGroups = p.TrimGroups
			}
		}
		patterns[i] = pp
	}

	inlines := make([]packedInline, len(loc.InlineMessages))
	for i, m := range loc.InlineMessages {
		base := schema.InlineMessages[m.ID]
		pi := packedInline{
			ID:       m.ID,
			Template: m.Template,
		}
		if m.Selector != base.Selector {
			pi.Selector = m.Selector
		}
		if m.Source != base.Source {
			pi.Source = m.Source
		}
		if !reflect.DeepEqual(m.Slots, base.Slots) {
			pi.Slots = m.Slots
		}
		inlines[i] = pi
	}

	return packedLocale{
		Language:                loc.Language,
		Name:                    loc.Name,
		EnglishName:             loc.EnglishName,
		HTMLLang:                loc.HTMLLang,
		ChromiumLang:            loc.ChromiumLang,
		Dir:                     loc.Dir,
		PluralLocale:            loc.PluralLocale,
		TextValues:              textVals,
		TextMissing:             textMissing,
		Polish:                  loc.Polish,
		MenuValues:              menuVals,
		MenuMissing:             menuMissing,
		DialogValues:            dialogVals,
		DialogMissing:           dialogMissing,
		Punctuation:             loc.Punctuation,
		PunctuationSkipSuffixes: loc.PunctuationSkipSuffixes,
		ValueMaps:               loc.ValueMaps,
		ValueRules:              loc.ValueRules,
		Patterns:                patterns,
		InlineMessages:          inlines,
		AllowSourceEqual:        loc.AllowSourceEqual,
	}
}

func (s *LocaleStore) loadPackedSchema() (*packedLocaleSchema, error) {
	raw, err := fs.ReadFile(s.localesFS, s.localeDir+"/"+localeSchemaFile)
	if err != nil {
		if errors.Is(err, fs.ErrNotExist) {
			return nil, nil
		}
		return nil, fmt.Errorf("cannot read bundled locale schema: %w", err)
	}
	var schema packedLocaleSchema
	if err := json.Unmarshal(raw, &schema); err != nil {
		return nil, fmt.Errorf("cannot parse bundled locale schema: %w", err)
	}
	return &schema, nil
}

func decodePackedLocale(raw []byte, schema *packedLocaleSchema) (Locale, error) {
	var p packedLocale
	if err := json.Unmarshal(raw, &p); err != nil {
		return Locale{}, err
	}
	textMap, err := unpackStringMap(schema.TextKeys, p.TextValues, p.TextMissing)
	if err != nil {
		return Locale{}, err
	}
	menuMap, err := unpackStringMap(schema.MenuKeys, p.MenuValues, p.MenuMissing)
	if err != nil {
		return Locale{}, err
	}
	dialogMap, err := unpackStringMap(schema.DialogKeys, p.DialogValues, p.DialogMissing)
	if err != nil {
		return Locale{}, err
	}

	var patterns []PatternRule
	if len(p.Patterns) > 0 {
		patterns = make([]PatternRule, len(p.Patterns))
		for i, pp := range p.Patterns {
			base := schema.Patterns[pp.ID]
			rule := PatternRule{
				ID:          pp.ID,
				Pattern:     base.Pattern,
				Flags:       base.Flags,
				Template:    pp.Template,
				Templates:   pp.Templates,
				Sample:      base.Sample,
				PluralGroup: base.PluralGroup,
				Replace:     maps.Clone(base.Replace),
				TrimGroups:  slices.Clone(base.TrimGroups),
			}
			if pp.Pattern != "" {
				rule.Pattern = pp.Pattern
			}
			if pp.ClearFlags {
				rule.Flags = ""
			} else if pp.Flags != "" {
				rule.Flags = pp.Flags
			}
			if pp.Sample != "" {
				rule.Sample = pp.Sample
			}
			if pp.ClearPluralGroup {
				rule.PluralGroup = nil
			} else if pp.PluralGroup != nil {
				v := *pp.PluralGroup
				rule.PluralGroup = &v
			} else if base.PluralGroup != nil {
				v := *base.PluralGroup
				rule.PluralGroup = &v
			}
			if pp.ClearReplace {
				rule.Replace = nil
			} else if pp.Replace != nil {
				rule.Replace = pp.Replace
			}
			if pp.ClearTrimGroups {
				rule.TrimGroups = nil
			} else if pp.TrimGroups != nil {
				rule.TrimGroups = pp.TrimGroups
			}
			patterns[i] = rule
		}
	}

	var inlines []InlineMessage
	if len(p.InlineMessages) > 0 {
		inlines = make([]InlineMessage, len(p.InlineMessages))
		for i, pi := range p.InlineMessages {
			base := schema.InlineMessages[pi.ID]
			msg := InlineMessage{
				ID:       pi.ID,
				Selector: base.Selector,
				Source:   base.Source,
				Template: pi.Template,
				Slots:    slices.Clone(base.Slots),
			}
			if pi.Selector != "" {
				msg.Selector = pi.Selector
			}
			if pi.Source != "" {
				msg.Source = pi.Source
			}
			if pi.Slots != nil {
				msg.Slots = pi.Slots
			}
			inlines[i] = msg
		}
	}

	return Locale{
		Language:                p.Language,
		Name:                    p.Name,
		EnglishName:             p.EnglishName,
		HTMLLang:                p.HTMLLang,
		ChromiumLang:            p.ChromiumLang,
		Dir:                     p.Dir,
		PluralLocale:            p.PluralLocale,
		Text:                    textMap,
		Polish:                  p.Polish,
		Menu:                    menuMap,
		Dialogs:                 dialogMap,
		Punctuation:             p.Punctuation,
		PunctuationSkipSuffixes: p.PunctuationSkipSuffixes,
		ValueMaps:               p.ValueMaps,
		ValueRules:              p.ValueRules,
		Patterns:                patterns,
		InlineMessages:          inlines,
		AllowSourceEqual:        p.AllowSourceEqual,
	}, nil
}
