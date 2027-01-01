//go:build browser

package core

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"regravity/internal/models"
	"runtime"
	"strconv"
	"strings"
	"testing"
	"testing/synctest"
	"time"
)

// Use an isolated headless browser so TreeWalker, computed styles and mutation
// delivery are exercised by a real DOM. No npm packages or running app required.
// ANTIGRAVITY_TEST_BROWSER can name a Chromium executable on other platforms.
func engineTestBrowser(t *testing.T) string {
	t.Helper()
	if browser := os.Getenv("ANTIGRAVITY_TEST_BROWSER"); browser != "" {
		return browser
	}
	for _, name := range []string{"chromium", "chromium-browser", "google-chrome", "msedge"} {
		if browser, err := exec.LookPath(name); err == nil {
			return browser
		}
	}
	for _, root := range []string{os.Getenv("PROGRAMFILES"), os.Getenv("PROGRAMFILES(X86)"), os.Getenv("LOCALAPPDATA")} {
		if root == "" {
			continue
		}
		for _, rel := range []string{"Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"} {
			browser := filepath.Join(root, filepath.FromSlash(rel))
			if info, err := os.Stat(browser); err == nil && !info.IsDir() {
				return browser
			}
		}
	}
	t.Skip("set ANTIGRAVITY_TEST_BROWSER to a Chromium executable to run DOM regression tests")
	return ""
}

var browserResult = regexp.MustCompile(`data-ag-test-result="([A-Za-z0-9+/=]+)"`)

func killBrowserProcess(cmd *exec.Cmd) {
	if cmd.Process == nil {
		return
	}
	if runtime.GOOS == "windows" {
		kill := exec.Command("taskkill", "/T", "/F", "/PID", strconv.Itoa(cmd.Process.Pid))
		hideWindow(kill)
		if err := kill.Run(); err == nil {
			return
		}
	}
	_ = cmd.Process.Kill()
}

// dumpBrowserDOM returns Chrome's dumped DOM. Some headless builds print the
// document and then never exit, so the dump is collected until the test result
// is present or the process ends.
func dumpBrowserDOM(ctx context.Context, cmd *exec.Cmd, path string) ([]byte, error) {
	// Chromium children can inherit output handles. A file lets Wait reap the
	// browser without waiting for every descendant to close a pipe.
	output, err := os.Create(path)
	if err != nil {
		return nil, err
	}
	defer output.Close()
	cmd.Stdout, cmd.Stderr = output, output
	if err := cmd.Start(); err != nil {
		return nil, err
	}
	done := make(chan error, 1)
	go func() { done <- cmd.Wait() }()
	return waitForBrowserDOM(ctx, done, func() { killBrowserProcess(cmd) }, func() ([]byte, error) { return os.ReadFile(path) })
}

func waitForBrowserDOM(ctx context.Context, done <-chan error, kill func(), read func() ([]byte, error)) ([]byte, error) {
	ticker := time.NewTicker(100 * time.Millisecond)
	defer ticker.Stop()
	for {
		select {
		case err := <-done:
			data, readErr := read()
			if err != nil {
				return data, err
			}
			return data, readErr
		case <-ctx.Done():
			kill()
			<-done
			data, _ := read()
			return data, ctx.Err()
		case <-ticker.C:
			data, err := read()
			if err != nil || !browserResult.Match(data) {
				continue
			}
			// Give Chromium time to close its profile and inherited handles
			// before killing builds that hang after printing the DOM.
			select {
			case <-done:
				return data, nil
			case <-ctx.Done():
				// The deadline stops cleanup; the result was already read.
			case <-time.After(2 * time.Second):
			}
			kill()
			<-done
			return data, nil
		}
	}
}

