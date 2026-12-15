import { FirebaseAnalytics, ConsentType, ConsentStatus } from '@capacitor-firebase/analytics';
import {
  isSupported,
  getAnalytics,
  logEvent,
  setUserId,
  setUserProperties,
  setAnalyticsCollectionEnabled,
  setConsent
} from 'firebase/analytics';
import { app } from './firebase.js';

const PII_PARAM_KEYS = new Set([
  'email',
  'username',
  'displayname',
  'name',
  'note',
  'notes',
  'contact',
  'phone',
  'photourl',
  'avatar',
  'bio',
  'password',
  'token',
  'secret',
  'uid_email'
]);

const ALLOWED_USER_PROPERTY_KEYS = new Set([
  'app_language',
  'app_theme',
  'account_type',
  'platform',
  'install_source',
  'android_services'
]);

const ALLOWED_INSTALL_SOURCES = new Set([
  'google_play',
  'huawei_appgallery',
  'honor_appmarket',
  'samsung_galaxy_store',
  'amazon_appstore',
  'apple_app_store',
  'direct_apk',
  'other_android_store',
  'android_unknown',
  'web'
]);

const STORE_SESSION_EVENTS = {
  huawei_appgallery: 'store_session_huawei',
  google_play: 'store_session_google_play',
  apple_app_store: 'store_session_apple',
  direct_apk: 'store_session_direct_apk',
  web: 'store_session_web'
};

const isNative = () => typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

/**
 * Detects store installation source and GMS/HMS availability for analytics attribution and fallback.
 * @returns {{ installSource: string, hasGms: boolean, androidServices: 'web' | 'ios' | 'gms' | 'hms' }}
 */
export function detectInstallEnvironment() {
  if (typeof window === 'undefined' || !isNative()) {
    return { installSource: 'web', hasGms: true, androidServices: 'web' };
  }

  let capPlatform = '';
  try {
    capPlatform = window.Capacitor?.getPlatform?.() || '';
  } catch {}

  if (capPlatform === 'ios') {
    return { installSource: 'apple_app_store', hasGms: true, androidServices: 'ios' };
  }

  let parsed = null;
  try {
    const rawJson = window.NativeAuthBridge?.getInstallEnvironmentJson?.();
    if (typeof rawJson === 'string' && rawJson.trim()) {
      parsed = JSON.parse(rawJson);
    }
  } catch {}

  const rawSource = typeof parsed?.install_source === 'string' ? parsed.install_source.trim() : '';
  const installSource = ALLOWED_INSTALL_SOURCES.has(rawSource) ? rawSource : 'android_unknown';
  const hasGms = typeof parsed?.has_gms === 'boolean' ? parsed.has_gms : true;

  return {
    installSource,
    hasGms,
    androidServices: hasGms ? 'gms' : 'hms'
  };
}

function getPlatformLabel() {
  if (typeof window === 'undefined') return 'unknown';
  if (isNative()) {
    try {
      const capPlatform = window.Capacitor?.getPlatform?.();
      if (capPlatform === 'android' || capPlatform === 'ios') return capPlatform;
    } catch {}
    return 'native';
  }
  return 'web';
}

let webAnalytics = null;
let activeChannel = 'none'; // 'native' | 'web' | 'none'
let initPromise = null;
let lastScreenViewName = '';
let lastScreenViewAt = 0;

/**
 * Normalizes a custom event name to comply with GA4 constraints:
 * lowercase, non-[a-z0-9_] replaced with '_', prefixed with 'ev_' if not starting with [a-z], max 40 chars.
 * @param {string} name
 * @returns {string}
 */
