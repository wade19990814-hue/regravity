#requires -Version 7.0
param(
    [Parameter(Mandatory)]
    [ValidatePattern('^\d+\.\d+\.\d+$')]
    [string]$To,

    [ValidatePattern('^\d+\.\d+\.\d+$')]
    [string]$From
)

# Updates the verified Antigravity version in README.md and docs/i18n/*.md.
# Screenshot captions (<sub>) and screenshot alt text stay matched to the
# captured image; only the badge and prose references change.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$readme = Join-Path $repo 'README.md'
if (!$From) {
    $badge = Select-String -LiteralPath $readme -Pattern 'Antigravity-(\d+\.\d+\.\d+)_tested' | Select-Object -First 1
    if (!$badge) { throw 'Could not find the version badge in README.md. Pass -From.' }
    $From = $badge.Matches[0].Groups[1].Value
}
if ($From -eq $To) { throw "README already lists $To." }

$version = [regex]('(?<![\d.])' + [regex]::Escape($From) + '(?![\d.])')
$screenshot = [regex]'<sub>|!\[[^\]]*\]\((?!https://img\.shields\.io)|<img\b(?![^>]*img\.shields\.io)'
$utf8 = [Text.UTF8Encoding]::new($false)
$total = 0
foreach ($file in @(Get-Item -LiteralPath $readme) + @(Get-ChildItem -LiteralPath (Join-Path $repo 'docs/i18n') -Filter '*.md' -File)) {
    $text = [IO.File]::ReadAllText($file.FullName, $utf8)
    $count = 0
    $lines = $text -split '(?<=\n)'
    for ($i = 0; $i -lt $lines.Count; $i++) {
        if ($screenshot.IsMatch($lines[$i])) { continue }
        $count += $version.Matches($lines[$i]).Count
        $lines[$i] = $version.Replace($lines[$i], $To)
    }
    if ($count) {
        [IO.File]::WriteAllText($file.FullName, ($lines -join ''), $utf8)
        Write-Host ("{0,3}  {1}" -f $count, $file.Name)
        $total += $count
    } else {
        Write-Warning "No $From reference in $($file.Name)"
    }
}
Write-Host "Replaced $total references: $From -> $To"

& node (Join-Path $PSScriptRoot 'check-guides.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Guide checks failed after version update.' }
