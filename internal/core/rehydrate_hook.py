#!/usr/bin/env python3
"""Regravity Post-Compact Context Rehydration Hook (PreInvocation, Python fallback)."""
import datetime
import hashlib
import json
import os
import re
import subprocess
import sys
import time

DEADLINE = time.monotonic() + 5.5
try:
    MAX_BYTES = max(4096, min(32768, int(os.environ.get("REGRAVITY_REHYDRATE_MAX_BYTES", "16384"))))
except Exception:
    MAX_BYTES = 16384
COLD_START_GAP = 12
TAIL_OVERLAP_BYTES = 128

WRITE_TOOLS = {"write_file", "edit_file", "replace_file_content", "multi_replace_file_content", "write_to_file"}
READ_TOOLS = {"read_file", "view_file", "view_file_outline", "view_code_item"}
PATH_KEYS = ("Path", "TargetFile", "AbsolutePath", "path", "file_path", "filepath")
PINNED_BASENAMES = {
    "agents.md", "claude.md", "gemini.md", "skill.md", "readme.md",
    "protocol.md", "active.md", "memory.md",
}
ACTIVE_STEP_STATUSES = {"in_progress", "pending", "failed"}
MAX_PROMPT_ITEMS = 8
MAX_PROMPT_CHARS = 2400
PROMPT_ITEM_LIMIT = 240
TRIVIAL_ACKS = {
    "ok", "okay", "yes", "yep", "yeah", "yup", "sure", "fine", "go", "go ahead",
    "continue", "proceed", "done", "thanks", "thank you", "thx", "lgtm",
    "sounds good", "looks good", "good", "great", "nice", "next", "retry", "try again",
    "好", "好的", "好吧", "行", "可以", "嗯", "嗯嗯", "继续", "继续吧", "按这个来",
    "可以的", "没问题", "确认", "是的", "对", "对的", "谢谢", "感谢", "收到", "明白",
    "知道了", "下一步", "开始吧", "动手吧", "做吧",
}
TRAILING_ACK_PUNCT_RE = re.compile(r"[.,!?;:。！？…~]+$")


def is_trivial_ack(text):
    norm = TRAILING_ACK_PUNCT_RE.sub("", str(text or "").strip().lower()).strip()
    return bool(norm) and norm in TRIVIAL_ACKS


def select_user_prompt_lines(prompts):
    n = len(prompts)
    if not n:
        return []
    trimmed = [truncate_text(item, PROMPT_ITEM_LIMIT) for item in prompts]
    total_chars = sum(len(item) for item in trimmed)

    if n <= MAX_PROMPT_ITEMS and total_chars <= MAX_PROMPT_CHARS:
        kept_indices = list(range(n))
    else:
        kept = {0, n - 1}
        used_chars = len(trimmed[0]) + (len(trimmed[n - 1]) if n > 1 else 0)
        for i in range(n - 2, 0, -1):
            if len(kept) >= MAX_PROMPT_ITEMS:
                break
            if is_trivial_ack(prompts[i]):
                continue
            if used_chars + len(trimmed[i]) > MAX_PROMPT_CHARS:
                continue
            kept.add(i)
            used_chars += len(trimmed[i])
        for i in range(n - 2, 0, -1):
            if len(kept) >= MAX_PROMPT_ITEMS:
                break
            if i in kept:
                continue
            if used_chars + len(trimmed[i]) > MAX_PROMPT_CHARS:
                continue
            kept.add(i)
            used_chars += len(trimmed[i])
        kept_indices = sorted(kept)

    lines = []
    if n > 1:
        lines.append("> Chronological order — later explicit instructions supersede earlier ones.")
    prev = -1
    for idx in kept_indices:
        if prev >= 0 and idx > prev + 1:
            if idx == prev + 2:
                lines.append(f"- (… #{prev + 2} omitted …)")
            else:
                lines.append(f"- (… #{prev + 2}–#{idx} omitted …)")
        tag = "#1, Initial" if (idx == 0 and n > 1) else f"#{idx + 1}"
        lines.append(f"- ({tag}) {trimmed[idx]}")
        prev = idx
    return lines

