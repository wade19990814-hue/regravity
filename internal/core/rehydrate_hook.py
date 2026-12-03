#!/usr/bin/env python3
"""Regravity Post-Compact Context Rehydration Hook (PreInvocation, Python fallback)."""
import datetime
import hashlib
import json
import os
import re
import sys
import time

DEADLINE = time.monotonic() + 5.5
try:
    MAX_BYTES = max(4096, min(32768, int(os.environ.get("REGRAVITY_REHYDRATE_MAX_BYTES", "16384"))))
except Exception:
    MAX_BYTES = 16384
COLD_START_GAP = 12

WRITE_TOOLS = {"write_file", "edit_file", "replace_file_content", "multi_replace_file_content", "write_to_file"}
READ_TOOLS = {"read_file", "view_file", "view_file_outline", "view_code_item"}
PATH_KEYS = ("Path", "TargetFile", "AbsolutePath", "path", "file_path", "filepath")

PEM_RE = re.compile(r"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----")
BEARER_RE = re.compile(r"\bBearer\s+[A-Za-z0-9._~+/=-]{12,}", re.IGNORECASE)
TOKEN_RE = re.compile(
    r"\b(?:ya29\.[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{16,}|"
    r"gh[pousr]_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16})\b"
)
ASSIGN_RE = re.compile(
    r"""\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|passwd|secret)["']?\s*[:=]\s*)(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[^\s"',;}{]+)""",
    re.IGNORECASE,
)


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
    return out


def is_regular_file(p):
    return os.path.isfile(p) and not os.path.islink(p)


def is_real_dir(p):
    return os.path.isdir(p) and not os.path.islink(p)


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
        if isinstance(v, str) and len(v) >= 2 and v.startswith('"') and v.endswith('"'):
            try:
                out[k] = json.loads(v)
                continue
            except Exception:
                pass
        out[k] = v
    return out


def push_recent(items, val, limit, key_fn=None):
    if not val:
        return
    target_key = key_fn(val) if key_fn else val
    for i, existing in enumerate(items):
        if (key_fn(existing) if key_fn else existing) == target_key:
            items.pop(i)
            break
    items.append(val)
    if len(items) > limit:
        items.pop(0)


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


def main():
    raw = sys.stdin.buffer.read().decode("utf-8", errors="replace")
    if raw.startswith("\ufeff"):
        raw = raw[1:]
    payload = json.loads(raw) if raw.strip() else {}
    tr_path = resolve_transcript(payload)
    if not tr_path:
        emit({})
        return
    with open(tr_path, "r", encoding="utf-8", errors="replace") as f:
        lines = [ln.strip() for ln in f if ln.strip()]
    if not lines:
        emit({})
        return

    last_idx = -1
    last_obj = None
    for idx, ln in enumerate(lines):
        if '"CHECKPOINT"' not in ln and '"CONTEXT_COMPACTION"' not in ln:
            continue
        try:
            obj = json.loads(ln)
            if isinstance(obj, dict) and obj.get("type") in ("CHECKPOINT", "CONTEXT_COMPACTION"):
                last_idx = idx
                last_obj = obj
        except Exception:
            pass
    if last_obj is None:
        emit({})
        return

    step_id = last_obj.get("step_index", last_idx)
    created_at = str(last_obj.get("created_at") or "")
    fp = hashlib.sha256(f"{step_id}|{created_at}|{last_idx}".encode("utf-8")).hexdigest()[:12]
    state_path = os.path.join(os.path.dirname(tr_path), "regravity_rehydrate_state.json")
    prev = None
    if is_regular_file(state_path):
        try:
            with open(state_path, "r", encoding="utf-8") as sf:
                prev = json.load(sf)
        except Exception:
            prev = None
    if isinstance(prev, dict) and prev.get("lastFingerprint") == fp:
        emit({})
        return
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    if not prev and (len(lines) - 1 - last_idx) > COLD_START_GAP:
        save_state(state_path, {"lastFingerprint": fp, "skippedColdStart": True, "updatedAt": now_iso})
        emit({})
        return

    prompts, edited, inspected, actions = [], [], [], []
    for ln in lines[: last_idx + 1]:
        if time.monotonic() > DEADLINE:
            break
        if '"USER_INPUT"' not in ln and '"tool_calls"' not in ln:
            continue
        try:
            obj = json.loads(ln)
        except Exception:
            continue
        if not isinstance(obj, dict):
            continue
        if obj.get("type") == "USER_INPUT" and isinstance(obj.get("content"), str):
            c = clean_prompt(obj["content"])
            if c:
                prompts.append(c)
        elif isinstance(obj.get("tool_calls"), list):
            for call in obj["tool_calls"]:
                if not isinstance(call, dict):
                    continue
                name = str(call.get("name") or "")
                args = parse_args(call.get("args"))
                target = ""
                for key in PATH_KEYS:
                    val = args.get(key)
                    if isinstance(val, str) and val.strip():
                        target = val.strip()
                        break
                if target and not is_ephemeral_path(target):
                    if name in WRITE_TOOLS:
                        push_recent(edited, target, 15, path_key)
                    elif name in READ_TOOLS:
                        push_recent(inspected, target, 12, path_key)
                if name == "run_command":
                    summary = str(args.get("toolSummary") or args.get("CommandLine") or "").strip()
                    if summary:
                        push_recent(actions, f"run_command: {summary}", 8)
                elif name in WRITE_TOOLS and target and not is_ephemeral_path(target):
                    push_recent(actions, f"{name}: {target}", 8)

    save_state(state_path, {"lastFingerprint": fp, "updatedAt": now_iso})
    if not prompts and not edited and not inspected and not actions:
        emit({})
        return

    sections = [
        "[Regravity Context Recovery]",
        "Context compaction occurred earlier in this conversation. Here is a redacted summary of prior user goals and active files:",
    ]
    if prompts:
        if len(prompts) <= 8:
            selected = [(f"#{i + 1}", item) for i, item in enumerate(prompts)]
        else:
            start_num = len(prompts) - 6
            selected = [("Initial", prompts[0])] + [
                (f"#{start_num + i}", item) for i, item in enumerate(prompts[-7:])
            ]
        lines_out = []
        for tag, item in selected:
            text = item if len(item) <= 360 else item[:359].rstrip() + "…"
            lines_out.append(f"- ({tag}) {text}")
        sections.extend(["", "### User Requests"] + lines_out)
    if edited:
        sections.extend(["", "### Recently Modified Files"] + [f"- {redact(p)}" for p in edited])
    edited_keys = {path_key(p) for p in edited}
    readonly = [p for p in inspected if path_key(p) not in edited_keys]
    if readonly:
        sections.extend(["", "### Recently Inspected Files"] + [f"- {redact(p)}" for p in readonly])
    if actions:
        sections.extend(["", "### Recent Actions"] + [f"- {redact(a)[:180]}" for a in actions])

    md = "\n".join(sections)
    while len(md.encode("utf-8")) > MAX_BYTES and len(md) > 256:
        md = md[: int(len(md) * 0.85)].rstrip() + "\n…(truncated)"
    emit({"injectSteps": [{"systemMessage": {"systemMessage": md}}]})


if __name__ == "__main__":
    try:
        main()
    except Exception:
        emit({})
