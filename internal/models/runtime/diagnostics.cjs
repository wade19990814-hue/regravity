'use strict';
const messages = require('../../../frontend/dist/provider-diagnostics.js');
let appLocale = 'en';

function setAppLocale(locale) { appLocale = locale; }
function text(key, params) { return messages.format(appLocale, {key, params}); }

// Keep the rendered message for chat, native dialogs and older setup windows.
// The setup window renders the same diagnostic in its independently chosen language.
function providerError(key, {params, detail, code = key} = {}) {
  const diagnostic = {key, params, detail};
  return Object.assign(new Error(messages.format(appLocale, diagnostic)), {code, diagnostic});
}
module.exports = {setAppLocale, text, providerError};
