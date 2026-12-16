# Regravity Post-Compact Context Rehydration Hook (PreInvocation, PowerShell fallback).
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
$utf8NoBom = [Text.UTF8Encoding]::new($false)
[Console]::InputEncoding = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom

$sw = [Diagnostics.Stopwatch]::StartNew()
$softDeadlineMs = 5500
$maxBytes = 16384
if ($env:REGRAVITY_REHYDRATE_MAX_BYTES) {
    $parsedMax = 0
    if ([int]::TryParse($env:REGRAVITY_REHYDRATE_MAX_BYTES, [ref]$parsedMax)) {
        $maxBytes = [Math]::Max(4096, [Math]::Min(32768, $parsedMax))
    }
}

function Emit-Empty {
    [Console]::Out.WriteLine('{}')
    exit 0
}

function Limit-Text([string]$Text, [int]$Limit) {
    if (-not $Text) { return '' }
    if ($Text.Length -le $Limit) { return $Text }
    return $Text.Substring(0, [Math]::Max(0, $Limit - 1)).TrimEnd() + '…'
}

$maxPromptItems = 8
$maxPromptChars = 2400
$promptItemLimit = 240
$trivialAcks = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
foreach ($ack in @(
    'ok', 'okay', 'yes', 'yep', 'yeah', 'yup', 'sure', 'fine', 'go', 'go ahead',
    'continue', 'proceed', 'done', 'thanks', 'thank you', 'thx', 'lgtm',
    'sounds good', 'looks good', 'good', 'great', 'nice', 'next', 'retry', 'try again',
    '好', '好的', '好吧', '行', '可以', '嗯', '嗯嗯', '继续', '继续吧', '按这个来',
    '可以的', '没问题', '确认', '是的', '对', '对的', '谢谢', '感谢', '收到', '明白',
    '知道了', '下一步', '开始吧', '动手吧', '做吧'
)) { [void]$trivialAcks.Add($ack) }

function Test-TrivialAck([string]$Text) {
    if (-not $Text) { return $false }
    $norm = ([regex]::Replace($Text.Trim().ToLowerInvariant(), '[.,!?;:。！？…~]+$', '')).Trim()
    return ($norm.Length -gt 0 -and $trivialAcks.Contains($norm))
}

function Select-UserPromptLines([string[]]$Prompts) {
    $n = $Prompts.Count
    $out = [Collections.Generic.List[string]]::new()
    if ($n -eq 0) { return ,$out }

    $trimmed = New-Object string[] $n
    $totalChars = 0
    for ($k = 0; $k -lt $n; $k++) {
        $trimmed[$k] = Limit-Text $Prompts[$k] $promptItemLimit
        $totalChars += $trimmed[$k].Length
    }

    $keptList = [Collections.Generic.List[int]]::new()
    if ($n -le $maxPromptItems -and $totalChars -le $maxPromptChars) {
        for ($k = 0; $k -lt $n; $k++) { $keptList.Add($k) }
    } else {
        $kept = [Collections.Generic.HashSet[int]]::new()
        [void]$kept.Add(0)
        [void]$kept.Add($n - 1)
        $usedChars = $trimmed[0].Length
        if ($n -gt 1) { $usedChars += $trimmed[$n - 1].Length }
        for ($k = $n - 2; $k -ge 1 -and $kept.Count -lt $maxPromptItems; $k--) {
            if (Test-TrivialAck $Prompts[$k]) { continue }
            if (($usedChars + $trimmed[$k].Length) -gt $maxPromptChars) { continue }
            if ($kept.Add($k)) { $usedChars += $trimmed[$k].Length }
        }
        for ($k = $n - 2; $k -ge 1 -and $kept.Count -lt $maxPromptItems; $k--) {
            if ($kept.Contains($k)) { continue }
            if (($usedChars + $trimmed[$k].Length) -gt $maxPromptChars) { continue }
            if ($kept.Add($k)) { $usedChars += $trimmed[$k].Length }
        }
        foreach ($idx in $kept) { $keptList.Add($idx) }
        $keptList.Sort()
    }

    if ($n -gt 1) {
        $out.Add('> Chronological order — later explicit instructions supersede earlier ones.')
    }
    $prev = -1
    foreach ($idx in $keptList) {
        if ($prev -ge 0 -and $idx -gt ($prev + 1)) {
            if ($idx -eq ($prev + 2)) {
                $out.Add("- (… #$($prev + 2) omitted …)")
            } else {
                $out.Add("- (… #$($prev + 2)–#$idx omitted …)")
            }
        }
        $tag = if ($idx -eq 0 -and $n -gt 1) { '#1, Initial' } else { "#$($idx + 1)" }
        $out.Add("- ($tag) " + $trimmed[$idx])
        $prev = $idx
    }
    return ,$out
}

function Test-EphemeralPath([string]$PathText) {
    if (-not $PathText) { return $false }
    return [regex]::IsMatch($PathText, '[\\/]\.gemini[\\/][^\\/]+[\\/]brain[\\/][^\\/]+[\\/](?:scratch|\.system_generated)(?:[\\/]|$)', 'IgnoreCase')
}

