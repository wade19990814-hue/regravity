package core

import (
	"context"
	"os/exec"
	"testing"
	"time"
)

func TestSessionMetricsSQLite(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("Node is needed only for the SQLite integration test")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := exec.CommandContext(ctx, node, "-e", "require('node:sqlite')").Run(); err != nil {
		t.Skip("the SQLite integration test needs a Node version with node:sqlite")
	}
	cmd := exec.CommandContext(ctx, node, "testdata/metrics-node.js", t.TempDir())
	hideWindow(cmd)
	if output, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("session metrics SQLite test: %v\n%s", err, output)
	}
}
