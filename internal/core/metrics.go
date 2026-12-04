package core

import (
	"fmt"
	"io/fs"

	"regravity/internal/models"
)

const sessionMetricsMarker = "/* regravity:session-metrics */"
const legacySessionMetricsMarker = "/* antigravity-i18n:session-metrics */"
const metricsLocalePlaceholder = "METRICS_LOCALE_PLACEHOLDER"

func (s *LocaleStore) addSessionMetrics(patch *patchFragments, loc *Locale) error {
	main, err := fs.ReadFile(s.patchesFS, s.patchDir+"/metrics-main.jsfrag")
	if err != nil {
		return fmt.Errorf("cannot read the session metrics reader: %w", err)
	}
	preload, err := fs.ReadFile(s.patchesFS, s.patchDir+"/metrics-preload.jsfrag")
	if err != nil {
		return fmt.Errorf("cannot read the session metrics view: %w", err)
	}
	data, err := s.loadFeatureLabels("metrics-labels.json", "session metrics", loc, false)
	if err != nil {
		return err
	}
	view, err := renderTemplate(preload, metricsLocalePlaceholder, data, "the session metrics view")
	if err != nil {
		return err
	}
	// Keep the modules inside the existing patch block so changing languages
	// or switching the feature off replaces the entire previous block.
	appendToBlock(&patch.main, string(main))
	appendToBlock(&patch.preload, sessionMetricsMarker+"\n"+models.WithComposerModelReader(view))
	return nil
}
