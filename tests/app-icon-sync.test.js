import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  APP_ICON_SYNC_STORAGE_KEY,
  DEFAULT_ICON_SPEC,
  THEME_ICON_MAP,
  isAppIconSyncEnabled,
  resolveAppIconSpec,
  syncWebFavicon,
  syncAppIconWithTheme,
  setAppIconSyncEnabled,
  flushPendingIosIconSync
} from '../src/utils/appIconSync.js';
import {
  ARTISTIC_THEME_IDS,
  CLASSIC_THEME_IDS,
  getTheme,
  setTheme
} from '../src/utils/theme.js';

function withMockedGlobals(overrides, fn) {
  const saved = new Map();
  for (const [key, value] of Object.entries(overrides)) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      value,
      configurable: true,
      writable: true
    });
  }
  try {
    return fn();
  } finally {
    for (const [key, desc] of saved.entries()) {
      if (desc) {
        Object.defineProperty(globalThis, key, desc);
      } else {
        delete globalThis[key];
      }
    }
  }
}

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    }
  };
}

function createMockElement(tagName, initialAttrs = {}) {
  const attrs = new Map(Object.entries(initialAttrs));
  return {
    tagName: tagName.toUpperCase(),
    getAttribute(name) {
      return attrs.has(name) ? attrs.get(name) : null;
    },
    setAttribute(name, value) {
      attrs.set(name, String(value));
    },
    removeAttribute(name) {
      attrs.delete(name);
    },
    hasAttribute(name) {
      return attrs.has(name);
    }
  };
}

