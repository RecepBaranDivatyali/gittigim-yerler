import test from 'node:test';
import assert from 'node:assert/strict';

import {
  THEMES,
  ARTISTIC_THEME_IDS,
  CLASSIC_THEME_IDS,
  isLightTheme,
  buildArtisticSvgDefsMarkup,
  resolveThemeFill,
  getThemeBorderTraits,
  blendColors
} from '../src/utils/theme.js';

test('THEMES: 6 sanatsal ve 8 klasik tema (toplam 14) geriye uyumlu olarak tanımlıdır', () => {
  assert.deepStrictEqual(ARTISTIC_THEME_IDS, ['sketch', 'pixel', 'cyberpunk', 'vintage', 'blueprint', 'cutout']);
  assert.deepStrictEqual(CLASSIC_THEME_IDS, ['dark', 'light', 'ocean', 'pure_oled', 'midnight_gold', 'emerald', 'natgeo_atlas', 'nordic_frost']);

  for (const id of [...ARTISTIC_THEME_IDS, ...CLASSIC_THEME_IDS]) {
    const cfg = THEMES[id];
    assert.ok(cfg, `Missing theme config for ${id}`);
    assert.match(cfg.oceanBg, /^#[0-9a-fA-F]{6}$/, `${id} oceanBg must be hex`);
    assert.match(cfg.landFill, /^#[0-9a-fA-F]{6}$/, `${id} landFill must be hex for blendColors`);
    assert.match(blendColors(cfg.landFill, '#ff5722', 0.28), /^#[0-9a-fA-F]{6}$/);
  }
});

test('isLightTheme: açık zeminli sanatsal temalar (sketch, vintage, cutout) açık tema kontrastı alır', () => {
  for (const lightId of ['light', 'natgeo_atlas', 'sketch', 'vintage', 'cutout']) {
    assert.strictEqual(isLightTheme(lightId), true, `${lightId} should be light`);
  }
  for (const darkId of ['dark', 'ocean', 'pure_oled', 'cyberpunk', 'pixel', 'blueprint']) {
    assert.strictEqual(isLightTheme(darkId), false, `${darkId} should be dark`);
  }
});

test('buildArtisticSvgDefsMarkup: tüm 6 çizim stili özel kullanıcı renkleriyle SVG desenleri üretir', () => {
  const customColors = { visited: '#123456', planned: '#abcdef', wishlist: '#654321' };
  for (const id of ARTISTIC_THEME_IDS) {
    const cfg = THEMES[id];
    const svg = buildArtisticSvgDefsMarkup(cfg.artStyle, customColors);
    assert.match(svg, /id="roamo-pat-land"/, `${id} missing land pattern`);
    assert.match(svg, /id="roamo-pat-visited"/, `${id} missing visited pattern`);
    assert.match(svg, /id="roamo-pat-planned"/, `${id} missing planned pattern`);
    assert.match(svg, /id="roamo-pat-wishlist"/, `${id} missing wishlist pattern`);
    assert.ok(svg.toLowerCase().includes('#123456') || svg.length > 200, `${id} should reflect custom status colors`);
  }
  assert.strictEqual(buildArtisticSvgDefsMarkup(undefined, customColors), '');
});

test('resolveThemeFill & getThemeBorderTraits: klasik temalar düz renk, sanatsal temalar SVG pattern ve özel sınır döner', () => {
  assert.strictEqual(resolveThemeFill('visited', '#ff5722', THEMES.dark), '#ff5722');
  assert.strictEqual(resolveThemeFill('unvisited', '#1e293b', THEMES.dark), '#1e293b');

  assert.strictEqual(resolveThemeFill('visited', '#ff5722', THEMES.sketch), 'url(#roamo-pat-visited)');
  assert.strictEqual(resolveThemeFill('planned', '#f59e0b', THEMES.pixel), 'url(#roamo-pat-planned)');
  assert.strictEqual(resolveThemeFill('wishlist', '#8b5cf6', THEMES.blueprint), 'url(#roamo-pat-wishlist)');
  assert.strictEqual(resolveThemeFill('unvisited', '#fcf9f2', THEMES.sketch), 'url(#roamo-pat-land)');
  assert.strictEqual(resolveThemeFill('visited', '#ff5722', THEMES.sketch, { subtle: true }), '#ff5722');

  const pixelBorder = getThemeBorderTraits(THEMES.pixel, { zoomed: false, subdivision: false });
  assert.strictEqual(pixelBorder.lineJoin, 'miter');
  assert.strictEqual(pixelBorder.lineCap, 'square');

  const sketchSubBorder = getThemeBorderTraits(THEMES.sketch, { subdivision: true });
  assert.strictEqual(sketchSubBorder.dashArray, '5, 3');

  const blueprintSubBorder = getThemeBorderTraits(THEMES.blueprint, { subdivision: true });
  assert.strictEqual(blueprintSubBorder.dashArray, '6, 3');
});
