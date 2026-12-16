package core

import (
	"context"
	"os/exec"
	"testing"
	"time"
)

func TestMessagePinsNode(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("Node is needed only for the message pins main-process test")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, node, "testdata/pins-node.js", t.TempDir())
	hideWindow(cmd)
	if output, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("message pins node test: %v\n%s", err, output)
	}
}
