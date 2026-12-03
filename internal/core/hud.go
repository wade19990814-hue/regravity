package core

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"strings"
)

const floatingHudMarker = "/* regravity:floating-hud */"
const hudLabelsPlaceholder = "HUD_LABELS_PLACEHOLDER"

func (s *LocaleStore) addFloatingHud(patch *patchFragments, loc *Locale) error {
	main, err := fs.ReadFile(s.patchesFS, s.patchDir+"/floating-hud.jsfrag")
	if err != nil {
		return fmt.Errorf("cannot read the floating status bar script: %w", err)
	}
	dictionary, err := fs.ReadFile(s.patchesFS, s.patchDir+"/hud-labels.json")
	if err != nil {
		return fmt.Errorf("cannot read floating status bar labels: %w", err)
	}
	var labels map[string]map[string]string
	if err := json.Unmarshal(dictionary, &labels); err != nil {
		return fmt.Errorf("cannot parse floating status bar labels: %w", err)
	}
	selected := labels[loc.Language]
	if selected == nil {
		return fmt.Errorf("no floating status bar labels for %s", loc.Language)
	}
	selected["language"] = loc.HTMLLang
	if selected["language"] == "" {
		selected["language"] = loc.Language
	}
	if loc.Language == "ar" {
		selected["dir"] = "rtl"
	} else {
		selected["dir"] = "ltr"
	}
	data, err := json.Marshal(selected)
	if err != nil {
		return err
	}
	script, n := replaceFirst(string(main), hudLabelsPlaceholder, string(data))
	if n != 1 {
		return fmt.Errorf("the floating status bar script has no %s", hudLabelsPlaceholder)
	}
	// Keep the module and preload detection marker inside the sentinel block so
	// switching languages or toggling features off replaces the whole block.
	end := blockSentinels[0][1]
	patch.main = strings.Replace(patch.main, end, script+"\n"+end, 1)
	patch.preload = strings.Replace(patch.preload, end, floatingHudMarker+"\n"+end, 1)
	return nil
}