export function normalizeEventName(name) {
  let normalized = String(name ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  if (!normalized) {
    return 'ev_unknown';
  }
  if (!/^[a-z]/.test(normalized)) {
    normalized = `ev_${normalized}`;
  }
  return normalized.slice(0, 40);
}

/**
 * Sanitizes event parameters to prevent PII leakage and enforce GA4 limits:
 * - Strips PII keys (case-insensitive)
 * - Truncates keys to <= 40 chars and string values to <= 100 chars
 * - Keeps only finite numbers, booleans, and non-empty strings
 * - Keeps at most 25 parameters
 * @param {Record<string, unknown>} params
 * @returns {Record<string, string | number | boolean>}
 */
export function sanitizeAnalyticsParams(params) {
  if (!params || typeof params !== 'object' || Array.isArray(params)) {
    return {};
  }

  const sanitized = {};
  let count = 0;

  for (const [rawKey, value] of Object.entries(params)) {
    if (count >= 25) break;

    const keyTrimmed = String(rawKey ?? '').trim();
    if (!keyTrimmed) continue;

    const cleanKey = keyTrimmed.slice(0, 40);
    if (PII_PARAM_KEYS.has(keyTrimmed.toLowerCase()) || PII_PARAM_KEYS.has(cleanKey.toLowerCase())) {
      continue;
    }

    if (typeof value === 'number') {
      if (!Number.isFinite(value)) continue;
      sanitized[cleanKey] = value;
      count += 1;
    } else if (typeof value === 'boolean') {
      sanitized[cleanKey] = value;
      count += 1;
    } else if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) continue;
      sanitized[cleanKey] = trimmed.slice(0, 100);
      count += 1;
    }
  }

  return sanitized;
}

async function applyUserProperties(props) {
  if (!props || typeof props !== 'object' || Array.isArray(props)) return;

  const cleanProps = {};
  for (const [rawKey, rawVal] of Object.entries(props)) {
    const key = String(rawKey ?? '').trim();
    if (!ALLOWED_USER_PROPERTY_KEYS.has(key)) continue;
    if (rawVal === undefined || rawVal === null) continue;
    const val = String(rawVal).trim().slice(0, 36);
    if (!val) continue;
    cleanProps[key] = val;
  }

  const entries = Object.entries(cleanProps);
  if (entries.length === 0) return;

  if (activeChannel === 'native') {
    for (const [key, value] of entries) {
      await FirebaseAnalytics.setUserProperty({ key, value });
    }
  } else if (activeChannel === 'web' && webAnalytics) {
    setUserProperties(webAnalytics, cleanProps);
  }
}

async function initNativeChannel() {
  await FirebaseAnalytics.setConsent({
    type: ConsentType.AdStorage,
    status: ConsentStatus.Denied
  });
  await FirebaseAnalytics.setConsent({
    type: ConsentType.AdUserData,
    status: ConsentStatus.Denied
  });
  await FirebaseAnalytics.setConsent({
    type: ConsentType.AdPersonalization,
    status: ConsentStatus.Denied
  });
  await FirebaseAnalytics.setConsent({
    type: ConsentType.AnalyticsStorage,
    status: ConsentStatus.Granted
  });
  await FirebaseAnalytics.setEnabled({ enabled: true });
  activeChannel = 'native';
  return true;
}

async function initWebChannel() {
  const supported = await isSupported().catch(() => false);
  if (!supported) {
    return false;
  }

  setConsent({
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted'
  });

  webAnalytics = getAnalytics(app);
  setAnalyticsCollectionEnabled(webAnalytics, true);
  activeChannel = 'web';
  return true;
}

function getStoreSessionEventName(installSource) {
  return STORE_SESSION_EVENTS[installSource] || 'store_session_other';
}

async function sendEventNow(name, params = {}) {
  const eventName = normalizeEventName(name);
  const cleanParams = sanitizeAnalyticsParams(params);

  if (activeChannel === 'native') {
    await FirebaseAnalytics.logEvent({
      name: eventName,
      params: cleanParams
    });
  } else if (activeChannel === 'web' && webAnalytics) {
    logEvent(webAnalytics, eventName, cleanParams);
  }
}

/**
 * Initializes Firebase Analytics with ad-free, non-tracking consent defaults.
 * Uses native SDK on GMS devices and falls back to Web HTTPS Analytics on Web and HMS-only devices.
 * @param {{ language?: string, theme?: string }} [options]
 * @returns {Promise<boolean>}
 */
