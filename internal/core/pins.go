package core

import (
	"fmt"
	"io/fs"
)

const messagePinsMarker = "/* regravity:message-pins */"
const pinsLocalePlaceholder = "PINS_LOCALE_PLACEHOLDER"

func (s *LocaleStore) addMessagePins(patch *patchFragments, loc *Locale) error {
	main, err := fs.ReadFile(s.patchesFS, s.patchDir+"/pins-main.jsfrag")
	if err != nil {
		return fmt.Errorf("cannot read the message pins handler: %w", err)
	}
	preload, err := fs.ReadFile(s.patchesFS, s.patchDir+"/pins-preload.jsfrag")
	if err != nil {
		return fmt.Errorf("cannot read the message pins view: %w", err)
	}
	data, err := s.loadFeatureLabels("pins-labels.json", "message pins", loc, false)
	if err != nil {
		return err
	}
	view, err := renderTemplate(preload, pinsLocalePlaceholder, data, "the message pins view")
	if err != nil {
		return err
	}
	appendToBlock(&patch.main, string(main))
	appendToBlock(&patch.preload, messagePinsMarker+"\n"+view)
	return nil
}