function Test-PinnedDoc([string]$PathText) {
    if (-not $PathText) { return $false }
    $norm = $PathText -replace '\\', '/'
    $slashIdx = $norm.LastIndexOf('/')
    $base = if ($slashIdx -ge 0) { $norm.Substring($slashIdx + 1).ToLowerInvariant() } else { $norm.ToLowerInvariant() }
    if (@('agents.md', 'claude.md', 'gemini.md', 'skill.md', 'readme.md', 'protocol.md', 'active.md', 'memory.md') -contains $base) {
        return $true
    }
    if ([regex]::IsMatch($base, '(?:plan|design|spec)\.md$', 'IgnoreCase')) { return $true }
    if ([regex]::IsMatch($norm, '(?:^|/)memory/[^/]+\.md$', 'IgnoreCase')) { return $true }
    if ([regex]::IsMatch($norm, '/\.gemini/[^/]+/brain/[^/]+/[^/]+\.md$', 'IgnoreCase')) { return $true }
    return $false
}

function Get-PathKey([string]$PathText) {
    if (-not $PathText) { return '' }
    return ($PathText -replace '\\', '/').ToLowerInvariant()
}

function Redact-Secrets([string]$Text) {
    if (-not $Text) { return '' }
    $out = [regex]::Replace($Text, '-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----', '[REDACTED_KEY]')
    $out = [regex]::Replace($out, '\bBearer\s+[A-Za-z0-9._~+/=-]{12,}', 'Bearer [REDACTED]', 'IgnoreCase')
    $out = [regex]::Replace($out, '\b(?:ya29\.[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16})\b', '[REDACTED]')
    $out = [regex]::Replace($out, '\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|bot[_-]?token|password|passwd|secret)["'']?\s*[:=]\s*)(?:"(?:\\[\s\S]|[^"\\])*"|''(?:\\[\s\S]|[^''\\])*''|[^\s"'',;}{]+)', '$1[REDACTED]', 'IgnoreCase')
    $out = [regex]::Replace($out, '([?&](?:api[_-]?key|access[_-]?token|token|client[_-]?secret|key|secret)=)[^&\s"''#]+', '$1[REDACTED]', 'IgnoreCase')
    return $out
}

function Clean-UserPrompt([string]$Raw) {
    if (-not $Raw) { return '' }
    $m = [regex]::Match($Raw, '<USER_REQUEST>\s*([\s\S]*?)\s*</USER_REQUEST>', 'IgnoreCase')
    $body = if ($m.Success) { $m.Groups[1].Value } else { $Raw }
    $body = $body -replace '(?is)<ADDITIONAL_METADATA>.*?</ADDITIONAL_METADATA>' -replace '(?is)<USER_SETTINGS_CHANGE>.*?</USER_SETTINGS_CHANGE>'
    $body = ((Redact-Secrets $body) -replace '\s+', ' ').Trim()
    if ($body -match '^/compact$') { return '' }
    return $body
}

function Unwrap-ArgValue($Val) {
    if ($null -eq $Val) { return $null }
    if ($Val -is [string] -and $Val.Length -ge 2) {
        $f = $Val[0]; $l = $Val[$Val.Length - 1]
        if (($f -eq '"' -and $l -eq '"') -or ($f -eq '[' -and $l -eq ']') -or ($f -eq '{' -and $l -eq '}')) {
            try { return ($Val | ConvertFrom-Json) } catch {}
        }
    }
    return $Val
}