PEM_RE = re.compile(r"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----")
BEARER_RE = re.compile(r"\bBearer\s+[A-Za-z0-9._~+/=-]{12,}", re.IGNORECASE)
TOKEN_RE = re.compile(
    r"\b(?:ya29\.[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{16,}|"
    r"gh[pousr]_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16})\b"
)
ASSIGN_RE = re.compile(
    r"""\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|bot[_-]?token|password|passwd|secret)["']?\s*[:=]\s*)(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[^\s"',;}{]+)""",
    re.IGNORECASE,
)
QUERY_SECRET_RE = re.compile(
    r"([?&](?:api[_-]?key|access[_-]?token|token|client[_-]?secret|key|secret)=)[^&\s\"'#]+",
    re.IGNORECASE,
)
EXIT_CODE_RE = re.compile(r"Command exited with code (?!0\b)(-?\d+)\.")


def emit(obj):
    data = (json.dumps(obj, ensure_ascii=False) + "\n").encode("utf-8")
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()


def redact(text):
    if not text:
        return ""
    out = PEM_RE.sub("[REDACTED_KEY]", str(text))
    out = BEARER_RE.sub("Bearer [REDACTED]", out)
    out = TOKEN_RE.sub("[REDACTED]", out)
    out = ASSIGN_RE.sub(r"\1[REDACTED]", out)
    out = QUERY_SECRET_RE.sub(r"\1[REDACTED]", out)
    return out


def truncate_text(text, limit):
    if len(text) <= limit:
        return text
    return text[: max(0, limit - 1)].rstrip() + "…"


def is_regular_file(p):
    return os.path.isfile(p) and not os.path.islink(p)


def is_real_dir(p):
    return os.path.isdir(p) and not os.path.islink(p)


def stat_regular_file(p):
    try:
        if not is_regular_file(p):
            return None
        return os.stat(p)
    except Exception:
        return None


def resolve_transcript(payload):
    direct = payload.get("transcriptPath")
    if isinstance(direct, str) and direct.strip():
        resolved = os.path.abspath(direct.strip())
        if os.path.basename(resolved) == "transcript.jsonl" and is_real_dir(os.path.dirname(resolved)) and is_regular_file(resolved):
            return resolved
    cid = str(payload.get("conversationId") or payload.get("cascadeId") or "").strip()
    if not cid or not re.match(r"^[A-Za-z0-9_-]{8,128}$", cid):
        return None
    home = os.path.expanduser("~")
    for product in ("antigravity", "antigravity-cli", "antigravity-ide"):
        logs_dir = os.path.join(home, ".gemini", product, "brain", cid, ".system_generated", "logs")
        cand = os.path.join(logs_dir, "transcript.jsonl")
        if is_real_dir(logs_dir) and is_regular_file(cand):
            return cand
    return None


EPHEMERAL_PATH_RE = re.compile(
    r"[\\/]\.gemini[\\/][^\\/]+[\\/]brain[\\/][^\\/]+[\\/](?:scratch|\.system_generated)(?:[\\/]|$)",
    re.IGNORECASE,
)


def is_ephemeral_path(p):
    return isinstance(p, str) and bool(EPHEMERAL_PATH_RE.search(p))


def is_pinned_doc(p):
    if not isinstance(p, str) or not p:
        return False
    norm = p.replace("\\", "/")
    base = norm.rsplit("/", 1)[-1].lower()
    if base in PINNED_BASENAMES:
        return True
    if re.search(r"(?:plan|design|spec)\.md$", base, re.IGNORECASE):
        return True
    if re.search(r"(?:^|/)memory/[^/]+\.md$", norm, re.IGNORECASE):
        return True
    if re.search(r"/\.gemini/[^/]+/brain/[^/]+/[^/]+\.md$", norm, re.IGNORECASE):
        return True
    return False


