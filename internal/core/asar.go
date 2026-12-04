package core

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"sort"
	"strconv"
	"strings"
)

// asarIntegrityBlockSize is the block size Electron uses when hashing archive
// contents. It has to match @electron/asar or integrity validation fails.
const asarIntegrityBlockSize = 4 * 1024 * 1024

type asarIntegrity struct {
	Algorithm string   `json:"algorithm"`
	Hash      string   `json:"hash"`
	BlockSize int64    `json:"blockSize"`
	Blocks    []string `json:"blocks"`
}

// asarOffset accepts either a JSON string or integer offset as written by @electron/asar.
type asarOffset string

func (o *asarOffset) UnmarshalJSON(b []byte) error {
	var s string
	if json.Unmarshal(b, &s) == nil {
		*o = asarOffset(s)
		return nil
	}
	var num int64
	if json.Unmarshal(b, &num) == nil {
		*o = asarOffset(strconv.FormatInt(num, 10))
		return nil
	}
	return nil
}

// asarNode mirrors the JSON shape of an asar header entry. Nodes are
// heterogeneous: file nodes carry size/offset/integrity, directory nodes carry
// "files".
type asarNode struct {
	Size      *int64               `json:"size"`
	Offset    *asarOffset          `json:"offset"`
	Unpacked  *bool                `json:"unpacked"`
	Link      *string              `json:"link"`
	Integrity *asarIntegrity       `json:"integrity"`
	Files     map[string]*asarNode `json:"files"`
}

// span records where a node's size, offset and integrity members sit inside
// the raw header bytes, so values can be replaced without re-serialising the
// document and disturbing the key order Electron wrote.
type span struct {
	offsetV [2]int
	sizeV   [2]int
	integrV [2]int
}

func noSpan() [2]int { return [2]int{-1, -1} }

// Archive is a parsed asar file.
type Archive struct {
	Path       string
	HeaderSize uint32
	Base       int64
	Root       *asarNode

	rawHeader   []byte
	payloadSize int64
}

// ReadArchive parses the asar header of the file at path.
func ReadArchive(path string) (*Archive, error) {
	arc, file, err := openArchive(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()
	return arc, nil
}

// openArchive keeps reads of the header and entries on the same open file.
func openArchive(path string) (*Archive, *os.File, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, nil, err
	}
	arc, err := parseArchive(f)
	if err != nil {
		f.Close()
		return nil, nil, err
	}
	return arc, f, nil
}

func parseArchive(f *os.File) (*Archive, error) {
	info, err := f.Stat()
	if err != nil {
		return nil, err
	}

	// On-disk layout:
	//   [uint32 payloadSize][uint32 headerSize][header pickle][file bodies]
	// The first pickle carries only the header buffer's length; the header
	// pickle itself holds [payloadSize][strLen][JSON][4-byte alignment pad].
	var lead [8]byte
	if _, err := io.ReadFull(f, lead[:]); err != nil {
		return nil, fmt.Errorf("not an asar archive (too short): %w", err)
	}
	headerSize := binary.LittleEndian.Uint32(lead[4:8])
	if headerSize < 16 || int64(headerSize) > 64<<20 {
		return nil, fmt.Errorf("unreasonable asar header size: %d", headerSize)
	}
	if int64(headerSize) > info.Size()-8 {
		return nil, errors.New("asar header extends beyond the archive")
	}

	hdr := make([]byte, headerSize)
	if _, err := io.ReadFull(f, hdr); err != nil {
		return nil, fmt.Errorf("truncated asar header: %w", err)
	}
	if len(hdr) < 8 {
		return nil, errors.New("asar header pickle is truncated")
	}
	jsonLen := binary.LittleEndian.Uint32(hdr[4:8])
	if int64(jsonLen) > int64(len(hdr)-8) {
		return nil, errors.New("asar header JSON length exceeds header size")
	}
	raw := hdr[8 : 8+jsonLen]

	var root asarNode
	if err := json.Unmarshal(raw, &root); err != nil {
		return nil, fmt.Errorf("asar header is not valid JSON: %w", err)
	}
	if root.Files == nil {
		return nil, errors.New("asar header has no files map")
	}

	base := int64(8 + headerSize)
	arc := &Archive{
		Path:        f.Name(),
		HeaderSize:  headerSize,
		Base:        base,
		Root:        &root,
		rawHeader:   raw,
		payloadSize: info.Size() - base,
	}
	var validate func(*asarNode, string) error
	validate = func(node *asarNode, rel string) error {
		if node == nil {
			return fmt.Errorf("asar entry is null: %s", rel)
		}
		if node.Files != nil {
			for name, child := range node.Files {
				if err := validate(child, rel+"/"+name); err != nil {
					return err
				}
			}
			return nil
		}
		if node.Link != nil || (node.Unpacked != nil && *node.Unpacked) {
			return nil
		}
		_, err := packedOffset(node, rel, arc.payloadSize)
		return err
	}
	if err := validate(&root, ""); err != nil {
		return nil, err
	}
	return arc, nil
}

