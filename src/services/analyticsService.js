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
  'platform'
]);

const isNative = () => typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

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
let nativeReady = false;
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

  if (isNative()) {
    if (!nativeReady) return;
    for (const [key, value] of entries) {
      await FirebaseAnalytics.setUserProperty({ key, value });
    }
  } else if (webAnalytics) {
    setUserProperties(webAnalytics, cleanProps);
  }
}

/**
 * Initializes Firebase Analytics with ad-free, non-tracking consent defaults.
 * Native uses @capacitor-firebase/analytics exclusively; Web uses firebase/analytics exclusively.
 * @param {{ language?: string, theme?: string }} [options]
 * @returns {Promise<boolean>}
 */
export async function initAnalytics({ language, theme } = {}) {
  try {
    if (typeof window === 'undefined') return false;
    if (initPromise) return await initPromise;

    initPromise = (async () => {
      try {
        if (isNative()) {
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
          nativeReady = true;
        } else {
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
        }

        await applyUserProperties({
          app_language: language,
          app_theme: theme,
          platform: getPlatformLabel()
        });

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
  return isNative() ? nativeReady : Boolean(webAnalytics);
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

    if (isNative()) {
      await FirebaseAnalytics.setCurrentScreen({
        screenName: cleanScreen,
        screenClassOverride: cleanClass
      });
    } else if (webAnalytics) {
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

    const eventName = normalizeEventName(name);
    const cleanParams = sanitizeAnalyticsParams(params);

    if (isNative()) {
      await FirebaseAnalytics.logEvent({
        name: eventName,
        params: cleanParams
      });
    } else if (webAnalytics) {
      logEvent(webAnalytics, eventName, cleanParams);
    }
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

    if (isNative()) {
      await FirebaseAnalytics.setUserId({ userId: safeUid });
    } else if (webAnalytics) {
      setUserId(webAnalytics, safeUid);
    }
  } catch {}
}

/**
 * Sets allowed non-PII user properties (`app_language`, `app_theme`, `account_type`, `platform`).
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
    if (isNative()) {
      await FirebaseAnalytics.resetAnalyticsData();
    }
  } catch {}
}
