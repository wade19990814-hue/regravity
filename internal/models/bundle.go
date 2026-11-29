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

//go:embed google-onboarding.js
var googleOnboarding string

//go:embed fast-mode.js
var fastMode string

func FastPreload(locale string) string {
	return strings.Replace(fastMode, "__REGRAVITY_LOCALE__", strconv.Quote(locale), 1)
}

func OnboardingPreload(translatedLabel string) string {
	return strings.Replace(googleOnboarding, "__GOOGLE_SIGN_IN_LABEL__", strconv.Quote(translatedLabel), 1)
}

const OfficialArchive = "d2bc25eab00f2ff6f14395e45f13347eef605af5a63f28db7edbfd2ab42a7571"
const OfficialServer = "a8895eeba5c358b02ef369ce239e334aa4627b2a4e95763497b5242e098ebdee"
const Marker = "/* regravity:accounts-and-models */"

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

func HostModule(file, source, locale string) (string, error) {
	if file == "dist/lsDefaults.js" {
		s, err := bundle(locale)
		return source + s, err
	}
	var changes [][2]string
	switch file {
	case "dist/utils.js":
		changes = [][2]string{{"const additionalArguments = [", "const additionalArguments = [\n        ...(!isSshWindow && !wslBadge ? require('./lsDefaults').regravityModels.googleWindowArgs(url) : []),"}}
	case "dist/languageServer.js":
		changes = [][2]string{
			{"const loginShellEnv = await shellEnvReads.take();", "const loginShellEnv = await shellEnvReads.take();\n    const models = lsDefaults_1.regravityModels;\n    const endpoint = await models.endpoint(lsDefaults_1.LS_CLOUD_CODE_ENDPOINT, wsl);"},
			{"let spawnCmd = exports.LS_BINARY;", `if (!wsl) {
            const index = args.indexOf('--cloud_code_endpoint');
            if (index < 0) throw Error('Missing Cloud Code endpoint');
            args[index + 1] = endpoint;
        }
        let spawnCmd = models.launch(exports.LS_BINARY, wsl);`},
			{"redactSensitiveArgsForLog)(spawnArgs)", "redactSensitiveArgsForLog)(spawnArgs.map(a => a.startsWith('http://127.0.0.1:') ? '[local endpoint]' : a))"}}
		changes = append(changes,
			[2]string{"const env = { ...process.env, ...loginShellEnv };", "const env = { ...process.env, ...loginShellEnv };\n        if (!wsl && models.googleCopyMode) env.ANTIGRAVITY_VSCODE_HOST = '1';"},
			[2]string{"_lsProcess.stderr.on('data', (data) => {\n            const str = data.toString();", "require('node:readline').createInterface({input:_lsProcess.stderr}).on('line', line => {\n            const str = line.includes('accounts.google.com/o/oauth2/') ? '[Google authorization]\\n' : line + '\\n';"},
			[2]string{"rl.on('line', (line) => {", "rl.on('line', (line) => {\n            if (models.copyGoogleLaunch(extractOpenUrl(line))) return;\n            if (/https:\\/\\/accounts\\.google\\.com\\/o\\/oauth2\\//i.test(line)) return;"})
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
