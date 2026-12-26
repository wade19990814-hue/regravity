// Local Antigravity theme scanner, validator, preview loader, reveal & OS Trash helper.
// Read-only except explicit user-triggered OS Trash deletion (via trash.mjs).
// Never modifies Antigravity's private active-theme state or client files.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { movePathsToTrash } from './trash.mjs';

export const MAX_THEME_JSON_BYTES = 64 * 1024;
export const MAX_THEMES_PER_PLUGIN = 32;
export const MAX_SVG_BYTES = 512 * 1024;
export const MAX_RASTER_BYTES = 4 * 1024 * 1024;

const WALLPAPER_MIMES = new Map([
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
]);

const RESERVED_BOTH = new Set([
  'default',
  'catppuccin',
  'everforest',
  'gruvbox material',
]);
const RESERVED_LIGHT = new Set([
  'default light',
  'legacy light',
  'one light',
  'solarized light',
]);
const RESERVED_DARK = new Set([
  'default dark',
  'legacy dark',
  'dracula',
  'monokai',
  'nord',
  'one dark pro',
  'solarized dark',
  'tokyo night',
  'vesper',
]);

// Whole-folder removal is only safe for known theme layouts. New host
// capabilities (e.g. sidecars) and unrecognized local files must survive.
function hasOnlyThemeFiles(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).every(entry => {
      if (entry.isDirectory()) return entry.name === 'themes' || entry.name === 'assets';
      return entry.isFile() && /^(plugin\.json|readme(?:\.md)?|license(?:\.md|\.txt)?)$/i.test(entry.name);
    });
  } catch {
    return false;
  }
}

const CORE_SEED_KEYS = ['background', 'foreground', 'primary', 'primaryForeground', 'codeForeground'];
const EXTRA_SEED_KEYS = [
  'sidebar', 'card', 'homeGlow', 'border', 'cardBorder', 'link',
  'success', 'warning', 'error',
  'sidebarStrong', 'cardStrong', 'borderStrong', 'cardBorderStrong',
];
const SYNTAX_KEYS = [
  'comment', 'punctuation', 'property', 'deleted', 'inserted', 'tag',
  'constant', 'number', 'string', 'attrName', 'builtin', 'operator',
  'variable', 'attrValue', 'keyword', 'function', 'className', 'regex',
];

export const DEFAULT_DARK_SEEDS = {
  background: '#14161B',
  foreground: '#E5E7EB',
  primary: '#3B82F6',
  primaryForeground: '#FFFFFF',
  codeForeground: '#93C5FD',
  sidebar: '#181B22',
  card: '#1E222B',
  homeGlow: '#3B82F618',
  border: '#FFFFFF18',
  cardBorder: '#FFFFFF24',
  link: '#60A5FA',
  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',
  sidebarStrong: '#111318',
  cardStrong: '#242936',
  borderStrong: '#FFFFFF30',
  cardBorderStrong: '#FFFFFF40',
};

export const DEFAULT_LIGHT_SEEDS = {
  background: '#F5F6F9',
  foreground: '#161922',
  primary: '#2563EB',
  primaryForeground: '#FFFFFF',
  codeForeground: '#1D4ED8',
  sidebar: '#EDF0F5',
  card: '#FFFFFF',
  homeGlow: '#2563EB14',
  border: '#0F172A18',
  cardBorder: '#0F172A1E',
  link: '#2563EB',
  success: '#16A34A',
  warning: '#B45309',
  error: '#DC2626',
  sidebarStrong: '#E2E8F0',
  cardStrong: '#FFFFFF',
  borderStrong: '#0F172A30',
  cardBorderStrong: '#0F172A3B',
};

export const DEFAULT_DARK_SYNTAX = {
  comment: '#7D8AA3',
  punctuation: '#94A3B8',
  property: '#7DD3FC',
  deleted: '#F87171',
  inserted: '#34D399',
  tag: '#F472B6',
  constant: '#FBBF24',
  number: '#FDBA74',
  string: '#6EE7B7',
  attrName: '#93C5FD',
  builtin: '#67E8F9',
  operator: '#CBD5E1',
  variable: '#E2E8F0',
  attrValue: '#6EE7B7',
  keyword: '#A5B4FC',
  function: '#60A5FA',
  className: '#FDE68A',
  regex: '#FCA5A5',
};

