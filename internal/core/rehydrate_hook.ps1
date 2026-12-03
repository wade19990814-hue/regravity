# Regravity Post-Compact Context Rehydration Hook (PreInvocation, PowerShell fallback).
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
$utf8NoBom = [Text.UTF8Encoding]::new($false)
[Console]::InputEncoding = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom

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

function Test-EphemeralPath([string]$PathText) {
    if (-not $PathText) { return $false }
    return [regex]::IsMatch($PathText, '[\\/]\.gemini[\\/][^\\/]+[\\/]brain[\\/][^\\/]+[\\/](?:scratch|\.system_generated)(?:[\\/]|$)', 'IgnoreCase')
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
    $out = [regex]::Replace($out, '\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|passwd|secret)["'']?\s*[:=]\s*)(?:"(?:\\[\s\S]|[^"\\])*"|''(?:\\[\s\S]|[^''\\])*''|[^\s"'',;}{]+)', '$1[REDACTED]', 'IgnoreCase')
    return $out
}

try {
    $rawIn = [Console]::In.ReadToEnd()
    if (-not $rawIn -or -not $rawIn.Trim()) { Emit-Empty }
    $payload = $rawIn.TrimStart([char]0xFEFF) | ConvertFrom-Json
    $trPath = $null
    if ($payload.transcriptPath -and (Test-Path -LiteralPath $payload.transcriptPath -PathType Leaf)) {
        $item = Get-Item -LiteralPath $payload.transcriptPath
        if ($item.Name -eq 'transcript.jsonl' -and -not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            $trPath = $item.FullName
        }
    }
    if (-not $trPath) {
        $cid = [string]($payload.conversationId)
        if (-not $cid) { $cid = [string]($payload.cascadeId) }
        if ($cid -and $cid -match '^[A-Za-z0-9_-]{8,128}$') {
            foreach ($prod in @('antigravity', 'antigravity-cli', 'antigravity-ide')) {
                $cand = Join-Path $HOME ".gemini\$prod\brain\$cid\.system_generated\logs\transcript.jsonl"
                if (Test-Path -LiteralPath $cand -PathType Leaf) {
                    $item = Get-Item -LiteralPath $cand
                    if (-not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { $trPath = $item.FullName; break }
                }
            }
        }
    }
    if (-not $trPath) { Emit-Empty }

    $lines = [IO.File]::ReadAllLines($trPath, $utf8NoBom) | Where-Object { $_.Trim().Length -gt 0 }
    if (-not $lines -or $lines.Count -eq 0) { Emit-Empty }

    $lastIdx = -1
    $lastObj = $null
    for ($i = 0; $i -lt $lines.Count; $i++) {
        $ln = $lines[$i]
        if (-not $ln.Contains('"CHECKPOINT"') -and -not $ln.Contains('"CONTEXT_COMPACTION"')) { continue }
        try {
            $obj = $ln | ConvertFrom-Json
            if ($obj.type -eq 'CHECKPOINT' -or $obj.type -eq 'CONTEXT_COMPACTION') {
                $lastIdx = $i
                $lastObj = $obj
            }
        } catch {}
    }
    if (-not $lastObj) { Emit-Empty }

    $stepId = if ($null -ne $lastObj.step_index) { $lastObj.step_index } else { $lastIdx }
    $createdAt = [string]$lastObj.created_at
    $sha = [Security.Cryptography.SHA256]::Create()
    $bytes = [Text.Encoding]::UTF8.GetBytes("$stepId|$createdAt|$lastIdx")
    $fp = ([BitConverter]::ToString($sha.ComputeHash($bytes)) -replace '-', '').ToLowerInvariant().Substring(0, 12)

    $statePath = Join-Path (Split-Path -Parent $trPath) 'regravity_rehydrate_state.json'
    $prev = $null
    if (Test-Path -LiteralPath $statePath -PathType Leaf) {
        try { $prev = [IO.File]::ReadAllText($statePath, $utf8NoBom) | ConvertFrom-Json } catch {}
    }
    if ($prev -and $prev.lastFingerprint -eq $fp) { Emit-Empty }
    $nowIso = [DateTime]::UtcNow.ToString('o')
    if (-not $prev -and ($lines.Count - 1 - $lastIdx) -gt 12) {
        [IO.File]::WriteAllText($statePath, (ConvertTo-Json @{ lastFingerprint = $fp; skippedColdStart = $true; updatedAt = $nowIso } -Compress), $utf8NoBom)
        Emit-Empty
    }

    $prompts = [Collections.Generic.List[string]]::new()
    $edited = [Collections.Generic.List[string]]::new()
    $writeTools = @('write_file', 'edit_file', 'replace_file_content', 'multi_replace_file_content', 'write_to_file')
    for ($i = 0; $i -le $lastIdx; $i++) {
        $ln = $lines[$i]
        if (-not $ln.Contains('"USER_INPUT"') -and -not $ln.Contains('"tool_calls"')) { continue }
        try { $obj = $ln | ConvertFrom-Json } catch { continue }
        if ($obj.type -eq 'USER_INPUT' -and $obj.content) {
            $raw = [string]$obj.content
            $m = [regex]::Match($raw, '<USER_REQUEST>\s*([\s\S]*?)\s*</USER_REQUEST>', 'IgnoreCase')
            $body = if ($m.Success) { $m.Groups[1].Value } else { $raw }
            $body = $body -replace '(?is)<ADDITIONAL_METADATA>.*?</ADDITIONAL_METADATA>' -replace '(?is)<USER_SETTINGS_CHANGE>.*?</USER_SETTINGS_CHANGE>'
            $body = ((Redact-Secrets $body) -replace '\s+', ' ').Trim()
            if ($body -and $body -notmatch '^/compact$') { $prompts.Add($body) }
        } elseif ($obj.tool_calls) {
            foreach ($call in $obj.tool_calls) {
                if ($writeTools -contains $call.name -and $call.args) {
                    foreach ($k in @('Path', 'TargetFile', 'AbsolutePath', 'path', 'file_path')) {
                        $val = $call.args.$k
                        if ($val) {
                            $clean = ([string]$val).Trim('"')
                            if ($clean -and -not (Test-EphemeralPath $clean)) {
                                $cleanKey = Get-PathKey $clean
                                for ($ei = $edited.Count - 1; $ei -ge 0; $ei--) {
                                    if ((Get-PathKey $edited[$ei]) -eq $cleanKey) { $edited.RemoveAt($ei) }
                                }
                                $edited.Add($clean)
                                if ($edited.Count -gt 15) { $edited.RemoveAt(0) }
                            }
                            break
                        }
                    }
                }
            }
        }
    }

    [IO.File]::WriteAllText($statePath, (ConvertTo-Json @{ lastFingerprint = $fp; updatedAt = $nowIso } -Compress), $utf8NoBom)
    if ($prompts.Count -eq 0 -and $edited.Count -eq 0) { Emit-Empty }

    $parts = [Collections.Generic.List[string]]::new()
    $parts.Add('[Regravity Context Recovery]')
    $parts.Add('Context compaction occurred earlier in this conversation. Here is a redacted summary of prior user goals and active files:')
    if ($prompts.Count -gt 0) {
        $parts.Add('')
        $parts.Add('### User Requests')
        $items = [Collections.Generic.List[object]]::new()
        if ($prompts.Count -le 8) {
            for ($j = 0; $j -lt $prompts.Count; $j++) {
                $items.Add(@{ Label = "#$($j + 1)"; Text = $prompts[$j] })
            }
        } else {
            $items.Add(@{ Label = 'Initial'; Text = $prompts[0] })
            $startIdx = $prompts.Count - 7
            for ($j = $startIdx; $j -lt $prompts.Count; $j++) {
                $items.Add(@{ Label = "#$($j + 1)"; Text = $prompts[$j] })
            }
        }
        foreach ($entry in $items) {
            $t = [string]$entry.Text
            if ($t.Length -gt 360) { $t = $t.Substring(0, 359) + '…' }
            $parts.Add("- ($($entry.Label)) $t")
        }
    }
    if ($edited.Count -gt 0) {
        $parts.Add('')
        $parts.Add('### Recently Modified Files')
        foreach ($p in $edited) { $parts.Add('- ' + (Redact-Secrets $p)) }
    }
    $md = ($parts -join "`n")
    while ($utf8NoBom.GetByteCount($md) -gt $maxBytes -and $md.Length -gt 256) {
        $md = $md.Substring(0, [int][Math]::Floor($md.Length * 0.85)).TrimEnd() + "`n…(truncated)"
    }
    $result = @{ injectSteps = @(@{ systemMessage = @{ systemMessage = $md } }) }
    [Console]::Out.WriteLine((ConvertTo-Json $result -Depth 6 -Compress))
} catch {
    Emit-Empty
}
