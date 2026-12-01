#requires -Version 7.0
param(
    [string]$AppDir = "$env:LOCALAPPDATA\Programs\antigravity",
    [string]$RendererUrl,
    [string]$BundlePath,
    [switch]$Offline,
    [string]$Locale = 'zh-CN',
    [string]$OutputDir = (Join-Path ([IO.Path]::GetTempPath()) 'regravity-ui-audit')
)

# Read-only audit of the static UI resources shipped by Antigravity.
# Supports both live running-app inspection (plus public runtime copy) and
# completely offline extraction from language_server.exe + resources/app.asar.
# Bootstrap HTML is inspected in memory only: it contains session credentials.
# Requires PowerShell 7; uses built-in Node.js modules when available and zero npm packages.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$pack = Get-Content -LiteralPath (Join-Path $repo "assets/locales/$Locale.json") -Raw | ConvertFrom-Json -AsHashtable
$known = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
foreach ($key in $pack.text.Keys) { [void]$known.Add(($key -replace '\s+', ' ').Trim()) }
[void][IO.Directory]::CreateDirectory($OutputDir)
$exePath = Join-Path $AppDir 'Antigravity.exe'
$version = if (Test-Path -LiteralPath $exePath) { (Get-Item -LiteralPath $exePath).VersionInfo.ProductVersion } else { 'unknown' }
$inputMode = if ($BundlePath) { 'provided-bundle' } elseif ($Offline) { 'offline-binary' } else { 'running-app' }
$bootstrap = $null
$runtimeCopy = [Collections.Generic.List[object]]::new()
$runtimeSources = [Collections.Generic.List[string]]::new()
$extractorScript = Join-Path $PSScriptRoot 'audit-ui-extract.cjs'
$nodeExe = Get-Command node -ErrorAction SilentlyContinue

if (-not $BundlePath -and -not $Offline) {
    if (-not $RendererUrl) {
        $binaryPath = Join-Path $AppDir 'resources/bin/language_server.exe'
        $processIds = @(Get-Process -Name language_server -ErrorAction SilentlyContinue |
            Where-Object Path -eq $binaryPath | Select-Object -ExpandProperty Id)
        $ports = @(Get-NetTCPConnection -State Listen | Where-Object OwningProcess -in $processIds |
            Select-Object -ExpandProperty LocalPort -Unique)
        foreach ($port in $ports) {
            foreach ($scheme in @('http', 'https')) {
                $origin = "${scheme}://127.0.0.1:$port"
                try {
                    $bootstrap = Invoke-WebRequest -Uri "$origin/" -SkipCertificateCheck -TimeoutSec 3
                    if ($bootstrap.Content -match 'window\.__APP_CONFIG__' -and $bootstrap.Content -match 'src="/main\.js"') {
                        $RendererUrl = "$origin/main.js"
                        break
                    }
                } catch { continue }
            }
            if ($RendererUrl) { break }
        }
    }
    if (-not $RendererUrl) {
        if ($nodeExe -and (Test-Path -LiteralPath (Join-Path $AppDir 'resources/bin/language_server.exe'))) {
            Write-Warning 'No running Antigravity renderer found; falling back to offline extraction from language_server.exe and app.asar.'
            $Offline = $true
            $inputMode = 'offline-fallback'
        } else {
            throw 'No running Antigravity renderer found. Start the app, pass -BundlePath / -RendererUrl, or install Node.js for -Offline extraction.'
        }
    }
}

