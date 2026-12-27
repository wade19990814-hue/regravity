#requires -Version 7.0
[CmdletBinding(DefaultParameterSetName='Changed')]
param(
    [switch]$Plan,
    [Parameter(ParameterSetName='Changed')][string]$Base = 'HEAD',
    [Parameter(ParameterSetName='Full', Mandatory)][switch]$Full,
    [Parameter(ParameterSetName='Browser', Mandatory)][switch]$Browser,
    [Parameter(ParameterSetName='Release', Mandatory)][switch]$Release
)

$ErrorActionPreference = 'Stop'
function Invoke-Check([string]$Tool, [string[]]$Arguments) {
    if ($Plan) { Write-Host "$Tool $Arguments"; return }
    & $Tool @Arguments
    if ($LASTEXITCODE) { throw "$Tool $Arguments failed ($LASTEXITCODE)." }
}

function Invoke-GoTests([string[]]$Arguments, [string[]]$Required) {
    if ($Plan) { Write-Host "go test $Arguments"; return }
    $lines = @(& go test @Arguments 2>&1)
    if ($LASTEXITCODE) {
        $lines | Write-Host
        throw 'Go tests failed.'
    }
    $lines | Where-Object { $_ -match '^ok\s|^\s*--- SKIP:' } | Write-Host
    foreach ($pattern in $Required) {
        if ($lines -match "^\s*--- SKIP: ($pattern)\b" -or !($lines -match "^\s*--- PASS: ($pattern)\b")) {
            throw "Requested checks missing or skipped: $pattern"
        }
    }
}

Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
$previousEnvironment = @{}
try {
    $browserNames = '\w+InBrowser|AccountManagementInSetupWindow|FastModeInComposer'
    $browserTests = "Test($browserNames)"
    if ($Browser) {
        Invoke-GoTests @('-tags','browser','-v','./internal/core','-run',"^$browserTests") $browserTests
        return
    }
    if ($Release) {
        # Staging checks compatibility with the local official client files.
        $fixtures = [ordered]@{
            ANTIGRAVITY_ASAR = 'app.asar.clean-backup'
            ANTIGRAVITY_TEST_SERVER = 'bin/language_server.exe'
        }
        foreach ($name in $fixtures.Keys) {
            if ($Plan) { break }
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
        Invoke-Check node @('--test','--test-name-pattern=^prepareServer produces verified copies','internal/models/test/startup.test.cjs')
        Invoke-GoTests @('-count=1','-v','./internal/core','-run','^TestAccountModelsRoundTrip$|^TestApplySwitchAndRestore$/^official$') @('TestAccountModelsRoundTrip','TestApplySwitchAndRestore/official')
        return
    }

    # Compare the working tree to the chosen revision. Include untracked paths by default.
    if (!$Full) {
        $files = @(git diff --name-only --no-renames $Base --)
        if ($LASTEXITCODE) { throw "Cannot compare against $Base." }
        if ($Base -eq 'HEAD') {
            $files += @(git ls-files --others --exclude-standard)
            if ($LASTEXITCODE) { throw 'Cannot list untracked files.' }
        }
        if (!$files) { Write-Host 'No changes to check.'; return }
        $files = @($files | Sort-Object -Unique)
        $Full = [bool]($files -match '^go\.(mod|sum)$')
    }

    $pluginPaths = $files -match '^(plugins/regravity/(scripts/|server/.*\.mjs$|mcp_config\.json|hooks\.json)|internal/core/(plugin_|rehydrate_hook|safety_guard_hook))'
    $ui = @($files -notmatch '_test\.go$' -match '^(frontend/dist/.*\.(css|js|html)$|assets/(patches/.*\.(jsfrag|json)$|locales/)|plugins/regravity/server/(app\.html|shared-ui\.js)|internal/core/(testdata/|hud|cursor|metrics|pins|locale|patch)|internal/models/(fast-mode|composer-model)\.js)')
    if ($Full -or $files -match '(^VERSION$|^LICENSE$|/LICENSE$|plugin\.json$|^scripts/check-guides\.cjs$|^assets/locales/|\.md$|^docs/images/)') {
        Invoke-Check node @('scripts/check-guides.cjs')
    }
    if ($Full -or $files -match '^(frontend/dist/.*\.(js|html)$|assets/(locales|patches)/|plugins/regravity/server/app\.html)' -or $files -match '^scripts/check-setup-locales\.cjs$') {
        Invoke-Check node @('scripts/check-setup-locales.cjs')
    }
    if ($Full -or $files -match '^(frontend/dist/.*\.(js|css)$|plugins/regravity/server/app\.html|scripts/check-design-tokens\.cjs)') {
        Invoke-Check node @('scripts/check-design-tokens.cjs')
    }
    $goFiles = if ($Full) { '.' } else { $files -match '\.go$' | Where-Object { Test-Path -LiteralPath $_ } }
    if ($goFiles -and $Plan) { Write-Host "gofmt -l $goFiles" }
    if ($goFiles -and !$Plan) {
        $unformatted = @(& gofmt -l @goFiles)
        if ($LASTEXITCODE -or $unformatted) { throw "Check Go formatting: $unformatted" }
    }

    $nodeTests = @($files -match '\.test\.[cm]js$' | Where-Object { Test-Path -LiteralPath $_ })
    $runtime = $files -match '^internal/models/runtime/'
    if ($Full -or $runtime -notmatch '/(auth-feedback|diagnostics|model-icons|login-links|openai-network|fallback|smart-routing|server)\.cjs$') {
        $nodeTests += @(Get-ChildItem internal/models/test -File -Filter '*.test.cjs' -Name | ForEach-Object { "internal/models/test/$_" })
    } else {
        if ($runtime -match '/(fallback|smart-routing)\.') { $nodeTests += 'internal/models/test/fallback-routing.test.cjs','internal/models/test/bridge-routing.test.cjs' }
        if ($runtime -match '/(model-icons|login-links)\.') { $nodeTests += 'internal/models/test/selection-and-links.test.cjs' }
        if ($runtime -match '/server\.') { $nodeTests += 'internal/models/test/startup.test.cjs' }
        foreach ($name in 'auth-feedback','diagnostics','openai-network') {
            if ($files -match "/(provider-)?$name\.(cjs|js)$") { $nodeTests += "internal/models/test/$name.test.cjs" }
        }
    }
    if ($Full) {
        $nodeTests += @(Get-ChildItem plugins/regravity/server -File -Filter '*.test.mjs' -Name | ForEach-Object { "plugins/regravity/server/$_" })
    } else {
        foreach ($module in 'external-sessions','netcheck') {
            if ($files -contains "plugins/regravity/server/$module.mjs") { $nodeTests += "plugins/regravity/server/$module.test.mjs" }
        }
    }
    if ($nodeTests) { Invoke-Check node (@('--test') + @($nodeTests | Sort-Object -Unique)) }

    $contracts = 'Plugin|StandaloneRegravityPluginBundle'
    if ($Full) {
        Invoke-GoTests @('-vet=all','-tags','browser','-v','./...') $browserTests
        return
    }

    $core = @()
    $packages = @()
    foreach ($file in $files) {
        if ($file -match '_test\.go$' -and !(Test-Path -LiteralPath $file)) { continue }
        switch -Regex ($file) {
            '^internal/core/engine_browser_test\.go$' { $ui += $file; break }
            '^internal/core/hud_test\.go$' { $core += 'FloatingHudNode'; break }
            '^internal/core/pins_test\.go$' { $core += 'MessagePinsNode'; break }
            '^internal/core/metrics_test\.go$' { $core += 'SessionMetricsSQLite'; break }
            '^internal/core/companion_plugin' { $core += 'CompanionPlugin|PluginDefers'; break }
            '^internal/core/(rehydrate|hooks_extras|safety_guard_hook)' { $core += 'Rehydrate|DesktopHookExtras'; break }
            '^internal/core/plugin_.*_test\.go$' { break }
            '^internal/core/(hud|metrics|pins)\.go$' { break }
            '^internal/core/(apply|installer|txn\w*|install_test)\.go$' { $core += 'Apply|Restore|Overlapping|Operations|Status|LegacyInstallation|Prune|CursorSelection|UserState|ForceApply'; break }
            '^(internal/.+)/[^/]+\.go$' { $packages += "./$($Matches[1])"; break }
            '^(main|embed_locales.*)\.go$|^frontend/.*\.go$' { $packages += '.' }
        }
    }
    $source = $files -notmatch '_test\.go$'
    if ($pluginPaths) {
        if ($pluginPaths -notmatch '/(netcheck|external-sessions)(\.test)?\.mjs$') {
            $core += $contracts
        } else {
            if ($pluginPaths -match '/netcheck\.mjs$') { $core += 'PluginNetcheckContract' }
            if ($pluginPaths -match '/external-sessions\.mjs$') { $core += 'PluginExternalSessions' }
        }
    }
    if ($core -notcontains $contracts) {
        if ($source -match '^internal/usage/') { $core += 'PluginUsageForkDedupParity' }
        if ($source -match '^internal/netcheck/') { $core += 'PluginNetcheckContract' }
        if ($source -match '^internal/(sessions|agdata)/') { $core += 'Plugin(ReadOnly|Notes|Bookmarks|MCP|Migrates)' }
    }
    if ($core -notcontains $contracts -and $files -match '^plugins/regravity/(plugin\.json|assets/|skills/|server/shared-ui\.js)|^frontend/dist/shared-ui\.js|^build/appicon\.svg') {
        $core += 'StandaloneRegravityPluginBundle'
    }
    if ($files -match '^assets/locales/') { $core += 'LanguagePackParity|PackedLocales' }
    if ($files -match '^scripts/audit-ui') { $core += 'AuditUI' }
    if ($packages) { Invoke-GoTests @($packages | Sort-Object -Unique) }

    # Select the affected renderer. Only shared entry points need every view.
    $views = @()
    foreach ($path in $ui) {
        switch -Regex ($path) {
            '/(dialog|menu)\.jsfrag$'              { $core += 'NativeDialog|Patch'; break }
            'plugin-app|^plugins/.*/app\.html'     { $views += 'PluginAppInBrowser'; break }
            'shared-ui'                            { $views += 'PluginAppInBrowser|SessionsPanelInBrowser'; break }
            '(sessions|usage)\.(js|css)$'          { $views += 'SessionsPanelInBrowser'; break }
            'netcheck\.(js|css)$'                  { $views += 'NetcheckPanelInBrowser'; break }
            'accounts\.js|account-management|provider-diagnostics' { $views += 'AccountManagementInSetupWindow'; break }
            'setup-layout'                         { $views += 'SetupLayoutInBrowser'; break }
            'setup-language'                       { $views += 'SetupLanguageInBrowser'; break }
            'setup-unavailable'                    { $views += 'SetupUnavailableInBrowser'; break }
            'status-selection'                     { $views += 'StatusSelectionInBrowser'; break }
            'shutdown'                             { $views += 'ApplyShutdownInBrowser'; break }
            'auto-update'                          { $views += 'AutoUpdateInBrowser'; break }
            'floating-hud-node'                    { $core += 'FloatingHudNode'; break }
            'floating-hud-browser|hud-labels'      { $views += 'FloatingHudInBrowser'; break }
            'floating-hud|/hud'                    { $core += 'FloatingHudNode'; $views += 'FloatingHudInBrowser'; break }
            '/pins\.go$'                           { $core += 'MessagePinsNode'; $views += 'MessagePinsInBrowser'; break }
            '/pins-main|/pins-node'                { $core += 'MessagePinsNode'; break }
            '/pins'                                { $views += 'MessagePinsInBrowser'; break }
            '/metrics\.go$'                        { $core += 'SessionMetricsSQLite'; $views += 'SessionMetricsInBrowser'; break }
            '/metrics-main|/metrics-node'          { $core += 'SessionMetricsSQLite'; break }
            '/metrics'                             { $views += 'SessionMetricsInBrowser'; break }
            'effort-slider'                        { $views += 'EffortSliderInBrowser'; break }
            'cursor'                               { $views += 'OrbitCursorInBrowser|StaticCursorInBrowser'; break }
            'fast-mode|composer-model'             { $views += 'FastModeInComposer'; break }
            '/engine[.-]|^assets/locales/'         { $views += 'TranslationInBrowser'; break }
            '^frontend/dist/'                      { $views += 'Setup\w+InBrowser|AccountManagementInSetupWindow|ApplyShutdownInBrowser|StatusSelectionInBrowser|AutoUpdateInBrowser|SessionsPanelInBrowser|NetcheckPanelInBrowser'; break }
            default                                { $views += $browserNames }
        }
    }
    if ($packages -contains './internal/core') { $core = @() }
    $core = @($core | Sort-Object -Unique)
    if ($views) {
        if ($views -contains $browserNames) { $views = @($browserNames) }
        $viewPattern = 'Test(' + (($views | Sort-Object -Unique) -join '|') + ')'
        $pattern = (@($viewPattern) + @($core | ForEach-Object { "Test($_)" })) -join '|'
        Invoke-GoTests @('-tags','browser','-v','./internal/core','-run',"^($pattern)") $viewPattern
    } elseif ($core) {
        Invoke-GoTests @('./internal/core','-run',('^Test(' + ($core -join '|') + ')'))
    }
} finally {
    foreach ($name in $previousEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')
    }
    Pop-Location
}
