'use strict';

// The host persists thoughtSignature with a function call. Protect the Responses
// replay data there and recover it only for the account and model that produced it.
const prefix = Buffer.from('regravity-chatgpt-v1:');
// Google's documented placeholder for function calls imported from another model.
const foreignCall = Buffer.from('skip_thought_signature_validator').toString('base64');
function protect(parts, owner, encryption) {
  for (const part of parts) {
    if (part.functionCall && part.thoughtSignature) {
      const state = JSON.stringify({ owner, signature: part.thoughtSignature });
      part.thoughtSignature = Buffer.concat([prefix, encryption.encryptString(state)]).toString('base64');
    }
  }
}
function restore(contents, owner, encryption) {
  let changed = false;
  for (const entry of contents || []) {
    for (const part of entry.parts || []) {
      if (typeof part.thoughtSignature !== 'string') continue;
      const bytes = Buffer.from(part.thoughtSignature, 'base64');
      if (!bytes.subarray(0, prefix.length).equals(prefix)) continue;
      delete part.thoughtSignature;
      changed = true;
      if (encryption) {
        const state = JSON.parse(encryption.decryptString(bytes.subarray(prefix.length)));
        if (state.owner === owner) part.thoughtSignature = state.signature;
      } else if (part.functionCall) {
        part.thoughtSignature = foreignCall;
      }
    }
  }
  return changed;
}
// A tool result continues the previous model request even if the active account
// changed while the host was running the tool. A fresh user message starts a turn.
function toolAccount(contents, encryption) {
  let awaitingCall = false;
  for (const message of [...(contents || [])].reverse()) {
    const parts = message.parts || [];
    if (parts.some(p => p.functionResponse)) { awaitingCall = true; continue; }
    if (!awaitingCall || message.role === 'user') break;
    for (const part of parts) {
      if (!part.functionCall || !part.thoughtSignature) continue;
      const bytes = Buffer.from(part.thoughtSignature, 'base64');
      if (bytes.subarray(0, prefix.length).equals(prefix)) {
        const state = JSON.parse(encryption.decryptString(bytes.subarray(prefix.length)));
        return JSON.parse(state.owner)[0];
      }
    }
    if (parts.some(p => p.functionCall)) break;
  }
}
module.exports = { protect, restore, toolAccount };