// A synthetic hung browser exercises the actual polling loop without timing
// this test against the scheduler or a particular Chromium build.
func TestBrowserDOMDeadlineWhileExiting(t *testing.T) {
	const marker = `<html data-ag-test-result="eyJjaGVja3MiOjEsImZhaWx1cmVzIjpbXX0="></html>`
	for _, tc := range []struct {
		name        string
		finalOutput string
		wantErr     error
	}{
		{"result already read", marker, nil},
		{"no result", "<html>still loading</html>", context.DeadlineExceeded},
	} {
		t.Run(tc.name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				const deadline = 450 * time.Millisecond
				start := time.Now()
				ctx, cancel := context.WithTimeout(t.Context(), deadline)
				defer cancel()
				done := make(chan error, 1)
				stopped := false
				data, err := waitForBrowserDOM(ctx, done, func() {
					stopped = true
					done <- nil
				}, func() ([]byte, error) {
					if time.Since(start) < 300*time.Millisecond {
						return nil, nil
					}
					return []byte(tc.finalOutput), nil
				})
				if err != tc.wantErr || string(data) != tc.finalOutput {
					t.Fatalf("data = %q, err = %v; want %q, %v", data, err, tc.finalOutput, tc.wantErr)
				}
				if elapsed := time.Since(start); !stopped || elapsed != deadline {
					t.Fatalf("stopped = %v after %v; want stopped at %v", stopped, elapsed, deadline)
				}
			})
		})
	}
}

func TestTranslationInBrowser(t *testing.T) {
	store := newTestService(t).store
	for _, example := range []struct{ code, fixture string }{
		{DefaultLocale, "testdata/engine.html"},
		{"de", "testdata/engine-repeat.html"},
		{"ar", "testdata/engine-ar.html"},
		{"pl", "testdata/engine-pl.html"},
	} {
		t.Run(example.code, func(t *testing.T) {
			loc, err := store.LoadLocale(example.code)
			if err != nil {
				t.Fatal(err)
			}
			if example.fixture == "testdata/engine-repeat.html" {
				// Keep a translated value that is also a lookup key so the fixture
				// still exercises the mutation guard when real translations change.
				loc.Text["Test label"] = "Shared label"
				loc.Text["Shared label"] = "Final label"
			}
			engine, err := store.buildPreloadFragment(loc)
			if err != nil {
				t.Fatal(err)
			}
			html := readTestFile(t, example.fixture)
			runBrowserChecks(t, strings.Replace(html, "<!-- ENGINE -->", "<script>"+engine+"</script>", 1))
		})
	}
}

func TestEffortSliderInBrowser(t *testing.T) {
	store := newTestService(t).store
	for _, code := range []string{DefaultLocale, "ar"} {
		t.Run(code, func(t *testing.T) {
			loc, err := store.LoadLocale(code)
			if err != nil {
				t.Fatal(err)
			}
			patch, err := store.buildLocalizationFragments(loc)
			if err != nil {
				t.Fatal(err)
			}
			if err := store.addEffortSlider(&patch, loc); err != nil {
				t.Fatal(err)
			}
			html := readTestFile(t, "testdata/effort-slider.html")
			runBrowserChecks(t, strings.Replace(html, "<!-- ENGINE -->", "<script>"+patch.preload+"</script>", 1))
		})
	}
}

func TestSessionMetricsInBrowser(t *testing.T) {
	store := newTestService(t).store
	for _, code := range []string{DefaultLocale, "ar"} {
		t.Run(code, func(t *testing.T) {
			loc, err := store.LoadLocale(code)
			if err != nil {
				t.Fatal(err)
			}
			preload, err := store.buildPreloadFragment(loc)
			if err != nil {
				t.Fatal(err)
			}
			patch := patchFragments{preload: preload}
			if err := store.addSessionMetrics(&patch, loc); err != nil {
				t.Fatal(err)
			}
			html := readTestFile(t, "testdata/metrics.html")
			runBrowserChecks(t, strings.Replace(html, "<!-- ENGINE -->", "<script>"+patch.preload+"</script>", 1))
		})
	}
}

func TestOrbitCursorInBrowser(t *testing.T) {
	store := newTestService(t).store
	patch := patchFragments{preload: "/* regravity:begin */\n/* regravity:end */"}
	if err := store.addCursor(&patch, "orbit"); err != nil {
		t.Fatal(err)
	}
	html := readTestFile(t, "testdata/orbit-cursor.html")
	runBrowserChecks(t, strings.Replace(html, "<!-- ENGINE -->", "<script>"+patch.preload+"</script>", 1))
}

