package sessions

import (
	"path/filepath"
	"testing"
)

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

	// Converting the same bookmark again must update idempotently rather than duplicate.
	convertedAgain, err := svc.ConvertBookmarkToNote(bm.ID)
	if err != nil {
		t.Fatalf("ConvertBookmarkToNote second call: %v", err)
	}
	if convertedAgain.ID != converted.ID {
		t.Fatalf("expected idempotent update ID %q, got %q", converted.ID, convertedAgain.ID)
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