export async function initAnalytics({ language, theme } = {}) {
  try {
    if (typeof window === 'undefined') return false;
    if (initPromise) return await initPromise;

    initPromise = (async () => {
      try {
        const env = detectInstallEnvironment();

        if (isNative() && env.hasGms) {
          try {
            await initNativeChannel();
          } catch {
            const webReady = await initWebChannel();
            if (!webReady) return false;
          }
        } else {
          const webReady = await initWebChannel();
          if (!webReady) return false;
        }

        await applyUserProperties({
          app_language: language,
          app_theme: theme,
          platform: getPlatformLabel(),
          install_source: env.installSource,
          android_services: env.androidServices
        });

        let alreadyLogged = false;
        try {
          alreadyLogged =
            typeof sessionStorage !== 'undefined' &&
            sessionStorage.getItem('gv_store_session_logged') === '1';
        } catch {}

        if (!alreadyLogged) {
          const storeParams = {
            install_source: env.installSource,
            android_services: env.androidServices
          };
          await sendEventNow('store_session', storeParams);
          await sendEventNow(getStoreSessionEventName(env.installSource), storeParams);
          try {
            if (typeof sessionStorage !== 'undefined') {
              sessionStorage.setItem('gv_store_session_logged', '1');
            }
          } catch {}
        }

        return true;
      } catch {
        return false;
      }
    })();

    return await initPromise;
  } catch {
    return false;
  }
}

async function ensureReady() {
  if (typeof window === 'undefined') return false;
  if (initPromise) {
    try {
      await initPromise;
    } catch {}
  }
  return activeChannel === 'native' || activeChannel === 'web';
}

/**
 * Logs a screen_view event safely without PII.
 * @param {string} screenName
 * @param {string} [screenClass]
 */
export async function trackScreenView(screenName, screenClass) {
  try {
    const cleanScreen = String(screenName ?? '').trim().slice(0, 100);
    if (!cleanScreen) return;
    const cleanClass = String(screenClass ?? '').trim().slice(0, 100) || cleanScreen;

    const ready = await ensureReady();
    if (!ready) return;

    const now = Date.now();
    if (lastScreenViewName === cleanScreen && now - lastScreenViewAt < 400) {
      return;
    }
    lastScreenViewName = cleanScreen;
    lastScreenViewAt = now;

    if (activeChannel === 'native') {
      await FirebaseAnalytics.setCurrentScreen({
        screenName: cleanScreen,
        screenClassOverride: cleanClass
      });
    } else if (activeChannel === 'web' && webAnalytics) {
      logEvent(
        webAnalytics,
        'screen_view',
        sanitizeAnalyticsParams({
          firebase_screen: cleanScreen,
          firebase_screen_class: cleanClass,
          screen_name: cleanScreen,
          screen_class: cleanClass,
          page_title: cleanClass
        })
      );
    }
  } catch {}
}

/**
 * Logs a normalized, PII-sanitized custom analytics event.
 * @param {string} name
 * @param {Record<string, unknown>} [params]
 */
export async function trackEvent(name, params = {}) {
  try {
    const ready = await ensureReady();
    if (!ready) return;
    await sendEventNow(name, params);
  } catch {}
}

/**
 * Sets the anonymous Firebase UID (or null) for analytics. Emails are strictly rejected.
 * @param {string | null} uid
 */
export async function setAnalyticsUser(uid) {
  try {
    const ready = await ensureReady();
    if (!ready) return;

    const safeUid =
      typeof uid === 'string' && uid.trim() && !uid.includes('@')
        ? uid.trim().slice(0, 256)
        : null;

    if (activeChannel === 'native') {
      await FirebaseAnalytics.setUserId({ userId: safeUid });
    } else if (activeChannel === 'web' && webAnalytics) {
      setUserId(webAnalytics, safeUid);
    }
  } catch {}
}

/**
 * Sets allowed non-PII user properties (`app_language`, `app_theme`, `account_type`, `platform`, `install_source`, `android_services`).
 * @param {Record<string, unknown>} props
 */
export async function setAnalyticsUserProperties(props = {}) {
  try {
    const ready = await ensureReady();
    if (!ready) return;
    await applyUserProperties(props);
  } catch {}
}

/**
 * Resets analytics user identity and native analytics session data on logout or account deletion.
 */
export async function resetAnalyticsSession() {
  lastScreenViewName = '';
  lastScreenViewAt = 0;
  try {
    const ready = await ensureReady();
    if (!ready) return;

    await setAnalyticsUser(null);
    if (activeChannel === 'native') {
      await FirebaseAnalytics.resetAnalyticsData();
    }
  } catch {}
}
