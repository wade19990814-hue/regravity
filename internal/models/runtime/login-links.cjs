'use strict';
const {providerError} = require('./diagnostics.cjs');

async function deliverChatGPT(raw, mode, {issuer, clipboard, shell}) {
  const url = new URL(raw);
  if (url.origin !== issuer || url.username || url.password || url.searchParams.get('response_type') !== 'code')
    throw providerError('login_retry', {detail:'authorization_endpoint'});
  if (mode === 'copy') clipboard.writeText(raw);
  else if (mode === 'browser') await shell.openExternal(raw);
  else throw providerError('login_retry', {detail:'login_mode'});
}

// The Windows host can delegate browser launches to Electron. Only a personal
// Google authorization request from the new profile belongs on the clipboard.
function isGoogleLogin(raw) {
  if (!raw || !URL.canParse(raw)) return false;
  const url = new URL(raw);
  return url.origin === 'https://accounts.google.com' && !url.username && !url.password &&
    ['/o/oauth2/auth', '/o/oauth2/v2/auth'].includes(url.pathname) &&
    url.searchParams.get('response_type') === 'code' && !!url.searchParams.get('state');
}
module.exports = { deliverChatGPT, isGoogleLogin };
