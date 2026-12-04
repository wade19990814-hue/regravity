#requires -Version 7.0
param(
    [string]$AppDir = (Join-Path $env:LOCALAPPDATA 'Programs/antigravity'),
    [switch]$Force,
    [int]$LaunchTimeoutSeconds = 60
)

# Live smoke check for the selected Antigravity installation. Builds the CLI from
# the working tree, reapplies the currently installed language and features with
# a normal shutdown and relaunch, then confirms the archive state and the
# recorded tool version. Run it only when restarting Antigravity is acceptable.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path ([IO.Path]::GetTempPath()) ("regravity-smoke-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
Push-Location -LiteralPath $repo
try {
    $version = (Get-Content -LiteralPath VERSION -Raw).Trim()
    [void][IO.Directory]::CreateDirectory($outDir)
    $exe = Join-Path $outDir 'regravity.exe'

    Write-Host "Building smoke CLI $version"
    & go build -tags cli -ldflags "-X regravity/internal/core.Version=$version" -o $exe .
    if ($LASTEXITCODE -ne 0) { throw "go build failed ($LASTEXITCODE)." }

    function Get-Status {
        $lines = @(& $exe status --app-dir $AppDir)
        if ($LASTEXITCODE -ne 0) { throw "status failed ($LASTEXITCODE): $($lines -join "`n")" }
        $map = [ordered]@{}
        foreach ($line in $lines) {
            if ($line -match '^(?<k>[A-Za-z/ ]+?)\s*:\s*(?<v>.*)$') { $map[$Matches.k.Trim()] = $Matches.v.Trim() }
        }
        $map
    }

    $before = Get-Status
    $language = ($before['Language'] -split '\s')[0]
    if (!$language) { throw 'Could not read the installed language from status.' }
    Write-Host "Reapplying $language with the installed features"

    $applyArgs = @('apply', '--app-dir', $AppDir, '--locale', $language, '--yes')
    if ($Force) { $applyArgs += '--force' }
    & $exe @applyArgs
    if ($LASTEXITCODE -ne 0) { throw "apply failed ($LASTEXITCODE)." }

    $appExe = (Resolve-Path -LiteralPath (Join-Path $AppDir 'Antigravity.exe')).ProviderPath
    $deadline = (Get-Date).AddSeconds($LaunchTimeoutSeconds)
    do {
        $running = Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $appExe }
        if ($running) { break }
        Start-Sleep -Seconds 1
    } while ((Get-Date) -lt $deadline)
    if (!$running) { throw "Antigravity did not relaunch within $LaunchTimeoutSeconds seconds." }

    $after = Get-Status
    $changed = foreach ($key in $before.Keys) {
        if ($key -ne 'Last patched' -and $before[$key] -ne $after[$key]) { "$key : '$($before[$key])' -> '$($after[$key])'" }
    }
    if ($changed) { throw "Status changed after reapply:`n$($changed -join "`n")" }

    $statePath = Join-Path $AppDir 'resources/regravity-state.json'
    $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
    if ($state.toolVersion -ne $version) { throw "regravity-state.json records $($state.toolVersion), expected $version." }

    Write-Host "Archive state unchanged, Antigravity relaunched, state records $version."
    Write-Host @'
Manual checks in the relaunched app:
  1. Translated UI and the injected labels render in the applied language.
  2. Session metrics popover opens and shows quotas for the current conversation.
  3. Floating HUD: drag the card, click each icon button, open a conversation from it.
  4. Repeat the HUD drag on a display with scaling above 100% if one is available.
  5. Provider models (if enabled) appear in the model picker and answer a short prompt.
'@
} finally {
    if (Test-Path -LiteralPath $outDir) { Remove-Item -LiteralPath $outDir -Recurse -Force -ErrorAction SilentlyContinue }
    Pop-Location
}
