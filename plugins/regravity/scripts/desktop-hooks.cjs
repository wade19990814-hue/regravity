'use strict';

// Only the running plugin defers to a matching desktop handler. A plugin
// directory on disk says nothing about whether Antigravity enabled it.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const config = path.join(os.homedir(), '.gemini', 'config');

function readConfig(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(config, file), 'utf8'));
  } catch {
    return null;
  }
}

function registered(handlers, name) {
  const script = 'hooks/' + name + '.cjs';
  const wrapper = 'hooks/' + name + '.cmd';
  return Array.isArray(handlers) && handlers.some(h =>
    h?.type === 'command' && (h.command === 'node ' + script ||
      (h.command === wrapper && fs.existsSync(path.join(config, wrapper))))
  ) && fs.statSync(path.join(config, script), { throwIfNoEntry: false })?.isFile();
}

exports.handlesMemory = function () {
  const entry = readConfig('hooks.json')?.['regravity-compact-rehydrate'];
  return entry?.enabled !== false && registered(entry?.PreInvocation, 'regravity_compact_rehydrate');
};

exports.handlesGuard = function (tool, setting) {
  const entry = readConfig('hooks.json')?.['regravity-safety-guard'];
  if (entry?.enabled === false || !Array.isArray(entry?.PreToolUse)) return false;
  return entry.PreToolUse.some(group =>
    typeof group?.matcher === 'string' && group.matcher.split('|').includes(tool) &&
    registered(group.hooks, 'regravity_safety_guard')
  ) && readConfig('hooks/regravity_hooks_settings.json')?.[setting] === true &&
    // An older or edited desktop guard may not recognize the same operations.
    fs.readFileSync(path.join(config, 'hooks/regravity_safety_guard.cjs'))
      .equals(fs.readFileSync(path.join(__dirname, 'safety_guard.cjs')));
};
