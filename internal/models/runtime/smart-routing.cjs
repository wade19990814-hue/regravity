'use strict';

const { normalizeRoutingConfig, isCompatibleWithExternal, parseTargetKey } = require('./fallback.cjs');

// Strict read-only allowlist for research/exploration subagents,
// including Antigravity's side-effect-free subagent messaging/status tools.
const READ_ONLY_TOOLS = new Set([
  'read_file',
  'view_file',
  'view_file_content',
  'view_file_outline',
  'view_code_item',
  'list_code_definitions',
  'read_notebook',
  'grep_search',
  'grep_files',
  'grep',
  'rg',
  'ripgrep',
  'find_by_name',
  'find_files',
  'find_in_files',
  'glob',
  'list_dir',
  'ls',
  'list_files',
  'search_files',
  'codebase_search',
  'semantic_search',
  'symbol_search',
  'search_web',
  'web_search',
  'read_url_content',
  'fetch_url',
  'web_fetch',
  'list_resources',
  'read_resource',
  'read_lints',
  'get_diagnostics',
  'git_status',
  'git_diff',
  'git_log',
  'git_show',
  'send_message',
  'read_board',
  'update_focus',
  'update_steps',
  'list_plugin_accounts',
  'search_marketplace',
]);

// Core codebase/web search & file-read tools; at least one must be declared
// before classifying a request as a read-only research subagent.
const RESEARCH_CORE_TOOLS = new Set([
  'read_file',
  'view_file',
  'view_file_content',
  'view_file_outline',
  'view_code_item',
  'list_code_definitions',
  'grep_search',
  'grep_files',
  'grep',
  'rg',
  'ripgrep',
  'find_by_name',
  'find_files',
  'find_in_files',
  'glob',
  'list_dir',
  'ls',
  'list_files',
  'search_files',
  'codebase_search',
  'semantic_search',
  'symbol_search',
  'search_web',
  'web_search',
  'read_url_content',
]);

// Explicit write, execution, orchestration, and browser mutation tools.
const FILE_WRITE_OR_ORCHESTRATION_TOOLS = new Set([
  'edit_file',
  'write_file',
  'write_to_file',
  'replace_file_content',
  'multi_replace_file_content',
  'patch_file',
  'apply_patch',
  'delete_file',
  'remove_file',
  'move_file',
  'rename_file',
  'create_file',
  'invoke_subagent',
  'define_subagent',
  'manage_subagents',
  'run_workflow',
  'swarm',
  'generate_image',
  'notebook_edit',
]);

// Antigravity 2.40+ runs the built-in read-only `research` subagent inside a
// read-only sandbox that declares `run_command` / `manage_task` / `schedule` /
// `call_mcp_tool` and inherited `mcp_*` tools alongside `send_message`, while
// omitting all file-write and orchestration tools.
const SANDBOXED_RESEARCH_SUBAGENT_TOOLS = new Set([
  'run_command',
  'manage_task',
  'schedule',
  'call_mcp_tool',
]);

const WRITE_OR_EXEC_TOOLS = new Set([
  ...FILE_WRITE_OR_ORCHESTRATION_TOOLS,
  'run_command',
  'execute_command',
  'exec_command',
  'shell',
  'bash',
  'powershell',
  'terminal',
  'send_command_input',
  'command_status',
  'schedule',
  'manage_task',
]);

const AUXILIARY_REQUEST_TYPE_RE = /(?:^|[^a-z])(?:title(?:_?gen(?:eration)?)?|generate_?title|chat_?title|conv(?:ersation)?_?title|session_?title|summar(?:y|ize|ization)|commit(?:_?message)?|context_?check|compact(?:ion)?|condense|auxiliary)(?:$|[^a-z])/i;

const AUXILIARY_SYSTEM_PATTERNS = [
  /(?:generate|create|write|produce|suggest|provide|output|return)\s+(?:a\s+)?(?:(?:short|brief|concise|descriptive|accurate|clear|single[- ]line|one[- ]line|\d+[- ]?(?:to[- ]?\d+\s+)?words?)\s+)*(?:conversation|chat|session|thread|task)?\s*title\b/i,
  /\b(?:conversation|chat|session|thread)\s+title\s+(?:generator|generation|assistant)\b/i,
  /(?:summarize|condense|compact|compress)\s+(?:the\s+|this\s+)?(?:(?:preceding|above|following|current|entire)\s+)?(?:conversation|chat|session|dialogue|history|context|transcript|messages)\b/i,
  /\b(?:conversation|chat|session|context)\s+(?:summary|summarizer|summarization|compaction)\b/i,
  /(?:generate|create|write|produce)\s+(?:a\s+)?(?:(?:concise|brief|short|structured)\s+)?summary\s+of\s+(?:the\s+|this\s+)?(?:conversation|chat|session|history|context|changes|diff)\b/i,
  /(?:generate|create|write|draft|suggest|produce)\s+(?:a\s+)?(?:(?:concise|brief|short|clear|conventional)\s+)*(?:git\s+)?commit\s+message\b/i,
  /\bgit\s+commit\s+message\s+(?:generator|assistant)\b/i,
  /生成(?:简短|简洁|一个|对话|会话|聊天)*标题/,
  /总结(?:以上|上述|当前|本次|这段)?(?:对话|会话|聊天|上下文)/,
  /生成(?:一条|一个|简洁的)?\s*(?:git\s*)?提交(?:信息|消息|说明)/i,
];