function Save-StateFile([string]$StatePath, [hashtable]$Data) {
    if (Test-Path -LiteralPath $StatePath) {
        $existing = Get-Item -LiteralPath $StatePath
        if ($existing.PSIsContainer -or ($existing.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return }
    }
    $body = (ConvertTo-Json $Data -Compress) + "`n"
    $tmp = "$StatePath.tmp.$PID"
    try {
        [IO.File]::WriteAllText($tmp, $body, $utf8NoBom)
        if (Test-Path -LiteralPath $StatePath) { [IO.File]::Delete($StatePath) }
        [IO.File]::Move($tmp, $StatePath)
    } catch {
        try { if (Test-Path -LiteralPath $tmp) { [IO.File]::Delete($tmp) } } catch {}
        try { [IO.File]::WriteAllText($StatePath, $body, $utf8NoBom) } catch {}
    }
}

function Read-TailUtf8([string]$FilePath, [long]$Offset, [long]$TotalSize) {
    $start = [Math]::Max(0L, $Offset - 128L)
    $len = [int]($TotalSize - $start)
    if ($len -le 0) { return '' }
    $fs = [IO.FileStream]::new($FilePath, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
    try {
        [void]$fs.Seek($start, [IO.SeekOrigin]::Begin)
        $buf = New-Object byte[] $len
        $read = $fs.Read($buf, 0, $len)
        return $utf8NoBom.GetString($buf, 0, $read)
    } finally {
        $fs.Dispose()
    }
}

function Get-StepFailure($Obj) {
    if (-not $Obj -or $Obj.type -ne 'GENERIC') { return '' }
    if ($Obj.status -eq 'ERROR') {
        $msg = if ($Obj.error -and ([string]$Obj.error).Trim()) { ([string]$Obj.error).Trim() } else { [string]$Obj.content }
        $msg = $msg -replace '(?m)^Created At:.*$', '' -replace '(?m)^Completed At:.*$', '' -replace '(?i)^Encountered error in step execution:\s*', ''
        $msg = ($msg -replace '\s+', ' ').Trim()
        if (-not $msg) { return '' }
        return (Limit-Text (Redact-Secrets $msg) 180)
    }
    if ($Obj.status -eq 'DONE' -and $Obj.content) {
        $content = [string]$Obj.content
        $m = [regex]::Match($content, 'Command exited with code (?!0\b)(-?\d+)\.')
        if (-not $m.Success) { return '' }
        $code = $m.Groups[1].Value
        $idx = $content.IndexOf('Command output:')
        $detail = ''
        if ($idx -ge 0) {
            $linesOut = @($content.Substring($idx + 15) -split '\r?\n' | ForEach-Object { $_.Trim() } | Where-Object { $_.Length -gt 0 } | Select-Object -First 2)
            $detail = (($linesOut -join ' ') -replace '\s+', ' ').Trim()
        }
        $summary = if ($detail) { "Command exited with code ${code}: $detail" } else { "Command exited with code $code" }
        return (Limit-Text (Redact-Secrets $summary) 180)
    }
    return ''
}

function Invoke-GitHidden([string]$WsDir, [string[]]$GitArgs) {
    $psi = [Diagnostics.ProcessStartInfo]::new('git')
    $quotedDir = '"' + ($WsDir -replace '"', '\"') + '"'
    $psi.Arguments = (@('-C', $quotedDir) + $GitArgs) -join ' '
    $psi.CreateNoWindow = $true
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = $utf8NoBom
    $proc = [Diagnostics.Process]::Start($psi)
    if (-not $proc) { return $null }
    try {
        $outTask = $proc.StandardOutput.ReadToEndAsync()
        if (-not $proc.WaitForExit(800)) {
            try { $proc.Kill() } catch {}
            return $null
        }
        if ($proc.ExitCode -ne 0) { return $null }
        return $outTask.GetAwaiter().GetResult()
    } finally {
        $proc.Dispose()
    }
}

function Get-WorkspaceGitSnapshot($Payload) {
    $cands = [Collections.Generic.List[string]]::new()
    if ($Payload.cwd -and ([string]$Payload.cwd).Trim()) { $cands.Add(([string]$Payload.cwd).Trim()) }
    if ($Payload.workspacePaths) {
        foreach ($p in $Payload.workspacePaths) {
            if ($p -and ([string]$p).Trim()) { $cands.Add(([string]$p).Trim()) }
        }
    }
    $wsDir = $null
    foreach ($c in $cands) {
        if (Test-Path -LiteralPath $c -PathType Container) {
            $di = Get-Item -LiteralPath $c
            if (-not ($di.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                $wsDir = $di.FullName
                break
            }
        }
    }
    if (-not $wsDir) { return @() }
    $porcelain = Invoke-GitHidden $wsDir @('status', '--porcelain=v1', '--branch')
    if (-not $porcelain) { return @() }
    $rawLines = @($porcelain -split '\r?\n' | Where-Object { $_.Trim().Length -gt 0 })
    if ($rawLines.Count -eq 0) { return @() }
    $out = [Collections.Generic.List[string]]::new()
    $hasBranchHeader = $rawLines[0].StartsWith('## ')
    if ($hasBranchHeader) {
        $out.Add('- Branch: ' + (Limit-Text (Redact-Secrets ($rawLines[0].Substring(3).Trim())) 120))
    }
    $head = Invoke-GitHidden $wsDir @('log', '-1', '--oneline')
    if ($head -and $head.Trim()) {
        $out.Add('- HEAD: ' + (Limit-Text (Redact-Secrets $head.Trim()) 140))
    }
    $dirty = if ($hasBranchHeader) { @($rawLines | Select-Object -Skip 1) } else { $rawLines }
    if ($dirty.Count -eq 0) {
        $out.Add('- Working tree: clean')
    } else {
        $out.Add("- Dirty files ($($dirty.Count)):")
        foreach ($d in ($dirty | Select-Object -First 10)) {
            $out.Add('  - ' + (Limit-Text (Redact-Secrets $d) 140))
        }
        if ($dirty.Count -gt 10) {
            $out.Add("  - … (+$($dirty.Count - 10) more)")
        }
    }
    return $out.ToArray()
}

function Get-BookmarkCandidates {
    $cands = [Collections.Generic.List[string]]::new()
    if ($env:REGRAVITY_BOOKMARKS_PATH) { $cands.Add($env:REGRAVITY_BOOKMARKS_PATH) }
    if ($env:LOCALAPPDATA) { $cands.Add((Join-Path (Join-Path $env:LOCALAPPDATA 'Regravity') 'session-bookmarks.json')) }
    elseif ($HOME) {
        $cands.Add((Join-Path $HOME 'Library/Caches/Regravity/session-bookmarks.json'))
        $xdg = if ($env:XDG_CACHE_HOME) { $env:XDG_CACHE_HOME } else { Join-Path $HOME '.cache' }
        $cands.Add((Join-Path $xdg 'Regravity/session-bookmarks.json'))
    }
    if ($env:PLUGIN_DATA) { $cands.Add((Join-Path $env:PLUGIN_DATA 'bookmarks.json')) }
    return ,$cands
}

function Get-BookmarkFilesSig($Candidates) {
    $parts = [Collections.Generic.List[string]]::new()
    foreach ($bmPath in $Candidates) {
        if ($bmPath -and (Test-Path -LiteralPath $bmPath -PathType Leaf)) {
            $bmItem = Get-Item -LiteralPath $bmPath
            if ($bmItem -and -not ($bmItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                $ticks = [int64]$bmItem.LastWriteTimeUtc.Ticks
                $parts.Add("$bmPath|$ticks|$($bmItem.Length)")
                continue
            }
        }
        $parts.Add("$bmPath|-")
    }
    return ($parts -join ';')
}

function Get-PinnedMemoryLines([string]$ConvId, $Candidates) {
    $lines = [Collections.Generic.List[string]]::new()
    if (-not $ConvId) { return $lines }
    $targetCid = $ConvId.ToLowerInvariant()
    $seenBm = [Collections.Generic.HashSet[string]]::new()
    $matchedBm = [Collections.Generic.List[object]]::new()
    foreach ($bmPath in $Candidates) {
        if (-not $bmPath -or -not (Test-Path -LiteralPath $bmPath -PathType Leaf)) { continue }
        $bmItem = Get-Item -LiteralPath $bmPath
        if (-not $bmItem -or ($bmItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) { continue }
        try {
            $bmDoc = [IO.File]::ReadAllText($bmPath, $utf8NoBom) | ConvertFrom-Json
            if ($bmDoc -and $bmDoc.bookmarks) {
                foreach ($item in @($bmDoc.bookmarks)) {
                    if (-not $item) { continue }
                    if (([string]$item.sessionId).Trim().ToLowerInvariant() -ne $targetCid) { continue }
                    if (($item.pinnedToMemory -ne $true) -and ([string]$item.role -ne 'note')) { continue }
                    $dk = if ($item.id) { [string]$item.id } else { "$($item.stepIndex)|$($item.anchorHash)|$($item.excerpt)|$($item.note)" }
                    if ($seenBm.Add($dk)) { $matchedBm.Add($item) }
                }
            }
        } catch {}
    }
    $sortedBm = @($matchedBm | Sort-Object { if ($_.createdAtMs) { [int64]$_.createdAtMs } else { [int64]0 } })
    $pinBudget = 3600
    foreach ($item in $sortedBm) {
        $n = Limit-Text ((Redact-Secrets ([string]$item.note)) -replace '\s+', ' ').Trim() 180
        $ex = Limit-Text ((Redact-Secrets ([string]$item.excerpt)) -replace '\s+', ' ').Trim() 420
        $line = if ($n -and $ex) { "- **${n}**: $ex" } elseif ($n) { "- $n" } elseif ($ex) { "- $ex" } else { '' }
        if (-not $line) { continue }
        $cost = $utf8NoBom.GetByteCount($line) + 1
        if ($lines.Count -gt 0 -and $cost -gt $pinBudget) { break }
        $pinBudget -= $cost
        $lines.Add($line)
    }
    return ,$lines
}

function Get-PinnedLinesHash($Lines) {
    if (-not $Lines -or $Lines.Count -eq 0) { return '' }
    $arr = @($Lines | ForEach-Object { $_ })
    if ($arr.Count -eq 0) { return '' }
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        $bytes = $utf8NoBom.GetBytes(($arr -join "`n"))
        return ([BitConverter]::ToString($sha.ComputeHash($bytes)) -replace '-', '').ToLowerInvariant().Substring(0, 12)
    } finally {
        $sha.Dispose()
    }
}

function Finish-NoCompact([string]$StatePath, [string]$ConvId, $Prev, [hashtable]$BaseState, [bool]$ForceWrite, [string]$NowIso) {
    $cands = Get-BookmarkCandidates
    $fileSig = Get-BookmarkFilesSig $cands
    $prevHash = if ($Prev -and $Prev.PSObject.Properties['lastPinsHash'] -and $Prev.lastPinsHash) { [string]$Prev.lastPinsHash } else { '' }
    $prevSig = if ($Prev -and $Prev.PSObject.Properties['lastPinsFileSig'] -and $Prev.lastPinsFileSig) { [string]$Prev.lastPinsFileSig } else { $null }
    $changed = $false
    $cleared = $false
    $hash = $prevHash
    $lines = [Collections.Generic.List[string]]::new()
    if ($prevSig -ne $fileSig) {
        $lines = Get-PinnedMemoryLines $ConvId $cands
        $hash = Get-PinnedLinesHash $lines
        $changed = ($hash -ne $prevHash)
        $cleared = ($hash -eq '' -and $prevHash -ne '')
    }
    $needWrite = $ForceWrite -or $changed -or (-not $Prev) -or ($prevSig -ne $fileSig) -or ($prevHash -ne $hash)
    if ($needWrite) {
        $nextState = @{}
        foreach ($k in $BaseState.Keys) { $nextState[$k] = $BaseState[$k] }
        $nextState['lastPinsHash'] = $hash
        $nextState['lastPinsFileSig'] = $fileSig
        $nextState['updatedAt'] = $NowIso
        Save-StateFile $StatePath $nextState
    }
    if ($changed -and ($cleared -or $lines.Count -gt 0)) {
        $md = if ($cleared) {
            "[Regravity Pinned Constraints Updated]`nAll previously pinned constraints for this conversation have been removed by the user."
        } else {
            (@(
                '[Regravity Pinned Constraints Updated]',
                'Active pinned constraints and bookmarks for this conversation were updated. Keep them in mind for this and subsequent turns:',
                ''
            ) + @($lines | ForEach-Object { $_ })) -join "`n"
        }
        $res = @{ injectSteps = @(@{ systemMessage = @{ systemMessage = $md } }) }
        [Console]::Out.WriteLine((ConvertTo-Json $res -Depth 6 -Compress))
        exit 0
    }
    Emit-Empty
}

try {
    if ($env:PLUGIN_DATA) {
        $settingsPath = Join-Path $env:PLUGIN_DATA 'settings.json'
        if (Test-Path -LiteralPath $settingsPath -PathType Leaf) {
            $cfgItem = Get-Item -LiteralPath $settingsPath
            if ($cfgItem -and -not ($cfgItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                try {
                    $cfg = [IO.File]::ReadAllText($settingsPath, $utf8NoBom) | ConvertFrom-Json
                    if ($cfg -and $null -ne $cfg.PSObject.Properties['memoryAidEnabled'] -and $cfg.memoryAidEnabled -eq $false) {
                        Emit-Empty
                    }
                } catch {}
            }
        }
    }
    $rawIn = [Console]::In.ReadToEnd()
    if (-not $rawIn -or -not $rawIn.Trim()) { Emit-Empty }
    $payload = $rawIn.TrimStart([char]0xFEFF) | ConvertFrom-Json
    $trItem = $null
    if ($payload.transcriptPath -and (Test-Path -LiteralPath $payload.transcriptPath -PathType Leaf)) {
        $item = Get-Item -LiteralPath $payload.transcriptPath
        $parent = Get-Item -LiteralPath $item.DirectoryName
        if ($item.Name -eq 'transcript.jsonl' -and -not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -and -not ($parent.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            $trItem = $item
        }
    }
    if (-not $trItem) {
        $cid = [string]($payload.conversationId)
        if (-not $cid) { $cid = [string]($payload.cascadeId) }
        if ($cid -and $cid -match '^[A-Za-z0-9_-]{8,128}$') {
            foreach ($prod in @('antigravity', 'antigravity-cli', 'antigravity-ide')) {
                $cand = Join-Path $HOME ".gemini\$prod\brain\$cid\.system_generated\logs\transcript.jsonl"
                if (Test-Path -LiteralPath $cand -PathType Leaf) {
                    $item = Get-Item -LiteralPath $cand
                    $parent = Get-Item -LiteralPath $item.DirectoryName
                    if (-not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -and -not ($parent.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                        $trItem = $item
                        break
                    }
                }
            }
        }
    }
    if (-not $trItem -or $trItem.Length -le 0) { Emit-Empty }
    $trPath = $trItem.FullName
    $currentSize = [long]$trItem.Length

    $statePath = Join-Path $trItem.DirectoryName 'regravity_rehydrate_state.json'
    $prev = $null
    if (Test-Path -LiteralPath $statePath -PathType Leaf) {
        $stItem = Get-Item -LiteralPath $statePath
        if (-not ($stItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            try { $prev = [IO.File]::ReadAllText($statePath, $utf8NoBom) | ConvertFrom-Json } catch {}
        }
    }

    $convId = ''
    foreach ($cidKey in @('conversationId', 'cascadeId')) {
        if ($payload -and $payload.PSObject.Properties[$cidKey]) {
            $candId = ([string]$payload.$cidKey).Trim()
            if ($candId -match '^[A-Za-z0-9_-]{8,128}$') { $convId = $candId; break }
        }
    }
    if (-not $convId -and $trPath -match '[\\/]brain[\\/]([A-Za-z0-9_-]{8,128})[\\/]\.system_generated[\\/]logs[\\/]transcript\.jsonl$') {
        $convId = $Matches[1]
    }

    $nowIso = [DateTime]::UtcNow.ToString('o')
    if ($prev -and $null -ne $prev.lastSize) {
        $prevSize = 0L
        if ([long]::TryParse([string]$prev.lastSize, [ref]$prevSize) -and $prevSize -gt 0 -and $currentSize -ge $prevSize) {
            $prevBase = @{ lastSize = $currentSize }
            if ($prev.lastFingerprint) { $prevBase['lastFingerprint'] = [string]$prev.lastFingerprint }
            if ($prev.skippedColdStart) { $prevBase['skippedColdStart'] = $true }
            if ($currentSize -eq $prevSize) {
                Finish-NoCompact $statePath $convId $prev $prevBase $false $nowIso
            }
            try {
                $tail = Read-TailUtf8 $trPath $prevSize $currentSize
                if (-not $tail.Contains('"CHECKPOINT"') -and -not $tail.Contains('"CONTEXT_COMPACTION"')) {
                    Finish-NoCompact $statePath $convId $prev $prevBase $true $nowIso
                }
            } catch {}
        }
    }

    $lines = @([IO.File]::ReadAllLines($trPath, $utf8NoBom) | Where-Object { $_.Trim().Length -gt 0 })
    if ($lines.Count -eq 0) { Emit-Empty }

    $lastIdx = -1
    $lastObj = $null
    for ($i = $lines.Count - 1; $i -ge 0; $i--) {
        $ln = $lines[$i]
        if (-not $ln.Contains('"CHECKPOINT"') -and -not $ln.Contains('"CONTEXT_COMPACTION"')) { continue }
        try {
            $obj = $ln | ConvertFrom-Json
            if ($obj.type -eq 'CHECKPOINT' -or $obj.type -eq 'CONTEXT_COMPACTION') {
                $lastIdx = $i
                $lastObj = $obj
                break
            }
        } catch {}
    }
    if (-not $lastObj -or $lastIdx -lt 0) {
        Finish-NoCompact $statePath $convId $prev @{ lastSize = $currentSize } $true $nowIso
    }

    $stepId = if ($null -ne $lastObj.step_index) { $lastObj.step_index } else { $lastIdx }
    $createdAt = [string]$lastObj.created_at
    $sha = [Security.Cryptography.SHA256]::Create()
    $fpBytes = $utf8NoBom.GetBytes("$stepId|$createdAt|$lastIdx")
    $fp = ([BitConverter]::ToString($sha.ComputeHash($fpBytes)) -replace '-', '').ToLowerInvariant().Substring(0, 12)

    if ($prev -and $prev.lastFingerprint -eq $fp) {
        Finish-NoCompact $statePath $convId $prev @{ lastFingerprint = $fp; lastSize = $currentSize } $true $nowIso
    }
    if ((-not $prev) -and ($lines.Count - 1 - $lastIdx) -gt 12) {
        Finish-NoCompact $statePath $convId $prev @{ lastFingerprint = $fp; lastSize = $currentSize; skippedColdStart = $true } $true $nowIso
    }

    $hasMedia = $false
    $foundSteps = $false
    $activeSteps = [Collections.Generic.List[string]]::new()
    $promptsRev = [Collections.Generic.List[string]]::new()
    $errorsRev = [Collections.Generic.List[string]]::new()
    $seenErrors = [Collections.Generic.HashSet[string]]::new()
    $editedRev = [Collections.Generic.List[string]]::new()
    $seenEdited = [Collections.Generic.HashSet[string]]::new()
    $pinnedRev = [Collections.Generic.List[string]]::new()
    $seenPinned = [Collections.Generic.HashSet[string]]::new()
    $readRev = [Collections.Generic.List[string]]::new()
    $seenRead = [Collections.Generic.HashSet[string]]::new()
    $actionsRev = [Collections.Generic.List[string]]::new()
    $seenActions = [Collections.Generic.HashSet[string]]::new()

    $writeTools = @('write_file', 'edit_file', 'replace_file_content', 'multi_replace_file_content', 'write_to_file')
    $readTools = @('read_file', 'view_file', 'view_file_outline', 'view_code_item')
    $pathKeys = @('Path', 'TargetFile', 'AbsolutePath', 'path', 'file_path', 'filepath')
    $activeStatuses = @('in_progress', 'pending', 'failed')

    $stoppedAt = -1
    for ($i = $lastIdx; $i -ge 0; $i--) {
        if ((($lastIdx - $i) % 32 -eq 0) -and ($sw.ElapsedMilliseconds -gt $softDeadlineMs)) {
            $stoppedAt = $i
            break
        }
        $ln = $lines[$i]
        if (-not $ln.Contains('"USER_INPUT"') -and -not $ln.Contains('"tool_calls"') -and -not $ln.Contains('"ERROR"') -and -not $ln.Contains('Command exited with code ')) {
            continue
        }
        try { $obj = $ln | ConvertFrom-Json } catch { continue }
        if (-not $obj) { continue }

        if ($obj.type -eq 'USER_INPUT') {
            $cStr = [string]$obj.content
            if (($obj.media -and @($obj.media).Count -gt 0) -or $cStr.Contains('[Attachment:')) {
                $hasMedia = $true
            }
            if ($cStr) {
                $cleaned = Clean-UserPrompt $cStr
                if ($cleaned) { $promptsRev.Add($cleaned) }
            }
            continue
        }

        if ($errorsRev.Count -lt 4 -and $obj.type -eq 'GENERIC') {
            $errLine = Get-StepFailure $obj
            if ($errLine -and $seenErrors.Add($errLine)) {
                $errorsRev.Add($errLine)
            }
        }

        if ($obj.tool_calls) {
            $calls = @($obj.tool_calls)
            for ($c = $calls.Count - 1; $c -ge 0; $c--) {
                $call = $calls[$c]
                if (-not $call) { continue }
                $name = [string]$call.name
                $rawArgs = $call.args

                if ($name -eq 'update_steps' -and -not $foundSteps) {
                    $foundSteps = $true
                    $stepsVal = if ($rawArgs) { Unwrap-ArgValue $rawArgs.steps } else { $null }
                    if ($stepsVal) {
                        $stepsArr = @($stepsVal)
                        $hasActive = $false
                        foreach ($s in $stepsArr) {
                            if ($s -and ($activeStatuses -contains [string]$s.status)) { $hasActive = $true; break }
                        }
                        if ($hasActive) {
                            foreach ($s in $stepsArr) {
                                if (-not $s) { continue }
                                $stVal = ([string]$s.status).Trim()
                                if (-not $stVal) { $stVal = 'pending' }
                                $titleVal = (([string]$s.title) -replace '\s+', ' ').Trim()
                                if ($titleVal) {
                                    $activeSteps.Add("- [$stVal] " + (Limit-Text (Redact-Secrets $titleVal) 140))
                                }
                            }
                        }
                    }
                }

                $target = ''
                if ($rawArgs) {
                    foreach ($k in $pathKeys) {
                        $v = Unwrap-ArgValue $rawArgs.$k
                        if ($v -is [string] -and $v.Trim()) {
                            $target = $v.Trim()
                            break
                        }
                    }
                }
                if ($target -and -not (Test-EphemeralPath $target)) {
                    $pk = Get-PathKey $target
                    if ($writeTools -contains $name) {
                        if ($editedRev.Count -lt 15 -and $seenEdited.Add($pk)) {
                            $editedRev.Add($target)
                        }
                        if ((Test-PinnedDoc $target) -and $pinnedRev.Count -lt 12 -and $seenPinned.Add($pk)) {
                            $pinnedRev.Add($target)
                        }
                    } elseif ($readTools -contains $name) {
                        if (Test-PinnedDoc $target) {
                            if ($pinnedRev.Count -lt 12 -and $seenPinned.Add($pk)) {
                                $pinnedRev.Add($target)
                            }
                        } elseif ($readRev.Count -lt 16 -and $seenRead.Add($pk)) {
                            $readRev.Add($target)
                        }
                    }
                }

                if ($actionsRev.Count -lt 8) {
                    $act = ''
                    if ($name -eq 'run_command' -and $rawArgs) {
                        $sumVal = Unwrap-ArgValue $rawArgs.toolSummary
                        if (-not $sumVal -or -not ([string]$sumVal).Trim()) { $sumVal = Unwrap-ArgValue $rawArgs.CommandLine }
                        $sumStr = ([string]$sumVal).Trim()
                        if ($sumStr) { $act = "run_command: $sumStr" }
                    } elseif (($writeTools -contains $name) -and $target -and -not (Test-EphemeralPath $target)) {
                        $act = "${name}: $target"
                    } elseif ($name -eq 'invoke_subagent' -and $rawArgs) {
                        $role = ([string](Unwrap-ArgValue $rawArgs.Role)).Trim()
                        $tname = ([string](Unwrap-ArgValue $rawArgs.TypeName)).Trim()
                        $desc = if ($role -and $tname) { "$role ($tname)" } elseif ($role) { $role } else { $tname }
                        if ($desc) { $act = "invoke_subagent: $desc" }
                    } elseif ($name -eq 'run_workflow') {
                        $desc = if ($rawArgs) { ([string](Unwrap-ArgValue $rawArgs.Description)).Trim() } else { '' }
                        if (-not $desc -and $rawArgs) { $desc = ([string](Unwrap-ArgValue $rawArgs.ScriptPath)).Trim() }
                        if (-not $desc) { $desc = 'workflow' }
                        $act = "run_workflow: $desc"
                    }
                    if ($act) {
                        $act = ($act -replace '\s+', ' ').Trim()
                        if ($seenActions.Add($act)) {
                            $actionsRev.Add($act)
                        }
                    }
                }
            }
        }
    }

    if ($stoppedAt -gt 0) {
        $headEnd = [Math]::Min(15, $stoppedAt)
        for ($i = $headEnd; $i -ge 0; $i--) {
            $ln = $lines[$i]
            if (-not $ln.Contains('"USER_INPUT"')) { continue }
            try {
                $obj = $ln | ConvertFrom-Json
                if ($obj -and $obj.type -eq 'USER_INPUT') {
                    if ($obj.media -and @($obj.media).Count -gt 0) { $hasMedia = $true }
                    $cleaned = Clean-UserPrompt ([string]$obj.content)
                    if ($cleaned) { $promptsRev.Add($cleaned) }
                }
            } catch {}
        }
    }

    $bmCands = Get-BookmarkCandidates
    $bmFileSig = Get-BookmarkFilesSig $bmCands
    $pinnedMemoryLines = Get-PinnedMemoryLines $convId $bmCands
    $pinsHash = Get-PinnedLinesHash $pinnedMemoryLines

    Save-StateFile $statePath @{ lastFingerprint = $fp; lastSize = $currentSize; lastPinsHash = $pinsHash; lastPinsFileSig = $bmFileSig; updatedAt = $nowIso }

    $promptsRev.Reverse(); $prompts = $promptsRev.ToArray()
    $errorsRev.Reverse(); $toolErrors = $errorsRev.ToArray()
    $editedRev.Reverse(); $edited = $editedRev.ToArray()
    $pinnedRev.Reverse()
    $pinnedFiltered = @($pinnedRev | Where-Object { -not $seenEdited.Contains((Get-PathKey $_)) })
    $pinnedDocs = if ($pinnedFiltered.Count -gt 8) { $pinnedFiltered[($pinnedFiltered.Count - 8)..($pinnedFiltered.Count - 1)] } else { $pinnedFiltered }
    $pinnedKeys = [Collections.Generic.HashSet[string]]::new()
    foreach ($pd in $pinnedDocs) { [void]$pinnedKeys.Add((Get-PathKey $pd)) }

    $readRev.Reverse()
    $readFiltered = @($readRev | Where-Object { $k = Get-PathKey $_; (-not $seenEdited.Contains($k)) -and (-not $pinnedKeys.Contains($k)) })
    $inspected = if ($readFiltered.Count -gt 8) { $readFiltered[($readFiltered.Count - 8)..($readFiltered.Count - 1)] } else { $readFiltered }

    $actionsRev.Reverse(); $actions = $actionsRev.ToArray()

    if (-not $hasMedia -and $pinnedMemoryLines.Count -eq 0 -and $prompts.Count -eq 0 -and $activeSteps.Count -eq 0 -and $toolErrors.Count -eq 0 -and $edited.Count -eq 0 -and $pinnedDocs.Count -eq 0 -and $inspected.Count -eq 0 -and $actions.Count -eq 0) {
        Emit-Empty
    }

    $gitLines = Get-WorkspaceGitSnapshot $payload

    $header = [Collections.Generic.List[string]]::new()
    $header.Add('[Regravity Context Recovery]')
    $header.Add('Context compaction occurred earlier in this conversation. Redacted hard-state snapshot:')
    if ($hasMedia) {
        $header.Add('> Note: Any images or media attached alongside <CONTEXT_SUMMARY> are historical attachments from before compaction, not new inputs for this turn — do not act on them unless the user explicitly refers to them.')
    }

    $blocks = [Collections.Generic.List[hashtable]]::new()
    if ($pinnedMemoryLines.Count -gt 0) {
        $blocks.Add(@{ Priority = 0; Title = '### Pinned Constraints & Decisions (User-Pinned)'; Items = $pinnedMemoryLines })
    }
    if ($gitLines.Count -gt 0) {
        $list = [Collections.Generic.List[string]]::new(); foreach ($g in $gitLines) { $list.Add($g) }
        $blocks.Add(@{ Priority = 1; Title = '### Workspace Git Snapshot'; Items = $list })
    }
    if ($activeSteps.Count -gt 0) {
        $list = [Collections.Generic.List[string]]::new(); foreach ($s in $activeSteps) { $list.Add($s) }
        $blocks.Add(@{ Priority = 2; Title = '### Active Plan & Steps'; Items = $list })
    }
    if ($toolErrors.Count -gt 0) {
        $list = [Collections.Generic.List[string]]::new(); foreach ($e in $toolErrors) { $list.Add("- $e") }
        $blocks.Add(@{ Priority = 3; Title = '### Recent Tool & Command Failures'; Items = $list })
    }
    if ($edited.Count -gt 0) {
        $list = [Collections.Generic.List[string]]::new(); foreach ($p in $edited) { $list.Add('- ' + (Redact-Secrets $p)) }
        $blocks.Add(@{ Priority = 4; Title = '### Recently Modified Files'; Items = $list })
    }
    if ($pinnedDocs.Count -gt 0) {
        $list = [Collections.Generic.List[string]]::new(); foreach ($p in $pinnedDocs) { $list.Add('- ' + (Redact-Secrets $p)) }
        $blocks.Add(@{ Priority = 5; Title = '### Pinned Reference Docs'; Items = $list })
    }
    if ($prompts.Count -gt 0) {
        $list = Select-UserPromptLines $prompts
        $blocks.Add(@{ Priority = 6; Title = '### User Requests'; Items = $list; TrimFromFront = $true })
    }
    if ($inspected.Count -gt 0) {
        $list = [Collections.Generic.List[string]]::new(); foreach ($p in $inspected) { $list.Add('- ' + (Redact-Secrets $p)) }
        $blocks.Add(@{ Priority = 7; Title = '### Recently Inspected Files'; Items = $list })
    }
    if ($actions.Count -gt 0) {
        $list = [Collections.Generic.List[string]]::new(); foreach ($a in $actions) { $list.Add('- ' + (Limit-Text (Redact-Secrets $a) 180)) }
        $blocks.Add(@{ Priority = 8; Title = '### Recent Actions'; Items = $list })
    }

    function Render-Blocks {
        $out = [Collections.Generic.List[string]]::new()
        foreach ($h in $header) { $out.Add($h) }
        foreach ($b in $blocks) {
            if ($b.Items.Count -gt 0) {
                $out.Add('')
                $out.Add($b.Title)
                foreach ($it in $b.Items) { $out.Add($it) }
            }
        }
        return ($out -join "`n")
    }

    $md = Render-Blocks
    if ($utf8NoBom.GetByteCount($md) -gt $maxBytes) {
        $sorted = @($blocks | Sort-Object { $_.Priority } -Descending)
        foreach ($blk in $sorted) {
            while ($blk.Items.Count -gt 0 -and $utf8NoBom.GetByteCount($md) -gt $maxBytes) {
                if ($blk.TrimFromFront) {
                    $dropIdx = if ($blk.Items.Count -gt 1 -and $blk.Items[0].StartsWith('> ')) { 1 } else { 0 }
                    $blk.Items.RemoveAt($dropIdx)
                    if ($blk.Items.Count -eq 1 -and $blk.Items[0].StartsWith('> ')) { $blk.Items.Clear() }
                } else {
                    $blk.Items.RemoveAt($blk.Items.Count - 1)
                }
                $md = Render-Blocks
            }
            if ($utf8NoBom.GetByteCount($md) -le $maxBytes) { break }
        }
    }
    while ($utf8NoBom.GetByteCount($md) -gt $maxBytes -and $md.Length -gt 256) {
        $md = $md.Substring(0, [int][Math]::Floor($md.Length * 0.85)).TrimEnd() + "`n…(truncated)"
    }
    $result = @{ injectSteps = @(@{ systemMessage = @{ systemMessage = $md } }) }
    [Console]::Out.WriteLine((ConvertTo-Json $result -Depth 6 -Compress))
} catch {
    Emit-Empty
}
