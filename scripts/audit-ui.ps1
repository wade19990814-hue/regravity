#requires -Version 7.0
param(
    [string]$AppDir = "$env:LOCALAPPDATA\Programs\antigravity",
    [string]$BundlePath,
    [switch]$Offline,
    [string]$Locale = 'zh-CN',
    [string]$OutputDir = (Join-Path ([IO.Path]::GetTempPath()) 'regravity-ui-audit')
)

# Read-only offline audit of the static UI resources shipped by Antigravity.
# Extracts strings from language_server.exe (embedded renderer/main.js) and
# resources/app.asar.clean-backup (or app.asar) via audit-ui-extract.cjs, then
# diffs against assets/locales/<Locale>.json.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$pack = Get-Content -LiteralPath (Join-Path $repo "assets/locales/$Locale.json") -Raw | ConvertFrom-Json -AsHashtable
$known = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
foreach ($key in $pack.text.Keys) { [void]$known.Add(($key -replace '\s+', ' ').Trim()) }
[void][IO.Directory]::CreateDirectory($OutputDir)

$exePath = Join-Path $AppDir 'Antigravity.exe'
$version = if (Test-Path -LiteralPath $exePath) { (Get-Item -LiteralPath $exePath).VersionInfo.ProductVersion } else { 'unknown' }
$inputMode = if ($BundlePath) { 'provided-bundle' } else { 'offline-binary' }
$extractorScript = Join-Path $PSScriptRoot 'audit-ui-extract.cjs'
$nodeExe = Get-Command node -ErrorAction Stop

$extractOut = Join-Path $OutputDir 'raw-extract.json'
$nodeArgs = @($extractorScript, '--out', $extractOut)
if ($BundlePath) {
    $nodeArgs += @('--bundle', (Resolve-Path -LiteralPath $BundlePath).Path)
    if ((Test-Path -LiteralPath (Join-Path $AppDir 'resources/app.asar.clean-backup')) -or
        (Test-Path -LiteralPath (Join-Path $AppDir 'resources/app.asar'))) {
        $nodeArgs += @('--app-dir', $AppDir)
    }
} else {
    $nodeArgs += @('--app-dir', $AppDir)
}
& $nodeExe.Source @nodeArgs
if ($LASTEXITCODE -ne 0) { throw "Structural UI extractor failed with exit code $LASTEXITCODE." }

$extracted = Get-Content -LiteralPath $extractOut -Raw | ConvertFrom-Json
$candidates = [Collections.Generic.Dictionary[string,object]]::new([StringComparer]::Ordinal)
foreach ($item in $extracted.items) {
    $value = ($item.text -replace '\s+', ' ').Trim()
    if (-not $value -or $known.Contains($value)) { continue }
    $candidates[$value] = [ordered]@{
        text = $value
        kind = [string]$item.kind
        asset = [string]$item.asset
        isTemplate = [bool]$item.isTemplate
        offset = $item.offset
        before = [string]$item.before
        after = [string]$item.after
        occurrences = [int]$item.occurrences
    }
}

$rows = @($candidates.Values | Sort-Object @{ Expression = { $_.kind -eq 'other-string' } }, @{ Expression = { $_.isTemplate } }, @{ Expression = { $_.text } })
$uiRows = @($rows | Where-Object { $_.kind -ne 'other-string' -and -not $_.isTemplate })
$tplRows = @($rows | Where-Object { $_.isTemplate })
[IO.File]::WriteAllText((Join-Path $OutputDir 'candidates.json'), (ConvertTo-Json -InputObject $rows -Depth 6) + "`n")
[IO.File]::WriteAllText((Join-Path $OutputDir 'ui-candidates.json'), (ConvertTo-Json -InputObject $uiRows -Depth 6) + "`n")
[IO.File]::WriteAllText((Join-Path $OutputDir 'template-candidates.json'), (ConvertTo-Json -InputObject $tplRows -Depth 6) + "`n")

$bundleHash = if ($BundlePath -and (Test-Path -LiteralPath $BundlePath)) { (Get-FileHash -LiteralPath $BundlePath -Algorithm SHA256).Hash } else { $null }
$metadata = [ordered]@{
    installedAppVersion = $version
    inputMode = $inputMode
    scanner = 'node-structural'
    locale = $Locale
    bundleSHA256 = $bundleHash
    scannedAssets = @($extracted.assets)
    uiCandidates = $uiRows.Count
    templateCandidates = $tplRows.Count
    allCandidates = $rows.Count
    note = 'Static literals and template candidates extracted offline. Candidates require contextual review; existing regex translations are not counted as covered.'
}
[IO.File]::WriteAllText((Join-Path $OutputDir 'metadata.json'), (ConvertTo-Json -InputObject $metadata) + "`n")
[PSCustomObject]@{
    Version = $version
    InputMode = $inputMode
    Scanner = 'node-structural'
    UICandidates = $uiRows.Count
    TemplateCandidates = $tplRows.Count
    AllCandidates = $rows.Count
    OutputDir = $OutputDir
}
