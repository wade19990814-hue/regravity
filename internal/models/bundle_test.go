package models

import (
	"strings"
	"testing"
)

func TestSupportsAndPatchesLanguageServerAnchors(t *testing.T) {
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

	if !SupportsHostModule("dist/languageServer.js", v238) {
		t.Fatal("expected v2.38+ dist/languageServer.js to be supported")
	}
	patched, err := HostModule("dist/languageServer.js", v238, "zh-CN")
	if err != nil {
		t.Fatalf("HostModule failed: %v", err)
	}
	for _, want := range []string{
		"const models = lsDefaults_1.regravityModels;",
		"const endpoint = await models.endpoint(lsDefaults_1.LS_CLOUD_CODE_ENDPOINT, wsl);",
		"let spawnCmd = models.launch(exports.LS_BINARY, wsl);",
		"[local endpoint]",
	} {
		if !strings.Contains(patched, want) {
			t.Errorf("patched source missing %q", want)
		}
	}

	unsupported := strings.ReplaceAll(v238, "Language server startup aborted during shutdown", "changed")
	if SupportsHostModule("dist/languageServer.js", unsupported) {
		t.Fatal("expected unsupported dist/languageServer.js to be rejected")
	}
	if _, err := HostModule("dist/languageServer.js", unsupported, "zh-CN"); err == nil {
		t.Fatal("expected HostModule to fail on unsupported dist/languageServer.js")
	}
}
