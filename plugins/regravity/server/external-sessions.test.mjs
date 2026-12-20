import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  listExternalSessions,
  parseClaudeSessionFile,
} from './external-sessions.mjs';

test('listExternalSessions with limit: Infinity does not truncate older sources past 1000 mixed sessions', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-ext-'));
  try {
    const codexDir = path.join(root, 'codex', 'sessions');
    const claudeDir = path.join(root, 'claude', 'projects', 'demo');
    fs.mkdirSync(codexDir, { recursive: true });
    fs.mkdirSync(claudeDir, { recursive: true });

    const baseTs = Date.UTC(2026, 11, 1, 0, 0, 0);
    for (let i = 0; i < 1005; i++) {
      const sid = 'codex-session-' + String(i).padStart(4, '0');
      const ts = new Date(baseTs + (i + 100) * 1000).toISOString();
      const body = [
        JSON.stringify({ type: 'session_meta', timestamp: ts, payload: { id: sid, cwd: '/work/codex-proj' } }),
        JSON.stringify({ type: 'response_item', timestamp: ts, payload: { type: 'message', role: 'user', content: 'Codex task ' + i } }),
      ].join('\n') + '\n';
      fs.writeFileSync(path.join(codexDir, sid + '.jsonl'), body, 'utf8');
    }

    for (let i = 0; i < 3; i++) {
      const sid = 'claude-session-' + i;
      const ts = new Date(baseTs + i * 1000).toISOString();
      const body = JSON.stringify({
        type: 'user',
        sessionId: sid,
        cwd: '/work/claude-proj',
        timestamp: ts,
        message: { role: 'user', content: 'Claude task ' + i },
      }) + '\n';
      const fp = path.join(claudeDir, sid + '.jsonl'); fs.writeFileSync(fp, body, 'utf8'); const d = new Date(baseTs + i * 1000); fs.utimesSync(fp, d, d);
    }

    const capped = listExternalSessions({ codexDir, claudeDir, source: 'all', limit: 1000 });
    assert.equal(capped.length, 1000);
    assert.equal(capped.filter(s => s.source === 'claude-code').length, 0);

    const full = listExternalSessions({ codexDir, claudeDir, source: 'all', limit: Infinity });
    assert.equal(full.length, 1008);
    assert.equal(full.filter(s => s.source === 'claude-code').length, 3);
    assert.equal(full.filter(s => s.source === 'codex').length, 1005);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('parseClaudeSessionFile caps merged chunks once without duplicate truncation markers or internal fields', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-claude-'));
  try {
    const file = path.join(root, 'session.jsonl');
    const chunkA = 'A'.repeat(12000);
    const chunkB = 'B'.repeat(6000);
    const chunkC = 'C'.repeat(4000);
    const body = [
      JSON.stringify({
        type: 'user',
        sessionId: 'claude-cap-test',
        cwd: '/work/demo',
        timestamp: '2026-12-20T00:00:00Z',
        message: { role: 'user', content: 'Long response test' },
      }),
      JSON.stringify({
        type: 'assistant',
        sessionId: 'claude-cap-test',
        timestamp: '2026-12-20T00:00:01Z',
        message: { id: 'msg_1', model: 'claude-sonnet', content: [{ type: 'text', text: chunkA }] },
      }),
      JSON.stringify({
        type: 'assistant',
        sessionId: 'claude-cap-test',
        timestamp: '2026-12-20T00:00:02Z',
        message: { id: 'msg_1', model: 'claude-sonnet', content: [{ type: 'text', text: chunkB }] },
      }),
      JSON.stringify({
        type: 'assistant',
        sessionId: 'claude-cap-test',
        timestamp: '2026-12-20T00:00:03Z',
        message: { id: 'msg_1', model: 'claude-sonnet', content: [{ type: 'text', text: chunkC }] },
      }),
    ].join('\n') + '\n';
    fs.writeFileSync(file, body, 'utf8');

    const detail = parseClaudeSessionFile(file);
    assert.equal(detail.messages.length, 2);
    const assistant = detail.messages[1];
    assert.equal(assistant.role, 'assistant');
    assert.ok(assistant.content.endsWith('\n…(truncated)'));
    assert.equal(assistant.content.split('…(truncated)').length - 1, 1);
    assert.equal(assistant.content.length, 16000 + '\n…(truncated)'.length);
    assert.equal('_msgId' in assistant, false);
    assert.equal('_contentTruncated' in assistant, false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
