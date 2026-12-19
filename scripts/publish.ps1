#requires -Version 7.0
param(
    [string]$StageDir
)

# Publishes the release staged by scripts/release.ps1. Safe to rerun after an
# interruption: it reuses an existing tag at HEAD and an existing draft, then
# re-uploads the staged files before comparing digests and publishing.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $repo
try {
    $version = (Get-Content -LiteralPath VERSION -Raw).Trim()
    $tag = "v$version"
    $pluginManifest = Get-Content -LiteralPath 'plugins/regravity/plugin.json' -Raw | ConvertFrom-Json
    if ($pluginManifest.version -cne $version) {
        throw "plugins/regravity/plugin.json version '$($pluginManifest.version)' does not match VERSION '$version'. Run scripts/release.ps1 first."
    }
    $pluginZipName = "regravity-plugin-$tag.zip"
    if (!$StageDir) { $StageDir = Join-Path $repo "build/generated/release-$tag" }
    $files = [ordered]@{}
    foreach ($name in 'regravity.exe', $pluginZipName, 'SHA256SUMS.txt', 'RELEASE_NOTES.md') {
        $path = Join-Path $StageDir $name
        if (!(Test-Path -LiteralPath $path -PathType Leaf)) { throw "Missing staged file $path. Run scripts/release.ps1 first." }
        $files[$name] = (Resolve-Path -LiteralPath $path).ProviderPath
    }

    $exeHash = (Get-FileHash -LiteralPath $files['regravity.exe'] -Algorithm SHA256).Hash.ToLowerInvariant()
    $pluginZipHash = (Get-FileHash -LiteralPath $files[$pluginZipName] -Algorithm SHA256).Hash.ToLowerInvariant()
    $expectedSums = "$exeHash  regravity.exe`n$pluginZipHash  $pluginZipName`n"
    if ([IO.File]::ReadAllText($files['SHA256SUMS.txt']) -cne $expectedSums) { throw 'SHA256SUMS.txt does not match the staged artifacts.' }
    $stdout = [IO.Path]::GetTempFileName()
    try {
        $process = Start-Process -FilePath $files['regravity.exe'] -ArgumentList '--version' -WindowStyle Hidden -RedirectStandardOutput $stdout -Wait -PassThru
        $reported = @([IO.File]::ReadAllLines($stdout))
        if ($process.ExitCode -ne 0 -or $reported.Count -ne 1 -or $reported[0] -cne "regravity $version") {
            throw "Staged executable must report exactly 'regravity $version'."
        }
    } finally {
        Remove-Item -LiteralPath $stdout
    }

    if (git status --porcelain) { throw 'Commit or stash pending changes before publishing.' }
    if ((git branch --show-current) -ne 'main') { throw 'Publish from main.' }
    $head = git rev-parse HEAD
    $tagCommit = git rev-parse -q --verify "refs/tags/$tag^{commit}"
    if ($tagCommit) {
        if ($tagCommit -ne $head) { throw "$tag already points at $tagCommit, not HEAD." }
    } else {
        git tag -a $tag -m "Release $tag"
        if ($LASTEXITCODE -ne 0) { throw "Could not create $tag." }
    }
    git push --atomic origin main "refs/tags/$tag"
    if ($LASTEXITCODE -ne 0) { throw 'Pushing main and the tag failed.' }

    $existing = gh release view $tag --json isDraft 2>$null | ConvertFrom-Json
    if ($existing -and !$existing.isDraft) { throw "$tag is already published. Inspect it with: gh release view $tag" }
    if ($existing) {
        gh release edit $tag --title "Regravity $tag" --notes-file $files['RELEASE_NOTES.md']
    } else {
        gh release create $tag --draft --verify-tag --title "Regravity $tag" --notes-file $files['RELEASE_NOTES.md']
    }
    if ($LASTEXITCODE -ne 0) { throw 'Could not prepare the draft release.' }

    gh release upload $tag @($files.Values) --clobber
    if ($LASTEXITCODE -ne 0) { throw 'Asset upload failed. Rerun this script to resume.' }

    $assets = (gh release view $tag --json assets | ConvertFrom-Json).assets
    foreach ($name in $files.Keys) {
        $local = 'sha256:' + (Get-FileHash -LiteralPath $files[$name] -Algorithm SHA256).Hash.ToLowerInvariant()
        $remote = ($assets | Where-Object name -eq $name).digest
        if ($remote -ne $local) { throw "Uploaded $name digest $remote differs from $local." }
        Write-Host "  $name $local"
    }

    gh release edit $tag --draft=false --latest
    if ($LASTEXITCODE -ne 0) { throw 'Could not publish the release.' }
    $latest = gh api "repos/{owner}/{repo}/releases/latest" --jq .tag_name
    if ($latest -ne $tag) { throw "Latest release is $latest, expected $tag." }
    Write-Host "Published Regravity $tag"
} finally {
    Pop-Location
}