// packedOffset checks lengths before allocation or arithmetic on archive data.
func packedOffset(node *asarNode, rel string, payloadSize int64) (int64, error) {
	if node.Size == nil || node.Offset == nil {
		return 0, fmt.Errorf("asar entry is incomplete: %s", rel)
	}
	off, err := strconv.ParseInt(string(*node.Offset), 10, 64)
	if err != nil || off < 0 || *node.Size < 0 || off > payloadSize || *node.Size > payloadSize-off {
		return 0, fmt.Errorf("asar entry lies outside the archive: %s", rel)
	}
	return off, nil
}

func toSlash(p string) string { return strings.ReplaceAll(p, string(os.PathSeparator), "/") }

// lookup resolves a slash-separated path to a file node, or nil when the path
// is absent or names a directory.
func (a *Archive) lookup(rel string) *asarNode {
	cur := a.Root
	for _, part := range strings.Split(toSlash(rel), "/") {
		if cur.Files == nil {
			return nil
		}
		next, ok := cur.Files[part]
		if !ok || next == nil {
			return nil
		}
		cur = next
	}
	if cur.Files != nil {
		return nil
	}
	return cur
}

// ReadFile returns the bytes of a packed entry.
func (a *Archive) ReadFile(rel string) ([]byte, error) {
	f, err := os.Open(a.Path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		return nil, err
	}
	return a.readFile(f, rel, info.Size()-a.Base)
}

func (a *Archive) readFile(f *os.File, rel string, payloadSize int64) ([]byte, error) {
	node := a.lookup(rel)
	if node == nil {
		return nil, fmt.Errorf("asar entry not found: %s", rel)
	}
	if node.Unpacked != nil && *node.Unpacked {
		return nil, fmt.Errorf("asar entry is unpacked, read it from app.asar.unpacked: %s", rel)
	}
	off, err := packedOffset(node, rel, payloadSize)
	if err != nil {
		return nil, err
	}
	buf := make([]byte, *node.Size)
	if _, err := f.ReadAt(buf, a.Base+off); err != nil {
		return nil, fmt.Errorf("short read for asar entry %s: %w", rel, err)
	}
	return buf, nil
}

// FileEntries lists packed entries in the order their bodies occupy the
// archive, which is the order Electron assigned offsets.
//
// The order comes from the offsets themselves, not from sorting paths: asar's
// offsets reflect the insertion order of a filesystem crawl, which is not the
// same as lexical order. Guessing it wrong would move every body in the rebuilt
// archive.
func (a *Archive) FileEntries() []string {
	type entry struct {
		rel   string
		off   int64
		empty bool
	}
	var entries []entry
	var walk func(n *asarNode, prefix string)
	walk = func(n *asarNode, prefix string) {
		for k, c := range n.Files {
			p := k
			if prefix != "" {
				p = prefix + "/" + k
			}
			if c.Files != nil {
				walk(c, p)
				continue
			}
			if c.Unpacked != nil && *c.Unpacked {
				continue
			}
			if c.Offset == nil {
				continue
			}
			off, err := strconv.ParseInt(string(*c.Offset), 10, 64)
			if err != nil {
				continue
			}
			entries = append(entries, entry{rel: p, off: off, empty: c.Size != nil && *c.Size == 0})
		}
	}
	walk(a.Root, "")

	sort.Slice(entries, func(i, j int) bool {
		if entries[i].off != entries[j].off {
			return entries[i].off < entries[j].off
		}
		// Empty files share the next body's offset. Keep them before that
		// body so rewriting does not move their offsets past its contents.
		if entries[i].empty != entries[j].empty {
			return entries[i].empty
		}
		return entries[i].rel < entries[j].rel
	})

	out := make([]string, 0, len(entries))
	for _, e := range entries {
		out = append(out, e.rel)
	}
	return out
}

