'use strict';
const {providerError} = require('./diagnostics.cjs');

const {createHash} = require('node:crypto');
const validEffort = value => typeof value === 'string' && /^[a-z][a-z0-9_]{0,24}$/.test(value);

function subscriptionModel(entry, saved) {
  const model = entry.slug;
  const label = (typeof entry.display_name === 'string' && entry.display_name.trim()) || model;
  const displayName = label.replace(/^gpt-(\d+(?:\.\d+)*)(?:-| )(sol|astra|terra|luna)$/i,
    (_, version, family) => 'GPT-' + version + ' ' + family[0].toUpperCase() + family.slice(1).toLowerCase());
  const reported = entry.supported_reasoning_levels;
  const levels = Array.isArray(reported) ? reported.map(level => level?.effort).filter(validEffort) : [];
  // An explicit empty list removes old variants. A partial catalogue cannot do that reliably.
  const keepSaved = saved && (!Array.isArray(reported) || levels.length !== reported.length);
  const reasoningEfforts = keepSaved ? saved.reasoningEfforts : [...new Set(levels)];
  const fastTier = Array.isArray(entry.service_tiers) && entry.service_tiers.find(t => t?.id === 'priority' || t?.id === 'fast');
  const speedMultiplier = typeof fastTier?.description === 'string'
    ? fastTier.description.match(/^\s*(\d+(?:\.\d+)?)\s*[x×]\s+speed\b/i)?.[1] : undefined;
  const supportsFast = !!fastTier || (Array.isArray(entry.additional_speed_tiers) && entry.additional_speed_tiers.includes('fast'));
  const defaultEffort = validEffort(entry.default_reasoning_level) ? entry.default_reasoning_level
    : keepSaved ? saved.defaultEffort : undefined;
  const contextTokens = Number.isSafeInteger(entry.context_window) && entry.context_window > 1 ? entry.context_window : undefined;
  return {id: createHash('sha256').update(model).digest('hex'), model, displayName, authType: 'siwc',
    supportsFast, speedMultiplier, reasoningEfforts, defaultEffort, contextTokens};
}

// The installed set may include models no longer returned by discovery.
// Keep their stored metadata when retained, and allow removing them.
function selectModels(ids, available, installed) {
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length)
    throw providerError('model_selection');
  const known = new Map([...installed, ...available].map(row => [row.model, row]));
  return ids.map(id => {
    if (!known.has(id)) throw providerError('model_selection');
    return known.get(id);
  });
}
function readSelection(rows) {
  if (!Array.isArray(rows) || !rows.every(row => row?.authType === 'siwc' &&
      typeof row.model === 'string' && row.model.length > 0 && row.model.length <= 200 &&
      row.id === createHash('sha256').update(row.model).digest('hex') &&
      row.baseUrl === undefined && row.apiKey === undefined &&
      (row.displayName == null || typeof row.displayName === 'string') &&
      (row.defaultEffort == null || validEffort(row.defaultEffort)) &&
      (row.contextTokens == null || Number.isSafeInteger(row.contextTokens)) &&
      (row.reasoningEfforts == null || (Array.isArray(row.reasoningEfforts) && row.reasoningEfforts.every(validEffort)))) ||
      new Set(rows.map(row => row.id)).size !== rows.length)
    throw providerError('model_selection');
  return rows;
}
module.exports = { selectModels, subscriptionModel, readSelection };
