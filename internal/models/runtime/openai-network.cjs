'use strict';

const { setTimeout: delay } = require('node:timers/promises');

// Only reads can be replayed. Token exchange, refresh and inference may already
// have been processed even if the connection closes before the response arrives.
async function requestOpenAI(send, url, options, stage, record) {
  const read = (options.method || 'GET') === 'GET';
  for (let attempt = 0; ; attempt++) {
    try {
      return await send(url, options);
    } catch (error) {
      if (options.signal?.aborted) throw error;
      const code = /\bERR_[A-Z_]+\b/.exec(error.message)?.[0];
      if (!code) throw error;
      record(stage + '-' + code, attempt + 1);
      const interrupted = ['ERR_CONNECTION_CLOSED', 'ERR_CONNECTION_RESET', 'ERR_NETWORK_CHANGED'].includes(code);
      if (!read || attempt || !interrupted) {
        throw new Error(stage + '时网络请求失败（' + code + '）。' +
          (attempt ? '已重试一次。' : ''), { cause: error });
      }
      await delay(350, undefined, { signal: options.signal });
    }
  }
}
module.exports = { requestOpenAI };