func TestStaticCursorInBrowser(t *testing.T) {
	store := newTestService(t).store
	patch := patchFragments{preload: "/* regravity:begin */\n/* regravity:end */"}
	if err := store.addCursor(&patch, "arc"); err != nil {
		t.Fatal(err)
	}
	runBrowserChecks(t, `<!DOCTYPE html><html><head></head><body class="theme-standalone dark">
<button style="cursor:pointer">Try</button>
<script>`+patch.preload+`</script>
<script>
verify(async () => {
  const el = document.querySelector('button');
  const cursor = () => getComputedStyle(el).cursor;
  el.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse' }));
  const dark = cursor();
  check('Arc hotspot', dark.endsWith('6 2, auto'), true);
  await settle(250);
  check('static pointer unchanged while moving', cursor() === dark, true);
  document.body.classList.remove('dark');
  await settle();
  check('light artwork replaces the dark variant', cursor() !== dark && cursor().endsWith('6 2, auto'), true);
});
</script></body></html>`)
}

func TestMessagePinsInBrowser(t *testing.T) {
	store := newTestService(t).store
	loc, err := store.LoadLocale(DefaultLocale)
	if err != nil {
		t.Fatal(err)
	}
	preload, err := store.buildPreloadFragment(loc)
	if err != nil {
		t.Fatal(err)
	}
	patch := patchFragments{preload: preload}
	if err := store.addMessagePins(&patch, loc); err != nil {
		t.Fatal(err)
	}
	html := readTestFile(t, "testdata/pins.html")
	runBrowserChecks(t, strings.Replace(html, "<!-- ENGINE -->", "<script>"+patch.preload+"</script>", 1))
}

func TestSetupLanguageInBrowser(t *testing.T) {
	runSetupBrowserChecks(t, "testdata/setup-language.js")
}

func TestSetupLayoutInBrowser(t *testing.T) {
	runSetupBrowserChecks(t, "testdata/setup-layout.js")
}

func TestApplyShutdownInBrowser(t *testing.T) {
	runSetupBrowserChecks(t, "testdata/shutdown.js")
}

func TestStatusSelectionInBrowser(t *testing.T) {
	runSetupBrowserChecks(t, "testdata/status-selection.js")
}

func TestSetupUnavailableInBrowser(t *testing.T) {
	runSetupBrowserChecks(t, "testdata/setup-unavailable.js")
}

func TestAccountManagementInSetupWindow(t *testing.T) {
	runSetupBrowserChecks(t, "testdata/account-management.js")
}

func TestFastModeInComposer(t *testing.T) {
	page := readTestFile(t, "testdata/fast-mode.html")
	runBrowserChecks(t, strings.Replace(page, "/* PRELOAD */", models.FastPreload("zh-CN"), 1))
}

func TestAutoUpdateInBrowser(t *testing.T) {
	for _, scenario := range []string{"available", "installing", "cached", "api-cooldown"} {
		t.Run(scenario, func(t *testing.T) {
			runSetupBrowserChecks(t, "testdata/auto-update.js", "const scenario = '"+scenario+"';")
		})
	}
}

func TestSessionsPanelInBrowser(t *testing.T) {
	runSetupBrowserChecks(t, "testdata/sessions.js")
}

func TestNetcheckPanelInBrowser(t *testing.T) {
	runSetupBrowserChecks(t, "testdata/netcheck.js")
}

func TestFloatingHudInBrowser(t *testing.T) {
	browser := engineTestBrowser(t)
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("Node is needed for the floating HUD CDP browser test")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 45*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, node, "testdata/floating-hud-browser.js", browser, t.TempDir())
	hideWindow(cmd)
	if output, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("floating HUD browser test: %v\n%s", err, output)
	}
}

func TestPluginAppInBrowser(t *testing.T) {
	html := readTestFile(t, "../../plugins/regravity/server/app.html")
	shared := readTestFile(t, "../../plugins/regravity/server/shared-ui.js")
	network := readTestFile(t, "../../plugins/regravity/server/netcheck-panel.js")
	styles := readTestFile(t, "../../plugins/regravity/server/netcheck.css")
	html = strings.Replace(html, "<!-- REGRAVITY_NETWORK_PANEL -->", "<script>"+network+"</script>", 1)
	html = strings.Replace(html, "/* REGRAVITY_NETWORK_CSS */", styles, 1)
	checks := readTestFile(t, "testdata/plugin-app.js")
	html = strings.Replace(html, "<!-- REGRAVITY_SHARED_UI -->", "<script>"+shared+"</script><script>"+checks+"</script>", 1)
	runBrowserChecks(t, html, "--window-size=960,740")
}

