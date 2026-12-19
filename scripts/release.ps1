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

    # Keep plugins/regravity/plugin.json version aligned with root VERSION.
    $pluginManifestPath = (Resolve-Path -LiteralPath 'plugins/regravity/plugin.json').ProviderPath
    $utf8NoBom = [Text.UTF8Encoding]::new($false, $true)
    $pluginManifestRaw = [IO.File]::ReadAllText($pluginManifestPath, $utf8NoBom)
    $pluginManifest = $pluginManifestRaw | ConvertFrom-Json
    if ($pluginManifest.version -cne $version) {
        $pluginManifestUpdated = [regex]::Replace(
            $pluginManifestRaw,
            '("version"\s*:\s*")[^"]*(")',
            ('${1}' + $version + '${2}'),
            1
        )
        $pluginManifestUpdated = $pluginManifestUpdated.Replace("`r`n", "`n")
        if (($pluginManifestUpdated | ConvertFrom-Json).version -cne $version) {
            throw "Failed to sync plugins/regravity/plugin.json version to $version."
        }
        [IO.File]::WriteAllText($pluginManifestPath, $pluginManifestUpdated, [Text.UTF8Encoding]::new($false))
        Write-Host "Synced plugins/regravity/plugin.json version to $version"
    }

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
    $pluginZipName = "regravity-plugin-v$version.zip"
    $pluginZipPath = Join-Path $OutputDir $pluginZipName
    $sumsPath = Join-Path $OutputDir 'SHA256SUMS.txt'
    $releaseNotesPath = Join-Path $OutputDir 'RELEASE_NOTES.md'
    $hash = (Get-FileHash -LiteralPath $builtExe -Algorithm SHA256).Hash.ToLowerInvariant()
    Copy-Item -LiteralPath $builtExe -Destination $exePath

    # Package clean standalone plugin archive with forward-slash entries under regravity/.
    $pluginSource = (Resolve-Path -LiteralPath 'plugins/regravity').ProviderPath
    if (Test-Path -LiteralPath $pluginZipPath) { Remove-Item -LiteralPath $pluginZipPath -Force }
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::Open($pluginZipPath, [IO.Compression.ZipArchiveMode]::Create)
    try {
        $pluginFiles = Get-ChildItem -LiteralPath $pluginSource -Recurse -File | Sort-Object FullName
        foreach ($file in $pluginFiles) {
            $rel = [IO.Path]::GetRelativePath($pluginSource, $file.FullName).Replace('\', '/')
            $segments = $rel.Split('/')
            $skip = $false
            foreach ($seg in $segments) {
                if ($seg.StartsWith('.') -or $seg -eq 'Thumbs.db' -or
                    $seg -like '*.test.*' -or $seg -like '*.tmp' -or $seg -like '*.lock' -or $seg -like '*.bak*' -or $seg -like '*.log') {
                    $skip = $true
                    break
                }
            }
            if ($skip) { continue }
            $entryName = "regravity/$rel"
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $entryName, [IO.Compression.CompressionLevel]::Optimal)
        }
    } finally {
        $zip.Dispose()
    }
    $pluginZipHash = (Get-FileHash -LiteralPath $pluginZipPath -Algorithm SHA256).Hash.ToLowerInvariant()
    $sumsContent = "$hash  regravity.exe`n$pluginZipHash  $pluginZipName`n"
    [IO.File]::WriteAllBytes($releaseNotesPath, $notesBytes)
    [IO.File]::WriteAllText($sumsPath, $sumsContent, [Text.UTF8Encoding]::new($false))
    if ([IO.File]::ReadAllText($sumsPath) -cne $sumsContent -or
        (Get-FileHash -LiteralPath $exePath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $hash -or
        (Get-FileHash -LiteralPath $pluginZipPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pluginZipHash) {
        throw 'Staged release checksum did not verify.'
    }
    Write-Host "Prepared Regravity v$version in $OutputDir"
    Write-Host $sumsContent.TrimEnd()
} finally {
    Pop-Location
}
