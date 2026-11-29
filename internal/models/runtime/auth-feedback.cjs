'use strict';
const diagnostics = require('../../../frontend/dist/provider-diagnostics.js');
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
const pageKeys = {
  pending: ['auth_pending', 'auth_pending_detail'],
  success: ['auth_success', 'auth_success_detail'],
  limited: ['auth_limited', 'auth_limited_detail'],
  denied: ['auth_canceled', 'auth_return'],
  duplicate: ['auth_duplicate', 'auth_duplicate_detail'],
  failed: ['auth_failed', 'auth_return']
};

function browserLocale(header) {
  const choices = header.split(',').map(part => {
    const [tag, weight] = part.trim().split(/;\s*q=/i);
    return {tag, weight:weight === undefined ? 1 : Number(weight)};
  }).filter(choice => choice.weight > 0).sort((a,b) => b.weight - a.weight);
  for (const {tag} of choices) {
    try {
      const locale = new Intl.Locale(tag);
      const code = locale.language === 'zh' ? (locale.maximize().script === 'Hant' ? 'zh-Hant' : 'zh-CN')
        : locale.language === 'pt' ? 'pt-BR' : locale.language;
      if (Object.hasOwn(diagnostics.messages.auth_pending, code)) return code;
    } catch { /* Skip wildcards and malformed language tags. */ }
  }
  return 'en';
}

function beginAuthFeedback(response, languages = '') {
  const lang = browserLocale(languages);
  const copy = state => pageKeys[state].map(key => diagnostics.format(lang, {key}));
  const [heading, detail] = copy('pending');
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Content-Security-Policy', `default-src 'none'; script-src 'sha256-${hash(scrub)}'; style-src 'sha256-${hash(style)}'; base-uri 'none'; frame-ancestors 'none'`);
  response.write(`<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Regravity · ChatGPT</title><style>${style}</style><script>${scrub}</script><main><header>Regravity</header><section id="pending"><h1>${heading}</h1><p>${detail}</p></section>`);
  return state => {
    const [title, next] = copy(state);
    const tone = state === 'success' ? 'success' : state === 'failed' ? 'failure' : 'warning';
    response.end(`<section id="result" class="${tone}" role="status"><h1>${title}</h1><p>${next}</p></section></main></html>`);
  };
}
module.exports = { beginAuthFeedback };
