import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  contrastRatio,
  deleteLocalTheme,
  getLocalThemePreview,
  listLocalThemes,
  parseJsonc,
  revealLocalTheme,
} from './themes.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_PLUGIN_DIR = path.resolve(__dirname, '..');

test('parseJsonc strips comments and trailing commas while preserving strings', () => {
  const raw = `{
    // line comment
    "id": "demo",
    /* block comment */
    "url": "https://example.com/a//b/*c*/",
    "items": [1, 2,],
  }`;
  const parsed = parseJsonc(raw);
  assert.equal(parsed.id, 'demo');
  assert.equal(parsed.url, 'https://example.com/a//b/*c*/');
  assert.deepEqual(parsed.items, [1, 2]);
});

test('contrastRatio computes WCAG luminance ratios accurately', () => {
  assert.equal(contrastRatio('#FFFFFF', '#000000'), 21);
  assert.ok(contrastRatio('#DDE3EE', '#14161B') >= 12);
  assert.ok(contrastRatio('#FFFFFF', '#3B6CE2') >= 4.5);
  assert.ok(contrastRatio('#161B26', '#F4F6FA') >= 15);
  assert.ok(contrastRatio('#FFFFFF', '#2B58D1') >= 6);
});

test('bundled Regravity theme trilogy passes all schema, contrast, and SVG checks', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-themes-self-'));
  try {
    const dest = path.join(tmpRoot, 'regravity');
    fs.cpSync(REPO_PLUGIN_DIR, dest, { recursive: true });
    const res = listLocalThemes(tmpRoot, { ownPluginDir: dest });
    assert.equal(res.pluginCount, 1);
    assert.equal(res.themeCount, 6);

    const expected = [
      ['regravity-astrolabe-dark', 'Regravity · Astrolabe', 'dark'],
      ['regravity-astrolabe-light', 'Regravity · Astrolabe', 'light'],
      ['regravity-prism-dark', 'Regravity · Prism', 'dark'],
      ['regravity-prism-light', 'Regravity · Prism', 'light'],
      ['regravity-drift-dark', 'Regravity · Drift', 'dark'],
      ['regravity-drift-light', 'Regravity · Drift', 'light'],
    ];
    for (const [id, label, mode] of expected) {
      const t = res.themes.find(item => item.id === id);
      assert.ok(t, `expected bundled theme ${id}`);
      assert.equal(t.label, label);
      assert.equal(t.mode, mode);
      assert.equal(t.isRegravitySelf, true);
      assert.equal(t.canDeleteTheme, false);
      assert.equal(t.canDeletePlugin, false);
      assert.deepEqual(t.warnings, [], `expected 0 warnings for ${id}, got ${JSON.stringify(t.warnings)}`);
      assert.deepEqual(t.wallpaperSurfaces.sort(), ['chat', 'chatColumn', 'home']);

      const preview = getLocalThemePreview(tmpRoot, 'regravity', id, { ownPluginDir: dest });
      assert.ok(preview.wallpaperDataUris.home.dataUri.startsWith('data:image/svg+xml;base64,'));
      assert.ok(preview.wallpaperDataUris.chat.dataUri.startsWith('data:image/svg+xml;base64,'));
      assert.ok(preview.wallpaperDataUris.chatColumn.dataUri.startsWith('data:image/svg+xml;base64,'));
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('listLocalThemes detects warnings, classifies theme-only vs mixed plugins, and blocks traversal', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-themes-scan-'));
  try {
    // 1. Theme-only plugin with JSONC, valid SVG, and reserved-label warning theme
    const themeOnly = path.join(tmpRoot, 'ocean-theme');
    fs.mkdirSync(path.join(themeOnly, 'themes'), { recursive: true });
    fs.mkdirSync(path.join(themeOnly, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(themeOnly, 'plugin.json'), JSON.stringify({
      name: 'ocean-theme',
      displayName: 'Ocean Pack',
      version: '1.2.0',
    }));
    fs.writeFileSync(
      path.join(themeOnly, 'assets', 'home.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#102030"/></svg>',
    );
    fs.writeFileSync(
      path.join(themeOnly, 'themes', 'ocean.json'),
      `{
        // Ocean theme
        "id": "ocean",
        "label": "Ocean Deep",
        "mode": "dark",
        "seeds": {
          "background": "#102030",
          "foreground": "#E6F0FA",
          "primary": "#2563EB",
          "primaryForeground": "#FFFFFF",
        },
        "wallpapers": {
          "home": { "src": "assets/home.svg", "opacity": 0.9 },
        },
      }`,
    );
    fs.writeFileSync(
      path.join(themeOnly, 'themes', 'bad.json'),
      JSON.stringify({
        id: 'bad',
        label: 'Dracula',
        mode: 'dark',
        seeds: {
          background: '#111111',
          foreground: '#222222',
          primary: '#11223344',
        },
        wallpapers: {
          home: { src: '../../escape.svg' },
        },
      }),
    );

    // 2. Mixed plugin (has skills/ directory)
    const mixed = path.join(tmpRoot, 'helper-pack');
    fs.mkdirSync(path.join(mixed, 'themes'), { recursive: true });
    fs.mkdirSync(path.join(mixed, 'skills', 'demo'), { recursive: true });
    fs.writeFileSync(path.join(mixed, 'plugin.json'), JSON.stringify({ name: 'helper-pack', displayName: 'Helper Pack' }));
    fs.writeFileSync(
      path.join(mixed, 'themes', 'helper.json'),
      JSON.stringify({ id: 'helper', label: 'Helper Light', mode: 'light', seeds: { background: '#FFFFFF', foreground: '#111111', primary: '#1D4ED8', primaryForeground: '#FFFFFF' } }),
    );

    const res = listLocalThemes(tmpRoot);
    assert.equal(res.pluginCount, 2);
    assert.equal(res.themeCount, 3);

    const ocean = res.themes.find(t => t.id === 'ocean');
    assert.equal(ocean.isThemeOnlyPlugin, true);
    assert.equal(ocean.canDeleteTheme, true);
    assert.equal(ocean.canDeletePlugin, true);
    assert.deepEqual(ocean.warnings, []);

    const bad = res.themes.find(t => t.id === 'bad');
    assert.ok(bad.warnings.includes('reserved_label'));
    assert.ok(bad.warnings.includes('low_contrast_body'));
    assert.ok(bad.warnings.includes('invalid_core_seed:primary'));
    assert.ok(bad.warnings.includes('home:wallpaper_outside_plugin'));

    const helper = res.themes.find(t => t.id === 'helper');
    assert.equal(helper.isThemeOnlyPlugin, false);
    assert.equal(helper.canDeleteTheme, true);
    assert.equal(helper.canDeletePlugin, false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('revealLocalTheme and deleteLocalTheme enforce containment, built-in protection, and trash delegation', async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-themes-ops-'));
  try {
    // Regravity built-in dir
    const selfDir = path.join(tmpRoot, 'regravity');
    fs.mkdirSync(path.join(selfDir, 'themes'), { recursive: true });
    fs.writeFileSync(path.join(selfDir, 'plugin.json'), JSON.stringify({ name: 'regravity', displayName: 'Regravity' }));
    fs.writeFileSync(path.join(selfDir, 'themes', 'regravity-dark.json'), JSON.stringify({ id: 'regravity-dark', label: 'Regravity', mode: 'dark' }));

    // Mixed plugin
    const mixedDir = path.join(tmpRoot, 'mixed');
    fs.mkdirSync(path.join(mixedDir, 'themes'), { recursive: true });
    fs.mkdirSync(path.join(mixedDir, 'skills'), { recursive: true });
    fs.writeFileSync(path.join(mixedDir, 'plugin.json'), JSON.stringify({ name: 'mixed' }));
    fs.writeFileSync(path.join(mixedDir, 'themes', 'm.json'), JSON.stringify({ id: 'm', label: 'Mixed', mode: 'dark' }));

    // Theme-only plugin
    const pureDir = path.join(tmpRoot, 'pure-theme');
    fs.mkdirSync(path.join(pureDir, 'themes'), { recursive: true });
    fs.writeFileSync(path.join(pureDir, 'plugin.json'), JSON.stringify({ name: 'pure-theme' }));
    fs.writeFileSync(path.join(pureDir, 'themes', 'p.json'), JSON.stringify({ id: 'p', label: 'Pure', mode: 'dark' }));

    const revealed = [];
    const launchFn = async (targetPath, opts) => { revealed.push({ targetPath, opts }); };
    await revealLocalTheme(tmpRoot, { pluginDirName: 'pure-theme', themeId: 'p', target: 'file', launchFn });
    assert.equal(revealed.length, 1);
    assert.equal(revealed[0].opts.isFile, true);
    assert.ok(revealed[0].targetPath.endsWith(path.join('pure-theme', 'themes', 'p.json')));

    await assert.rejects(
      () => revealLocalTheme(tmpRoot, { pluginDirName: '../outside', target: 'folder', launchFn }),
      /Invalid pluginDirName/,
    );

    const trashed = [];
    const trashFn = async (paths) => { trashed.push(paths); return { trashed: paths, backend: 'mock' }; };

    await assert.rejects(
      () => deleteLocalTheme(tmpRoot, { pluginDirName: 'regravity', themeId: 'regravity-dark', scope: 'theme', ownPluginDir: selfDir, trashFn }),
      /Built-in Regravity theme cannot be deleted/,
    );
    await assert.rejects(
      () => deleteLocalTheme(tmpRoot, { pluginDirName: 'mixed', themeId: 'm', scope: 'plugin', trashFn }),
      /Only theme-only plugins can be deleted as a whole/,
    );

    const singleRes = await deleteLocalTheme(tmpRoot, { pluginDirName: 'mixed', themeId: 'm', scope: 'theme', trashFn });
    assert.equal(singleRes.scope, 'theme');
    assert.equal(trashed.length, 1);
    assert.ok(trashed[0][0].endsWith(path.join('mixed', 'themes', 'm.json')));

    // Re-check at deletion time even if the preview originally allowed folder removal.
    for (const extra of ['sidecars', 'workflows', 'unknown-feature']) {
      const dir = path.join(pureDir, extra);
      fs.mkdirSync(dir);
      const theme = listLocalThemes(tmpRoot).themes.find(t => t.id === 'p');
      assert.equal(theme.canDeletePlugin, false, extra);
      assert.equal(theme.canDeleteTheme, true, extra);
      await assert.rejects(
        () => deleteLocalTheme(tmpRoot, { pluginDirName: 'pure-theme', themeId: 'p', scope: 'plugin', trashFn }),
        /Only theme-only plugins/,
      );
      assert.equal(trashed.length, 1);
      fs.rmdirSync(dir);
    }

    const pluginRes = await deleteLocalTheme(tmpRoot, { pluginDirName: 'pure-theme', themeId: 'p', scope: 'plugin', trashFn });
    assert.equal(pluginRes.scope, 'plugin');
    assert.equal(trashed.length, 2);
    assert.ok(trashed[1][0].endsWith('pure-theme'));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