export const DEFAULT_LIGHT_SYNTAX = {
  comment: '#64748B',
  punctuation: '#475569',
  property: '#0369A1',
  deleted: '#DC2626',
  inserted: '#15803D',
  tag: '#BE185D',
  constant: '#B45309',
  number: '#C2410C',
  string: '#15803D',
  attrName: '#1D4ED8',
  builtin: '#0E7490',
  operator: '#334155',
  variable: '#1E293B',
  attrValue: '#15803D',
  keyword: '#6D28D9',
  function: '#1D4ED8',
  className: '#92400E',
  regex: '#B91C1C',
};

const HEX_OPAQUE_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const HEX_ALPHA_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

export function defaultPluginsDir() {
  return path.join(os.homedir(), '.gemini', 'config', 'plugins');
}

/**
 * Strip JSONC comments (// and /* *\/) and trailing commas while preserving strings.
 */
export function stripJsonc(text) {
  let out = '';
  let inString = false;
  let escaped = false;
  const src = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];
    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < src.length && src[i] !== '\n') i++;
      if (i < src.length) out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i++;
      }
      i++;
      continue;
    }
    out += ch;
  }
  // Remove trailing commas before } or ] outside strings.
  let cleaned = '';
  inString = false;
  escaped = false;
  for (let i = 0; i < out.length; i++) {
    const ch = out[i];
    if (inString) {
      cleaned += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      cleaned += ch;
      continue;
    }
    if (ch === ',') {
      let j = i + 1;
      while (j < out.length && /\s/.test(out[j])) j++;
      if (out[j] === '}' || out[j] === ']') continue;
    }
    cleaned += ch;
  }
  return cleaned;
}

export function parseJsonc(text) {
  return JSON.parse(stripJsonc(text));
}

function expandHex6(hex) {
  const s = String(hex || '').trim();
  if (!HEX_OPAQUE_RE.test(s)) return null;
  if (s.length === 4) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toUpperCase();
  }
  return s.toUpperCase();
}

function relativeLuminance(hex6) {
  const norm = expandHex6(hex6);
  if (!norm) return null;
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const lin = c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  if (l1 === null || l2 === null) return null;
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
}

function isReservedLabel(label, mode) {
  const norm = String(label || '').trim().toLowerCase();
  if (!norm) return false;
  if (RESERVED_BOTH.has(norm)) return true;
  if (mode === 'light') return RESERVED_LIGHT.has(norm);
  return RESERVED_DARK.has(norm);
}

function isContainedIn(rootRealPath, targetRealPath) {
  const rel = path.relative(rootRealPath, targetRealPath);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function validateSvgText(buf) {
  const text = buf.toString('utf8');
  if (text.includes('<!DOCTYPE') && text.includes('[')) {
    return 'svg_dtd_forbidden';
  }
  const svgMatch = text.match(/<svg\b[^>]*>/i);
  if (!svgMatch || !svgMatch[0].includes('http://www.w3.org/2000/svg')) {
    return 'svg_missing_xmlns';
  }
  return '';
}

function inspectWallpaper(pluginRealDir, surface, rawSpec) {
  if (!rawSpec || typeof rawSpec !== 'object') return null;
  const src = String(rawSpec.src || '').trim();
  if (!src) return null;

  const rendering = rawSpec.rendering === 'pixelated' ? 'pixelated' : 'auto';
  const rawOpacity = Number(rawSpec.opacity);
  const opacity = Number.isFinite(rawOpacity) && rawOpacity > 0 && rawOpacity <= 1 ? rawOpacity : 1;

  const base = {
    surface,
    src,
    rendering,
    opacity,
    exists: false,
    valid: false,
    mimeType: '',
    bytes: 0,
    error: '',
    realPath: '',
  };

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(src) || path.isAbsolute(src)) {
    base.error = 'wallpaper_outside_plugin';
    return base;
  }

  const candidate = path.resolve(pluginRealDir, src);
  if (!isContainedIn(pluginRealDir, candidate)) {
    base.error = 'wallpaper_outside_plugin';
    return base;
  }

  let realPath;
  try {
    realPath = fs.realpathSync(candidate);
  } catch {
    base.error = 'wallpaper_missing';
    return base;
  }
  if (!isContainedIn(pluginRealDir, realPath)) {
    base.error = 'wallpaper_outside_plugin';
    return base;
  }

  let st;
  try {
    st = fs.statSync(realPath);
  } catch {
    base.error = 'wallpaper_missing';
    return base;
  }
  if (!st.isFile()) {
    base.error = 'wallpaper_missing';
    return base;
  }

  const ext = path.extname(realPath).toLowerCase();
  const mimeType = WALLPAPER_MIMES.get(ext) || '';
  base.exists = true;
  base.bytes = st.size;
  base.mimeType = mimeType;
  base.realPath = realPath;

  if (!mimeType) {
    base.error = 'wallpaper_unsupported_format';
    return base;
  }
  const maxBytes = ext === '.svg' ? MAX_SVG_BYTES : MAX_RASTER_BYTES;
  if (st.size > maxBytes) {
    base.error = ext === '.svg' ? 'svg_too_large' : 'raster_too_large';
    return base;
  }
  if (ext === '.svg') {
    try {
      const svgErr = validateSvgText(fs.readFileSync(realPath));
      if (svgErr) {
        base.error = svgErr;
        return base;
      }
    } catch {
      base.error = 'wallpaper_unreadable';
      return base;
    }
  }

  base.valid = true;
  return base;
}

