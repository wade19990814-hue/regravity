'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { requestOpenAI } = require('../runtime/openai-network.cjs');
const closed = new Error('net::ERR_CONNECTION_CLOSED');

test('retries interrupted discovery once and returns the recovered response', async () => {
  let calls = 0;
  const send = async () => { if (++calls === 1) throw closed; return 'metadata'; };
  assert.equal(await requestOpenAI(send, 'https://example.test', {}, '读取授权配置', () => {}), 'metadata');
  assert.equal(calls, 2);
});

test('reports the failed stage without replaying a POST', async () => {
  let calls = 0;
  const send = async () => { calls++; throw closed; };
  await assert.rejects(requestOpenAI(send, 'https://example.test', { method: 'POST' }, '交换授权码', () => {}),
    /交换授权码时网络请求失败（ERR_CONNECTION_CLOSED）/);
  assert.equal(calls, 1);
});
