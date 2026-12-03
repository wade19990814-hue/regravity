package core

import (
	"context"
	"os/exec"
	"testing"
	"time"
)

func TestFloatingHudNode(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("Node is needed only for the floating HUD test")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, node, "testdata/floating-hud-node.js", t.TempDir())
	hideWindow(cmd)
	if output, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("floating HUD test: %v\n%s", err, output)
	}
}
