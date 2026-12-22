import test from 'node:test';
import assert from 'node:assert/strict';

import {
  THEMES,
  ARTISTIC_THEME_IDS,
  CLASSIC_THEME_IDS,
  isLightTheme,
  getArtisticPatternId,
  buildArtisticSvgDefsMarkup,
  syncMapArtisticSvgDefs,
  resolveThemeFill,
  getThemeBorderTraits,
  setStatusColor,
  setTheme,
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

test('buildArtisticSvgDefsMarkup: tüm 6 çizim stili özel kullanıcı renkleriyle cache-bust edilmiş SVG desenleri üretir', () => {
  const customColors = { visited: '#123456', planned: '#abcdef', wishlist: '#654321' };
  for (const id of ARTISTIC_THEME_IDS) {
    const cfg = THEMES[id];
    const svg = buildArtisticSvgDefsMarkup(cfg.artStyle, customColors);
    const landId = getArtisticPatternId(cfg.artStyle, 'land', cfg.landFill);
    assert.ok(svg.includes(`id="${landId}"`), `${id} missing scoped land pattern ${landId}`);
    assert.ok(svg.includes(`id="roamo-pat-${cfg.artStyle}-visited-123456"`), `${id} missing scoped visited pattern`);
    assert.ok(svg.includes(`id="roamo-pat-${cfg.artStyle}-planned-abcdef"`), `${id} missing scoped planned pattern`);
    assert.ok(svg.includes(`id="roamo-pat-${cfg.artStyle}-wishlist-654321"`), `${id} missing scoped wishlist pattern`);
    assert.ok(svg.toLowerCase().includes('#123456') || svg.length > 200, `${id} should reflect custom status colors`);
  }
  assert.strictEqual(buildArtisticSvgDefsMarkup(undefined, customColors), '');
});

test('resolveThemeFill & getThemeBorderTraits: klasik temalar düz renk, sanatsal temalar cache-bustlı SVG pattern ve özel sınır döner', () => {
  assert.strictEqual(resolveThemeFill('visited', '#ff5722', THEMES.dark), '#ff5722');
  assert.strictEqual(resolveThemeFill('unvisited', '#1e293b', THEMES.dark), '#1e293b');

  assert.strictEqual(resolveThemeFill('visited', '#ff5722', THEMES.sketch), 'url(#roamo-pat-sketch-visited-ff5722)');
  assert.strictEqual(resolveThemeFill('planned', '#f59e0b', THEMES.pixel), 'url(#roamo-pat-pixel-planned-f59e0b)');
  assert.strictEqual(resolveThemeFill('wishlist', '#8b5cf6', THEMES.blueprint), 'url(#roamo-pat-blueprint-wishlist-8b5cf6)');
  assert.strictEqual(resolveThemeFill('unvisited', '#fcf9f2', THEMES.sketch), 'url(#roamo-pat-sketch-land-fcf9f2)');
  assert.strictEqual(resolveThemeFill('visited', '#ff5722', THEMES.sketch, { subtle: true }), '#ff5722');

  const pixelBorder = getThemeBorderTraits(THEMES.pixel, { zoomed: false, subdivision: false });
  assert.strictEqual(pixelBorder.lineJoin, 'miter');
  assert.strictEqual(pixelBorder.lineCap, 'square');

  const sketchSubBorder = getThemeBorderTraits(THEMES.sketch, { subdivision: true });
  assert.strictEqual(sketchSubBorder.dashArray, '5, 3');

  const blueprintSubBorder = getThemeBorderTraits(THEMES.blueprint, { subdivision: true });
  assert.strictEqual(blueprintSubBorder.dashArray, '6, 3');
});

test('cutout & cyberpunk: boyalı vs boyasız cutout sınır ayrımı ve okunaklı cyberpunk textMuted rengi', () => {
  assert.strictEqual(THEMES.cutout.landBorder, '#c4b7a0');
  assert.strictEqual(THEMES.cutout.landBorderZoomed, '#a69880');
  assert.strictEqual(THEMES.cyberpunk.textMuted, '#8be9fd');

  const cutoutUnvisited = getThemeBorderTraits(THEMES.cutout, { zoomed: false, status: 'unvisited' });
  assert.strictEqual(cutoutUnvisited.color, '#c4b7a0');
  assert.strictEqual(cutoutUnvisited.opacity, 0.88);
  assert.ok(cutoutUnvisited.weight >= 1.15);
  assert.strictEqual(cutoutUnvisited.dashArray, null);

  const cutoutUnvisitedZoomed = getThemeBorderTraits(THEMES.cutout, { zoomed: true, status: 'unvisited' });
  assert.strictEqual(cutoutUnvisitedZoomed.color, '#a69880');

  const cutoutPainted = getThemeBorderTraits(THEMES.cutout, { zoomed: false, status: 'visited' });
  assert.strictEqual(cutoutPainted.color, '#ffffff');
  assert.strictEqual(cutoutPainted.opacity, 0.98);
  assert.ok(cutoutPainted.weight >= 2.0);
  assert.strictEqual(cutoutPainted.dashArray, null);
});

test('syncMapArtisticSvgDefs & setStatusColor: WebKit uyumlu 2x2 SVG defs ve özel renk değişiminde anında desen yenileme', () => {
  const prevDocument = globalThis.document;
  const prevLocalStorage = globalThis.localStorage;

  const store = new Map();
  const makeNode = (tag) => ({
    tagName: tag,
    attributes: {},
    style: { cssText: '', setProperty() {} },
    children: [],
    innerHTML: '',
    classList: { toggle() {} },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k]; },
    appendChild(child) { this.children.push(child); return child; },
    querySelector(sel) {
      return this.children.find(c => c.tagName === sel) || null;
    }
  });

  const body = makeNode('body');
  const docRoot = makeNode('html');
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  globalThis.document = {
    documentElement: docRoot,
    body,
    createElementNS: (_ns, tag) => makeNode(tag),
    getElementById: (id) => body.children.find(c => c.attributes.id === id) || null
  };

  try {
    setTheme('sketch');
    syncMapArtisticSvgDefs(THEMES.sketch);
    const svgEl = globalThis.document.getElementById('roamo-art-svg-defs');
    assert.ok(svgEl, 'roamo-art-svg-defs should be mounted');
    assert.strictEqual(svgEl.getAttribute('width'), '2');
    assert.strictEqual(svgEl.getAttribute('height'), '2');
    assert.strictEqual(svgEl.getAttribute('aria-hidden'), 'true');
    assert.ok(!/display\s*:\s*none/i.test(svgEl.style.cssText), 'must never use display:none');
    assert.ok(/width\s*:\s*2px/i.test(svgEl.style.cssText) && /height\s*:\s*2px/i.test(svgEl.style.cssText));

    const defsEl = svgEl.querySelector('defs');
    assert.ok(defsEl.innerHTML.includes('roamo-pat-sketch-visited-ff5722'));

    setStatusColor('visited', '#00aa55');
    assert.ok(defsEl.innerHTML.includes('roamo-pat-sketch-visited-00aa55'), 'setStatusColor must regenerate SVG defs');
    assert.ok(!defsEl.innerHTML.includes('roamo-pat-sketch-visited-ff5722'), 'stale color pattern ID should be replaced');
  } finally {
    globalThis.document = prevDocument;
    globalThis.localStorage = prevLocalStorage;
  }
});
