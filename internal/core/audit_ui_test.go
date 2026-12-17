package core

import (
	"context"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"
)

func TestAuditUIExtractorStructuralScan(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed")
	}
	scriptPath := filepath.Join("..", "..", "scripts", "audit-ui-extract.cjs")
	bundle := filepath.Join(t.TempDir(), "sample-main.js")
	sampleJS := `
const ui = {
  title: "Workspace Settings",
  "aria-label": "Toggle sidebar",
  description: ` + "`" + `Loaded ${count} plugins in ${ms}ms` + "`" + `,
  className: "flex items-center gap-2 bg-secondary text-sm",
  url: "https://example.com/docs",
};
function render() {
  return React.createElement("button", { label: "Save Changes" }, "Continue anyway");
}
dialog.showErrorBox("Update failed", "Please try again.");
const protocol=/https?:\/\//;const first={label:"Visible after pattern"};const division=total/2;const second={label:"Visible after division"};
if (enabled) /[/]/.test(value);const nested={description: ` + "`" + `Matched ${/[}]/.test(value)} patterns` + "`" + `};
`
	if err := os.WriteFile(bundle, []byte(sampleJS), 0o600); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, node, scriptPath, "--bundle", bundle, "--no-asar")
	hideWindow(cmd)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("audit-ui-extract.cjs failed: %v\n%s", err, out)
	}
	var payload struct {
		Items []struct {
			Text       string `json:"text"`
			Kind       string `json:"kind"`
			IsTemplate bool   `json:"isTemplate"`
		} `json:"items"`
	}
	if err := json.Unmarshal(out, &payload); err != nil {
		t.Fatalf("invalid extractor JSON: %v\n%s", err, out)
	}
	byText := map[string]struct {
		kind       string
		isTemplate bool
	}{}
	for _, item := range payload.Items {
		byText[item.Text] = struct {
			kind       string
			isTemplate bool
		}{item.Kind, item.IsTemplate}
	}
	if got, ok := byText["Workspace Settings"]; !ok || got.kind != "title" {
		t.Fatalf("expected Workspace Settings as title, got %+v", got)
	}
	if got, ok := byText["Toggle sidebar"]; !ok || got.kind != "aria-label" {
		t.Fatalf("expected Toggle sidebar as aria-label, got %+v", got)
	}
	if got, ok := byText["Loaded {0} plugins in {1}ms"]; !ok || !got.isTemplate {
		t.Fatalf("expected normalized template literal, got %+v (all=%v)", got, byText)
	}
	if got, ok := byText["Continue anyway"]; !ok || got.kind != "element" {
		t.Fatalf("expected createElement child text, got %+v", got)
	}
	for _, label := range []string{"Visible after pattern", "Visible after division"} {
		if byText[label].kind != "label" {
			t.Fatalf("scanner skipped the label %q", label)
		}
	}
	if !byText["Matched {0} patterns"].isTemplate {
		t.Fatal("regex in a template expression disrupted the template")
	}
	if got, ok := byText["Update failed"]; !ok || got.kind != "dialog" {
		t.Fatalf("expected dialog title, got %+v", got)
	}
	if _, leaked := byText["flex items-center gap-2 bg-secondary text-sm"]; leaked {
		t.Fatal("tailwind class string should have been filtered out")
	}
	if _, leaked := byText["https://example.com/docs"]; leaked {
		t.Fatal("URL string should have been filtered out")
	}
}