// Identity returns the name and version recorded in the archive's package.json
// entry. A missing or malformed package.json yields nil, not a guess.
func (a *Archive) Identity() *Identity {
	data, _ := a.ReadFile("package.json")
	return parseIdentity(data)
}

func (a *Archive) readIdentity(f *os.File) *Identity {
	data, _ := a.readFile(f, "package.json", a.payloadSize)
	return parseIdentity(data)
}

func parseIdentity(data []byte) *Identity {
	var pkg struct {
		Name    string `json:"name"`
		Version string `json:"version"`
	}
	if err := json.Unmarshal(data, &pkg); err != nil {
		return nil
	}
	if pkg.Name == "" || pkg.Version == "" {
		return nil
	}
	return &Identity{Name: pkg.Name, Version: pkg.Version}
}

// integrity computes the asar integrity object for a file's contents: a
// whole-file SHA-256 plus per-4MB block hashes, all lowercase hex.
func integrity(data []byte) *asarIntegrity {
	whole := sha256.Sum256(data)
	var blocks []string
	for start := 0; start < len(data) || start == 0; start += asarIntegrityBlockSize {
		end := start + asarIntegrityBlockSize
		if end > len(data) {
			end = len(data)
		}
		sum := sha256.Sum256(data[start:end])
		blocks = append(blocks, hex.EncodeToString(sum[:]))
		if end >= len(data) {
			break
		}
	}
	return &asarIntegrity{
		Algorithm: "SHA256",
		Hash:      hex.EncodeToString(whole[:]),
		BlockSize: asarIntegrityBlockSize,
		Blocks:    blocks,
	}
}

// Patch is a single file replacement inside an existing archive.
type Patch struct {
	Path string
	Data []byte
}

// plannedBody is one file's place in the archive about to be written.
type plannedBody struct {
	rel       string
	data      []byte
	sourceOff int64
	newOff    int64
	newSize   int64
	changed   bool
}

// WritePatched writes an archive to destPath that is identical to srcPath apart
// from the listed files.
//
// Bodies are never re-serialised: unchanged entries are copied straight from
// the source, and only offsets after the first changed file are recomputed.
// Header bytes are spliced in place so the document's key order and formatting
// survive untouched.
func WritePatched(srcPath, destPath string, patches []Patch) error {
	arc, in, err := openArchive(srcPath)
	if err != nil {
		return err
	}
	defer in.Close()
	return arc.writePatched(in, destPath, patches)
}

func (a *Archive) writePatched(in *os.File, destPath string, patches []Patch) error {
	repl := make(map[string][]byte, len(patches))
	for _, p := range patches {
		node := a.lookup(p.Path)
		if node == nil || node.Offset == nil || (node.Unpacked != nil && *node.Unpacked) {
			return fmt.Errorf("cannot patch missing or unpacked asar entry: %s", p.Path)
		}
		repl[toSlash(p.Path)] = p.Data
	}

	var bodies []plannedBody
	offset := int64(0)
	for _, rel := range a.FileEntries() {
		node := a.lookup(rel)
		if node == nil {
			return fmt.Errorf("asar entry disappeared while patching: %s", rel)
		}
		var data []byte
		size := *node.Size
		sourceOff, _ := strconv.ParseInt(string(*node.Offset), 10, 64)
		changed := false
		if d, ok := repl[rel]; ok {
			data = d
			size = int64(len(d))
			changed = true
		}
		bodies = append(bodies, plannedBody{
			rel:       rel,
			data:      data,
			sourceOff: sourceOff,
			newOff:    offset,
			newSize:   size,
			changed:   changed,
		})
		offset += size
	}

	newHeader, err := a.spliceHeader(bodies)
	if err != nil {
		return err
	}

	srcInfo, err := in.Stat()
	if err != nil {
		return err
	}
	if dstInfo, err := os.Stat(destPath); err == nil && os.SameFile(srcInfo, dstInfo) {
		return errors.New("source and destination archives must be different files")
	}
	out, err := os.Create(destPath)
	if err != nil {
		return err
	}
	defer out.Close()

	// The size pickle precedes the header pickle. It holds one uint32, so its
	// payload size is 4 and bytes 4-7 carry the header buffer length.
	var sizeBuf [8]byte
	binary.LittleEndian.PutUint32(sizeBuf[0:4], 4)
	binary.LittleEndian.PutUint32(sizeBuf[4:8], uint32(len(newHeader)))
	if _, err := out.Write(sizeBuf[:]); err != nil {
		return err
	}
	if _, err := out.Write(newHeader); err != nil {
		return err
	}
	buffer := make([]byte, 32<<10)
	// Limit the destination to io.Writer so CopyBuffer uses our shared buffer.
	writer := struct{ io.Writer }{out}
	for _, b := range bodies {
		if b.changed {
			if _, err := out.Write(b.data); err != nil {
				return err
			}
		} else {
			n, err := io.CopyBuffer(writer, io.NewSectionReader(in, a.Base+b.sourceOff, b.newSize), buffer)
			if err != nil {
				return err
			}
			if n != b.newSize {
				return fmt.Errorf("short read while copying asar entry: %s", b.rel)
			}
		}
	}
	if err := out.Sync(); err != nil {
		return err
	}
	return out.Close()
}

