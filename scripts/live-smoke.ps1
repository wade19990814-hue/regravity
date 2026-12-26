#requires -Version 7.0
param(
    [string]$AppDir = (Join-Path $env:LOCALAPPDATA 'Programs/antigravity'),
    [switch]$Force,
    [string]$TestProfile,
    [switch]$OrbitCursor,
    [int]$LaunchTimeoutSeconds = 60
)

# Live smoke check for the selected Antigravity installation. Builds the CLI from
# the working tree, reapplies the currently installed language and features with
# a normal shutdown and relaunch, then confirms the archive state and the
# recorded tool version. On stock English, stage the slider without launching,
# then restore the original bytes before relaunching. Run it only when restarting Antigravity is acceptable.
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
    $appExe = (Resolve-Path -LiteralPath (Join-Path $AppDir 'Antigravity.exe')).ProviderPath
    function Get-AppProcesses {
        Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $appExe }
    }
    $oldIds = @(Get-AppProcesses | ForEach-Object Id)
    if ($OrbitCursor) {
        $applyArgs += '--orbit-cursor'
        $before['Orbit cursor'] = 'enabled'
        $before['Cursor style'] = 'orbit'
    }
    $stock = !$before['Cursor style'] -and $language -eq 'en' -and $before['Accounts/models'] -eq 'false' -and
        $before['Session metrics'] -eq 'disabled' -and $before['Effort slider'] -eq 'disabled' -and
        $before['Floating HUD'] -eq 'disabled' -and $before['Message pins'] -ne 'enabled'
    if ($stock) {
        # A plain English apply is a no-op and cannot exercise shutdown or launch.
        $originalHash = (Get-FileHash -LiteralPath $before['Archive']).Hash
        & $exe @applyArgs --effort-slider --no-restart
        if ($LASTEXITCODE -ne 0) { throw "Temporary slider apply failed ($LASTEXITCODE)." }
        $applyArgs += '--effort-slider=false'
    } else {
        $boolArg = { param($on) if ($on) { 'true' } else { 'false' } }
        $applyArgs += @(
            "--session-metrics=$(& $boolArg ($before['Session metrics'] -eq 'enabled'))",
            "--effort-slider=$(& $boolArg ($before['Effort slider'] -eq 'enabled'))",
            "--floating-hud=$(& $boolArg ($before['Floating HUD'] -eq 'enabled'))",
            "--message-pins=$(& $boolArg ($before['Message pins'] -eq 'enabled'))",
            "--account-models=$(& $boolArg ($before['Accounts/models'] -eq 'true'))"
        )
    }
    # A separate installation still shares Electron's single-instance lock by default.
    # Only the copied-installation mode needs a profile-specific launch.
    if ($TestProfile) { $applyArgs += '--no-restart' }
    & $exe @applyArgs
    if ($LASTEXITCODE -ne 0) { throw "apply failed ($LASTEXITCODE)." }
    if ($stock -and (Get-FileHash -LiteralPath $before['Archive']).Hash -ne $originalHash) {
        throw 'The restored archive differs from the original.'
    }

    if ($TestProfile) {
        $profilePath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($TestProfile)
        Start-Process -FilePath $appExe -WorkingDirectory $AppDir -WindowStyle Hidden -ArgumentList ('--user-data-dir="' + $profilePath + '"')
    }
    $deadline = (Get-Date).AddSeconds($LaunchTimeoutSeconds)
    do {
        $running = Get-AppProcesses | Where-Object { $_.Id -notin $oldIds }
        # A second Electron instance can exit immediately after forwarding to another installation.
        if ($running | Where-Object { $_.StartTime -lt (Get-Date).AddSeconds(-3) }) { break }
        $running = $null
        Start-Sleep -Seconds 1
    } while ((Get-Date) -lt $deadline)
    if (!$running) { throw "Antigravity did not relaunch within $LaunchTimeoutSeconds seconds." }

    $after = Get-Status
    if ($after['Clean backup'] -notlike 'valid (*') { throw 'Expected a valid clean backup after apply.' }
    $changed = foreach ($key in 'Language', 'Session metrics', 'Accounts/models', 'Effort slider', 'Floating HUD', 'Message pins', 'Cursor style', 'Context hook') {
        if ($before[$key] -ne $after[$key]) { "$key : '$($before[$key])' -> '$($after[$key])'" }
    }
    if ($changed) { throw "Status changed after reapply:`n$($changed -join "`n")" }

    $statePath = Join-Path $AppDir 'resources/regravity-state.json'
    $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
    if ($state.toolVersion -ne $version) { throw "regravity-state.json records $($state.toolVersion), expected $version." }

    Write-Host "Archive state unchanged, Antigravity relaunched, state records $version."
    if ($stock) { return }
    Write-Host @'
Manual checks in the relaunched app:
  1. Translated UI and the injected labels render in the applied language.
  2. Session metrics popover opens and shows quotas for the current conversation.
  3. Floating HUD: drag the card, click each icon button, open a conversation from it.
  4. Repeat the HUD drag on a display with scaling above 100% if one is available.
  5. Provider models (if enabled) appear in the model picker with vendor icons and answer a short prompt.
  6. Model routing (if enabled): main-chat fallback and subtask routing/effort save cleanly and show live activity.
  7. In-chat message pins (if enabled): pin a message or selection, verify blue rail indicator and jump, and check drawer open/close.
'@
} finally {
    if (Test-Path -LiteralPath $outDir) { Remove-Item -LiteralPath $outDir -Recurse -Force -ErrorAction SilentlyContinue }
    Pop-Location
}
