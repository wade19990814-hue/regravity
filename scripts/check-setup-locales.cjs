'use strict';

// Fast static check for setup UI localization parity and repository-wide LF line endings.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'frontend/dist');

const decodeHtml = text => text
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&#39;/g, "'");

const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const jsFiles = fs.readdirSync(distDir)
  .filter(name => name.endsWith('.js') && name !== 'setup-locales.js' && name !== 'provider-diagnostics.js')
  .sort();

const usedKeys = new Set();
for (const attr of ['data-en', 'data-en-title', 'data-en-placeholder', 'data-en-aria-label']) {
  const re = new RegExp(attr + '="([^"]+)"', 'g');
  for (const match of html.matchAll(re)) usedKeys.add(decodeHtml(match[1]));
}
for (const file of jsFiles) {
  const src = fs.readFileSync(path.join(distDir, file), 'utf8');
  for (const match of src.matchAll(/\blabel\(\s*'[^']*'\s*,\s*'([^']+)'/g)) usedKeys.add(match[1]);
  for (const match of src.matchAll(/\blabel\(\s*"[^"]*"\s*,\s*"([^"]+)"/g)) usedKeys.add(match[1]);
  for (const match of src.matchAll(/\blabel\(\s*'[^']*'\s*,\s*"([^"]+)"/g)) usedKeys.add(match[1]);
  for (const match of src.matchAll(/\blabel\(\s*"[^"]*"\s*,\s*'([^']+)'/g)) usedKeys.add(match[1]);
  if (file === 'app.js') {
    const mapMatch = src.match(/var englishMessages = (\{[\s\S]*?\n  \});/);
    if (mapMatch) {
      const englishMessages = JSON.parse(mapMatch[1]);
      for (const val of Object.values(englishMessages)) usedKeys.add(val);
    }
  }
}

const expectedPatchLangs = new Set(['en', ...fs.readdirSync(path.join(root, 'assets/locales'))
  .filter(name => name.endsWith('.json') && name !== 'locale.schema.json')
  .map(name => path.basename(name, '.json'))]);
const expectedSetupLangs = new Set([...expectedPatchLangs].filter(lang => lang !== 'en' && lang !== 'zh-CN'));

const locSrc = fs.readFileSync(path.join(distDir, 'setup-locales.js'), 'utf8');
const setupMessages = new Function(locSrc + '\nreturn setupMessages;')();
const langs = Object.keys(setupMessages);
const errors = [];

const missingSetupLangs = [...expectedSetupLangs].filter(lang => !Object.hasOwn(setupMessages, lang)).sort();
const unexpectedSetupLangs = langs.filter(lang => !expectedSetupLangs.has(lang)).sort();
if (missingSetupLangs.length || unexpectedSetupLangs.length) {
  errors.push(`frontend/dist/setup-locales.js: language ID mismatch (missing: ${missingSetupLangs.join(', ') || 'none'}; unexpected: ${unexpectedSetupLangs.join(', ') || 'none'})`);
}

const baselineLang = langs[0];
const baselineMap = setupMessages[baselineLang] || {};
const baselineKeys = Object.keys(baselineMap);

for (const lang of langs) {
  const table = setupMessages[lang];
  const missingUsed = [...usedKeys].filter(key => !Object.hasOwn(table, key) || !String(table[key] || '').trim());
  if (missingUsed.length) {
    errors.push(`${lang}: missing ${missingUsed.length} setup UI key(s): ${missingUsed.slice(0, 5).join(', ')}`);
  }
  const extraKeys = Object.keys(table).filter(key => !Object.hasOwn(baselineMap, key));
  const lackingKeys = baselineKeys.filter(key => !Object.hasOwn(table, key));
  if (extraKeys.length || lackingKeys.length) {
    errors.push(`${lang}: key parity mismatch vs ${baselineLang} (+${extraKeys.length} / -${lackingKeys.length})`);
  }
}

// Check for unused / orphaned keys left behind in setup-locales.js after UI removals.
const decodeJsUnicode = text => text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
const normalizedDistSource = decodeHtml(html) + '\n' + jsFiles
  .map(file => decodeJsUnicode(fs.readFileSync(path.join(distDir, file), 'utf8')))
  .join('\n');
const dynamicSetupLocaleKeys = new Set();
const unusedSetupKeys = baselineKeys.filter(
  key => !usedKeys.has(key) && !dynamicSetupLocaleKeys.has(key) && !normalizedDistSource.includes(key)
);
if (unusedSetupKeys.length) {
  errors.push(`frontend/dist/setup-locales.js: ${unusedSetupKeys.length} unused key(s): ${unusedSetupKeys.slice(0, 5).join(' | ')}`);
}

// Check standalone plugin app.html inline I18N parity and unused keys.
const pluginAppPath = path.join(root, 'plugins/regravity/server/app.html');
const pluginAppHtml = fs.readFileSync(pluginAppPath, 'utf8');
const pluginI18nMatch = pluginAppHtml.match(/const I18N = (\{[\s\S]*?\n  \});/);
let pluginI18nCount = 0;
if (!pluginI18nMatch) {
  errors.push('plugins/regravity/server/app.html: could not locate inline I18N dictionary');
} else {
  const pluginI18n = new Function('return ' + pluginI18nMatch[1])();
  const enTable = pluginI18n.en || {};
  const zhTable = pluginI18n.zh || {};
  const enKeys = Object.keys(enTable);
  const zhKeys = Object.keys(zhTable);
  pluginI18nCount = enKeys.length;
  const missingZh = enKeys.filter(k => !Object.hasOwn(zhTable, k) || !String(zhTable[k] || '').trim());
  const missingEn = zhKeys.filter(k => !Object.hasOwn(enTable, k) || !String(enTable[k] || '').trim());
  if (missingZh.length) errors.push(`plugins/regravity/server/app.html I18N.zh missing/empty: ${missingZh.slice(0, 5).join(', ')}`);
  if (missingEn.length) errors.push(`plugins/regravity/server/app.html I18N.en missing/empty: ${missingEn.slice(0, 5).join(', ')}`);
  const appWithoutI18n = pluginAppHtml.replace(pluginI18nMatch[0], '');
  // Theme warnings use tr('themeWarnMap_' + code), with codes from the server.
  const themeSource = fs.readFileSync(path.join(root, 'plugins/regravity/server/themes.mjs'), 'utf8');
  const warningPrefix = 'themeWarnMap_';
  const usedThemeWarning = key => key.startsWith(warningPrefix) &&
    appWithoutI18n.includes("tr('themeWarnMap_' +") &&
    themeSource.includes("'" + key.slice(warningPrefix.length) + "'");
  const unusedPluginKeys = enKeys.filter(k => !appWithoutI18n.includes(k) && !usedThemeWarning(k));
  if (unusedPluginKeys.length) {
    errors.push(`plugins/regravity/server/app.html I18N unused key(s): ${unusedPluginKeys.slice(0, 5).join(', ')}`);
  }
}

// Check patch label packs against English and the locale IDs used by the translated guides.
const patchesDir = path.join(root, 'assets/patches');
const patchLabelFiles = fs.readdirSync(patchesDir)
  .filter(name => name.endsWith('-labels.json'))
  .sort();
for (const fileName of patchLabelFiles) {
  const rel = `assets/patches/${fileName}`;
  const data = JSON.parse(fs.readFileSync(path.join(patchesDir, fileName), 'utf8'));
  const patchLangs = Object.keys(data);
  const missingLangs = [...expectedPatchLangs].filter(lang => !Object.hasOwn(data, lang)).sort();
  const unexpectedLangs = patchLangs.filter(lang => !expectedPatchLangs.has(lang)).sort();
  if (missingLangs.length || unexpectedLangs.length) {
    errors.push(`${rel}: language ID mismatch (missing: ${missingLangs.join(', ') || 'none'}; unexpected: ${unexpectedLangs.join(', ') || 'none'})`);
    continue;
  }
  const enKeys = Object.keys(data.en);
  for (const lang of patchLangs) {
    const table = data[lang];
    const missing = enKeys.filter(k => !Object.hasOwn(table, k) || !String(table[k] || '').trim());
    const extra = Object.keys(table).filter(k => !Object.hasOwn(data.en, k));
    if (missing.length || extra.length) {
      errors.push(`${rel} (${lang}): key parity mismatch vs en (missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'})`);
    }
  }
}

// Syntax-check injected client overlay fragments (assets/patches/*.jsfrag).
const jsfragFiles = fs.readdirSync(patchesDir)
  .filter(name => name.endsWith('.jsfrag'))
  .sort();
for (const fileName of jsfragFiles) {
  const rel = `assets/patches/${fileName}`;
  const src = fs.readFileSync(path.join(patchesDir, fileName), 'utf8');
  try {
    new vm.Script(src, { filename: rel });
  } catch (err) {
    errors.push(`${rel}: JS syntax error: ${err.message}`);
  }
}

// Check LF line endings across all tracked text files.
const textExts = new Set([
  '.go', '.js', '.cjs', '.mjs', '.html', '.css', '.json', '.md',
  '.ps1', '.yml', '.yaml', '.txt', '.svg', '.jsfrag', '.cssfrag', '.schema',
]);
const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
  .trim()
  .split(/\r?\n/)
  .filter(Boolean);
const crlfFiles = [];
for (const rel of tracked) {
  const ext = path.extname(rel).toLowerCase();
  if (!textExts.has(ext) && !['VERSION', 'LICENSE', '.gitattributes', '.gitignore'].includes(rel)) continue;
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  if (fs.readFileSync(full).includes(0x0d)) crlfFiles.push(rel);
}
if (crlfFiles.length) {
  errors.push(`CRLF line endings found in ${crlfFiles.length} file(s): ${crlfFiles.slice(0, 10).join(', ')}`);
}

// Glossary lint: guard against drifted terminology across UI surfaces.
const glossaryRules = [
  {
    files: ['assets/patches/pins-labels.json', 'frontend/dist/index.html', 'plugins/regravity/server/app.html'],
    pattern: /取消图钉/,
    message: 'Use "取消钉住" instead of "取消图钉" (see docs/design-principles.md Glossary)',
  },
  {
    files: ['frontend/dist/index.html', 'plugins/regravity/server/app.html', 'plugins/regravity/README.zh-CN.md'],
    pattern: /压缩防失忆/,
    message: 'Use "压缩防遗忘" instead of "压缩防失忆" (see docs/design-principles.md Glossary)',
  },
  {
    files: ['frontend/dist/index.html'],
    pattern: /data-en="Network Check"/,
    message: 'Use sentence case "Network check" instead of "Network Check"',
  },
  {
    files: ['frontend/dist/netcheck.js', 'plugins/regravity/server/netcheck.mjs', 'plugins/regravity/server/app.html'],
    pattern: /Regravity Network Check \(Redacted\)|netcheckTitle\s*:\s*['"]Network Check['"]/,
    message: 'Use sentence case "Network check" instead of "Network Check" (see docs/design-principles.md Glossary)',
  },
];
for (const rule of glossaryRules) {
  for (const rel of rule.files) {
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) continue;
    const text = fs.readFileSync(full, 'utf8');
    if (rule.pattern.test(text)) {
      errors.push(`${rel}: ${rule.message}`);
    }
  }
}

if (errors.length) {
  throw new Error(errors.join('\n'));
}

console.log(`Checked setup-locales.js (${usedKeys.size} used / ${baselineKeys.length} total keys across ${langs.length} languages), plugin I18N (${pluginI18nCount} keys), ${patchLabelFiles.length} patch label packs (${expectedPatchLangs.size} languages each), ${jsfragFiles.length} jsfrag overlays, and LF endings (${tracked.length} tracked files).`);
