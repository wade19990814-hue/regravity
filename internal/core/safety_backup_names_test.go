package core

import (
	"os"
	"path/filepath"
	"testing"
)

func TestPrunePreservesManualSafetyCopies(t *testing.T) {
	p := fixtureInstall(t, syntheticAsar)
	svc := newTestService(t)
	var queued []string
	svc.recycleFiles = func(paths []string) error { queued = append(queued, paths...); return nil }
	manualNames := []string{"app.asar.bak-manual", "app.asar.bak-20260101-010101-manual"}
	for _, name := range manualNames {
		if err := os.WriteFile(filepath.Join(p.ResourcesDir, name), []byte("manual"), 0600); err != nil {
			t.Fatal(err)
		}
	}
	for _, name := range []string{"app.asar.bak-20260101-010101", "app.asar.bak-before-restore-20260102-020202"} {
		if err := os.WriteFile(filepath.Join(p.ResourcesDir, name), []byte("synthetic"), 0600); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := svc.ApplyLocale(Options{AppDir: p.AppDir, Locale: "zh-CN"}); err != nil {
		t.Fatal(err)
	}
	if len(queued) != 0 {
		t.Fatalf("manual copies should not count toward pruning: %v", queued)
	}
}