func runSetupBrowserChecks(t *testing.T, script string, setup ...string) {
	t.Helper()
	html := readTestFile(t, "../../frontend/dist/index.html")
	for _, cssFile := range []string{"style.css", "home.css", "usage.css", "sessions.css", "netcheck.css"} {
		tag := `<link rel="stylesheet" href="` + cssFile + `">`
		if strings.Contains(html, tag) {
			html = strings.Replace(html, tag, "<style>"+readTestFile(t, "../../frontend/dist/"+cssFile)+"</style>", 1)
		}
	}
	if strings.Contains(html, `<!-- LAZY_SETUP_LOCALES -->`) {
		html = strings.Replace(html, `<!-- LAZY_SETUP_LOCALES -->`, "<script>"+readTestFile(t, "../../frontend/dist/setup-locales.js")+"</script>", 1)
	}
	for _, jsFile := range []string{"shared-ui.js", "cursor-art.js", "provider-diagnostics.js", "setup-locales.js", "accounts.js", "usage.js", "sessions.js", "netcheck.js", "home.js"} {
		tag := `<script src="` + jsFile + `"></script>`
		if strings.Contains(html, tag) {
			html = strings.Replace(html, tag, "<script>"+readTestFile(t, "../../frontend/dist/"+jsFile)+"</script>", 1)
		}
	}
	app := readTestFile(t, "../../frontend/dist/app.js")
	checks := strings.Join(setup, "\n") + "\n" + readTestFile(t, script)
	scripts := "<script>" + checks + "</script><script>" + app + "</script>"
	runBrowserChecks(t, strings.Replace(html, `<script src="app.js"></script>`, scripts, 1), "--force-device-scale-factor=1", "--window-size=760,700")
}

func readTestFile(t *testing.T, path string) string {
	t.Helper()
	content, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	return string(content)
}

const browserAssertions = `<script>
const failures = [];
let checks = 0;
function check(label, actual, expected) {
  checks++;
  if (actual !== expected) failures.push(label + ': expected ' + expected + ', got ' + actual);
}
function settle(wait = 0) { return new Promise(resolve => setTimeout(resolve, wait)); }
function verify(run) {
  addEventListener('load', async () => {
    try { await run(); } catch (error) { failures.push(String(error)); }
    const result = btoa(unescape(encodeURIComponent(JSON.stringify({ checks, failures }))));
    document.documentElement.setAttribute('data-ag-test-result', result);
  }, { once: true });
}
</script>`

func runBrowserChecks(t *testing.T, html string, browserArgs ...string) {
	t.Helper()
	browser := engineTestBrowser(t)
	dir := t.TempDir()
	page := filepath.Join(dir, "engine.html")
	source := strings.Replace(html, "</head>", browserAssertions+"</head>", 1)
	if err := os.WriteFile(page, []byte(source), 0o600); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 45*time.Second)
	defer cancel()
	path := filepath.ToSlash(page)
	if !strings.HasPrefix(path, "/") {
		path = "/" + path
	}
	pageURL := (&url.URL{Scheme: "file", Path: path}).String()
	// Chrome in this kind of container prints the DOM and then stays up on a
	// missing system bus, so the result is read from stdout instead of waiting
	// for the process to exit. --no-sandbox is required for that container.
	args := []string{"--headless=new", "--disable-gpu", "--no-sandbox",
		"--disable-dev-shm-usage", "--no-first-run", "--no-default-browser-check",
		"--user-data-dir=" + filepath.Join(dir, "profile"),
		"--virtual-time-budget=12000", "--dump-dom"}
	args = append(args, browserArgs...)
	cmd := exec.CommandContext(ctx, browser, append(args, pageURL)...)
	hideWindow(cmd)
	output, err := dumpBrowserDOM(ctx, cmd, filepath.Join(dir, "browser.log"))
	if err != nil {
		t.Fatalf("headless browser: %v\n%s", err, output)
	}
	match := browserResult.FindSubmatch(output)
	if match == nil {
		t.Fatalf("browser did not finish the engine checks:\n%s", output)
	}
	raw, err := base64.StdEncoding.DecodeString(string(match[1]))
	if err != nil {
		t.Fatal(err)
	}
	var result struct {
		Checks   int      `json:"checks"`
		Failures []string `json:"failures"`
	}
	if err := json.Unmarshal(raw, &result); err != nil {
		t.Fatal(err)
	}
	if result.Checks == 0 || len(result.Failures) > 0 {
		t.Fatalf("%d DOM checks, failures: %v", result.Checks, result.Failures)
	}
	t.Logf("%d DOM checks passed", result.Checks)
}