def path_key(p):
    norm = str(p or "").replace("\\", "/")
    return norm.lower() if os.name == "nt" else norm


def clean_prompt(raw):
    m = re.search(r"<USER_REQUEST>\s*([\s\S]*?)\s*</USER_REQUEST>", raw, re.IGNORECASE)
    body = m.group(1) if m else raw
    body = re.sub(r"<ADDITIONAL_METADATA>[\s\S]*?</ADDITIONAL_METADATA>", "", body, flags=re.IGNORECASE)
    body = re.sub(r"<USER_SETTINGS_CHANGE>[\s\S]*?</USER_SETTINGS_CHANGE>", "", body, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+", " ", redact(body)).strip()
    if re.match(r"^/compact$", cleaned, re.IGNORECASE):
        return ""
    return cleaned


def parse_args(raw_args):
    if not isinstance(raw_args, dict):
        return {}
    out = {}
    for k, v in raw_args.items():
        if isinstance(v, str) and len(v) >= 2:
            if (v[0] == '"' and v[-1] == '"') or (v[0] == "[" and v[-1] == "]") or (v[0] == "{" and v[-1] == "}"):
                try:
                    out[k] = json.loads(v)
                    continue
                except Exception:
                    pass
        out[k] = v
    return out


def read_tail_utf8(file_path, offset, total_size):
    start = max(0, offset - TAIL_OVERLAP_BYTES)
    length = total_size - start
    if length <= 0:
        return ""
    with open(file_path, "rb") as f:
        f.seek(start)
        return f.read(length).decode("utf-8", errors="replace")


def save_state(state_path, data):
    if os.path.exists(state_path) and not is_regular_file(state_path):
        return
    tmp = f"{state_path}.tmp.{os.getpid()}"
    try:
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f)
            f.write("\n")
        os.replace(tmp, state_path)
    except Exception:
        try:
            os.unlink(tmp)
        except Exception:
            pass


def extract_step_failure(obj):
    if not isinstance(obj, dict) or obj.get("type") != "GENERIC":
        return ""
    status = obj.get("status")
    if status == "ERROR":
        raw_err = obj.get("error")
        msg = raw_err.strip() if isinstance(raw_err, str) and raw_err.strip() else str(obj.get("content") or "")
        msg = re.sub(r"^Created At:.*$", "", msg, flags=re.MULTILINE)
        msg = re.sub(r"^Completed At:.*$", "", msg, flags=re.MULTILINE)
        msg = re.sub(r"^Encountered error in step execution:\s*", "", msg, flags=re.IGNORECASE)
        msg = re.sub(r"\s+", " ", msg).strip()
        return truncate_text(redact(msg), 180) if msg else ""
    if status == "DONE" and isinstance(obj.get("content"), str):
        content = obj["content"]
        m = EXIT_CODE_RE.search(content)
        if not m:
            return ""
        code = m.group(1)
        marker = "Command output:"
        idx = content.find(marker)
        detail = ""
        if idx != -1:
            tail_lines = [ln.strip() for ln in content[idx + len(marker) :].splitlines() if ln.strip()][:2]
            detail = re.sub(r"\s+", " ", " ".join(tail_lines)).strip()
        summary = f"Command exited with code {code}: {detail}" if detail else f"Command exited with code {code}"
        return truncate_text(redact(summary), 180)
    return ""