// spliceHeader rewrites the offset, size and integrity members of the raw
// header bytes.
//
// Edits are ranges in the original document. Append the intervening bytes and
// replacements in order to avoid copying the rest of the header for each edit.
func (a *Archive) spliceHeader(bodies []plannedBody) ([]byte, error) {
	type edit struct {
		start int
		end   int
		text  string
	}
	var edits []edit
	spans := indexNodes(a.rawHeader)

	add := func(r [2]int, text string) {
		if r[0] < 0 || r[1] < r[0] {
			return
		}
		edits = append(edits, edit{start: r[0], end: r[1], text: text})
	}

	replaceInt := func(r [2]int, target int64) {
		if r[0] < 0 {
			return
		}
		raw := a.rawHeader[r[0]:r[1]]
		if cur, ok := decodeJSONInt(raw); !ok || cur != target {
			text := strconv.FormatInt(target, 10)
			if len(raw) > 0 && raw[0] == '"' {
				text = strconv.Quote(text)
			}
			add(r, text)
		}
	}

	for _, b := range bodies {
		sp, ok := spans[b.rel]
		if !ok {
			return nil, fmt.Errorf("asar header has no span for %s", b.rel)
		}
		replaceInt(sp.offsetV, b.newOff)
		replaceInt(sp.sizeV, b.newSize)

		if !b.changed {
			// Untouched content keeps the hashes Electron computed when it
			// shipped the app; recomputing them would only add churn.
			continue
		}
		if sp.integrV[0] >= 0 {
			ig, err := json.Marshal(integrity(b.data))
			if err != nil {
				return nil, err
			}
			add(sp.integrV, string(ig))
		}
	}

	sort.Slice(edits, func(i, j int) bool { return edits[i].start < edits[j].start })

	out := make([]byte, 0, len(a.rawHeader))
	previous := 0
	for _, e := range edits {
		if e.start < previous || e.end > len(a.rawHeader) || e.start > e.end {
			return nil, fmt.Errorf("asar header edit %d:%d is outside the document", e.start, e.end)
		}
		out = append(out, a.rawHeader[previous:e.start]...)
		out = append(out, e.text...)
		previous = e.end
	}
	out = append(out, a.rawHeader[previous:]...)

	var check asarNode
	if err := json.Unmarshal(out, &check); err != nil {
		return nil, fmt.Errorf("patched asar header is not valid JSON: %w", err)
	}
	return pickleWrapJSON(out), nil
}

// pickleWrapJSON wraps a JSON document in a Chromium pickle the way
// @electron/asar does: a 4-byte payload size, then the payload, which for a
// string is a 4-byte length followed by the bytes and zero alignment padding.
// The reported payload size covers the length field and the padded string, and
// excludes the 4-byte header, which is what Pickle.toBuffer() produces.
func pickleWrapJSON(doc []byte) []byte {
	aligned := (len(doc) + 3) &^ 3
	buf := make([]byte, 8+aligned)
	binary.LittleEndian.PutUint32(buf[0:4], uint32(4+aligned))
	binary.LittleEndian.PutUint32(buf[4:8], uint32(len(doc)))
	copy(buf[8:], doc)
	return buf
}

// decodeJSONInt reads a JSON value that is either a number or a numeric string.
func decodeJSONInt(b []byte) (int64, bool) {
	var n int64
	if json.Unmarshal(b, &n) == nil {
		return n, true
	}
	var s string
	if json.Unmarshal(b, &s) == nil {
		if v, err := strconv.ParseInt(strings.TrimSpace(s), 10, 64); err == nil {
			return v, true
		}
	}
	return 0, false
}

