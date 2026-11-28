'use strict';
const { createHash } = require('node:crypto');

const scrub = 'history.replaceState(null,"","/auth/complete")';
const style = `
:root{font:16px/1.65 "Segoe UI",system-ui,sans-serif;color:#20252c;background:#f4f5f7}
main{box-sizing:border-box;max-width:34rem;margin:12vh auto;padding:1.6rem 2rem;background:white;border:1px solid #d9dde2;border-radius:14px}
header{font-weight:600;color:#4a5360}h1{font-size:1.5rem;line-height:1.35;margin:1.1rem 0 .6rem}
p{margin:.5rem 0;color:#404955}.success h1{color:#17633a}.warning h1{color:#784b10}.failure h1{color:#99322a}
main:has(#result) #pending{display:none}
`;
const hash = text => createHash('sha256').update(text).digest('base64');
const messages = {
  pending: ['正在确认 ChatGPT 登录…', 'Regravity 正在验证授权并保存账号。', 'Confirming your ChatGPT sign-in…', 'Regravity is verifying the authorization and saving your account.'],
  success: ['ChatGPT 登录成功', '订阅已授权。你可以关闭此页，回到 Regravity 的「供应商和模型」选择模型。', 'Signed in to ChatGPT', 'Your subscription is authorized. Close this tab and choose a model in Regravity under Providers and models.'],
  limited: ['ChatGPT 已登录，订阅尚未授权', '可以关闭此页。在 Regravity 的「供应商和模型」中点「重新授权」，允许使用订阅额度。', 'Signed in without subscription access', 'Close this tab. In Regravity, open Providers and models and choose Reauthorize to grant subscription access.'],
  denied: ['本次 ChatGPT 授权已取消', '可以关闭此页。需要连接时，请在 Regravity 中重新发起授权。', 'ChatGPT authorization canceled', 'Close this tab. You can start authorization again in Regravity.'],
  duplicate: ['这个 ChatGPT 账号已经添加', '可以关闭此页，在 Regravity 中选择已有账号。要添加另一个账号，请在授权时选择其他账号。', 'This ChatGPT account is already connected', 'Close this tab and select the existing account in Regravity. To add another account, select it during authorization.'],
  failed: ['ChatGPT 登录未完成', '请返回 Regravity 的「供应商和模型」查看原因并重试。', 'ChatGPT sign-in did not finish', 'Return to Providers and models in Regravity for the error details and try again.']
};

function beginAuthFeedback(response, languages = '') {
  const chinese = /^zh\b/i.test(languages);
  const lang = chinese ? 'zh-CN' : 'en';
  const copy = state => messages[state].slice(chinese ? 0 : 2, chinese ? 2 : 4);
  const [heading, detail] = copy('pending');
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Content-Security-Policy', `default-src 'none'; script-src 'sha256-${hash(scrub)}'; style-src 'sha256-${hash(style)}'; base-uri 'none'; frame-ancestors 'none'`);
  response.write(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Regravity · ChatGPT</title><style>${style}</style><script>${scrub}</script><main><header>Regravity</header><section id="pending"><h1>${heading}</h1><p>${detail}</p></section>`);
  return state => {
    const [title, next] = copy(state);
    const tone = state === 'success' ? 'success' : state === 'failed' ? 'failure' : 'warning';
    response.end(`<section id="result" class="${tone}" role="status"><h1>${title}</h1><p>${next}</p></section></main></html>`);
  };
}
module.exports = { beginAuthFeedback };