function normalizeToolName(name) {
  return typeof name === 'string' ? name.trim().toLowerCase() : '';
}

function isWriteOrExecTool(name) {
  const lower = normalizeToolName(name);
  if (!lower) return false;
  return WRITE_OR_EXEC_TOOLS.has(lower) || lower.startsWith('browser_');
}

function extractSystemText(systemInstruction) {
  if (!systemInstruction) return '';
  if (typeof systemInstruction === 'string') return systemInstruction;
  if (Array.isArray(systemInstruction.parts)) {
    return systemInstruction.parts
      .map(part => (typeof part?.text === 'string' ? part.text : ''))
      .join('\n');
  }
  return '';
}

function isFileWriteOrOrchestrationTool(name) {
  const lower = normalizeToolName(name);
  if (!lower) return false;
  return FILE_WRITE_OR_ORCHESTRATION_TOOLS.has(lower) || lower.startsWith('browser_');
}

function isSandboxedResearchTool(name) {
  const lower = normalizeToolName(name);
  if (!lower) return false;
  return READ_ONLY_TOOLS.has(lower) || SANDBOXED_RESEARCH_SUBAGENT_TOOLS.has(lower) || /^mcp[_:-]/i.test(lower);
}

function hasDisallowedHistoryCall(contents, allowFn) {
  for (const content of contents || []) {
    for (const part of content?.parts || []) {
      const name = part?.functionCall?.name;
      if (!name) continue;
      const lower = normalizeToolName(name);
      if (!allowFn(lower)) return true;
    }
  }
  return false;
}

function hasAnyToolActivityInHistory(contents) {
  for (const content of contents || []) {
    for (const part of content?.parts || []) {
      if (part?.functionCall || part?.functionResponse) return true;
    }
  }
  return false;
}

function isAuxiliaryRequestType(requestType) {
  if (typeof requestType !== 'string' || !requestType.trim()) return false;
  const snake = requestType.trim().replace(/([a-z])([A-Z])/g, '$1_$2');
  return AUXILIARY_REQUEST_TYPE_RE.test(snake);
}

function isAuxiliarySystemInstruction(systemInstruction) {
  const text = extractSystemText(systemInstruction).trim();
  if (!text) return false;
  return AUXILIARY_SYSTEM_PATTERNS.some(pattern => pattern.test(text));
}

function classifySubtask(envelope) {
  if (!envelope || typeof envelope !== 'object') return 'main';
  const request = envelope.request && typeof envelope.request === 'object' ? envelope.request : {};
  const tools = Array.isArray(request.tools) ? request.tools : [];
  const contents = Array.isArray(request.contents) ? request.contents : [];

  if (tools.length > 0) {
    const names = [];
    for (const group of tools) {
      if (!group || typeof group !== 'object' || !Array.isArray(group.functionDeclarations)) {
        return 'main';
      }
      if (group.googleSearch || group.googleSearchRetrieval || group.codeExecution || group.urlContext) {
        return 'main';
      }
      for (const decl of group.functionDeclarations) {
        const lower = normalizeToolName(decl?.name);
        if (!lower) return 'main';
        names.push(lower);
      }
    }
    if (!names.length) return 'main';
    if (!names.some(name => RESEARCH_CORE_TOOLS.has(name))) return 'main';
    if (names.every(name => !isWriteOrExecTool(name) && READ_ONLY_TOOLS.has(name))) {
      // Cache-safe guard: never reroute a conversation that previously used write/exec tools.
      if (hasDisallowedHistoryCall(contents, lower => !isWriteOrExecTool(lower) && READ_ONLY_TOOLS.has(lower))) return 'main';
      return 'research';
    }
    // Sandboxed read-only subagent (e.g. Antigravity 2.40+ `research` subagent):
    // must be a subagent (`send_message`), declare zero file-write/orchestration/browser tools,
    // and only declare read-only, sandboxed helper, or inherited MCP tools.
    if (names.includes('send_message') &&
        !names.some(isFileWriteOrOrchestrationTool) &&
        names.every(isSandboxedResearchTool)) {
      if (hasDisallowedHistoryCall(contents, lower => !isFileWriteOrOrchestrationTool(lower) && isSandboxedResearchTool(lower))) {
        return 'main';
      }
      return 'research';
    }
    return 'main';
  }

  // Auxiliary tasks have no tools, are not multi-turn user chats, and carry an explicit signal.
  if (contents.length <= 2 && !hasAnyToolActivityInHistory(contents)) {
    if (isAuxiliaryRequestType(envelope.requestType) || isAuxiliarySystemInstruction(request.systemInstruction)) {
      return 'auxiliary';
    }
  }

  return 'main';
}

