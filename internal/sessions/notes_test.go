package sessions

import (
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

func TestNoteBodyLimit(t *testing.T) {
	dir, path := seedTestSessionsDir(t)
	s := NewService(dir, path)
	body := strings.Repeat("🌱", 16000)
	n, err := s.SaveNote(SaveNoteRequest{Content: body})
	if err != nil || n.Content != body {
		t.Fatal("valid note was truncated", err)
	}
	if _, err = s.SaveNote(SaveNoteRequest{ID: n.ID, Content: body + "x"}); err == nil {
		t.Fatal("accepted an oversized note")
	}
	if all, err := NewService(dir, path).ListNotes(""); err != nil || len(all) != 1 || all[0].Content != body {
		t.Fatal("rejected edit changed the saved note", err)
	}
}

func TestNotesCRUDAndConvertBookmark(t *testing.T) {
	dataDir, bmPath := seedTestSessionsDir(t)
	svc := NewService(dataDir, bmPath)

	// Empty title and content must fail.
	if _, err := svc.SaveNote(SaveNoteRequest{}); err == nil {
		t.Fatalf("expected error for empty note")
	}

	// Create note linked to an existing session without passing title/workspace -> auto-fills from summaries and derives title.
	created, err := svc.SaveNote(SaveNoteRequest{
		Content:   "# Single-Flight Lock\nUse a single-flight mutex for token refresh.",
		SessionID: "aaaaaaaa-1111-2222-3333-444444444444",
	})
	if err != nil {
		t.Fatalf("SaveNote create: %v", err)
	}
	if created.Title != "Single-Flight Lock" {
		t.Fatalf("expected derived title 'Single-Flight Lock', got %q", created.Title)
	}
	if created.SessionTitle != "Auth Refactor Plan" || created.Workspace != "regravity" {
		t.Fatalf("expected auto-filled session metadata, got title=%q workspace=%q", created.SessionTitle, created.Workspace)
	}

	// Update existing note by ID.
	updated, err := svc.SaveNote(SaveNoteRequest{
		ID:      created.ID,
		Title:   "Updated Lock Rule",
		Content: "Updated body content",
	})
	if err != nil {
		t.Fatalf("SaveNote update: %v", err)
	}
	if updated.ID != created.ID || updated.Title != "Updated Lock Rule" || updated.SessionID != created.SessionID {
		t.Fatalf("unexpected updated note: %+v", updated)
	}

	// Save a bookmark and convert it to a note.
	bm, err := svc.SaveBookmark(SaveBookmarkRequest{
		SessionID:    "aaaaaaaa-1111-2222-3333-444444444444",
		SessionTitle: "Auth Refactor Plan",
		Workspace:    "regravity",
		StepIndex:    1,
		Role:         "assistant",
		Excerpt:      "Never drop the single-flight lock during refresh.",
		Note:         "Auth lock invariant",
	})
	if err != nil {
		t.Fatalf("SaveBookmark: %v", err)
	}

	converted, err := svc.ConvertBookmarkToNote(bm.ID)
	if err != nil {
		t.Fatalf("ConvertBookmarkToNote: %v", err)
	}
	if converted.Title != "Auth lock invariant" || converted.SourcePinID != bm.ID {
		t.Fatalf("unexpected converted note: %+v", converted)
	}
	if converted.SessionID != bm.SessionID || converted.SessionTitle != "Auth Refactor Plan" || converted.Workspace != "regravity" {
		t.Fatalf("converted note lost session metadata: %+v", converted)
	}

	// Re-conversion must not replace edits or create a duplicate.
	edited, err := svc.SaveNote(SaveNoteRequest{ID: converted.ID, Title: "Edited invariant", Content: "My additions"})
	if err != nil {
		t.Fatal(err)
	}
	convertedAgain, err := svc.ConvertBookmarkToNote(bm.ID)
	if err != nil {
		t.Fatalf("ConvertBookmarkToNote second call: %v", err)
	}
	if *convertedAgain != *edited {
		t.Fatalf("conversion replaced edits: %+v", convertedAgain)
	}

	// Verify persistence in a fresh Service reading notes.json beside bookmarks.json.
	svc2 := NewService(dataDir, bmPath)
	if svc2.notesPath != filepath.Join(filepath.Dir(bmPath), "notes.json") {
		t.Fatalf("unexpected notesPath: %q", svc2.notesPath)
	}
	all, err := svc2.ListNotes("")
	if err != nil {
		t.Fatalf("ListNotes: %v", err)
	}
	if len(all) != 2 {
		t.Fatalf("expected 2 persisted notes, got %d", len(all))
	}

	// Search by workspace, title, and session ID.
	byTitle, err := svc2.ListNotes("invariant")
	if err != nil || len(byTitle) != 1 || byTitle[0].ID != converted.ID {
		t.Fatalf("expected 1 match for 'invariant', got %+v err=%v", byTitle, err)
	}
	byWorkspace, err := svc2.ListNotes("regravity")
	if err != nil || len(byWorkspace) != 2 {
		t.Fatalf("expected 2 matches for workspace 'regravity', got %d err=%v", len(byWorkspace), err)
	}

	// Delete note and confirm removal.
	if err := svc2.DeleteNote(created.ID); err != nil {
		t.Fatalf("DeleteNote: %v", err)
	}
	after, err := svc2.ListNotes("")
	if err != nil || len(after) != 1 || after[0].ID != converted.ID {
		t.Fatalf("expected 1 note after delete, got %+v err=%v", after, err)
	}

	// Unknown bookmark ID must error.
	if _, err := svc2.ConvertBookmarkToNote("does-not-exist"); err == nil {
		t.Fatalf("expected error for unknown bookmark ID")
	}
}

func TestNotesFileLockSerializationAndStaleRecovery(t *testing.T) {
	dataDir, bmPath := seedTestSessionsDir(t)
	svcA := NewService(dataDir, bmPath)
	svcB := NewService(dataDir, bmPath)
	notesPath := filepath.Join(filepath.Dir(bmPath), "notes.json")

	// Simulate writer A holding the lock (e.g. between read and write) while writer B tries to save.
	locked := make(chan struct{})
	release := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(1)
	go func() {
		defer wg.Done()
		if err := withFileLock(notesPath, "notes", fileLockWait, fileLockStaleTTL, func() error {
			close(locked)
			<-release
			svcA.mu.Lock()
			defer svcA.mu.Unlock()
			svcA.notesLoaded = false
			cur, err := svcA.loadNotesStrictLocked()
			if err != nil {
				return err
			}
			cur = append(cur, Note{
				ID:          "writer-a",
				Title:       "From A",
				Content:     "First note",
				CreatedAtMs: 1000,
				UpdatedAtMs: 1000,
			})
			return svcA.saveNotesLocked(cur)
		}); err != nil {
			t.Errorf("writer A lock error: %v", err)
		}
	}()

	<-locked
	bDone := make(chan error, 1)
	go func() {
		_, err := svcB.SaveNote(SaveNoteRequest{
			Title:   "From B",
			Content: "Second note",
		})
		bDone <- err
	}()

	select {
	case err := <-bDone:
		t.Fatalf("writer B completed before writer A released lock (err=%v)", err)
	case <-time.After(80 * time.Millisecond):
	}

	close(release)
	if err := <-bDone; err != nil {
		t.Fatalf("writer B SaveNote failed: %v", err)
	}
	wg.Wait()

	all, err := svcA.ListNotes("")
	if err != nil {
		t.Fatalf("ListNotes: %v", err)
	}
	if len(all) != 2 {
		t.Fatalf("expected both notes to survive serialized writes, got %d (%+v)", len(all), all)
	}

	// Stale lock recovery: an abandoned lock file older than staleTTL must be reclaimed.
	lockPath := notesPath + ".lock"
	if err := os.WriteFile(lockPath, []byte("stale-token"), 0o600); err != nil {
		t.Fatalf("write stale lock: %v", err)
	}
	staleAt := time.Now().Add(-30 * time.Second)
	if err := os.Chtimes(lockPath, staleAt, staleAt); err != nil {
		t.Fatalf("chtimes stale lock: %v", err)
	}
	if _, err := svcB.SaveNote(SaveNoteRequest{Title: "After stale", Content: "Recovered"}); err != nil {
		t.Fatalf("expected stale lock recovery, got %v", err)
	}

	// Fresh lock held past waitTimeout must fail without deleting the holder's lock.
	if err := os.WriteFile(lockPath, []byte("active-holder"), 0o600); err != nil {
		t.Fatalf("write active lock: %v", err)
	}
	defer os.Remove(lockPath)
	if err := withFileLock(notesPath, "notes", 60*time.Millisecond, 10*time.Second, func() error {
		return nil
	}); err == nil {
		t.Fatalf("expected lock busy error when active lock held past waitTimeout")
	}
	raw, err := os.ReadFile(lockPath)
	if err != nil || string(raw) != "active-holder" {
		t.Fatalf("active lock was unexpectedly modified or removed: raw=%q err=%v", string(raw), err)
	}
}
