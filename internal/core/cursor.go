package core

import (
	"bytes"
	"fmt"
	"io/fs"
	"regexp"
	"strings"

	"regravity/frontend"
)

const orbitCursorMarker = "/* regravity:orbit-cursor */" // First, Orbit-only installs.
const cursorMarker = "/* regravity:cursor="

var cursorID = regexp.MustCompile("^(arc|leaf|dusk|sail|flare|pearl|wisp|prism|gemini|orbit)$")

func installedCursor(preload []byte) string {
	if _, tail, ok := bytes.Cut(preload, []byte(cursorMarker)); ok {
		id, _, found := bytes.Cut(tail, []byte(" */"))
		if found && cursorID.Match(id) {
			return string(id)
		}
	}
	if bytes.Contains(preload, []byte(orbitCursorMarker)) {
		return "orbit"
	}
	return ""
}

func (s *LocaleStore) addCursor(patch *patchFragments, id string) error {
	if !cursorID.MatchString(id) {
		return fmt.Errorf("unknown cursor style %q", id)
	}
	view, err := fs.ReadFile(s.patchesFS, s.patchDir+"/cursor.jsfrag")
	if err != nil {
		return err
	}
	art, err := fs.ReadFile(frontend.Files, "dist/cursor-art.js")
	if err != nil {
		return err
	}
	script := strings.NewReplacer("/* CURSOR_ART */", string(art), "CURSOR_ID", id).Replace(string(view))
	appendToBlock(&patch.preload, cursorMarker+id+" */\n"+script)
	return nil
}
