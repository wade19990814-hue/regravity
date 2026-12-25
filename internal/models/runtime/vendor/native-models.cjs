'use strict';
const {providerError, atomicWrite} = require('../diagnostics.cjs');
const {iconDetailsFor} = require('../model-icons.cjs');

// Registers saved external connections in the language server's model catalogue.
// Each connection becomes one group of models (one per reasoning effort), each bound to a
// placeholder model enum that the official catalogue does not use. Bindings are persisted so
// a model keeps its enum across restarts.
const fs = require('node:fs');
const { reasoningVariants } = require('./reasoning.cjs');

const MODEL_PREFIX = 'regravity-chatgpt-';
const CUSTOM_PREFIX = 'regravity-custom-';
const externalModel = id => typeof id === 'string' && (id.startsWith(MODEL_PREFIX) || id.startsWith(CUSTOM_PREFIX));
const SLOT_FIRST = 1200;
const SLOT_LAST = 1650;
// A connection's context size is the point where the language server compacts the history.
// The host compacts at maxTokens - max(maxOutputTokens, HOST_OUTPUT_RESERVE), so the catalogue
// declares that much more. Keep the fallback conservative when subscription metadata omits
// context_window so lifting the host's 256K cap cannot overshoot smaller models (e.g. 272K).
const DEFAULT_CONTEXT_TOKENS = 256000;
const CUSTOM_CONTEXT_TOKENS = 8192;
const MIN_CONTEXT_TOKENS = 2;
const MAX_CONTEXT_TOKENS = 10000000;
const OUTPUT_TOKENS = 32768;
const HOST_OUTPUT_RESERVE = 40000;
// OpenAI lists 128K output for GPT-5 and later (GPT-6.2 Sol/Astra checked 2026-11-26).
const GPT_OUTPUT_TOKENS = 128000;

function outputTokensFor(connection, contextTokens) {
  const limit = /^gpt-([5-9]|\d{2,})/i.test(connection.model) ? GPT_OUTPUT_TOKENS : OUTPUT_TOKENS;
  return Math.min(limit, Math.floor(contextTokens / 2));
}

function groupId(connection) {
  return (connection.authType === 'custom' ? CUSTOM_PREFIX : MODEL_PREFIX) + connection.id.replace(/-/g, '').slice(0, 12);
}

