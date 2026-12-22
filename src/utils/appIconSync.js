// appIconSync.js - Dynamic themed app icon & web favicon synchronization
export const APP_ICON_SYNC_STORAGE_KEY = 'gv_sync_app_icon';
const IOS_SYNCED_ICON_STORAGE_KEY = 'gv_ios_synced_icon';
const IOS_SYNC_DEBOUNCE_MS = 300;

export const DEFAULT_ICON_SPEC = {
  variant: 'default',
  iosIconName: '',
  web64: '/favicon.png',
  web192: '/icon-192.png'
};

export const THEME_ICON_MAP = {
  sketch: {
    variant: 'sketch',
    iosIconName: 'AppIconSketch',
    web64: '/icons/icon-sketch-64.png',
    web192: '/icons/icon-sketch-192.png'
  },
  pixel: {
    variant: 'pixel',
    iosIconName: 'AppIconPixel',
    web64: '/icons/icon-pixel-64.png',
    web192: '/icons/icon-pixel-192.png'
  },
  cyberpunk: {
    variant: 'neon',
    iosIconName: 'AppIconNeon',
    web64: '/icons/icon-neon-64.png',
    web192: '/icons/icon-neon-192.png'
  },
  vintage: {
    variant: 'vintage',
    iosIconName: 'AppIconVintage',
    web64: '/icons/icon-vintage-64.png',
    web192: '/icons/icon-vintage-192.png'
  },
  blueprint: {
    variant: 'blueprint',
    iosIconName: 'AppIconBlueprint',
    web64: '/icons/icon-blueprint-64.png',
    web192: '/icons/icon-blueprint-192.png'
  },
  cutout: {
    variant: 'cutout',
    iosIconName: 'AppIconCutout',
    web64: '/icons/icon-cutout-64.png',
    web192: '/icons/icon-cutout-192.png'
  }
};

let iosSyncTimer = null;
let pendingIosSync = null;

export function isAppIconSyncEnabled() {
  try {
    return localStorage.getItem(APP_ICON_SYNC_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function resolveAppIconSpec(themeId, syncEnabled = isAppIconSyncEnabled()) {
  if (!syncEnabled || !themeId || !THEME_ICON_MAP[themeId]) {
    return DEFAULT_ICON_SPEC;
  }
  return THEME_ICON_MAP[themeId];
}

function upsertHeadLink(selector, attributes) {
  let el = document.head.querySelector(selector);
  let created = false;
  if (!el) {
    el = document.createElement('link');
    created = true;
  }
  for (const [key, value] of Object.entries(attributes)) {
    el.setAttribute(key, value);
  }
  if (created) {
    document.head.appendChild(el);
  }
  return el;
}

export function syncWebFavicon(spec = DEFAULT_ICON_SPEC) {
  if (typeof document === 'undefined' || !document.head) return;
  const resolved = spec || DEFAULT_ICON_SPEC;

  if (resolved.variant !== 'default') {
    // Browsers prefer SVG/ICO favicons over PNG; stash them so themed PNG icons take effect.
    const competingIcons = document.head.querySelectorAll(
      'link[rel="icon"][type="image/svg+xml"], link[rel="icon"][type="image/x-icon"]'
    );
    competingIcons.forEach((el) => {
      el.setAttribute('data-stashed-favicon', '1');
      el.removeAttribute('rel');
    });

    upsertHeadLink('link[sizes="64x64"]', {
      rel: 'icon',
      type: 'image/png',
      sizes: '64x64',
      href: resolved.web64
    });
    upsertHeadLink('link[sizes="192x192"]', {
      rel: 'icon',
      type: 'image/png',
      sizes: '192x192',
      href: resolved.web192
    });
    upsertHeadLink('link[rel="apple-touch-icon"]', {
      rel: 'apple-touch-icon',
      sizes: '180x180',
      href: resolved.web192
    });
    return;
  }

  const stashedIcons = document.head.querySelectorAll('[data-stashed-favicon="1"]');
  stashedIcons.forEach((el) => {
    el.setAttribute('rel', 'icon');
    el.removeAttribute('data-stashed-favicon');
  });

  upsertHeadLink('link[sizes="64x64"]', {
    rel: 'icon',
    type: 'image/png',
    sizes: '64x64',
    href: '/favicon.png'
  });
  upsertHeadLink('link[sizes="192x192"]', {
    rel: 'icon',
    type: 'image/png',
    sizes: '192x192',
    href: '/icon-192.png'
  });
  upsertHeadLink('link[rel="apple-touch-icon"]', {
    rel: 'apple-touch-icon',
    sizes: '180x180',
    href: '/apple-touch-icon.png'
  });
}

export function flushPendingIosIconSync() {
  if (iosSyncTimer) {
    clearTimeout(iosSyncTimer);
    iosSyncTimer = null;
  }
  if (!pendingIosSync) return false;
  const { handler, spec } = pendingIosSync;
  pendingIosSync = null;
  try {
    handler.postMessage({
      action: 'setAppIcon',
      variant: spec.variant,
      iconName: spec.iosIconName
    });
    try {
      localStorage.setItem(IOS_SYNCED_ICON_STORAGE_KEY, spec.variant);
    } catch {}
    return true;
  } catch {
    return false;
  }
}

export function syncAppIconWithTheme(themeId, options = {}) {
  const { userInitiated = false, immediateIos = false } = options;
  const spec = resolveAppIconSpec(themeId);

  syncWebFavicon(spec);

  if (
    typeof window !== 'undefined' &&
    window.NativeAuthBridge &&
    typeof window.NativeAuthBridge.setAppIconVariant === 'function'
  ) {
    try {
      window.NativeAuthBridge.setAppIconVariant(spec.variant);
    } catch {}
  }

  const iosHandler = typeof window !== 'undefined'
    ? window.webkit?.messageHandlers?.nativeAuth
    : null;

  if (iosHandler && typeof iosHandler.postMessage === 'function') {
    let lastSynced = 'default';
    try {
      lastSynced = localStorage.getItem(IOS_SYNCED_ICON_STORAGE_KEY) || 'default';
    } catch {}

    if (userInitiated || lastSynced !== spec.variant) {
      if (iosSyncTimer) {
        clearTimeout(iosSyncTimer);
        iosSyncTimer = null;
      }
      pendingIosSync = { handler: iosHandler, spec };
      if (immediateIos) {
        flushPendingIosIconSync();
      } else {
        iosSyncTimer = setTimeout(() => {
          flushPendingIosIconSync();
        }, IOS_SYNC_DEBOUNCE_MS);
      }
    }
  }

  return spec;
}

export function setAppIconSyncEnabled(enabled, currentThemeId, options = {}) {
  try {
    localStorage.setItem(APP_ICON_SYNC_STORAGE_KEY, enabled ? '1' : '0');
  } catch {}
  return syncAppIconWithTheme(currentThemeId, { ...options, userInitiated: true });
}