if (-not $BundlePath -and -not $Offline) {
    $uri = [Uri]$RendererUrl
    if (-not $uri.IsLoopback) { throw 'RendererUrl must be a loopback URL serving the installed app.' }
    $BundlePath = Join-Path $OutputDir 'renderer-main.js'
    Invoke-WebRequest -Uri $uri -SkipCertificateCheck -TimeoutSec 30 -OutFile $BundlePath

    $origin = $uri.GetLeftPart([UriPartial]::Authority)
    if (-not $bootstrap) { $bootstrap = Invoke-WebRequest -Uri "$origin/" -SkipCertificateCheck -TimeoutSec 3 }
    $configMatch = [regex]::Match($bootstrap.Content, 'window\.__APP_CONFIG__\s*=\s*(\{[^\r\n]*?\});')
    if ($configMatch.Success) {
        $csrf = ($configMatch.Groups[1].Value | ConvertFrom-Json -AsHashtable).csrfToken
        $headers = @{ 'x-codeium-csrf-token' = $csrf; 'Connect-Protocol-Version' = '1' }
        $service = "$origin/exa.language_server_pb.LanguageServerService"
        try {
            $flags = Invoke-RestMethod -Uri "$service/GetMendelFlags" -Method Post -Body '{}' -ContentType 'application/json' -Headers $headers -SkipCertificateCheck -TimeoutSec 10
            foreach ($flag in $flags.experimentConfig.experiments | Where-Object { $_.keyString -eq 'project-4k-mode-copy' -and -not $_.disabled }) {
                $layout = $flag.string | ConvertFrom-Json -AsHashtable
                foreach ($mode in @('project4k', 'default')) {
                    foreach ($field in @('title', 'description')) {
                        if ($layout[$mode][$field]) { $runtimeCopy.Add([ordered]@{ text = $layout[$mode][$field]; source = "project-4k-mode-copy.$mode.$field" }) }
                    }
                }
            }
            $runtimeSources.Add('project-4k-mode-copy')
        } catch { Write-Warning 'Could not read the public layout copy; check the rendered layout cards.' }
        try {
            $onboarding = Invoke-RestMethod -Uri "$service/GetOnboardingPersonas" -Method Post -Body '{}' -ContentType 'application/json' -Headers $headers -SkipCertificateCheck -TimeoutSec 10
            # Only server-provided public presets. Never traverse customPersona,
            # customizations, account data, or conversation endpoints.
            foreach ($persona in $onboarding.personas) {
                foreach ($field in @('displayName', 'description')) {
                    if ($persona.$field) { $runtimeCopy.Add([ordered]@{ text = $persona.$field; source = "onboarding.personas.$($persona.id).$field" }) }
                }
                foreach ($suggestion in $persona.suggestions) {
                    if ($suggestion.label) { $runtimeCopy.Add([ordered]@{ text = $suggestion.label; source = "onboarding.personas.$($persona.id).suggestion" }) }
                }
            }
            $runtimeSources.Add('public-onboarding-personas')
        } catch { Write-Warning 'Could not read the public onboarding copy; check the rendered preset cards.' }
        try {
            $models = Invoke-RestMethod -Uri "$service/GetCascadeModelConfigData" -Method Post -Body '{}' -ContentType 'application/json' -Headers $headers -SkipCertificateCheck -TimeoutSec 10
            $model = $models.clientModelConfigs | Where-Object { -not $_.disabled -and $_.modelOrAlias } | Select-Object -First 1
            if (-not $model) { throw 'No available model for the command list.' }
            $planner = @{ requestedModel = $model.modelOrAlias }
            if ($model.modelOrAlias.model) { $planner.planModel = $model.modelOrAlias.model }
            $request = ConvertTo-Json -InputObject @{ cascadeConfig = @{ plannerConfig = $planner } } -Depth 8 -Compress
            $result = Invoke-RestMethod -Uri "$service/GetSlashCommands" -Method Post -Body $request -ContentType 'application/json' -Headers $headers -SkipCertificateCheck -TimeoutSec 10
            foreach ($command in $result.commands) {
                # Persist only the explicit UI description of system commands.
                # Custom skills, workflow content and model-facing prompts stay out.
                if ($command.info.type -ceq 'SLASH_COMMAND_TYPE_SYSTEM' -and $command.description) {
                    $runtimeCopy.Add([ordered]@{ text = $command.description; source = "system-slash-command.$($command.info.name)" })
                }
            }
            $runtimeSources.Add('system-slash-commands')
        } catch { Write-Warning 'Could not read system slash command descriptions; check the slash menu.' }
        $csrf = $null
        $headers = $null
    }
    $bootstrap = $null
}

$candidates = [Collections.Generic.Dictionary[string,object]]::new([StringComparer]::Ordinal)
$scannedAssets = [Collections.Generic.List[string]]::new()
$scannerKind = 'powershell-regex'

