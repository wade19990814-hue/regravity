'use strict';

const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..');
const setupDistDir = path.join(repoRoot, 'frontend', 'dist');
const setupCssPath = path.join(setupDistDir, 'style.css');
const pluginHtmlPath = path.join(repoRoot, 'plugins', 'regravity', 'server', 'app.html');
const setupSharedUiPath = path.join(setupDistDir, 'shared-ui.js');
const pluginSharedUiPath = path.join(repoRoot, 'plugins', 'regravity', 'server', 'shared-ui.js');

function extractRuleBlock(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([\\s\\S]*?)\\n\\s*\\}`, 'm');
  const match = css.match(re);
  if (!match) {
    throw new Error(`Could not find selector block ${selector}`);
  }
  return {
    body: match[1],
    start: match.index,
    end: match.index + match[0].length,
  };
}

function parseTokens(blockBody) {
  const tokens = new Map();
  for (const line of blockBody.split('\n')) {
    const trimmed = line.trim();
    const match = trimmed.match(/^(--[a-z0-9-]+)\s*:\s*([^;]+);$/i);
    if (!match) continue;
    tokens.set(match[1], match[2].trim());
  }
  return tokens;
}

function unwrapHostFallback(value) {
  const match = value.match(/^var\(\s*--[a-z0-9-]+\s*,\s*(.+)\)$/i);
  return match ? match[1].trim() : value.trim();
}

const errors = [];

const setupCss = fs.readFileSync(setupCssPath, 'utf8');
const lightSetupBlock = extractRuleBlock(setupCss, ':root');
const darkSetupBlock = extractRuleBlock(setupCss, ':root[data-resolved-theme="dark"]');

function scanCssLiterals(label, cssText, rootRanges, checkHex) {
  const lines = cssText.split('\n');
  let offset = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineStart = offset;
    offset += line.length + 1;
    if (rootRanges.some(([start, end]) => lineStart >= start && lineStart < end)) continue;
    const stripped = line.replace(/\/\*[\s\S]*?\*\//g, '');
    if (checkHex) {
      const hexMatch = stripped.match(/#[0-9a-fA-F]{3,8}\b/);
      if (hexMatch) {
        errors.push(`${label}:${i + 1}: literal hex color ${hexMatch[0]} outside :root (use a CSS token)`);
      }
    }
    const fsMatch = stripped.match(/font-size\s*:\s*([0-9.]+px)\b/);
    if (fsMatch) {
      errors.push(`${label}:${i + 1}: literal font-size ${fsMatch[1]} outside :root (use var(--fs-*))`);
    }
    const fontShortMatch = stripped.match(/(?:^|[;{\s])font\s*:\s*([^;}\n]+)/);
    if (fontShortMatch) {
      const pxMatch = fontShortMatch[1].match(/\b([0-9.]+px)\b/);
      if (pxMatch) {
        errors.push(`${label}:${i + 1}: literal font size ${pxMatch[1]} in font shorthand outside :root (use font-size: var(--fs-*))`);
      }
    }
    const brMatch = stripped.match(/border-radius\s*:\s*([^;}\n]+)/);
    if (brMatch) {
      const pxMatch = brMatch[1].match(/\b([0-9.]+px)\b/);
      if (pxMatch) {
        errors.push(`${label}:${i + 1}: literal border-radius ${pxMatch[1]} outside :root (use var(--r-*))`);
      }
    }
    const trMatch = stripped.match(/(?:^|[;{\s])transition(?:-duration)?\s*:\s*([^;}\n]+)/);
    if (trMatch) {
      const durMatch = trMatch[1].match(/(?:^|[\s,])((?:0?\.\d+|\d+(?:\.\d+)?)m?s)\b/);
      if (durMatch) {
        errors.push(`${label}:${i + 1}: literal transition duration ${durMatch[1]} outside :root (use var(--dur-*))`);
      }
    }
  }
}

const hostVarPrefixes = ['--color-', '--font-', '--vscode-'];

function collectDefinedVars(texts) {
  const defined = new Set();
  for (const text of texts) {
    for (const match of text.matchAll(/(--[a-z0-9-]+)\s*:/gi)) {
      defined.add(match[1]);
    }
    for (const match of text.matchAll(/setProperty\(\s*['"](--[a-z0-9-]+)['"]/gi)) {
      defined.add(match[1]);
    }
  }
  return defined;
}

function scanUndefinedVars(label, cssText, definedVars) {
  const lines = cssText.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const stripped = lines[i].replace(/\/\*[\s\S]*?\*\//g, '');
    for (const match of stripped.matchAll(/var\(\s*(--[a-z0-9-]+)/gi)) {
      const name = match[1];
      if (definedVars.has(name)) continue;
      if (hostVarPrefixes.some(prefix => name.startsWith(prefix))) continue;
      errors.push(`${label}:${i + 1}: undefined CSS variable ${name}`);
    }
  }
}

// 1. Guard against literal hex colors, font-sizes, border-radii, transition durations, and undefined vars in frontend/dist/*.css.
const setupCssFiles = fs.readdirSync(setupDistDir).filter(name => name.endsWith('.css')).sort();
const setupCssContents = setupCssFiles.map(fileName => [
  fileName,
  fileName === 'style.css' ? setupCss : fs.readFileSync(path.join(setupDistDir, fileName), 'utf8'),
]);
const setupJsTexts = fs.readdirSync(setupDistDir)
  .filter(name => name.endsWith('.js'))
  .map(name => fs.readFileSync(path.join(setupDistDir, name), 'utf8'));
const setupDefinedVars = collectDefinedVars([
  ...setupCssContents.map(([, cssText]) => cssText),
  ...setupJsTexts,
]);
for (const [fileName, cssText] of setupCssContents) {
  const rootRanges = fileName === 'style.css'
    ? [[lightSetupBlock.start, lightSetupBlock.end], [darkSetupBlock.start, darkSetupBlock.end]]
    : [];
  scanCssLiterals(`frontend/dist/${fileName}`, cssText, rootRanges, true);
  scanUndefinedVars(`frontend/dist/${fileName}`, cssText, setupDefinedVars);
}

// 1b. Verify shared-ui.js stays byte-identical between setup window and standalone plugin.
if (!fs.existsSync(setupSharedUiPath) || !fs.existsSync(pluginSharedUiPath)) {
  errors.push('Missing shared-ui.js in frontend/dist or plugins/regravity/server');
} else {
  const setupShared = fs.readFileSync(setupSharedUiPath);
  const pluginShared = fs.readFileSync(pluginSharedUiPath);
  if (!setupShared.equals(pluginShared)) {
    errors.push('frontend/dist/shared-ui.js and plugins/regravity/server/shared-ui.js have drifted; keep them byte-identical');
  }
}

// 2. Verify shared design tokens and scale literals in standalone plugin app.html.
const pluginHtml = fs.readFileSync(pluginHtmlPath, 'utf8');
const styleMatch = pluginHtml.match(/<style>([\s\S]*?)<\/style>/);
if (!styleMatch) {
  throw new Error('Could not find <style> block in plugins/regravity/server/app.html');
}
const pluginCss = styleMatch[1];
const lightPluginBlock = extractRuleBlock(pluginCss, ':root');
const darkPluginBlock = extractRuleBlock(pluginCss, ':root[data-theme="dark"]');

scanCssLiterals(
  'plugins/regravity/server/app.html <style>',
  pluginCss,
  [[lightPluginBlock.start, lightPluginBlock.end], [darkPluginBlock.start, darkPluginBlock.end]],
  true
);
const pluginDefinedVars = collectDefinedVars([pluginHtml]);
scanUndefinedVars('plugins/regravity/server/app.html <style>', pluginCss, pluginDefinedVars);

const setupLight = parseTokens(lightSetupBlock.body);
const setupDark = parseTokens(darkSetupBlock.body);
const pluginLight = parseTokens(lightPluginBlock.body);
const pluginDark = parseTokens(darkPluginBlock.body);

const sharedThemeTokens = [
  '--canvas',
  '--surface',
  '--surface-hover',
  '--ink',
  '--secondary',
  '--line',
  '--line-subtle',
  '--fill',
  '--fill-hover',
  '--accent',
  '--accent-hover',
  '--accent-soft',
  '--accent-border',
  '--accent-ink',
  '--ok',
  '--ok-soft',
  '--ok-halo',
  '--warn',
  '--warn-soft',
  '--warn-halo',
  '--danger',
  '--danger-soft',
  '--danger-halo',
  '--info',
  '--info-soft',
  '--info-halo',
  '--switch-track',
  '--heatmap-0',
  '--heatmap-1',
  '--heatmap-2',
  '--heatmap-3',
  '--heatmap-4',
  '--usage-thinking',
];

const sharedScaleTokens = [
  '--on-accent',
  '--tooltip-bg',
  '--tooltip-ink',
  '--tooltip-muted',
  '--chart-primary',
  '--chart-cache',
  '--chart-input',
  '--chart-thinking',
  '--chart-output',
  '--card-radius',
  '--control-radius',
  '--r-xs',
  '--r-sm',
  '--r-md',
  '--r-lg',
  '--r-pill',
  '--fs-xs',
  '--fs-sm',
  '--fs-base',
  '--fs-md',
  '--fs-lg',
  '--fs-xl',
  '--fs-2xl',
  '--dur-fast',
  '--dur-base',
  '--ease',
];

function checkParity(themeLabel, keys, setupMap, pluginMap) {
  for (const key of keys) {
    const setupVal = setupMap.get(key);
    const pluginRaw = pluginMap.get(key);
    if (!setupVal) {
      errors.push(`frontend/dist/style.css (${themeLabel}): missing required token ${key}`);
      continue;
    }
    if (!pluginRaw) {
      errors.push(`plugins/regravity/server/app.html (${themeLabel}): missing required token ${key}`);
      continue;
    }
    const pluginVal = unwrapHostFallback(pluginRaw);
    if (setupVal !== pluginVal) {
      errors.push(
        `Token drift (${themeLabel}) for ${key}: setup=${setupVal} vs plugin=${pluginVal}`
      );
    }
  }
}

checkParity('light', [...sharedThemeTokens, ...sharedScaleTokens], setupLight, pluginLight);
checkParity('dark', sharedThemeTokens, setupDark, pluginDark);

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`ERROR: ${err}`);
  }
  process.exit(1);
}

console.log(
  `Checked design tokens: 0 literal hex/font-size/radius/transition or undefined vars across ${setupCssFiles.length} setup stylesheets + plugin, ${sharedThemeTokens.length} light/dark + ${sharedScaleTokens.length} scale tokens in parity.`
);