function resolveSmartRoute(envelope, routingConfig) {
  const cfg = normalizeRoutingConfig(routingConfig);
  if (!cfg.smartRoutingEnabled) return '';
  const subtask = classifySubtask(envelope);
  const target = subtask === 'research' ? cfg.researchRoute
    : subtask === 'auxiliary' ? cfg.auxiliaryRoute
    : '';
  if (!target) return '';
  const parsed = parseTargetKey(target);
  if (!parsed) return '';
  if (parsed.isExternal && !isCompatibleWithExternal(envelope?.request).ok) {
    return '';
  }
  return target;
}

function resolveSmartRouteDetail(envelope, routingConfig) {
  const cfg = normalizeRoutingConfig(routingConfig);
  if (!cfg.smartRoutingEnabled) return null;
  const subtask = classifySubtask(envelope);
  const target = subtask === 'research' ? cfg.researchRoute
    : subtask === 'auxiliary' ? cfg.auxiliaryRoute
    : '';
  if (!target) return null;
  const parsed = parseTargetKey(target);
  if (!parsed) return null;
  if (parsed.isExternal && !isCompatibleWithExternal(envelope?.request).ok) {
    return null;
  }
  return { subtask, target };
}

function diagnoseSmartRouteSkip(envelope, routingConfig) {
  const cfg = normalizeRoutingConfig(routingConfig);
  if (!cfg.smartRoutingEnabled || (!cfg.researchRoute && !cfg.auxiliaryRoute)) return null;
  if (!envelope || typeof envelope !== 'object') return null;
  const request = envelope.request && typeof envelope.request === 'object' ? envelope.request : {};
  const tools = Array.isArray(request.tools) ? request.tools : [];
  const contents = Array.isArray(request.contents) ? request.contents : [];

  if (tools.length > 0 && cfg.researchRoute) {
    const names = [];
    for (const group of tools) {
      if (!group || typeof group !== 'object' || !Array.isArray(group.functionDeclarations)) return null;
      if (group.googleSearch || group.googleSearchRetrieval || group.codeExecution || group.urlContext) return null;
      for (const decl of group.functionDeclarations) {
        const lower = normalizeToolName(decl?.name);
        if (!lower) return null;
        names.push(lower);
      }
    }
    const isSubagent = names.includes('send_message') && !names.some(isFileWriteOrOrchestrationTool);
    if (!names.length || !names.some(n => RESEARCH_CORE_TOOLS.has(n))) {
      return null;
    }
    if (!isSubagent && names.some(isWriteOrExecTool)) {
      return null;
    }
    const unknown = names.find(n => (isSubagent ? !isSandboxedResearchTool(n) : !READ_ONLY_TOOLS.has(n)));
    if (unknown) {
      const safeTool = /^mcp[_:-]/i.test(unknown) ? 'mcp' : (/^[a-z0-9_.-]{1,64}$/i.test(unknown) ? unknown : 'custom');
      return { count: names.length, tag: 'tool:' + safeTool };
    }
    return null;
  }

  if (tools.length === 0 && cfg.auxiliaryRoute && contents.length <= 2 && !hasAnyToolActivityInHistory(contents)) {
    const rawType = typeof envelope.requestType === 'string' ? envelope.requestType.trim().toLowerCase() : '';
    if (rawType && !/^(?:agent|chat|conversation|main|user)$/.test(rawType) &&
        /^[a-z0-9_.-]{1,64}$/.test(rawType) && !isAuxiliaryRequestType(rawType) &&
        !isAuxiliarySystemInstruction(request.systemInstruction)) {
      return { count: 0, tag: 'type:' + rawType };
    }
  }

  return null;
}

module.exports = {
  classifySubtask,
  resolveSmartRoute,
  resolveSmartRouteDetail,
  diagnoseSmartRouteSkip,
  READ_ONLY_TOOLS,
  RESEARCH_CORE_TOOLS,
  WRITE_OR_EXEC_TOOLS,
};
