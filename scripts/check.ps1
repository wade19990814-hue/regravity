#requires -Version 7.0
param(
    [switch]$Browser,
    [switch]$Release
)

$ErrorActionPreference = 'Stop'
$previousEnvironment = @{}
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
try {
    $goArgs = @('test')
    $required = 'Test(\w+InBrowser|AccountManagementInSetupWindow|FastModeInComposer)\b'
    if ($Browser -or $Release) { $goArgs += '-tags', 'browser', '-v' }
    if ($Release) {
        $goArgs += '-count=1'
        $required += '|Test(AccountModelsRoundTrip|ApplySwitchAndRestore/official)\b'
        $fixtures = [ordered]@{
            ANTIGRAVITY_ASAR = 'app.asar.clean-backup'
            ANTIGRAVITY_TEST_SERVER = 'bin/language_server.exe'
        }
        foreach ($name in $fixtures.Keys) {
            $source = [Environment]::GetEnvironmentVariable($name, 'Process')
            $previousEnvironment[$name] = $source
            if (!$source -and $env:LOCALAPPDATA) {
                $source = Join-Path $env:LOCALAPPDATA 'Programs/antigravity/resources' $fixtures[$name]
            }
            if (!$source -or !(Test-Path -LiteralPath $source -PathType Leaf)) {
                throw "Set $name to the verified Antigravity fixture. File missing: $source"
            }
            [Environment]::SetEnvironmentVariable($name, (Resolve-Path -LiteralPath $source).ProviderPath, 'Process')
        }
    }

    Write-Host 'Running static checks'
    & node scripts/check-guides.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Guide checks failed.' }
    & node scripts/check-setup-locales.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Setup locale / LF checks failed.' }
    & node scripts/check-design-tokens.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Design token checks failed.' }
    $unformatted = @(& gofmt -l .)
    if ($LASTEXITCODE -ne 0) { throw "gofmt failed ($LASTEXITCODE)." }
    if ($unformatted) { throw "Run gofmt -w on: $($unformatted -join ', ')" }
    $vetArgs = @('vet')
    if ($Browser -or $Release) { $vetArgs += '-tags', 'browser' }
    & go @vetArgs ./...
    if ($LASTEXITCODE -ne 0) { throw "go vet failed ($LASTEXITCODE)." }
    $jsTargets = @(
        Get-ChildItem -LiteralPath 'frontend/dist' -Filter '*.js' -File
        Get-ChildItem -LiteralPath 'internal/models/runtime' -Filter '*.cjs' -File -Recurse
        Get-ChildItem -LiteralPath 'plugins/regravity/scripts' -Filter '*.cjs' -File
        Get-ChildItem -LiteralPath 'plugins/regravity/server' -Filter '*.mjs' -File
        Get-ChildItem -LiteralPath 'plugins/regravity/server' -Filter '*.js' -File
    )
    foreach ($script in $jsTargets) {
        & node --check $script.FullName
        if ($LASTEXITCODE -ne 0) { throw "Syntax error in $($script.FullName)." }
    }

    Write-Host 'Running provider runtime tests'
    $nodeTests = @(Get-ChildItem -LiteralPath 'internal/models/test' -Filter '*.test.cjs' -File | ForEach-Object FullName)
    if (!$nodeTests) { throw 'No provider runtime tests found in internal/models/test.' }
    & node --test @nodeTests
    if ($LASTEXITCODE -ne 0) { throw "Provider tests failed ($LASTEXITCODE)." }

    Write-Host 'Running plugin server tests'
    $pluginTests = @(Get-ChildItem -LiteralPath 'plugins/regravity/server' -Filter '*.test.mjs' -File | ForEach-Object FullName)
    if (!$pluginTests) { throw 'No plugin server tests found in plugins/regravity/server.' }
    & node --test @pluginTests
    if ($LASTEXITCODE -ne 0) { throw "Plugin server tests failed ($LASTEXITCODE)." }

    Write-Host "Running Go checks: go $goArgs ./..."
    $goOutput = @(& go @goArgs ./... 2>&1)
    $goExit = $LASTEXITCODE
    if ($goExit -ne 0) {
        $goOutput | Write-Host
        throw "Go tests failed ($goExit)."
    }
    $goOutput | Where-Object { $_ -match '^ok\s|^\?\s|^\s*--- SKIP:' } | Write-Host
    if (($Browser -or $Release) -and ($goOutput -match "^\s*--- SKIP: ($required)")) {
        throw 'A requested browser or official archive test was skipped. See the skip report above.'
    }
} finally {
    foreach ($name in $previousEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')
    }
    Pop-Location
}