function createMockDocumentHead() {
  const links = [
    createMockElement('link', { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }),
    createMockElement('link', { rel: 'icon', type: 'image/png', sizes: '64x64', href: '/favicon.png' }),
    createMockElement('link', { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/icon-192.png' }),
    createMockElement('link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }),
    createMockElement('link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' })
  ];

  const matchesSingle = (el, selector) => {
    if (selector === 'link[sizes="64x64"]') return el.getAttribute('sizes') === '64x64';
    if (selector === 'link[sizes="192x192"]') return el.getAttribute('sizes') === '192x192';
    if (selector === 'link[rel="apple-touch-icon"]') return el.getAttribute('rel') === 'apple-touch-icon';
    if (selector === '[data-stashed-favicon="1"]') return el.getAttribute('data-stashed-favicon') === '1';
    if (selector === 'link[rel="icon"][type="image/svg+xml"]') {
      return el.getAttribute('rel') === 'icon' && el.getAttribute('type') === 'image/svg+xml';
    }
    if (selector === 'link[rel="icon"][type="image/x-icon"]') {
      return el.getAttribute('rel') === 'icon' && el.getAttribute('type') === 'image/x-icon';
    }
    return false;
  };

  const head = {
    links,
    querySelector(selector) {
      return links.find((el) => matchesSingle(el, selector)) || null;
    },
    querySelectorAll(selector) {
      const parts = selector.split(',').map((s) => s.trim()).filter(Boolean);
      return links.filter((el) => parts.some((p) => matchesSingle(el, p)));
    },
    appendChild(el) {
      links.push(el);
      return el;
    }
  };

  return {
    head,
    createElement(tag) {
      return createMockElement(tag);
    }
  };
}

test('THEME_ICON_MAP: all 6 artistic themes map accurately and icon files exist on disk', () => {
  const expectedVariants = {
    sketch: { variant: 'sketch', iosIconName: 'AppIconSketch' },
    pixel: { variant: 'pixel', iosIconName: 'AppIconPixel' },
    cyberpunk: { variant: 'neon', iosIconName: 'AppIconNeon' },
    vintage: { variant: 'vintage', iosIconName: 'AppIconVintage' },
    blueprint: { variant: 'blueprint', iosIconName: 'AppIconBlueprint' },
    cutout: { variant: 'cutout', iosIconName: 'AppIconCutout' }
  };

  assert.deepStrictEqual(Object.keys(THEME_ICON_MAP).sort(), [...ARTISTIC_THEME_IDS].sort());

  for (const themeId of ARTISTIC_THEME_IDS) {
    const spec = THEME_ICON_MAP[themeId];
    const exp = expectedVariants[themeId];
    assert.strictEqual(spec.variant, exp.variant);
    assert.strictEqual(spec.iosIconName, exp.iosIconName);
    assert.strictEqual(spec.web64, `/icons/icon-${exp.variant}-64.png`);
    assert.strictEqual(spec.web192, `/icons/icon-${exp.variant}-192.png`);

    const web64Path = path.resolve(process.cwd(), 'public', spec.web64.replace(/^\//, ''));
    const web192Path = path.resolve(process.cwd(), 'public', spec.web192.replace(/^\//, ''));
    const iosContentsPath = path.resolve(
      process.cwd(),
      'ios/App/App/Assets.xcassets',
      `${spec.iosIconName}.appiconset`,
      'Contents.json'
    );

    assert.ok(fs.existsSync(web64Path), `Missing web64 icon: ${web64Path}`);
    assert.ok(fs.existsSync(web192Path), `Missing web192 icon: ${web192Path}`);
    assert.ok(fs.existsSync(iosContentsPath), `Missing iOS iconset Contents.json: ${iosContentsPath}`);
  }
});

test('resolveAppIconSpec: classic themes map to default icon spec', () => {
  for (const classicId of CLASSIC_THEME_IDS) {
    const spec = resolveAppIconSpec(classicId, true);
    assert.deepStrictEqual(spec, DEFAULT_ICON_SPEC);
    assert.strictEqual(spec.variant, 'default');
  }
});

test('setAppIconSyncEnabled: disabling forces default icon while preserving theme, re-enabling restores artistic icon', () => {
  const storage = createMemoryStorage();
  const androidCalls = [];

  withMockedGlobals({
    localStorage: storage,
    document: undefined,
    window: {
      NativeAuthBridge: {
        setAppIconVariant(variant) {
          androidCalls.push(variant);
        }
      }
    }
  }, () => {
    assert.strictEqual(isAppIconSyncEnabled(), true);

    setTheme('sketch');
    assert.strictEqual(getTheme(), 'sketch');
    assert.strictEqual(resolveAppIconSpec(getTheme()).variant, 'sketch');
    assert.strictEqual(androidCalls.at(-1), 'sketch');

    const disabledSpec = setAppIconSyncEnabled(false, getTheme());
    assert.strictEqual(storage.getItem(APP_ICON_SYNC_STORAGE_KEY), '0');
    assert.strictEqual(isAppIconSyncEnabled(), false);
    assert.strictEqual(disabledSpec.variant, 'default');
    assert.strictEqual(resolveAppIconSpec(getTheme()).variant, 'default');
    assert.strictEqual(getTheme(), 'sketch');
    assert.strictEqual(androidCalls.at(-1), 'default');

    const enabledSpec = setAppIconSyncEnabled(true, getTheme());
    assert.strictEqual(storage.getItem(APP_ICON_SYNC_STORAGE_KEY), '1');
    assert.strictEqual(isAppIconSyncEnabled(), true);
    assert.strictEqual(enabledSpec.variant, 'sketch');
    assert.strictEqual(resolveAppIconSpec(getTheme()).variant, 'sketch');
    assert.strictEqual(androidCalls.at(-1), 'sketch');
  });
});

test('syncWebFavicon: stashes SVG/ICO favicons on artistic icon and restores them on default', () => {
  const mockDoc = createMockDocumentHead();

  withMockedGlobals({ document: mockDoc }, () => {
    syncWebFavicon(THEME_ICON_MAP.cyberpunk);

    const icoLink = mockDoc.head.links[0];
    const png64 = mockDoc.head.querySelector('link[sizes="64x64"]');
    const png192 = mockDoc.head.querySelector('link[sizes="192x192"]');
    const svgLink = mockDoc.head.links[3];
    const appleTouch = mockDoc.head.querySelector('link[rel="apple-touch-icon"]');

    assert.strictEqual(icoLink.getAttribute('data-stashed-favicon'), '1');
    assert.strictEqual(icoLink.getAttribute('rel'), null);
    assert.strictEqual(svgLink.getAttribute('data-stashed-favicon'), '1');
    assert.strictEqual(svgLink.getAttribute('rel'), null);
    assert.strictEqual(png64.getAttribute('href'), '/icons/icon-neon-64.png');
    assert.strictEqual(png192.getAttribute('href'), '/icons/icon-neon-192.png');
    assert.strictEqual(appleTouch.getAttribute('href'), '/icons/icon-neon-192.png');

    syncWebFavicon(DEFAULT_ICON_SPEC);

    assert.strictEqual(icoLink.getAttribute('rel'), 'icon');
    assert.strictEqual(icoLink.hasAttribute('data-stashed-favicon'), false);
    assert.strictEqual(svgLink.getAttribute('rel'), 'icon');
    assert.strictEqual(svgLink.hasAttribute('data-stashed-favicon'), false);
    assert.strictEqual(png64.getAttribute('href'), '/favicon.png');
    assert.strictEqual(png192.getAttribute('href'), '/icon-192.png');
    assert.strictEqual(appleTouch.getAttribute('href'), '/apple-touch-icon.png');
  });
});

test('syncAppIconWithTheme: dispatches Android and iOS bridges with exact payloads and avoids cold-start iOS calls', () => {
  const storage = createMemoryStorage();
  const androidCalls = [];
  const iosMessages = [];

  withMockedGlobals({
    localStorage: storage,
    document: undefined,
    window: {
      NativeAuthBridge: {
        setAppIconVariant(variant) {
          androidCalls.push(variant);
        }
      },
      webkit: {
        messageHandlers: {
          nativeAuth: {
            postMessage(payload) {
              iosMessages.push(payload);
            }
          }
        }
      }
    }
  }, () => {
    // Cold start on classic theme (default) should not trigger iOS postMessage
    syncAppIconWithTheme('dark', { userInitiated: false });
    flushPendingIosIconSync();
    assert.deepStrictEqual(androidCalls, ['default']);
    assert.strictEqual(iosMessages.length, 0);

    // Rapid user theme switches should debounce and only send the final variant on flush
    syncAppIconWithTheme('sketch', { userInitiated: true });
    syncAppIconWithTheme('blueprint', { userInitiated: true });
    assert.strictEqual(iosMessages.length, 0);
    const flushed = flushPendingIosIconSync();
    assert.strictEqual(flushed, true);
    assert.deepStrictEqual(iosMessages, [
      { action: 'setAppIcon', variant: 'blueprint', iconName: 'AppIconBlueprint' }
    ]);
    assert.strictEqual(storage.getItem('gv_ios_synced_icon'), 'blueprint');

    // Cold start when already synced to blueprint should not trigger another iOS call
    syncAppIconWithTheme('blueprint', { userInitiated: false });
    flushPendingIosIconSync();
    assert.strictEqual(iosMessages.length, 1);

    // Immediate iOS option for deterministic testing when switching back to classic
    syncAppIconWithTheme('ocean', { userInitiated: true, immediateIos: true });
    assert.deepStrictEqual(iosMessages[1], {
      action: 'setAppIcon',
      variant: 'default',
      iconName: ''
    });
    assert.strictEqual(storage.getItem('gv_ios_synced_icon'), 'default');
    assert.deepStrictEqual(androidCalls, ['default', 'sketch', 'blueprint', 'blueprint', 'default']);
  });
});