// indexNodes walks the raw header JSON and records, for every asar node, the
// byte ranges of its size, offset and integrity values.
func indexNodes(raw []byte) map[string]*span {
	p := headerParser{b: raw, spans: map[string]*span{}}
	p.i = skipWS(raw, 0)
	if p.i < len(raw) && raw[p.i] == '{' {
		p.parseObject("", false)
	}
	return p.spans
}

type headerParser struct {
	b     []byte
	i     int
	spans map[string]*span
}

func (p *headerParser) parseJSONObject(onMember func(key string, valStart int)) {
	p.i++ // consume '{'
	for {
		p.i = skipWS(p.b, p.i)
		if p.i < len(p.b) && p.b[p.i] == '}' {
			p.i++
			return
		}
		key, next := parseString(p.b, p.i)
		if next < 0 {
			return
		}
		p.i = skipWS(p.b, next)
		if p.i < len(p.b) && p.b[p.i] == ':' {
			p.i++
		}
		p.i = skipWS(p.b, p.i)
		onMember(key, p.i)
		p.i = skipWS(p.b, p.i)
		if p.i < len(p.b) && p.b[p.i] == ',' {
			p.i++
			continue
		}
		if p.i < len(p.b) && p.b[p.i] == '}' {
			p.i++
		}
		return
	}
}

// parseObject consumes an object. path identifies the asar node the object
// represents, or "" for the synthetic root that only holds "files".
func (p *headerParser) parseObject(path string, isNode bool) {
	var sp *span
	if isNode {
		sp = &span{offsetV: noSpan(), sizeV: noSpan(), integrV: noSpan()}
		p.spans[path] = sp
	}
	p.parseJSONObject(func(key string, start int) {
		if key == "files" {
			p.parseFilesMap(path)
		} else {
			p.i = skipValue(p.b, p.i)
		}
		if isNode {
			switch key {
			case "size":
				sp.sizeV = [2]int{start, p.i}
			case "offset":
				sp.offsetV = [2]int{start, p.i}
			case "integrity":
				sp.integrV = [2]int{start, p.i}
			}
		}
	})
}

// parseFilesMap consumes the object that maps child names to nodes.
func (p *headerParser) parseFilesMap(parentPath string) {
	if p.i >= len(p.b) || p.b[p.i] != '{' {
		p.i = skipValue(p.b, p.i)
		return
	}
	p.parseJSONObject(func(key string, _ int) {
		childPath := key
		if parentPath != "" {
			childPath = parentPath + "/" + key
		}
		if p.i < len(p.b) && p.b[p.i] == '{' {
			p.parseObject(childPath, true)
		} else {
			p.i = skipValue(p.b, p.i)
		}
	})
}

func skipWS(b []byte, i int) int {
	for i < len(b) && (b[i] == ' ' || b[i] == '\t' || b[i] == '\n' || b[i] == '\r') {
		i++
	}
	return i
}

func skipValue(b []byte, i int) int {
	if i >= len(b) {
		return i
	}
	switch b[i] {
	case '{', '[':
		open := b[i]
		closer := byte('}')
		if open == '[' {
			closer = ']'
		}
		depth := 0
		for i < len(b) {
			if b[i] == open {
				depth++
			} else if b[i] == closer {
				depth--
				if depth == 0 {
					return i + 1
				}
			} else if b[i] == '"' {
				next := scanStringEnd(b, i)
				if next < 0 {
					return len(b)
				}
				i = next
				continue
			}
			i++
		}
		return len(b)
	case '"':
		if next := scanStringEnd(b, i); next >= 0 {
			return next
		}
		return len(b)
	default:
		for i < len(b) && b[i] != ',' && b[i] != '}' && b[i] != ']' {
			i++
		}
		return i
	}
}

func scanStringEnd(b []byte, i int) int {
	if i >= len(b) || b[i] != '"' {
		return -1
	}
	for i++; i < len(b); i++ {
		if b[i] == '\\' {
			i++
			continue
		}
		if b[i] == '"' {
			return i + 1
		}
	}
	return -1
}

// parseString decodes the JSON string starting at i and returns it plus the
// index just past the closing quote.
func parseString(b []byte, i int) (string, int) {
	end := scanStringEnd(b, i)
	if end < 0 {
		return "", -1
	}
	var out string
	if json.Unmarshal(b[i:end], &out) != nil {
		return "", -1
	}
	return out, end
}
