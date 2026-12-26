package core

import (
	"fmt"
	"io/fs"
)

const floatingHudMarker = "/* regravity:floating-hud */"
const hudLabelsPlaceholder = "HUD_LABELS_PLACEHOLDER"

func (s *LocaleStore) addFloatingHud(patch *patchFragments, loc *Locale) error {
	main, err := fs.ReadFile(s.patchesFS, s.patchDir+"/floating-hud.jsfrag")
	if err != nil {
		return fmt.Errorf("cannot read the floating status bar script: %w", err)
	}
	data, err := s.loadFeatureLabels("hud-labels.json", "floating status bar", loc, true)
	if err != nil {
		return err
	}
	script, err := renderTemplate(main, hudLabelsPlaceholder, data, "the floating status bar script")
	if err != nil {
		return err
	}
	// Keep the module and preload detection marker inside the sentinel block so
	// switching languages or toggling features off replaces the whole block.
	appendToBlock(&patch.main, script)
	const hudLocaleReporter = `(() => {
  if (typeof window === 'undefined' || window.top !== window) return;
  try {
    const { ipcRenderer } = require('electron');
    const report = () => { const l = document.documentElement?.lang || ''; if (l) ipcRenderer.send('regravity:ui-locale', l); };
    const start = () => {
      report();
      new MutationObserver(report).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  } catch {}
})();`
	appendToBlock(&patch.preload, floatingHudMarker+"\n"+hudLocaleReporter)
	return nil
}
