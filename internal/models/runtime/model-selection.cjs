'use strict';

const {createHash} = require('node:crypto');

function subscriptionModel(entry) {
  const model = entry.slug;
  const label = entry.display_name?.trim() || model;
  const displayName = label.replace(/^gpt-(\d+(?:\.\d+)*)(?:-| )(sol|astra|terra|luna)$/i,
    (_, version, family) => 'GPT-' + version + ' ' + family[0].toUpperCase() + family.slice(1).toLowerCase());
  const levels = (entry.supported_reasoning_levels || []).map(level => level.effort)
    .filter(effort => typeof effort === 'string' && /^[a-z][a-z0-9_]{0,24}$/.test(effort));
  const fastTier = entry.service_tiers?.find(t => t?.id === 'priority' || t?.id === 'fast');
  const speedMultiplier = fastTier?.description?.match(/^\s*(\d+(?:\.\d+)?)\s*[x×]\s+speed\b/i)?.[1];
  return {id: createHash('sha256').update(model).digest('hex'), model, displayName, authType: 'siwc',
    supportsFast: !!fastTier || entry.additional_speed_tiers?.includes('fast') === true, speedMultiplier,
    reasoningEfforts: [...new Set(levels)], defaultEffort: entry.default_reasoning_level, contextTokens: entry.context_window};
}

// The installed set may include models no longer returned by discovery.
// Keep their stored metadata when retained, and allow removing them.
function selectModels(ids, available, installed) {
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length)
    throw Error('模型选择无效，请刷新列表后重试。');
  const known = new Map([...installed, ...available].map(row => [row.model, row]));
  return ids.map(id => {
    if (!known.has(id)) throw Error('模型列表已变更，请重新获取。');
    return known.get(id);
  });
}
function readSelection(rows) {
  const effort = value => typeof value === 'string' && /^[a-z][a-z0-9_]{0,24}$/.test(value);
  if (!Array.isArray(rows) || !rows.every(row => row?.authType === 'siwc' &&
      typeof row.model === 'string' && row.model.length > 0 && row.model.length <= 200 &&
      row.id === createHash('sha256').update(row.model).digest('hex') &&
      row.baseUrl === undefined && row.apiKey === undefined &&
      (row.displayName == null || typeof row.displayName === 'string') &&
      (row.defaultEffort == null || effort(row.defaultEffort)) &&
      (row.contextTokens == null || Number.isSafeInteger(row.contextTokens)) &&
      (row.reasoningEfforts == null || (Array.isArray(row.reasoningEfforts) && row.reasoningEfforts.every(effort)))) ||
      new Set(rows.map(row => row.id)).size !== rows.length)
    throw Error('订阅模型配置无效，请重新选择模型。');
  return rows;
}
module.exports = { selectModels, subscriptionModel, readSelection };
