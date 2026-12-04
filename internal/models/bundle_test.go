package models

import (
	"strings"
	"testing"
)

func TestSupportsAndPatchesLanguageServerAnchors(t *testing.T) {
	v237 := `async function startLanguageServer(port, csrf, options = {}) {
    const { wsl } = options;
    const loginShellEnv = await shellEnvReads.take();
    return new Promise((resolve, reject) => {
        const args = ['--cloud_code_endpoint', lsDefaults_1.LS_CLOUD_CODE_ENDPOINT];
        let spawnCmd = exports.LS_BINARY;
        let spawnArgs = args;
        console.log((0, authBootstrap_1.redactSensitiveArgsForLog)(spawnArgs).join(' '));
    });
}`

	v238 := `async function startLanguageServer(port, csrf, options = {}) {
    const { wsl } = options;
    const [loginShellEnv, wslEnvExports] = await Promise.all([shellEnvReads.take(), Promise.resolve('')]);
    if (_intentionalTermination) {
        throw new Error('Language server startup aborted during shutdown');
    }
    return new Promise((resolve, reject) => {
        const args = ['--cloud_code_endpoint', lsDefaults_1.LS_CLOUD_CODE_ENDPOINT];
        let spawnCmd = exports.LS_BINARY;
        let spawnArgs = args;
        console.log((0, authBootstrap_1.redactSensitiveArgsForLog)(spawnArgs).join(' '));
    });
}`

	for name, src := range map[string]string{"v2.37": v237, "v2.38": v238} {
		t.Run(name, func(t *testing.T) {
			if !SupportsHostModule("dist/languageServer.js", src) {
				t.Fatalf("expected %s dist/languageServer.js to be supported", name)
			}
			patched, err := HostModule("dist/languageServer.js", src, "zh-CN")
			if err != nil {
				t.Fatalf("HostModule failed for %s: %v", name, err)
			}
			for _, want := range []string{
				"const models = lsDefaults_1.regravityModels;",
				"const endpoint = await models.endpoint(lsDefaults_1.LS_CLOUD_CODE_ENDPOINT, wsl);",
				"let spawnCmd = models.launch(exports.LS_BINARY, wsl);",
				"[local endpoint]",
			} {
				if !strings.Contains(patched, want) {
					t.Errorf("%s patched source missing %q", name, want)
				}
			}
		})
	}

	unsupported := strings.ReplaceAll(v238, "Language server startup aborted during shutdown", "changed")
	if SupportsHostModule("dist/languageServer.js", unsupported) {
		t.Fatal("expected unsupported dist/languageServer.js to be rejected")
	}
	if _, err := HostModule("dist/languageServer.js", unsupported, "zh-CN"); err == nil {
		t.Fatal("expected HostModule to fail on unsupported dist/languageServer.js")
	}
}