def get_workspace_git_snapshot(payload):
    candidates = []
    cwd = payload.get("cwd")
    if isinstance(cwd, str) and cwd.strip():
        candidates.append(cwd.strip())
    ws_paths = payload.get("workspacePaths")
    if isinstance(ws_paths, list):
        for p in ws_paths:
            if isinstance(p, str) and p.strip():
                candidates.append(p.strip())
    ws_dir = None
    for c in candidates:
        resolved = os.path.abspath(c)
        if is_real_dir(resolved):
            ws_dir = resolved
            break
    if not ws_dir:
        return []
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    try:
        res = subprocess.run(
            ["git", "-C", ws_dir, "status", "--porcelain=v1", "--branch"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=0.8,
            creationflags=flags,
        )
        if res.returncode != 0:
            return []
        raw_lines = [ln for ln in res.stdout.splitlines() if ln.strip()]
    except Exception:
        return []
    if not raw_lines:
        return []
    out = []
    if raw_lines[0].startswith("## "):
        out.append("- Branch: " + truncate_text(redact(raw_lines[0][3:].strip()), 120))
    try:
        hres = subprocess.run(
            ["git", "-C", ws_dir, "log", "-1", "--oneline"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=0.8,
            creationflags=flags,
        )
        if hres.returncode == 0 and hres.stdout.strip():
            out.append("- HEAD: " + truncate_text(redact(hres.stdout.strip()), 140))
    except Exception:
        pass
    dirty = raw_lines[1:] if raw_lines[0].startswith("## ") else raw_lines
    if not dirty:
        out.append("- Working tree: clean")
    else:
        out.append(f"- Dirty files ({len(dirty)}):")
        for item in dirty[:10]:
            out.append("  - " + truncate_text(redact(item), 140))
        if len(dirty) > 10:
            out.append(f"  - … (+{len(dirty) - 10} more)")
    return out


def resolve_conversation_id(payload, tr_path):
    direct = str(payload.get("conversationId") or payload.get("cascadeId") or "").strip()
    if direct and re.match(r"^[A-Za-z0-9_-]{8,128}$", direct):
        return direct
    if isinstance(tr_path, str) and tr_path:
        m = re.search(r"[\\/]brain[\\/]([A-Za-z0-9_-]{8,128})[\\/]\.system_generated[\\/]logs[\\/]transcript\.jsonl$", tr_path, re.IGNORECASE)
        if m:
            return m.group(1)
    return ""


def bookmark_file_candidates():
    candidates = []
    if os.environ.get("REGRAVITY_BOOKMARKS_PATH"):
        candidates.append(os.environ["REGRAVITY_BOOKMARKS_PATH"])
    if os.environ.get("LOCALAPPDATA"):
        candidates.append(os.path.join(os.environ["LOCALAPPDATA"], "Regravity", "session-bookmarks.json"))
    elif sys.platform == "darwin":
        candidates.append(os.path.join(os.path.expanduser("~"), "Library", "Caches", "Regravity", "session-bookmarks.json"))
    else:
        xdg = os.environ.get("XDG_CACHE_HOME") or os.path.join(os.path.expanduser("~"), ".cache")
        candidates.append(os.path.join(xdg, "Regravity", "session-bookmarks.json"))
    if os.environ.get("PLUGIN_DATA"):
        candidates.append(os.path.join(os.environ["PLUGIN_DATA"], "bookmarks.json"))
    return candidates


def bookmark_files_signature(candidates):
    parts = []
    for fp in candidates:
        st = stat_regular_file(fp)
        parts.append(f"{fp}|{int(st.st_mtime * 1000)}|{st.st_size}" if st is not None else f"{fp}|-")
    return ";".join(parts)


def load_pinned_memory_lines(conversation_id, candidates=None):
    if not conversation_id:
        return []
    target_id = conversation_id.lower()
    if candidates is None:
        candidates = bookmark_file_candidates()

    seen = set()
    matched = []
    for fp in candidates:
        if not fp or not is_regular_file(fp):
            continue
        try:
            with open(fp, "r", encoding="utf-8", errors="replace") as bf:
                parsed = json.load(bf)
            items = parsed.get("bookmarks") if isinstance(parsed, dict) else None
            if not isinstance(items, list):
                continue
            for item in items:
                if not isinstance(item, dict):
                    continue
                if str(item.get("sessionId") or "").strip().lower() != target_id:
                    continue
                if item.get("pinnedToMemory") is not True and item.get("role") != "note":
                    continue
                dedupe = str(item.get("id") or f"{item.get('stepIndex')}|{item.get('anchorHash') or ''}|{item.get('excerpt') or ''}|{item.get('note') or ''}")
                if dedupe in seen:
                    continue
                seen.add(dedupe)
                matched.append(item)
        except Exception:
            continue
    if not matched:
        return []
    matched.sort(key=lambda x: int(x.get("createdAtMs") or 0) if isinstance(x.get("createdAtMs"), (int, float)) else 0)

    lines = []
    budget = 3600
    for item in matched:
        note = truncate_text(re.sub(r"\s+", " ", redact(str(item.get("note") or ""))).strip(), 180)
        excerpt = truncate_text(re.sub(r"\s+", " ", redact(str(item.get("excerpt") or ""))).strip(), 420)
        if note and excerpt:
            line = f"- **{note}**: {excerpt}"
        elif note:
            line = f"- {note}"
        elif excerpt:
            line = f"- {excerpt}"
        else:
            continue
        cost = len(line.encode("utf-8")) + 1
        if lines and cost > budget:
            break
        budget -= cost
        lines.append(line)
    return lines


def hash_pinned_lines(lines):
    if not lines:
        return ""
    return hashlib.sha256("\n".join(lines).encode("utf-8")).hexdigest()[:12]


def inspect_pinned_delta(conversation_id, prev):
    candidates = bookmark_file_candidates()
    file_sig = bookmark_files_signature(candidates)
    prev_hash = prev.get("lastPinsHash") if isinstance(prev, dict) and isinstance(prev.get("lastPinsHash"), str) else ""
    if isinstance(prev, dict) and prev.get("lastPinsFileSig") == file_sig:
        return {"changed": False, "cleared": False, "fileSig": file_sig, "hash": prev_hash, "lines": []}
    lines = load_pinned_memory_lines(conversation_id, candidates)
    h = hash_pinned_lines(lines)
    return {
        "changed": h != prev_hash,
        "cleared": h == "" and prev_hash != "",
        "fileSig": file_sig,
        "hash": h,
        "lines": lines,
    }


def build_pinned_delta_markdown(lines, cleared):
    if cleared:
        return "[Regravity Pinned Constraints Updated]\nAll previously pinned constraints for this conversation have been removed by the user."
    return "\n".join([
        "[Regravity Pinned Constraints Updated]",
        "Active pinned constraints and bookmarks for this conversation were updated. Keep them in mind for this and subsequent turns:",
        "",
        *lines,
    ])


def build_recovery_markdown(
    has_media, git_lines, active_steps, tool_errors, edited, pinned_docs, prompts, inspected, actions, pinned_memory_lines=None
):
    header = [
        "[Regravity Context Recovery]",
        "Context compaction occurred earlier in this conversation. Redacted hard-state snapshot:",
    ]
    if has_media:
        header.append(
            "> Note: Any images or media attached alongside <CONTEXT_SUMMARY> are historical attachments from before compaction, not new inputs for this turn — do not act on them unless the user explicitly refers to them."
        )

    blocks = []
    if pinned_memory_lines:
        blocks.append([0, "### Pinned Constraints & Decisions (User-Pinned)", list(pinned_memory_lines), False])
    if git_lines:
        blocks.append([1, "### Workspace Git Snapshot", list(git_lines)])
    if active_steps:
        blocks.append([2, "### Active Plan & Steps", list(active_steps)])
    if tool_errors:
        blocks.append([3, "### Recent Tool & Command Failures", [f"- {e}" for e in tool_errors]])
    if edited:
        blocks.append([4, "### Recently Modified Files", [f"- {redact(p)}" for p in edited]])
    if pinned_docs:
        blocks.append([5, "### Pinned Reference Docs", [f"- {redact(p)}" for p in pinned_docs]])
    if prompts:
        blocks.append([6, "### User Requests", select_user_prompt_lines(prompts), True])
    if inspected:
        blocks.append([7, "### Recently Inspected Files", [f"- {redact(p)}" for p in inspected]])
    if actions:
        blocks.append([8, "### Recent Actions", [f"- {truncate_text(redact(a), 180)}" for a in actions]])

    def render():
        out = list(header)
        for blk in blocks:
            title, items = blk[1], blk[2]
            if items:
                out.extend(["", title] + items)
        return "\n".join(out)

    md = render()
    if len(md.encode("utf-8")) > MAX_BYTES:
        for blk in sorted(blocks, key=lambda b: b[0], reverse=True):
            trim_front = len(blk) > 3 and blk[3]
            while blk[2] and len(md.encode("utf-8")) > MAX_BYTES:
                if trim_front:
                    drop_idx = 1 if (len(blk[2]) > 1 and blk[2][0].startswith("> ")) else 0
                    blk[2].pop(drop_idx)
                    if len(blk[2]) == 1 and blk[2][0].startswith("> "):
                        blk[2].clear()
                else:
                    blk[2].pop()
                md = render()
            if len(md.encode("utf-8")) <= MAX_BYTES:
                break
    while len(md.encode("utf-8")) > MAX_BYTES and len(md) > 256:
        md = md[: int(len(md) * 0.85)].rstrip() + "\n…(truncated)"
    return md


def main():
    plugin_data = os.environ.get("PLUGIN_DATA", "").strip()
    if plugin_data:
        settings_path = os.path.join(plugin_data, "settings.json")
        if is_regular_file(settings_path):
            try:
                with open(settings_path, "r", encoding="utf-8") as sf:
                    cfg = json.load(sf)
                    if isinstance(cfg, dict) and cfg.get("memoryAidEnabled") is False:
                        emit({})
                        return
            except Exception:
                pass
    raw = sys.stdin.buffer.read().decode("utf-8", errors="replace")
    if raw.startswith("\ufeff"):
        raw = raw[1:]
    payload = json.loads(raw) if raw.strip() else {}
    tr_path = resolve_transcript(payload)
    if not tr_path:
        emit({})
        return
    st = stat_regular_file(tr_path)
    if st is None or st.st_size <= 0:
        emit({})
        return
    current_size = st.st_size
    state_path = os.path.join(os.path.dirname(tr_path), "regravity_rehydrate_state.json")
    prev = None
    if is_regular_file(state_path):
        try:
            with open(state_path, "r", encoding="utf-8") as sf:
                loaded = json.load(sf)
                if isinstance(loaded, dict):
                    prev = loaded
        except Exception:
            prev = None

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    conv_id = resolve_conversation_id(payload, tr_path)

    def finish_no_compact(base_state, force_write):
        delta = inspect_pinned_delta(conv_id, prev)
        need_write = (
            force_write
            or delta["changed"]
            or not isinstance(prev, dict)
            or prev.get("lastPinsFileSig") != delta["fileSig"]
            or prev.get("lastPinsHash") != delta["hash"]
        )
        if need_write:
            updated = dict(base_state)
            updated["lastPinsHash"] = delta["hash"]
            updated["lastPinsFileSig"] = delta["fileSig"]
            updated["updatedAt"] = now_iso
            save_state(state_path, updated)
        if delta["changed"]:
            emit({"injectSteps": [{"systemMessage": {"systemMessage": build_pinned_delta_markdown(delta["lines"], delta["cleared"])}}]})
            return
        emit({})

    prev_size = prev.get("lastSize") if isinstance(prev, dict) else None
    if isinstance(prev_size, int) and not isinstance(prev_size, bool) and prev_size > 0 and current_size >= prev_size:
        if current_size == prev_size:
            finish_no_compact(prev, False)
            return
        try:
            tail = read_tail_utf8(tr_path, prev_size, current_size)
            if '"CHECKPOINT"' not in tail and '"CONTEXT_COMPACTION"' not in tail:
                updated_state = dict(prev)
                updated_state["lastSize"] = current_size
                finish_no_compact(updated_state, True)
                return
        except Exception:
            pass

    with open(tr_path, "r", encoding="utf-8", errors="replace") as f:
        lines = [ln.strip() for ln in f if ln.strip()]
    if not lines:
        emit({})
        return

    last_idx = -1
    last_obj = None
    for idx in range(len(lines) - 1, -1, -1):
        ln = lines[idx]
        if '"CHECKPOINT"' not in ln and '"CONTEXT_COMPACTION"' not in ln:
            continue
        try:
            obj = json.loads(ln)
            if isinstance(obj, dict) and obj.get("type") in ("CHECKPOINT", "CONTEXT_COMPACTION"):
                last_idx = idx
                last_obj = obj
                break
        except Exception:
            pass

    if last_obj is None or last_idx < 0:
        finish_no_compact({"lastSize": current_size}, True)
        return

    step_id = last_obj.get("step_index", last_idx)
    created_at = str(last_obj.get("created_at") or "")
    fp = hashlib.sha256(f"{step_id}|{created_at}|{last_idx}".encode("utf-8")).hexdigest()[:12]

    if isinstance(prev, dict) and prev.get("lastFingerprint") == fp:
        updated_state = dict(prev)
        updated_state["lastSize"] = current_size
        finish_no_compact(updated_state, True)
        return

    if not prev and (len(lines) - 1 - last_idx) > COLD_START_GAP:
        finish_no_compact({"lastFingerprint": fp, "lastSize": current_size, "skippedColdStart": True}, True)
        return

    has_media = False
    found_steps = False
    active_steps = []
    prompts_rev = []
    errors_rev, seen_errors = [], set()
    edited_rev, seen_edited = [], set()
    pinned_rev, seen_pinned = [], set()
    read_rev, seen_read = [], set()
    actions_rev, seen_actions = [], set()

    stopped_at = -1
    for i in range(last_idx, -1, -1):
        if (last_idx - i) % 32 == 0 and time.monotonic() > DEADLINE:
            stopped_at = i
            break
        ln = lines[i]
        if (
            '"USER_INPUT"' not in ln
            and '"tool_calls"' not in ln
            and '"ERROR"' not in ln
            and "Command exited with code " not in ln
        ):
            continue
        try:
            obj = json.loads(ln)
        except Exception:
            continue
        if not isinstance(obj, dict):
            continue

        if obj.get("type") == "USER_INPUT":
            media = obj.get("media")
            content_str = obj.get("content") if isinstance(obj.get("content"), str) else ""
            if (isinstance(media, list) and len(media) > 0) or "[Attachment:" in content_str:
                has_media = True
            if content_str:
                c = clean_prompt(content_str)
                if c:
                    prompts_rev.append(c)
            continue

        if len(errors_rev) < 4 and obj.get("type") == "GENERIC":
            err_line = extract_step_failure(obj)
            if err_line and err_line not in seen_errors:
                seen_errors.add(err_line)
                errors_rev.append(err_line)

        calls = obj.get("tool_calls")
        if isinstance(calls, list):
            for call in reversed(calls):
                if not isinstance(call, dict):
                    continue
                name = str(call.get("name") or "")
                args = parse_args(call.get("args"))

                if name == "update_steps" and not found_steps:
                    found_steps = True
                    steps_list = args.get("steps") if isinstance(args.get("steps"), list) else []
                    has_active = any(
                        isinstance(s, dict) and str(s.get("status") or "") in ACTIVE_STEP_STATUSES for s in steps_list
                    )
                    if has_active:
                        for s in steps_list:
                            if not isinstance(s, dict):
                                continue
                            st_val = str(s.get("status") or "pending").strip()
                            title_val = re.sub(r"\s+", " ", str(s.get("title") or "")).strip()
                            if title_val:
                                active_steps.append(f"- [{st_val}] {truncate_text(redact(title_val), 140)}")

                target = ""
                for key in PATH_KEYS:
                    val = args.get(key)
                    if isinstance(val, str) and val.strip():
                        target = val.strip()
                        break
                if target and not is_ephemeral_path(target):
                    pk = path_key(target)
                    if name in WRITE_TOOLS:
                        if len(edited_rev) < 15 and pk not in seen_edited:
                            seen_edited.add(pk)
                            edited_rev.append(target)
                        if is_pinned_doc(target) and len(pinned_rev) < 12 and pk not in seen_pinned:
                            seen_pinned.add(pk)
                            pinned_rev.append(target)
                    elif name in READ_TOOLS:
                        if is_pinned_doc(target):
                            if len(pinned_rev) < 12 and pk not in seen_pinned:
                                seen_pinned.add(pk)
                                pinned_rev.append(target)
                        elif len(read_rev) < 16 and pk not in seen_read:
                            seen_read.add(pk)
                            read_rev.append(target)

                if len(actions_rev) < 8:
                    act = ""
                    if name == "run_command":
                        summary = str(args.get("toolSummary") or args.get("CommandLine") or "").strip()
                        if summary:
                            act = f"run_command: {summary}"
                    elif name in WRITE_TOOLS and target and not is_ephemeral_path(target):
                        act = f"{name}: {target}"
                    elif name == "invoke_subagent":
                        role = str(args.get("Role") or "").strip()
                        tname = str(args.get("TypeName") or "").strip()
                        desc = f"{role} ({tname})" if (role and tname) else (role or tname)
                        if desc:
                            act = f"invoke_subagent: {desc}"
                    elif name == "run_workflow":
                        desc = str(args.get("Description") or args.get("ScriptPath") or "workflow").strip()
                        act = f"run_workflow: {desc}"
                    if act:
                        act = re.sub(r"\s+", " ", act)
                        if act not in seen_actions:
                            seen_actions.add(act)
                            actions_rev.append(act)

    if stopped_at > 0:
        for i in range(min(15, stopped_at), -1, -1):
            ln = lines[i]
            if '"USER_INPUT"' not in ln:
                continue
            try:
                obj = json.loads(ln)
                if isinstance(obj, dict) and obj.get("type") == "USER_INPUT":
                    if isinstance(obj.get("media"), list) and len(obj["media"]) > 0:
                        has_media = True
                    if isinstance(obj.get("content"), str):
                        c = clean_prompt(obj["content"])
                        if c:
                            prompts_rev.append(c)
            except Exception:
                pass

    bm_cands = bookmark_file_candidates()
    bm_sig = bookmark_files_signature(bm_cands)
    pinned_memory = load_pinned_memory_lines(conv_id, bm_cands)
    save_state(
        state_path,
        {
            "lastFingerprint": fp,
            "lastSize": current_size,
            "lastPinsHash": hash_pinned_lines(pinned_memory),
            "lastPinsFileSig": bm_sig,
            "updatedAt": now_iso,
        },
    )

    prompts = list(reversed(prompts_rev))
    tool_errors = list(reversed(errors_rev))
    edited = list(reversed(edited_rev))
    pinned_docs = [p for p in reversed(pinned_rev) if path_key(p) not in seen_edited][-8:]
    pinned_keys = {path_key(p) for p in pinned_docs}
    inspected = [
        p for p in reversed(read_rev) if path_key(p) not in seen_edited and path_key(p) not in pinned_keys
    ][-8:]
    actions = list(reversed(actions_rev))

    if not (has_media or pinned_memory or prompts or active_steps or tool_errors or edited or pinned_docs or inspected or actions):
        emit({})
        return

    git_lines = get_workspace_git_snapshot(payload)
    md = build_recovery_markdown(
        has_media, git_lines, active_steps, tool_errors, edited, pinned_docs, prompts, inspected, actions, pinned_memory
    )
    emit({"injectSteps": [{"systemMessage": {"systemMessage": md}}]})


if __name__ == "__main__":
    try:
        main()
    except Exception:
        emit({})