function classifyPluginDir(pluginDirPath, manifest, ownPluginRealDir) {
  let realPath = pluginDirPath;
  try { realPath = fs.realpathSync(pluginDirPath); } catch {}
  const dirName = path.basename(pluginDirPath);
  const manifestName = String(manifest?.name || '').trim().toLowerCase();
  const isRegravitySelf = Boolean(
    manifestName === 'regravity' ||
    dirName.toLowerCase() === 'regravity' ||
    (ownPluginRealDir && realPath === ownPluginRealDir),
  );
  return {
    dirName,
    realPath,
    isRegravitySelf,
    isThemeOnlyPlugin: !isRegravitySelf && Boolean(manifestName) && hasOnlyThemeFiles(pluginDirPath),
  };
}

function readPluginManifest(pluginDirPath) {
  const manifestPath = path.join(pluginDirPath, 'plugin.json');
  try {
    const parsed = parseJsonc(fs.readFileSync(manifestPath, 'utf8'));
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {}
  return null;
}

function normalizeThemeRecord(filePath, pluginInfo, manifest) {
  const fileName = path.basename(filePath);
  const fallbackId = fileName.replace(/\.json$/i, '');
  let st;
  try { st = fs.statSync(filePath); } catch { return null; }

  const warnings = [];
  if (st.size > MAX_THEME_JSON_BYTES) {
    warnings.push('theme_json_too_large');
  }

  let parsed = null;
  let parseError = '';
  try {
    parsed = parseJsonc(fs.readFileSync(filePath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      parseError = 'invalid_json_object';
      parsed = null;
    }
  } catch {
    parseError = 'invalid_json';
  }

  const id = String(parsed?.id || '').trim() || fallbackId;
  const label = String(parsed?.label || '').trim() || id;
  const mode = String(parsed?.mode || '').trim().toLowerCase() === 'light' ? 'light' : 'dark';
  const defaultSeeds = mode === 'light' ? DEFAULT_LIGHT_SEEDS : DEFAULT_DARK_SEEDS;
  const defaultSyntax = mode === 'light' ? DEFAULT_LIGHT_SYNTAX : DEFAULT_DARK_SYNTAX;

  if (parseError) warnings.push(parseError);
  if (!parseError && isReservedLabel(label, mode)) {
    warnings.push('reserved_label');
  }

  const rawSeeds = parsed?.seeds && typeof parsed.seeds === 'object' ? parsed.seeds : {};
  const seeds = { ...defaultSeeds };
  const declaredSeeds = {};
  for (const key of CORE_SEED_KEYS) {
    const val = rawSeeds[key];
    if (typeof val !== 'string' || !val.trim()) continue;
    const trimmed = val.trim();
    if (HEX_OPAQUE_RE.test(trimmed)) {
      seeds[key] = trimmed;
      declaredSeeds[key] = trimmed;
    } else {
      warnings.push(`invalid_core_seed:${key}`);
    }
  }
  for (const key of EXTRA_SEED_KEYS) {
    const val = rawSeeds[key];
    if (typeof val !== 'string' || !val.trim()) continue;
    const trimmed = val.trim();
    if (HEX_ALPHA_RE.test(trimmed)) {
      seeds[key] = trimmed;
      declaredSeeds[key] = trimmed;
    }
  }

  const rawSyntax = parsed?.syntax && typeof parsed.syntax === 'object' ? parsed.syntax : {};
  const syntax = { ...defaultSyntax };
  let syntaxOverrideCount = 0;
  for (const key of SYNTAX_KEYS) {
    const val = rawSyntax[key];
    if (typeof val === 'string' && HEX_ALPHA_RE.test(val.trim())) {
      syntax[key] = val.trim();
      syntaxOverrideCount++;
    }
  }

  const rawWallpapers = parsed?.wallpapers && typeof parsed.wallpapers === 'object' ? parsed.wallpapers : {};
  const wallpapers = {};
  let wallpaperTotalBytes = 0;
  for (const surface of ['home', 'chat', 'chatColumn']) {
    const wp = inspectWallpaper(pluginInfo.realPath, surface, rawWallpapers[surface]);
    if (!wp) continue;
    wallpapers[surface] = wp;
    wallpaperTotalBytes += wp.bytes || 0;
    if (wp.error) warnings.push(`${surface}:${wp.error}`);
  }

  const bodyContrast = contrastRatio(seeds.foreground, seeds.background);
  const primaryContrast = contrastRatio(seeds.primaryForeground, seeds.primary);
  if (!parseError && bodyContrast !== null && bodyContrast < 4.5) {
    warnings.push('low_contrast_body');
  }
  if (!parseError && primaryContrast !== null && primaryContrast < 4.5) {
    warnings.push('low_contrast_primary');
  }

  const authorRaw = manifest?.author;
  const author = typeof authorRaw === 'string'
    ? authorRaw.trim()
    : String(authorRaw?.name || '').trim();

  return {
    key: `${pluginInfo.dirName}/${id}`,
    id,
    label,
    mode,
    fileName,
    filePath,
    fileBytes: st.size,
    totalBytes: st.size + wallpaperTotalBytes,
    mtimeMs: Math.floor(st.mtimeMs || 0),
    pluginDirName: pluginInfo.dirName,
    pluginPath: pluginInfo.realPath,
    pluginName: String(manifest?.name || pluginInfo.dirName),
    pluginDisplayName: String(manifest?.displayName || manifest?.name || pluginInfo.dirName),
    pluginVersion: String(manifest?.version || '').trim(),
    pluginDescription: String(manifest?.description || '').trim(),
    pluginAuthor: author,
    isRegravitySelf: pluginInfo.isRegravitySelf,
    isThemeOnlyPlugin: pluginInfo.isThemeOnlyPlugin,
    canDeleteTheme: !pluginInfo.isRegravitySelf,
    canDeletePlugin: pluginInfo.isThemeOnlyPlugin && !pluginInfo.isRegravitySelf,
    seeds,
    declaredSeedCount: Object.keys(declaredSeeds).length,
    syntax,
    syntaxOverrideCount,
    swatches: [seeds.background, seeds.card, seeds.primary, seeds.foreground, seeds.success],
    wallpaperSurfaces: Object.keys(wallpapers),
    wallpapers: Object.fromEntries(
      Object.entries(wallpapers).map(([k, v]) => [k, {
        surface: v.surface,
        src: v.src,
        rendering: v.rendering,
        opacity: v.opacity,
        exists: v.exists,
        valid: v.valid,
        mimeType: v.mimeType,
        bytes: v.bytes,
        error: v.error,
      }]),
    ),
    _wallpapersInternal: wallpapers,
    bodyContrast,
    primaryContrast,
    warnings,
  };
}

function scanThemeRecords(pluginsDir, ownPluginDir = '') {
  const root = path.resolve(pluginsDir || defaultPluginsDir());
  let ownReal = '';
  if (ownPluginDir) {
    try { ownReal = fs.realpathSync(ownPluginDir); } catch { ownReal = path.resolve(ownPluginDir); }
  }
  if (!fs.existsSync(root)) {
    return { pluginsDir: root, exists: false, plugins: [], themes: [] };
  }

  let dirEntries;
  try {
    dirEntries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return { pluginsDir: root, exists: true, plugins: [], themes: [] };
  }

  dirEntries.sort((a, b) => a.name.localeCompare(b.name));
  const plugins = [];
  const themes = [];

  for (const ent of dirEntries) {
    if (!ent.isDirectory() && !ent.isSymbolicLink()) continue;
    const pluginPath = path.join(root, ent.name);
    let stat;
    try { stat = fs.statSync(pluginPath); } catch { continue; }
    if (!stat.isDirectory()) continue;

    const themesDir = path.join(pluginPath, 'themes');
    if (!fs.existsSync(themesDir)) continue;
    let themeFiles;
    try {
      themeFiles = fs.readdirSync(themesDir, { withFileTypes: true })
        .filter(f => (f.isFile() || f.isSymbolicLink()) && f.name.toLowerCase().endsWith('.json'))
        .map(f => f.name)
        .sort((a, b) => a.localeCompare(b));
    } catch {
      continue;
    }
    if (themeFiles.length === 0) continue;

    const manifest = readPluginManifest(pluginPath);
    const pluginInfo = classifyPluginDir(pluginPath, manifest, ownReal);
    const seenIds = new Set();
    const pluginThemes = [];

    for (const fileName of themeFiles) {
      if (pluginThemes.length >= MAX_THEMES_PER_PLUGIN) break;
      const filePath = path.join(themesDir, fileName);
      const rec = normalizeThemeRecord(filePath, pluginInfo, manifest);
      if (!rec) continue;
      if (seenIds.has(rec.id)) continue;
      seenIds.add(rec.id);
      pluginThemes.push(rec);
    }
    if (pluginThemes.length === 0) continue;

    pluginThemes.sort((a, b) => a.id.localeCompare(b.id));
    plugins.push({
      dirName: pluginInfo.dirName,
      path: pluginInfo.realPath,
      name: String(manifest?.name || pluginInfo.dirName),
      displayName: String(manifest?.displayName || manifest?.name || pluginInfo.dirName),
      version: String(manifest?.version || '').trim(),
      isRegravitySelf: pluginInfo.isRegravitySelf,
      isThemeOnlyPlugin: pluginInfo.isThemeOnlyPlugin,
      themeCount: pluginThemes.length,
    });
    themes.push(...pluginThemes);
  }

  // Regravity built-in themes first, then alphabetical by label / mode.
  themes.sort((a, b) => {
    if (a.isRegravitySelf !== b.isRegravitySelf) return a.isRegravitySelf ? -1 : 1;
    const cmp = a.label.localeCompare(b.label);
    if (cmp !== 0) return cmp;
    if (a.mode !== b.mode) return a.mode === 'dark' ? -1 : 1;
    return a.pluginDirName.localeCompare(b.pluginDirName);
  });

  return { pluginsDir: root, exists: true, plugins, themes };
}

function stripInternal(rec) {
  const { _wallpapersInternal, ...pub } = rec;
  return pub;
}

export function listLocalThemes(pluginsDir, { ownPluginDir = '' } = {}) {
  const res = scanThemeRecords(pluginsDir, ownPluginDir);
  return {
    pluginsDir: res.pluginsDir,
    exists: res.exists,
    pluginCount: res.plugins.length,
    themeCount: res.themes.length,
    plugins: res.plugins,
    themes: res.themes.map(stripInternal),
  };
}

export function getLocalThemePreview(pluginsDir, pluginDirName, themeId, { ownPluginDir = '' } = {}) {
  const dir = String(pluginDirName || '').trim();
  const id = String(themeId || '').trim();
  if (!dir || !id) throw new Error('pluginDirName and themeId are required');

  const res = scanThemeRecords(pluginsDir, ownPluginDir);
  const found = res.themes.find(t => t.pluginDirName === dir && t.id === id);
  if (!found) throw new Error(`Theme not found: ${dir}/${id}`);

  const wallpaperDataUris = {};
  for (const [surface, wp] of Object.entries(found._wallpapersInternal || {})) {
    if (!wp.valid || !wp.realPath || !wp.mimeType) continue;
    try {
      const buf = fs.readFileSync(wp.realPath);
      wallpaperDataUris[surface] = {
        dataUri: `data:${wp.mimeType};base64,${buf.toString('base64')}`,
        rendering: wp.rendering,
        opacity: wp.opacity,
        bytes: buf.length,
        mimeType: wp.mimeType,
        src: wp.src,
      };
    } catch {}
  }

  return {
    theme: stripInternal(found),
    wallpaperDataUris,
  };
}

function assertSafeDirName(name, label) {
  const s = String(name || '').trim();
  if (!s || s === '.' || s === '..' || s.includes('/') || s.includes('\\') || s.includes('\0')) {
    throw new Error(`Invalid ${label}: ${s || '(empty)'}`);
  }
  return s;
}

function defaultLaunchReveal(targetPath, { isFile = false, platform = process.platform } = {}) {
  return new Promise((resolve, reject) => {
    let bin;
    let args;
    if (platform === 'win32') {
      bin = 'explorer.exe';
      args = isFile ? [`/select,${targetPath}`] : [targetPath];
    } else if (platform === 'darwin') {
      bin = 'open';
      args = isFile ? ['-R', targetPath] : [targetPath];
    } else {
      bin = 'xdg-open';
      args = [isFile ? path.dirname(targetPath) : targetPath];
    }
    try {
      const child = spawn(bin, args, {
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      });
      child.once('error', err => reject(err));
      child.unref();
      resolve({ bin, args, targetPath });
    } catch (err) {
      reject(err);
    }
  });
}

export async function revealLocalTheme(
  pluginsDir,
  { pluginDirName = '', themeId = '', target = 'file', ownPluginDir = '', platform = process.platform, launchFn = defaultLaunchReveal } = {},
) {
  const root = path.resolve(pluginsDir || defaultPluginsDir());
  if (target === 'pluginsRoot') {
    if (!fs.existsSync(root)) fs.mkdirSync(root, { recursive: true });
    await launchFn(root, { isFile: false, platform });
    return { revealedPath: root, target: 'pluginsRoot' };
  }

  const dir = assertSafeDirName(pluginDirName, 'pluginDirName');
  const res = scanThemeRecords(root, ownPluginDir);
  const found = themeId
    ? res.themes.find(t => t.pluginDirName === dir && t.id === themeId)
    : res.themes.find(t => t.pluginDirName === dir);
  if (!found) throw new Error(`Theme not found: ${dir}${themeId ? '/' + themeId : ''}`);

  const rootReal = fs.realpathSync(root);
  const chosen = target === 'folder' ? found.pluginPath : found.filePath;
  const chosenReal = fs.realpathSync(chosen);
  if (!isContainedIn(rootReal, chosenReal)) {
    throw new Error('Refusing to reveal path outside Antigravity plugins directory');
  }
  await launchFn(chosenReal, { isFile: target !== 'folder', platform });
  return { revealedPath: chosenReal, target: target === 'folder' ? 'folder' : 'file' };
}

export async function deleteLocalTheme(
  pluginsDir,
  { pluginDirName = '', themeId = '', scope = 'theme', ownPluginDir = '', trashFn = movePathsToTrash } = {},
) {
  const root = path.resolve(pluginsDir || defaultPluginsDir());
  const dir = assertSafeDirName(pluginDirName, 'pluginDirName');
  const res = scanThemeRecords(root, ownPluginDir);
  const found = themeId
    ? res.themes.find(t => t.pluginDirName === dir && t.id === themeId)
    : res.themes.find(t => t.pluginDirName === dir);
  if (!found) throw new Error(`Theme not found: ${dir}${themeId ? '/' + themeId : ''}`);

  if (found.isRegravitySelf) {
    throw new Error('Built-in Regravity theme cannot be deleted here');
  }

  const rootReal = fs.realpathSync(root);
  if (scope === 'plugin') {
    if (!found.canDeletePlugin) {
      throw new Error('Only theme-only plugins can be deleted as a whole; delete individual theme files instead');
    }
    const pluginPath = path.resolve(root, dir);
    const pluginReal = fs.realpathSync(pluginPath);
    if (!isContainedIn(rootReal, pluginReal)) {
      throw new Error('Refusing to trash path outside Antigravity plugins directory');
    }
    const trashRes = await trashFn([pluginPath]);
    return {
      scope: 'plugin',
      pluginDirName: dir,
      trashed: trashRes.trashed,
      backend: trashRes.backend,
    };
  }

  const themeFileReal = fs.realpathSync(found.filePath);
  if (!isContainedIn(rootReal, themeFileReal)) {
    throw new Error('Refusing to trash path outside Antigravity plugins directory');
  }
  const trashRes = await trashFn([found.filePath]);
  return {
    scope: 'theme',
    pluginDirName: dir,
    themeId: found.id,
    trashed: trashRes.trashed,
    backend: trashRes.backend,
  };
}
