import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const plugin = new URL('../', import.meta.url);

function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const c = parseInt(pair, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function checkContrast(fg, bg, minimum) {
  const a = luminance(fg);
  const b = luminance(bg);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  assert.ok(ratio >= minimum, `${fg} on ${bg} has contrast ${ratio.toFixed(2)}:1, expected at least ${minimum}:1`);
}

for (const mode of ['dark', 'light']) {
  test(`Regravity ${mode} preset and bundled wallpapers`, () => {
    const id = `regravity-${mode}`;
    const json = fs.readFileSync(new URL(`themes/${id}.json`, plugin));
    assert.ok(json.length <= 64 * 1024);
    const theme = JSON.parse(json);
    assert.equal(theme.id, id);
    assert.equal(theme.mode, mode);
    assert.equal(theme.label, 'Regravity');

    const s = theme.seeds;
    checkContrast(s.primaryForeground, s.primary, 4.5);
    checkContrast(s.foreground, s.sidebar, 4.5);
    checkContrast(s.foreground, s.sidebarStrong, 4.5);
    for (const bg of [s.background, s.card, s.cardStrong]) {
      checkContrast(s.foreground, bg, 4.5);
      checkContrast(s.codeForeground, bg, 4.5);
      checkContrast(s.link, bg, 4.5);
      for (const color of [s.success, s.warning, s.error]) {
        checkContrast(color, bg, 3);
      }
    }
    for (const color of Object.values(theme.syntax)) checkContrast(color, s.background, 4.5);

    for (const [surface, name] of Object.entries({ home: 'home', chat: 'chat', chatColumn: 'chatcol' })) {
      const { src, opacity } = theme.wallpapers[surface];
      assert.equal(src, `assets/theme-regravity-${name}-${mode}.svg`);
      assert.ok(opacity > 0 && opacity <= 1);
      const svg = fs.readFileSync(new URL(src, plugin), 'utf8');
      assert.ok(Buffer.byteLength(svg) <= 512 * 1024);
      assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
      if (svg.includes('@keyframes')) assert.match(svg, /prefers-reduced-motion: reduce/);
    }
  });
}
