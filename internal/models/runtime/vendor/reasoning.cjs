'use strict';

const STANDARD = ['low', 'medium', 'high'];
const EXTENDED = [...STANDARD, 'xhigh'];
const MAXIMUM = [...EXTENDED, 'max'];
const validEffort = value => typeof value === 'string' && /^[a-z][a-z0-9_]{0,24}$/.test(value);

const CLAUDE_THINKING = ['none', ...STANDARD, 'max'];
const CLAUDE_THINKING_PATTERN = /^claude-(?:3[.-]7-sonnet|(?:sonnet|opus)-[4-9]|haiku-(?:4[.-][5-9]|[5-9])|[4-9](?:[.-]\d+)?-(?:sonnet|opus|haiku))(?:$|[.-])/;

// The standard OpenAI and Anthropic model lists do not include reasoning capabilities.
// Use documented families only; provider-reported levels override these defaults.
function knownEfforts(model) {
  const family = model.replace(/-\d{4}-\d{2}-\d{2}$/, '');
  switch (family) {
    case 'gpt-6.2-astra':
    case 'gpt-6.2-sol':
    case 'gpt-6.1-sol':
    case 'gpt-6-astra': return MAXIMUM;
    case 'gpt-6.1-terra':
    case 'gpt-6-sol':
    case 'gpt-6-luna':
    case 'gpt-5.6':
    case 'gpt-5.6-sol':
    case 'gpt-5.6-terra':
    case 'gpt-5.6-luna': return ['none', ...MAXIMUM];
    case 'gpt-5.5':
    case 'gpt-5.4':
    case 'gpt-5.2': return ['none', ...EXTENDED];
    case 'gpt-5':
    case 'gpt-5-mini':
    case 'gpt-5-nano': return ['minimal', ...STANDARD];
    case 'o3':
    case 'o3-mini':
    case 'o4-mini': return STANDARD;
    default: break;
  }
  const claude = model.toLowerCase().replace(/-(?:\d{8}|latest)$/, '');
  if (CLAUDE_THINKING_PATTERN.test(claude)) return CLAUDE_THINKING;
  return [];
}

function customEfforts(model) {
  const known = knownEfforts(model.replace(/^(?:openai|anthropic)\//i, ''));
  return known.length ? known : STANDARD;
}

function reasoningVariants(connection) {
  const model = connection.model;
  const id = model.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'external-model';
  const reported = connection.reasoningEfforts ?? knownEfforts(model);
  const efforts = connection.authType === 'siwc' ? reported.filter(effort => effort !== 'ultra') : reported;
  return [
    { id, label: model },
    ...efforts.map(effort => ({ id: id + '-' + effort, label: model + ' · ' + effort, effort })),
  ];
}

module.exports = { customEfforts, reasoningVariants, validEffort };