function title(text) {
  if (text === 'xhigh') return 'Extra High';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Returns the catalogue variants of one connection. A connection with reasoning efforts is
// shown as a group whose members are `<group>-<effort>`, like the official thinking levels.
function variantsFor(connection) {
  const group = groupId(connection);
  // The picker groups models into families by display name; the host keeps the same model
  // from two providers apart.
  const label = connection.displayName || connection.model;
  const efforts = reasoningVariants(connection).slice(1).map(option => option.effort);
  const isCustom = connection.authType === 'custom';
  const contextWindow = connection.contextTokens || (isCustom ? CUSTOM_CONTEXT_TOKENS : DEFAULT_CONTEXT_TOKENS);
  const outputTokens = outputTokensFor(connection, contextWindow);
  // A service reports its total window. Leave room for the reply when computing
  // the host's history-compaction threshold.
  const iconDetails = iconDetailsFor(connection);
  const base = { connectionId: connection.id, contextTokens: isCustom ? contextWindow - outputTokens : contextWindow, outputTokens, iconDetails };
  if (!efforts.length) return { group, label, efforts, variants: [{ id: group, label, ...base }] };
  const preferred = !isCustom && connection.defaultEffort === 'ultra' ? 'max' : connection.defaultEffort;
  const priorities = isCustom ? [preferred, 'medium'] : ['medium', preferred];
  const defaultEffort = priorities.find(level => efforts.includes(level)) ?? efforts[0];
  return {
    group, label, efforts, defaultEffort,
    variants: efforts.map(effort => ({
      id: `${group}-${effort}`, label: `${label} (${title(effort)})`, ...base,
      effort,
    })),
  };
}

class SlotTable {
  constructor(file) {
    this.file = file;
    this.slots = file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  }

  // Binds every id to a placeholder number outside `reserved`; rebinding happens only when
  // the official catalogue starts using a number.
  assign(ids, reserved, migrations = []) {
    const taken = new Set(reserved);
    const slots = {...this.slots};
    let changed = false;
    // Keep the saved chat/executor selection when the default variant changes its ID.
    for (const [oldId, defaultId] of migrations) {
      if (slots[oldId] !== undefined && slots[defaultId] === undefined) {
        slots[defaultId] = slots[oldId];
        delete slots[oldId];
        changed = true;
      }
    }
    const activeIds = new Set(ids);
    for (const id of ids) {
      const slot = slots[id];
      if (slot !== undefined && !taken.has(slot)) {
        taken.add(slot);
        continue;
      }
      if (slot !== undefined) console.error(`外部模型 ${id} 的编号 M${slot} 已被官方目录占用，改用新编号。`);
      const inUse = new Set(Object.values(slots));
      let chosen;
      for (let number = SLOT_FIRST; number <= SLOT_LAST; number++) {
        if (!taken.has(number) && !inUse.has(number)) {
          chosen = number;
          break;
        }
      }
      if (chosen === undefined) {
        for (const [staleId, staleSlot] of Object.entries(slots)) {
          if (!activeIds.has(staleId) && !taken.has(staleSlot) && staleSlot >= SLOT_FIRST && staleSlot <= SLOT_LAST) {
            delete slots[staleId];
            chosen = staleSlot;
            break;
          }
        }
      }
      if (chosen === undefined) throw providerError('slots_full');
      slots[id] = chosen;
      taken.add(chosen);
      changed = true;
    }
    if (changed && this.file) {
      atomicWrite(this.file, JSON.stringify(slots), { mode: 0o600 });
    }
    this.slots = slots;
    return Object.fromEntries(ids.map(id => [id, slots[id]]));
  }
}

function placeholderNumber(value) {
  const match = /^MODEL_PLACEHOLDER_M(\d+)$/.exec(value || '');
  return match ? Number(match[1]) : undefined;
}

function catalogueEntry(variant, slot) {
  // Use API_PROVIDER_INTERNAL (1) instead of API_PROVIDER_GOOGLE_GEMINI (24):
  // language_server's utils.GetCheckpointConfig caps GOOGLE_VERTEX (3), GOOGLE_GEMINI (24),
  // and ANTHROPIC_VERTEX (26) at 256,000 tokens, whereas API_PROVIDER_INTERNAL falls through
  // to GetDefaultCheckpointConfigForModel (using maxTokens directly) while taking the same
  // CCPA request/provider paths. Re-check ccpa.BuildMediaCapabilities if supportsImages is enabled.
  const entry = {
    displayName: variant.label,
    model: `MODEL_PLACEHOLDER_M${slot}`,
    apiProvider: 'API_PROVIDER_INTERNAL',
    modelProvider: 'MODEL_PROVIDER_GOOGLE',
    supportsImages: false,
    supportsThinking: Boolean(variant.effort),
    recommended: true,
    maxTokens: variant.contextTokens + Math.max(variant.outputTokens, HOST_OUTPUT_RESERVE),
    maxOutputTokens: variant.outputTokens,
  };
  if (variant.iconDetails) entry.iconDetails = variant.iconDetails;
  return entry;
}

// Adds the external models to a fetchAvailableModels response. Connections whose ids clash
// with official models are skipped rather than overriding the official entry.
function injectCatalogue(catalogue, connections, slotTable) {
  const official = catalogue.models || {};
  const reserved = Object.values(official).map(entry => placeholderNumber(entry.model)).filter(Number.isInteger);
  const groups = connections.map(variantsFor).filter(group => {
    const clash = group.variants.some(variant => variant.id in official) || group.group in (catalogue.groupedModels || {});
    if (clash) console.error(`外部模型 ${group.label} 与官方模型重名，已跳过。`);
    return !clash;
  });
  const variants = groups.flatMap(group => group.variants);
  if (!variants.length) return { catalogue, variants: new Map() };
  const withEffort = groups.filter(group => group.efforts.length);
  const migrations = withEffort.map(({group, defaultEffort}) => [group, group + '-' + defaultEffort]);
  for (const {group, defaultEffort} of groups) {
    if (group.startsWith(CUSTOM_PREFIX)) migrations.push([group + '-default', defaultEffort ? group + '-' + defaultEffort : group]);
  }
  const slots = slotTable.assign(variants.map(variant => variant.id), reserved, migrations);
  const models = { ...official };
  for (const variant of variants) models[variant.id] = catalogueEntry(variant, slots[variant.id]);
  const groupedModels = { ...catalogue.groupedModels };
  for (const group of withEffort) {
    groupedModels[group.group] = {
      displayName: group.label,
      defaultThinkingSuffix: group.defaultEffort,
      supportedThinkingLevels: group.efforts.map(effort => ({ thinkingSuffix: effort, thinkingDisplayName: title(effort) })),
    };
  }
  const ids = variants.map(variant => variant.id);
  // The picker shows only the first group of the Recommended sort, so external models join it.
  const agentModelSorts = (catalogue.agentModelSorts || []).map(sort => {
    const [first, ...rest] = sort.groups || [];
    return { ...sort, groups: [{ ...first, modelIds: [...(first?.modelIds || []), ...ids] }, ...rest] };
  });
  return {
    catalogue: { ...catalogue, models, groupedModels, agentModelSorts },
    variants: new Map(variants.map(variant => [variant.id, variant])),
  };
}

// The composer may show just the group name, or the model name with the
// effort outside parentheses. Only use labels that identify a single group.
function subscriptionPickerLabels(catalogue) {
  const owners = new Map(), groups = new Map();
  function register(label, owner) {
    if (!label) return;
    owners.set(label, owners.has(label) && owners.get(label) !== owner ? null : owner);
  }
  for (const [id,group] of Object.entries(catalogue?.groupedModels || {})) {
    register(group.displayName,id);
    for (const level of group.supportedThinkingLevels || []) {
      groups.set(id + '-' + level.thinkingSuffix,id);
      if (group.displayName && level.thinkingDisplayName) register(group.displayName + ' ' + level.thinkingDisplayName,id);
    }
  }
  for (const [id,model] of Object.entries(catalogue?.models || {})) {
    const owner = groups.get(id) || id;
    register(model.displayName,owner);
    register(model.displayName?.replace(/ \(([^()]+)\)$/, ' $1'),owner);
  }
  const labels = new Map();
  for (const [label,owner] of owners) {
    if (!owner?.startsWith(MODEL_PREFIX)) continue;
    if (!labels.has(owner)) labels.set(owner,[]);
    labels.get(owner).push(label);
  }
  return labels;
}

function resolveVariant(modelId, connections) {
  if (!externalModel(modelId)) return undefined;
  for (const connection of connections) {
    const {group, defaultEffort, variants} = variantsFor(connection);
    // Conversations created before Ultra was removed can still request its ID.
    const legacyUltra = connection.authType === 'siwc' && modelId === group + '-ultra';
    if (legacyUltra) {
      const max = variants.find(item => item.effort === 'max');
      if (max) return max;
    }
    const legacyDefault = connection.authType === 'custom' && modelId === group + '-default';
    const id = modelId === group || legacyDefault || legacyUltra ? (defaultEffort ? group + '-' + defaultEffort : group) : modelId;
    const variant = variants.find(item => item.id === id);
    if (variant) return variant;
  }
  return undefined;
}

// Returns a usable context size, or undefined when `value` is not one.
function contextTokensOf(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= MIN_CONTEXT_TOKENS && number <= MAX_CONTEXT_TOKENS ? number : undefined;
}

module.exports = {
  DEFAULT_CONTEXT_TOKENS, CUSTOM_CONTEXT_TOKENS, MIN_CONTEXT_TOKENS, MAX_CONTEXT_TOKENS, MODEL_PREFIX, externalModel, SlotTable, contextTokensOf, groupId, injectCatalogue, resolveVariant, variantsFor, subscriptionPickerLabels,
};
