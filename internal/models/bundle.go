package models

import (
	"embed"
	"fmt"
	"io/fs"
	"path"
	"regexp"
	"strconv"
	"strings"

	"regravity/frontend"
)

//go:embed runtime/*.cjs runtime/vendor
var runtimeFiles embed.FS

//go:embed fast-mode.js
var fastMode string

//go:embed composer-model.js
var composerModelReader string

func WithComposerModelReader(source string) string {
	return strings.Replace(source, "COMPOSER_MODEL_READER_PLACEHOLDER", strings.TrimSpace(composerModelReader), 1)
}

func FastPreload(locale string) string {
	return WithComposerModelReader(strings.Replace(fastMode, "__REGRAVITY_LOCALE__", strconv.Quote(locale), 1))
}

const Marker = "/* regravity:accounts-and-models */"

// HostModuleFiles lists the Antigravity archive modules patched by the provider runtime.
// Google account switching is handled natively on the Go side, so dist/utils.js is untouched.
var HostModuleFiles = []string{"dist/lsDefaults.js", "dist/languageServer.js"}

const languageServerEndpointSetup = "\n    const models = lsDefaults_1.regravityModels;\n    const endpoint = await models.endpoint(lsDefaults_1.LS_CLOUD_CODE_ENDPOINT, wsl);"
const languageServerShutdownGuard = "if (_intentionalTermination) {\n        throw new Error('Language server startup aborted during shutdown');\n    }"

var languageServerChanges = [][2]string{
	{"let spawnCmd = exports.LS_BINARY;", `if (!wsl) {
            const index = args.indexOf('--cloud_code_endpoint');
            if (index < 0) throw Error('Missing Cloud Code endpoint');
            args[index + 1] = endpoint;
        }
        let spawnCmd = models.launch(exports.LS_BINARY, wsl);`},
	{"redactSensitiveArgsForLog)(spawnArgs)", "redactSensitiveArgsForLog)(spawnArgs.map(a => a.startsWith('http://127.0.0.1:') ? '[local endpoint]' : a))"},
}

var localRequire = regexp.MustCompile(`require\(['"](\.\.?/[^'"]+\.(?:cjs|js))['"]\)`)

// Package CommonJS dependencies into one archive entry. Electron resolves built-ins normally.
func bundle(locale string) (string, error) {
	var b strings.Builder
	license, err := runtimeFiles.ReadFile("runtime/vendor/LICENSE")
	if err != nil {
		return "", err
	}
	fmt.Fprintf(&b, "\n/*\n%s\n*/\nif (process.type === 'browser') {\nconst modules = {\n", license)
	fmt.Fprintf(&b, "%q: function(module, load) {\n%s\n},\n", "../../../frontend/dist/provider-diagnostics.js", frontend.ProviderDiagnostics)
	err = fs.WalkDir(runtimeFiles, "runtime", func(name string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if entry.IsDir() || !strings.HasSuffix(name, ".cjs") {
			return nil
		}
		raw, err := runtimeFiles.ReadFile(name)
		if err != nil {
			return err
		}
		id := strings.TrimPrefix(name, "runtime/")
		src := localRequire.ReplaceAllStringFunc(string(raw), func(s string) string {
			key := path.Join(path.Dir(id), localRequire.FindStringSubmatch(s)[1])
			return "load(" + strconv.Quote(key) + ")"
		})
		fmt.Fprintf(&b, "%q: function(module, load) {\n%s\n},\n", id, src)
		return nil
	})
	if err != nil {
		return "", err
	}
	b.WriteString(`};
 const cache = new Map();
 function load(id) {
   if (!cache.has(id)) {
     const mod = { exports: {} };
     cache.set(id, mod);
     modules[id](mod, load);
   }
   return cache.get(id).exports;
 }
`)
	fmt.Fprintf(&b, "load('diagnostics.cjs').setAppLocale(%s);\n", strconv.Quote(locale))
	b.WriteString(`exports.regravityModels = load('desktop.cjs');
 }
`)
	return b.String(), nil
}

// SupportsHostModule reports whether source contains the exact anchors required
// to integrate the provider runtime into file.
func SupportsHostModule(file, source string) bool {
	switch file {
	case "dist/lsDefaults.js":
		return strings.Contains(source, "LS_CLOUD_CODE_ENDPOINT")
	case "dist/languageServer.js":
		if strings.Count(source, languageServerShutdownGuard) != 1 {
			return false
		}
		for _, c := range languageServerChanges {
			if strings.Count(source, c[0]) != 1 {
				return false
			}
		}
		return true
	default:
		return false
	}
}

func HostModule(file, source, locale string) (string, error) {
	if file == "dist/lsDefaults.js" {
		if !SupportsHostModule(file, source) {
			return "", fmt.Errorf("unsupported Antigravity module %s", file)
		}
		s, err := bundle(locale)
		return source + s, err
	}
	var changes [][2]string
	switch file {
	case "dist/languageServer.js":
		if strings.Count(source, languageServerShutdownGuard) != 1 {
			return "", fmt.Errorf("unsupported Antigravity module %s", file)
		}
		// A quit can arrive while the provider bridge is starting.
		replacement := languageServerShutdownGuard + languageServerEndpointSetup + "\n    " + languageServerShutdownGuard
		changes = append([][2]string{{languageServerShutdownGuard, replacement}}, languageServerChanges...)
	default:
		return "", fmt.Errorf("unexpected model integration file %s", file)
	}
	for _, c := range changes {
		if strings.Count(source, c[0]) != 1 {
			return "", fmt.Errorf("unsupported Antigravity module %s", file)
		}
		source = strings.Replace(source, c[0], c[1], 1)
	}
	return source, nil
}
