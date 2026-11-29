#requires -Version 7.0
param(
    [Parameter(Mandatory)]
    [string]$NotesPath,

    [string]$OutputDir
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$notesFile = (Resolve-Path -LiteralPath $NotesPath).ProviderPath
$notesBytes = [IO.File]::ReadAllBytes($notesFile)
$notes = [Text.UTF8Encoding]::new($false, $true).GetString($notesBytes)
if ([string]::IsNullOrWhiteSpace($notes.TrimStart([char]0xFEFF))) {
    throw "Release notes are empty: $notesFile"
}
if ($OutputDir) { $OutputDir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputDir) }

Push-Location -LiteralPath $repo
try {
    $version = (Get-Content -LiteralPath VERSION -Raw).Trim()
    if ($version -notmatch '^\d+\.\d+\.\d+$') { throw "Expected a stable release version in VERSION, got '$version'." }
    if (!$OutputDir) { $OutputDir = Join-Path $repo "build/generated/release-v$version" }

    $bindings = 'frontend/wailsjs'
    $bindingsWereClean = !(git status --porcelain -- $bindings)
    if ($LASTEXITCODE -ne 0) { throw 'Could not read Wails binding status.' }

    Write-Host "Checking Regravity v$version"
    & "$PSScriptRoot/check.ps1" -Release

    try {
        & ./build.ps1 -Target gui
    } finally {
        if ($bindingsWereClean) {
            git diff --quiet --ignore-space-at-eol HEAD -- $bindings
            if ($LASTEXITCODE -eq 0) {
                git restore --worktree -- $bindings
                if ($LASTEXITCODE -ne 0) { throw 'Could not restore generated Wails whitespace changes.' }
            }
        }
    }

    $builtExe = (Resolve-Path -LiteralPath 'build/bin/regravity.exe').ProviderPath
    $stdout = [IO.Path]::GetTempFileName()
    try {
        $process = Start-Process -FilePath $builtExe -ArgumentList '--version' -WindowStyle Hidden -RedirectStandardOutput $stdout -Wait -PassThru
        $reported = [IO.File]::ReadAllLines($stdout)
        if ($process.ExitCode -ne 0 -or $reported.Count -ne 1 -or $reported[0] -cne "regravity $version") {
            throw "Built executable must report exactly 'regravity $version'."
        }
    } finally {
        Remove-Item -LiteralPath $stdout
    }

    [void][IO.Directory]::CreateDirectory($OutputDir)
    $exePath = Join-Path $OutputDir 'regravity.exe'
    $sumsPath = Join-Path $OutputDir 'SHA256SUMS.txt'
    $releaseNotesPath = Join-Path $OutputDir 'RELEASE_NOTES.md'
    $hash = (Get-FileHash -LiteralPath $builtExe -Algorithm SHA256).Hash.ToLowerInvariant()
    $sumLine = "$hash  regravity.exe"
    Copy-Item -LiteralPath $builtExe -Destination $exePath
    [IO.File]::WriteAllBytes($releaseNotesPath, $notesBytes)
    [IO.File]::WriteAllText($sumsPath, $sumLine + [char]10, [Text.UTF8Encoding]::new($false))
    if ([IO.File]::ReadAllText($sumsPath) -cne ($sumLine + [char]10) -or (Get-FileHash -LiteralPath $exePath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $hash) {
        throw 'Staged release checksum did not verify.'
    }
    Write-Host "Prepared Regravity v$version in $OutputDir"
    Write-Host $sumLine
} finally {
    Pop-Location
}