if ($nodeExe -and (Test-Path -LiteralPath $extractorScript)) {
    $scannerKind = 'node-structural'
    $extractOut = Join-Path $OutputDir 'raw-extract.json'
    $nodeArgs = @($extractorScript, '--out', $extractOut)
    if ($BundlePath) {
        $nodeArgs += @('--bundle', (Resolve-Path -LiteralPath $BundlePath).Path)
        if (Test-Path -LiteralPath (Join-Path $AppDir 'resources/app.asar')) {
            $nodeArgs += @('--app-dir', $AppDir)
        }
    } else {
        $nodeArgs += @('--app-dir', $AppDir)
    }
    & $nodeExe.Source @nodeArgs
    if ($LASTEXITCODE -ne 0) { throw "Structural UI extractor failed with exit code $LASTEXITCODE." }
    $extracted = Get-Content -LiteralPath $extractOut -Raw | ConvertFrom-Json
    foreach ($asset in $extracted.assets) { $scannedAssets.Add([string]$asset) }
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
} else {
    if (-not $BundlePath) {
        throw 'Offline extraction requires Node.js on PATH. Install Node.js or pass -BundlePath.'
    }
    $scannedAssets.Add([IO.Path]::GetFileName($BundlePath))
    $source = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $BundlePath))
    $literals = [regex]::Matches($source, '"(?:[^"\\\r\n]|\\.)*"')
    foreach ($literal in $literals) {
        try { $value = ConvertFrom-Json -InputObject $literal.Value -NoEnumerate } catch { continue }
        if ($value -isnot [string] -or $value.Length -lt 2 -or $value.Length -gt 1800) { continue }
        $value = ($value -replace '\s+', ' ').Trim()
        if ($value -notmatch '[A-Za-z]' -or $known.Contains($value)) { continue }
        $beforeStart = [Math]::Max(0, $literal.Index - 160)
        $before = $source.Substring($beforeStart, $literal.Index - $beforeStart)
        $afterStart = $literal.Index + $literal.Length
        $after = $source.Substring($afterStart, [Math]::Min(160, $source.Length - $afterStart))
        $property = [regex]::Match($before, '(?:^|[,\{])(?:"(?<quoted>aria-label|data-tooltip-content)"|(?<plain>children|label|title|description|placeholder|tooltip|content|message|detail|text|name))\s*:\s*$')
        $kind = if ($property.Success) {
            if ($property.Groups['quoted'].Success) { $property.Groups['quoted'].Value } else { $property.Groups['plain'].Value }
        } elseif ($value -match '[A-Za-z]{2,}[ ,][A-Za-z]{2,}' -and $value -notmatch '[{}<>]|https?://|^\s*function\b') { 'other-string' } else { continue }
        if ($candidates.ContainsKey($value)) {
            $candidates[$value].occurrences++
            if ($kind -eq 'other-string') { continue }
            if ($candidates[$value].kind -ne 'other-string') { continue }
        }
        $candidates[$value] = [ordered]@{ text = $value; kind = $kind; asset = 'renderer/main.js'; isTemplate = $false; offset = $literal.Index; before = $before; after = $after; occurrences = 1 }
    }
}

foreach ($copy in $runtimeCopy) {
    $value = ($copy.text -replace '\s+', ' ').Trim()
    if ($value -and -not $known.Contains($value) -and -not $candidates.ContainsKey($value)) {
        $candidates[$value] = [ordered]@{ text = $value; kind = 'runtime-copy'; asset = 'runtime'; isTemplate = $false; offset = $null; before = $copy.source; after = ''; occurrences = 1 }
    }
}
[IO.File]::WriteAllText((Join-Path $OutputDir 'runtime-ui.json'), (ConvertTo-Json -InputObject @($runtimeCopy) -Depth 4) + "`n")

$rows = @($candidates.Values | Sort-Object @{ Expression = { $_.kind -eq 'other-string' } }, @{ Expression = { $_.isTemplate } }, @{ Expression = { $_.text } })
$allPath = Join-Path $OutputDir 'candidates.json'
$uiPath = Join-Path $OutputDir 'ui-candidates.json'
$tplPath = Join-Path $OutputDir 'template-candidates.json'
[IO.File]::WriteAllText($allPath, (ConvertTo-Json -InputObject $rows -Depth 6) + "`n")
$uiRows = @($rows | Where-Object { $_.kind -ne 'other-string' -and -not $_.isTemplate })
$tplRows = @($rows | Where-Object { $_.isTemplate })
[IO.File]::WriteAllText($uiPath, (ConvertTo-Json -InputObject $uiRows -Depth 6) + "`n")
[IO.File]::WriteAllText($tplPath, (ConvertTo-Json -InputObject $tplRows -Depth 6) + "`n")
$bundleHash = if ($BundlePath -and (Test-Path -LiteralPath $BundlePath)) { (Get-FileHash -LiteralPath $BundlePath -Algorithm SHA256).Hash } else { $null }
$metadata = [ordered]@{
    installedAppVersion = $version
    inputMode = $inputMode
    scanner = $scannerKind
    locale = $Locale
    bundleSHA256 = $bundleHash
    scannedAssets = @($scannedAssets)
    uiCandidates = $uiRows.Count
    templateCandidates = $tplRows.Count
    allCandidates = $rows.Count
    runtimeSources = @($runtimeSources)
    runtimeStrings = $runtimeCopy.Count
    note = 'Static literals and template candidates plus any available public runtime sources. Candidates require contextual review; existing regex translations are not counted as covered.'
}
[IO.File]::WriteAllText((Join-Path $OutputDir 'metadata.json'), (ConvertTo-Json -InputObject $metadata) + "`n")
[PSCustomObject]@{
    Version = $version
    InputMode = $inputMode
    Scanner = $scannerKind
    UICandidates = $uiRows.Count
    TemplateCandidates = $tplRows.Count
    AllCandidates = $rows.Count
    OutputDir = $OutputDir
}
