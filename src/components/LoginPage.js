import { t, getLanguage, setLanguage } from '../utils/i18n.js';
import { sanitizeText, escapeHtml, sha256Hex } from '../utils/security.js';
import { registerOrUpdateCurrentUser } from '../utils/userDatabase.js';
import { auth } from '../services/firebase.js';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  OAuthProvider,
  updateProfile,
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
  sendPasswordResetEmail,
  getAdditionalUserInfo
} from 'firebase/auth';
import { trackEvent, setAnalyticsUser, setAnalyticsUserProperties } from '../services/analyticsService.js';
import { queueCloudSync, fetchAndMergeUserDataFromCloud, getUsernameLoginHint, clearSyncState, repairLocalWorldCities } from '../services/syncService.js';
import { restorePhotos, stashPhotos } from '../utils/photoStorage.js';
import { isUsernameAvailable, isUsernameAvailableAsync } from '../utils/userDatabase.js';
import { resetTravelData, silenceAndHydrateUnlockedAchievements, grantLegacyFounderAchievementsIfEligible, LEGACY_EVAL_STORAGE_KEY } from '../utils/storage.js';
import { LEGACY_FEEDBACK_ACHIEVEMENT_IDS } from '../data/achievements.js';
import { suppressAchievementNotifications } from '../utils/notifications.js';

const ALLOWED_AVATARS = [
  '🧭', '🗺️', '✈️', '🚀', '🏔️', '🏖️', '🎒', '🌊', '🚢', '🚂', 
  '🚁', '🏕️', '⛺', '🗿', '🗽', '🗼', '⛩️', '🌍', '🌎', '🌏',
  '🦅', '🐉', '🦁', '🐺', '🦊', '🐯', '🐻', '🐼', '🐨', '🐬', 
  '🐋', '🐧', '🦉', '🐪', '🐎', '🐤', '🐥', '🌺', '🌴', '🌲', 
  '🌋', '🌅', '🌌', '🪐', '⭐', '🔥', '⚡', '🌈', '💎', '🤠', 
  '🧳', '📸', '🏄', '🧗', '🚵', '🎿', '⛵', '🛰️', '🪂'
];

/**
 * Huawei/HMS cihaz tespiti.
 * Huawei cihazlarda Google Play Services yoktur → Google Sign-In çalışmaz.
 */
function isHuaweiDevice() {
  try {
    const ua = (navigator.userAgent || '').toLowerCase();
    if (ua.includes('huawei') || ua.includes('honor') || ua.includes('hmscore') || ua.includes('hms')) return true;
    if (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.getPlatform() === 'android') {
      if (typeof window.HMSPushKit !== 'undefined' || typeof window.HMS !== 'undefined') return true;
    }
    return false;
  } catch {
    return false;
  }
}

const HUAWEI_DEVICE = isHuaweiDevice();
// Apple sign-in needs the native iOS sheet or a browser popup. Inside the Android WebView neither works,
// and Apple only requires it on iOS, so the button is hidden on native Android.
const HIDE_APPLE_BUTTON = (() => {
  try { return window.Capacitor?.getPlatform?.() === 'android'; } catch { return false; }
})();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function withTimeout(promise, ms, fallbackOrThrow) {
  let timerId = null;
  const timeoutPromise = new Promise((resolve, reject) => {
    timerId = setTimeout(() => {
      if (fallbackOrThrow instanceof Error) {
        reject(fallbackOrThrow);
      } else if (typeof fallbackOrThrow === 'function') {
        try {
          resolve(fallbackOrThrow());
        } catch (err) {
          reject(err);
        }
      } else if (fallbackOrThrow !== undefined) {
        resolve(fallbackOrThrow);
      } else {
        const err = new Error('OPERATION_TIMEOUT');
        err.code = 'auth/network-request-failed';
        reject(err);
      }
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== null) clearTimeout(timerId);
  });
}

/** Eski veri var mı? (giriş yapılmadan önce localStorage'da gezgin verisi olan kullanıcılar) */
function hasLegacyData() {
  try {
    const worldRaw = localStorage.getItem('gittigim_yerler_world_v2');
    const turkeyRaw = localStorage.getItem('gittigim_yerler_turkey_v2');
    if (worldRaw) {
      const parsed = JSON.parse(worldRaw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) return true;
    }
    if (turkeyRaw) {
      const parsed = JSON.parse(turkeyRaw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) return true;
    }
  } catch {}
  return false;
}

// The owner key is lowercased; photos are stashed/restored under the exact auth uid.
const DATA_OWNER_UID_KEY = 'gv_data_owner_uid';

async function restoreAccountPhotos() {
  try {
    if (typeof auth?.authStateReady === 'function') await auth.authStateReady();
    const uid = auth?.currentUser?.uid;
    if (!uid) return;
    localStorage.setItem(DATA_OWNER_UID_KEY, uid);
    await restorePhotos(uid);
  } catch (err) {
    console.warn('Photo restore warning:', err);
  }
}

// Set the previous owner's photos aside before their local data is reset
async function stashAccountPhotos(ownerKey, authUid) {
  if (!ownerKey || ownerKey === '__guest__') return;
  const known = [localStorage.getItem(DATA_OWNER_UID_KEY), authUid]
    .find(uid => uid && uid.toLowerCase() === ownerKey);
  try {
    await stashPhotos(known || ownerKey);
  } catch (err) {
    console.warn('Photo stash warning:', err);
  }
}

export function restoreExistingSession() {
  const isLogged = localStorage.getItem('gv_logged_in') === '1' || sessionStorage.getItem('gv_logged_in') === '1';
  if (!isLogged) return null;

  try {
    const profileStr = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
    if (!profileStr) return null;
    const profile = JSON.parse(profileStr);
    if (!profile || !profile.username) return null;

    if (!localStorage.getItem('gv_data_owner_key')) {
      try {
        const ownerKey = profile.isGuest
          ? '__guest__'
          : String(profile.uid || auth?.currentUser?.uid || profile.email || profile.username || '').trim().toLowerCase();
        localStorage.setItem('gv_data_owner_key', ownerKey);
      } catch {}
    }
    repairLocalWorldCities();
    if (!profile.isGuest) restoreAccountPhotos();
    if (navigator.onLine && !profile.isGuest) {
      suppressAchievementNotifications(true);
      fetchAndMergeUserDataFromCloud(profile.uid || profile.username).then(() => {
        if (auth?.currentUser) {
          const granted = grantLegacyFounderAchievementsIfEligible({ authUser: auth.currentUser });
          if (granted) queueCloudSync(true);
        }
        silenceAndHydrateUnlockedAchievements();
        if (window.__refreshMapVisuals) window.__refreshMapVisuals();
        else if (window.__refreshMapStats) window.__refreshMapStats();
        setTimeout(() => suppressAchievementNotifications(false), 2000);
      }).catch(() => {
        setTimeout(() => suppressAchievementNotifications(false), 2000);
      });
    }
    if (!profile.isGuest && auth?.currentUser) {
      grantLegacyFounderAchievementsIfEligible({ authUser: auth.currentUser });
    }
    silenceAndHydrateUnlockedAchievements();
    setAnalyticsUser(profile.isGuest ? null : (profile.uid || auth?.currentUser?.uid || null));
    setAnalyticsUserProperties({ account_type: profile.isGuest ? 'guest' : 'auth' });
    return profile;
  } catch (e) {
    console.error('Profile parse error', e);
    localStorage.removeItem('gv_logged_in');
    sessionStorage.removeItem('gv_logged_in');
    return null;
  }
}

export async function ensureGuestSession() {
  const prevOwnerKey = localStorage.getItem('gv_data_owner_key') || '';
  const prevAuthUid = auth?.currentUser?.uid || null;
  if ((prevOwnerKey && prevOwnerKey !== '__guest__') || auth?.currentUser) {
    try {
      if (auth?.currentUser) await auth.signOut();
    } catch {}
    try {
      localStorage.removeItem('gv_admin_active');
    } catch {}
  }
  if (prevOwnerKey !== '__guest__') clearSyncState();
  if (prevOwnerKey && prevOwnerKey !== '__guest__') {
    await stashAccountPhotos(prevOwnerKey, prevAuthUid);
    try {
      await resetTravelData({ skipCloudSync: true });
    } catch (err) {
      console.warn('Reset local travel data before guest session warning:', err);
    }
    try {
      localStorage.setItem(LEGACY_EVAL_STORAGE_KEY, 'new_install');
      localStorage.removeItem('gv_unlocked_achievements');
    } catch {}
  } else if (localStorage.getItem(LEGACY_EVAL_STORAGE_KEY) === 'new_install') {
    try {
      const rawUn = localStorage.getItem('gv_unlocked_achievements');
      if (rawUn) {
        const parsedUn = JSON.parse(rawUn);
        if (Array.isArray(parsedUn)) {
          const filteredUn = parsedUn.filter(id => !LEGACY_FEEDBACK_ACHIEVEMENT_IDS.includes(id));
          localStorage.setItem('gv_unlocked_achievements', JSON.stringify(filteredUn));
        }
      }
    } catch {}
  }

  const currentLang = getLanguage();
  const guestProfile = {
    isGuest: true,
    username: currentLang === 'tr' ? 'Misafir Gezgin' : 'Guest Traveler',
    avatar: '🧭',
    createdAt: new Date().toISOString()
  };

  try {
    localStorage.setItem('gv_data_owner_key', '__guest__');
    localStorage.setItem('gv_logged_in', '1');
    localStorage.setItem('gv_profile', JSON.stringify(guestProfile));
    sessionStorage.removeItem('gv_logged_in');
    sessionStorage.removeItem('gv_profile');
  } catch {}

  setAnalyticsUser(null);
  setAnalyticsUserProperties({ account_type: 'guest' });
  return guestProfile;
}

export function renderLoginPage(container, onLogin, options = {}) {
  const { forceShow = false, onClose = null } = options || {};

  // Check if already logged in (Persistent localStorage or current sessionStorage)
  if (!forceShow) {
    const existingProfile = restoreExistingSession();
    if (existingProfile) {
      onLogin(existingProfile);
      return;
    }
  }

  // Eski veri var mı? Migration modu bayrağı (yalnızca owner key'i olmayan gerçek pre-auth verisi için)
  const showMigrationBanner = !localStorage.getItem('gv_data_owner_key') && hasLegacyData() && !localStorage.getItem('gv_migration_dismissed');

  let authMode = 'login'; // 'login' | 'register'
  let rememberMe = true;
  let selectedAvatar = '🧭';
  let showAllAvatars = false;
  let emailVal = '';
  let passwordVal = '';
  let usernameVal = '';
  let _isSubmitting = false;
  let migrateLegacyData = false;


  async function saveAndCompleteLogin(profile, remember, { isNewAccount = false } = {}) {
    suppressAchievementNotifications(true);
    if (profile && !profile.isGuest && auth?.currentUser?.uid) {
      profile.uid = auth.currentUser.uid;
    }
    const newOwnerKey = profile?.isGuest
      ? '__guest__'
      : String(profile?.uid || auth?.currentUser?.uid || profile?.email || profile?.username || '').trim().toLowerCase();
    const legacyEmailKey = String(profile?.email || profile?.username || '').trim().toLowerCase();
    const prevOwnerKey = localStorage.getItem('gv_data_owner_key') || '';
    const isSameOwner = prevOwnerKey !== '' && (prevOwnerKey === newOwnerKey || prevOwnerKey === legacyEmailKey);
    const wasGuest = prevOwnerKey === '__guest__';
    const isCreatingAccount = Boolean(isNewAccount);
    const canMigrateUnownedLegacy = Boolean(migrateLegacyData && !prevOwnerKey);

    // Clear local travel storage whenever switching accounts, registering a new non-guest account,
    // signing into an existing account from guest mode (so guest data never pollutes an existing account),
    // or transitioning from a real account into guest mode.
    // Exception: guest -> brand-new account preserves guest map progress and syncs it to the new account!
    const isSwitchingFromAccountToGuest = Boolean(profile?.isGuest && prevOwnerKey && prevOwnerKey !== '__guest__');
    const isSwitchingBetweenRealAccounts = Boolean(!profile?.isGuest && !wasGuest && !isSameOwner);
    const isGuestSigningIntoExistingAccount = Boolean(!profile?.isGuest && wasGuest && !isCreatingAccount);
    const isGuestCreatingNewAccount = Boolean(!profile?.isGuest && wasGuest && isCreatingAccount);

    // A base from another owner (or from before a logout) must never drive deletions
    if (!isSameOwner) clearSyncState();

    if (
      isSwitchingFromAccountToGuest ||
      isGuestSigningIntoExistingAccount ||
      ((isSwitchingBetweenRealAccounts || (!profile?.isGuest && !wasGuest && isCreatingAccount)) && !canMigrateUnownedLegacy)
    ) {
      if (!isSameOwner) await stashAccountPhotos(prevOwnerKey, auth?.currentUser?.uid);
      try {
        await resetTravelData({ skipCloudSync: true });
      } catch (err) {
        console.warn('Reset local travel data on account switch warning:', err);
      }
    }
    if (isCreatingAccount || isSwitchingFromAccountToGuest) {
      try { localStorage.setItem(LEGACY_EVAL_STORAGE_KEY, 'new_install'); } catch {}
    }
    if ((profile?.isGuest || isGuestCreatingNewAccount) && localStorage.getItem(LEGACY_EVAL_STORAGE_KEY) === 'new_install') {
      try {
        if (profile?.isGuest && prevOwnerKey !== '__guest__') {
          localStorage.removeItem('gv_unlocked_achievements');
        } else {
          const rawUn = localStorage.getItem('gv_unlocked_achievements');
          if (rawUn) {
            const parsedUn = JSON.parse(rawUn);
            if (Array.isArray(parsedUn)) {
              const filteredUn = parsedUn.filter(id => !LEGACY_FEEDBACK_ACHIEVEMENT_IDS.includes(id));
              localStorage.setItem('gv_unlocked_achievements', JSON.stringify(filteredUn));
            }
          }
        }
      } catch {}
    }
    migrateLegacyData = false;

    try {
      localStorage.setItem('gv_data_owner_key', newOwnerKey);
    } catch {}

    if (remember) {
      localStorage.setItem('gv_logged_in', '1');
      localStorage.setItem('gv_profile', JSON.stringify(profile));
      localStorage.setItem('gv_remember_me', '1');
      sessionStorage.removeItem('gv_logged_in');
      sessionStorage.removeItem('gv_profile');

      if (profile?.email && profile?.username) {
        try {
          const remembered = JSON.parse(localStorage.getItem('gv_remembered_accounts') || '{}');
          const cleanUser = String(profile.username).trim().toLowerCase().replace(/^@/, '');
          if (cleanUser) {
            remembered[cleanUser] = String(profile.email).trim().toLowerCase();
            localStorage.setItem('gv_remembered_accounts', JSON.stringify(remembered));
          }
        } catch {}
      }
    } else {
      sessionStorage.setItem('gv_logged_in', '1');
      sessionStorage.setItem('gv_profile', JSON.stringify(profile));
      localStorage.removeItem('gv_logged_in');
      localStorage.removeItem('gv_profile');
      localStorage.removeItem('gv_remember_me');
    }

    const emailLower = String(profile?.email || '').toLowerCase().trim();
    if (emailLower !== 'baranimoley@gmail.com' && emailLower !== 'barandivatyali@gmail.com') {
      try { localStorage.removeItem('gv_admin_active'); } catch {}
    }

    try {
      // Pull and merge ONLY this user's cloud data before rendering the map
      if (navigator.onLine && !profile?.isGuest) {
        try {
          const cloudData = await withTimeout(fetchAndMergeUserDataFromCloud(profile.username), 6000, null);
          if (cloudData) {
            if (cloudData.displayName && !isCreatingAccount) {
              profile.username = cloudData.displayName;
            }
            if (cloudData.avatar && !isCreatingAccount) {
              profile.avatar = cloudData.avatar;
            }
            if (cloudData.bio && (!profile.bio || !isCreatingAccount)) {
              profile.bio = cloudData.bio;
            }
            if (cloudData.photoUrl && (!profile.photoUrl || !isCreatingAccount)) {
              profile.photoUrl = cloudData.photoUrl;
            }
            if (remember) {
              localStorage.setItem('gv_profile', JSON.stringify(profile));
            } else {
              sessionStorage.setItem('gv_profile', JSON.stringify(profile));
            }
          }
        } catch {}
      }

      if (!profile?.isGuest) await restoreAccountPhotos();

      let worldVisits = {};
      let turkeyVisits = {};
      let worldCities = [];
      try {
        worldVisits = JSON.parse(localStorage.getItem('gittigim_yerler_world_v2') || '{}');
        turkeyVisits = JSON.parse(localStorage.getItem('gittigim_yerler_turkey_v2') || '{}');
        worldCities = JSON.parse(localStorage.getItem('gittigim_yerler_cities_v2') || '[]');
      } catch {}
      registerOrUpdateCurrentUser(profile, worldVisits, turkeyVisits, worldCities);

      if (isSwitchingFromAccountToGuest) {
        try { localStorage.setItem(LEGACY_EVAL_STORAGE_KEY, 'new_install'); } catch {}
      }
      if (!profile?.isGuest && auth?.currentUser) {
        grantLegacyFounderAchievementsIfEligible({ authUser: auth.currentUser });
      }
      if (!profile?.isGuest) {
        queueCloudSync(true);
      }
      silenceAndHydrateUnlockedAchievements();
      setTimeout(() => suppressAchievementNotifications(false), 2000);
    } catch (e) {
      console.warn('Could not register in community db / cloud sync', e);
      setTimeout(() => suppressAchievementNotifications(false), 2000);
    }

    onLogin(profile);
  }

  function render() {
    const currentLang = getLanguage();
    const quickAvatars = ALLOWED_AVATARS.slice(0, 6);
    if (!quickAvatars.includes(selectedAvatar)) {
      quickAvatars[quickAvatars.length - 1] = selectedAvatar;
    }
    const displayedAvatars = showAllAvatars ? ALLOWED_AVATARS : quickAvatars;

    container.innerHTML = `
      <div class="login-overlay">
        ${typeof onClose === 'function' ? `
          <button type="button" id="login-back-to-map" class="login-back-btn">← ${escapeHtml(t('back_to_map'))}</button>
        ` : ''}
        <!-- Language Switcher in Top Right -->
        <div style="position:fixed;top:max(12px, env(safe-area-inset-top, 12px));right:max(12px, env(safe-area-inset-right, 12px));z-index:10001;">
          <div class="lang-toggle-btn" id="login-lang-toggle" style="background:var(--theme-ui-bg, rgba(30,41,59,0.85));border:1px solid rgba(255,255,255,0.15);border-radius:20px;padding:6px 14px;color:var(--theme-text-main, #f8fafc);font-size:0.85rem;cursor:pointer;display:flex;align-items:center;gap:6px;backdrop-filter:blur(8px);">
            <span>🌐</span>
            <span style="font-weight:700;">${currentLang.toUpperCase()}</span>
          </div>
        </div>

        <div class="login-card">
          <!-- 🔄 Migration Banner: Eski verisi olan kullanıcılar için -->
          ${showMigrationBanner ? `
            <div class="migration-banner" id="migration-banner">
              <div class="migration-banner-icon">📦</div>
              <div class="migration-banner-text">
                <strong>${currentLang === 'tr' ? 'Roamo verileriniz bu cihazda!' : 'Your Roamo data is on this device!'}</strong>
                <span>${currentLang === 'tr' ? 'Hesap oluşturarak tüm verilerinizi koruyabilirsiniz.' : 'Create an account to keep all your data.'}</span>
              </div>
              <div class="migration-banner-actions">
                <button type="button" class="migration-cta-btn" id="btn-migration-signup">
                  ${currentLang === 'tr' ? '✨ Hesap Oluştur' : '✨ Create Account'}
                </button>
                <button type="button" class="migration-dismiss-btn" id="btn-migration-dismiss" title="${currentLang === 'tr' ? 'Kapat' : 'Dismiss'}">✕</button>
              </div>
            </div>
          ` : ''}

          <!-- Logo & Branding -->
          <div class="login-logo">
            <img src="./icon-192.png" class="login-brand-logo-img" alt="Roamo" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';" />
            <span class="login-globe" style="display:none;">🌍</span>
            <h1 class="login-title">${t('appName')}</h1>
            <p class="login-subtitle">${t('appSubtitle')}</p>
          </div>

          <!-- Auth Switch Tabs: Giriş Yap / Kayıt Ol -->
          <div class="auth-tabs-row">
            <button type="button" class="auth-tab-btn ${authMode === 'login' ? 'active' : ''}" id="tab-login">
              🔑 ${currentLang === 'tr' ? 'Giriş Yap' : 'Sign In'}
            </button>
            <button type="button" class="auth-tab-btn ${authMode === 'register' ? 'active' : ''}" id="tab-register">
              ✨ ${currentLang === 'tr' ? 'Kayıt Ol' : 'Register'}
            </button>
          </div>

          <!-- Official Sign in with Apple Button (Guideline 4 Equivalent Design & Prominence) -->
          ${!HIDE_APPLE_BUTTON ? `
          <button type="button" class="apple-auth-btn" id="btn-apple-auth">
            <svg class="apple-icon-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
            </svg>
            <span>${authMode === 'login' ? (currentLang === 'tr' ? 'Apple ile Giriş Yap' : 'Sign in with Apple') : (currentLang === 'tr' ? 'Apple ile Kayıt Ol' : 'Sign up with Apple')}</span>
          </button>
          ` : ''}

          <!-- Official Google Single Sign-On Button — Huawei cihazlarda gizlenir (GMS yok) -->
          ${!HUAWEI_DEVICE ? `
          <button type="button" class="google-auth-btn" id="btn-google-auth">
            <svg class="google-icon-svg" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>${authMode === 'login' ? (currentLang === 'tr' ? 'Google ile Giriş Yap' : 'Sign in with Google') : (currentLang === 'tr' ? 'Google ile Kayıt Ol' : 'Sign up with Google')}</span>
          </button>
          ` : ''}

          <!-- Divider -->
          <div class="auth-divider">
            <span>${currentLang === 'tr' ? 'veya e-posta ile' : 'or with email'}</span>
          </div>

          <!-- Email/Password Auth Form -->
          <form id="auth-main-form" class="login-form" novalidate>
            ${authMode === 'register' ? `
              <div class="input-group">
                <label for="auth-username">${currentLang === 'tr' ? 'Gezgin Adı / Kullanıcı Adı (Maks 20)' : 'Traveler Name / Username (Max 20)'}</label>
                <input type="text" id="auth-username" maxlength="20" placeholder="${currentLang === 'tr' ? 'Örn: gezgin_mert, seyahatsever...' : 'e.g. globetrotter'}" value="${sanitizeText(usernameVal, 20)}" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" />
              </div>

              <!-- Compact Avatar Selection for Registration -->
              <div class="avatar-section avatar-section-compact" style="margin-top:4px;margin-bottom:8px;">
                <div class="avatar-header-row">
                  <div class="avatar-label">${t('selectAvatar')} <strong class="avatar-current-badge">${selectedAvatar}</strong></div>
                  <button type="button" class="avatar-expand-btn" id="btn-toggle-avatars" aria-expanded="${showAllAvatars ? 'true' : 'false'}">
                    ${showAllAvatars
                      ? (currentLang === 'tr' ? 'Daralt ▴' : 'Less ▴')
                      : (currentLang === 'tr' ? `Tümü (${ALLOWED_AVATARS.length}) ▾` : `All (${ALLOWED_AVATARS.length}) ▾`)}
                  </button>
                </div>
                <div class="avatar-grid ${showAllAvatars ? 'expanded' : 'compact'}" id="login-avatar-grid">
                  ${displayedAvatars.map((emoji) => `
                    <button type="button" class="avatar-btn ${emoji === selectedAvatar ? 'selected' : ''}" data-emoji="${emoji}" tabindex="-1" aria-label="Avatar ${emoji}">${emoji}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <div class="input-group">
              <label for="auth-email">${authMode === 'login' ? (currentLang === 'tr' ? 'E-Posta veya Kullanıcı Adı' : 'Email or Username') : (currentLang === 'tr' ? 'E-Posta Adresi' : 'Email Address')}</label>
              <input type="text" inputmode="email" id="auth-email" placeholder="${authMode === 'login' ? (currentLang === 'tr' ? 'ornek@email.com veya kullaniciadi' : 'example@email.com or username') : (currentLang === 'tr' ? 'ornek@email.com' : 'example@email.com')}" value="${escapeHtml(emailVal)}" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="${authMode === 'login' ? 'username' : 'email'}" />
            </div>

            <div class="input-group">
              <label for="auth-password">${currentLang === 'tr' ? 'Şifre' : 'Password'}</label>
              <div style="position:relative;">
                <input type="password" id="auth-password" style="padding-right:44px;" placeholder="${authMode === 'register' ? (currentLang === 'tr' ? 'En az 6 karakter' : 'At least 6 characters') : '••••••••'}" value="${escapeHtml(passwordVal)}" autocomplete="${authMode === 'register' ? 'new-password' : 'current-password'}" />
                <button type="button" id="btn-toggle-password" tabindex="-1" title="${currentLang === 'tr' ? 'Şifreyi Göster/Gizle' : 'Show/Hide Password'}" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:#94a3b8;font-size:1.1rem;padding:4px;line-height:1;">👁</button>
              </div>
            </div>

            <!-- "Oturumum Açık Kalsın" Checkbox & Şifremi Unuttum -->
            <div class="auth-checkbox-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <label class="auth-checkbox-label">
                <input type="checkbox" id="auth-remember-me" ${rememberMe ? 'checked' : ''} />
                <span>${currentLang === 'tr' ? 'Oturumum açık kalsın' : 'Keep me signed in'}</span>
              </label>
              ${authMode === 'login' ? `
                <button type="button" id="btn-forgot-password" style="background:none;border:none;color:#60a5fa;font-size:0.8rem;cursor:pointer;padding:0;text-decoration:underline;">
                  ${currentLang === 'tr' ? 'Şifremi Unuttum' : 'Forgot Password?'}
                </button>
              ` : ''}
            </div>

            <div id="auth-inline-message" class="auth-inline-msg" role="alert" aria-live="polite" style="display:none;"></div>

            <button type="submit" id="auth-submit-btn" class="login-btn" style="margin-top:6px;">
              <span>${authMode === 'login' ? '🚀' : '✨'}</span>
              <span>${authMode === 'login' ? (currentLang === 'tr' ? 'Giriş Yap' : 'Sign In') : (currentLang === 'tr' ? 'Kayıt Ol ve Keşfe Başla' : 'Register & Start Exploring')}</span>
            </button>
          </form>

          <!-- Switch Prompt -->
          <div class="auth-switch-prompt">
            ${authMode === 'login' ? `
              <span>${currentLang === 'tr' ? 'Henüz hesabın yok mu?' : "Don't have an account?"}</span>
              <button type="button" class="auth-switch-link" id="link-switch-register">${currentLang === 'tr' ? 'Kayıt Ol' : 'Sign Up'}</button>
            ` : `
              <span>${currentLang === 'tr' ? 'Zaten hesabın var mı?' : 'Already have an account?'}</span>
              <button type="button" class="auth-switch-link" id="link-switch-login">${currentLang === 'tr' ? 'Giriş Yap' : 'Sign In'}</button>
            `}
          </div>

          <!-- Misafir Modu (Giriş Yapmadan Devam Et) - Apple & App Store Review Uyumluluğu -->
          <div style="margin-top:12px;text-align:center;">
            <button type="button" id="btn-guest-continue" style="
              width: 100%;
              background: rgba(148, 163, 184, 0.08);
              border: 1px dashed rgba(148, 163, 184, 0.28);
              border-radius: 12px;
              padding: 10px 14px;
              color: #cbd5e1;
              font-size: 0.85rem;
              font-weight: 600;
              cursor: pointer;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 8px;
              transition: all 0.2s ease;
            ">
              <span>🗺️</span>
              <span>${currentLang === 'tr' ? 'Giriş Yapmadan Devam Et (Misafir Modu)' : 'Continue as Guest (Explore Map)'}</span>
            </button>
          </div>

          <!-- Gizlilik Politikası ve Koşullar (Huawei Rule 7.5 & App Store Compliance) -->
          <div class="auth-privacy-agreement" style="margin-top:14px;text-align:center;font-size:0.75rem;color:#94a3b8;line-height:1.45;">
            ${currentLang === 'tr'
              ? 'Devam ederek <a href="https://gittigim-yerler.vercel.app/privacy.html" target="_blank" rel="noopener" style="color:#60a5fa;text-decoration:underline;font-weight:600;">Gizlilik Politikası</a>\'nı kabul etmiş olursunuz.'
              : 'By continuing, you agree to our <a href="https://gittigim-yerler.vercel.app/privacy.html" target="_blank" rel="noopener" style="color:#60a5fa;text-decoration:underline;font-weight:600;">Privacy Policy</a>.'}
          </div>

          <div class="login-note" style="margin-top:8px;">${t('notePrivacy')}</div>
        </div>
      </div>
    `;

    // ── Interactive Listeners ──
    const emailInput = container.querySelector('#auth-email');
    const passwordInput = container.querySelector('#auth-password');
    const usernameInput = container.querySelector('#auth-username');
    const rememberCheckbox = container.querySelector('#auth-remember-me');

    const clearAuthMessage = () => {
      const msgBox = container.querySelector('#auth-inline-message');
      if (msgBox) {
        msgBox.textContent = '';
        msgBox.className = 'auth-inline-msg';
        msgBox.style.display = 'none';
      }
      container.querySelectorAll('.input-invalid').forEach(el => el.classList.remove('input-invalid'));
    };

    const showAuthMessage = (message, type = 'error', fieldSelector = null) => {
      const msgBox = container.querySelector('#auth-inline-message');
      container.querySelectorAll('.input-invalid').forEach(el => el.classList.remove('input-invalid'));
      if (fieldSelector) {
        const fieldEl = container.querySelector(fieldSelector);
        if (fieldEl) {
          fieldEl.classList.add('input-invalid');
          try { fieldEl.focus({ preventScroll: true }); } catch {}
        }
      }
      if (msgBox) {
        msgBox.textContent = message;
        msgBox.className = `auth-inline-msg is-visible is-${type}`;
        msgBox.style.display = 'block';
        try {
          msgBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch {}
      }
    };

    [usernameInput, emailInput, passwordInput].forEach(inputEl => {
      inputEl?.addEventListener('input', () => {
        clearAuthMessage();
      });
    });

    rememberCheckbox?.addEventListener('change', (e) => {
      rememberMe = e.target.checked;
    });

    container.querySelector('#btn-toggle-password')?.addEventListener('click', () => {
      const pwdInput = container.querySelector('#auth-password');
      if (!pwdInput) return;
      const isHidden = pwdInput.type === 'password';
      pwdInput.type = isHidden ? 'text' : 'password';
      const btn = container.querySelector('#btn-toggle-password');
      if (btn) btn.textContent = isHidden ? '🙈' : '👁';
    });

    // Migration banner butonları
    container.querySelector('#btn-migration-signup')?.addEventListener('click', () => {
      clearAuthMessage();
      migrateLegacyData = true;
      authMode = 'register';
      render();
    });
    container.querySelector('#btn-migration-dismiss')?.addEventListener('click', () => {
      localStorage.setItem('gv_migration_dismissed', '1');
      const banner = container.querySelector('#migration-banner');
      if (banner) banner.remove();
    });

    const syncFormState = () => {
      if (emailInput) emailVal = emailInput.value.trim();
      if (passwordInput) passwordVal = passwordInput.value;
      if (usernameInput) usernameVal = usernameInput.value.trim();
      if (rememberCheckbox) rememberMe = rememberCheckbox.checked;
    };

    container.querySelector('#btn-toggle-avatars')?.addEventListener('click', () => {
      syncFormState();
      showAllAvatars = !showAllAvatars;
      render();
    });

    container.querySelector('#tab-login')?.addEventListener('click', () => {
      if (authMode !== 'login') {
        clearAuthMessage();
        syncFormState();
        migrateLegacyData = false;
        authMode = 'login';
        render();
      }
    });

    container.querySelector('#tab-register')?.addEventListener('click', () => {
      if (authMode !== 'register') {
        clearAuthMessage();
        syncFormState();
        migrateLegacyData = false;
        authMode = 'register';
        render();
      }
    });

    container.querySelector('#link-switch-register')?.addEventListener('click', () => {
      clearAuthMessage();
      syncFormState();
      migrateLegacyData = false;
      authMode = 'register';
      render();
    });

    container.querySelector('#link-switch-login')?.addEventListener('click', () => {
      clearAuthMessage();
      syncFormState();
      migrateLegacyData = false;
      authMode = 'login';
      render();
    });

    container.querySelector('#login-back-to-map')?.addEventListener('click', () => {
      if (typeof onClose === 'function') onClose();
    });

    container.querySelector('#btn-guest-continue')?.addEventListener('click', async () => {
      if (auth?.currentUser) {
        try { await auth.signOut(); } catch {}
      }
      if (typeof onClose === 'function' && localStorage.getItem('gv_data_owner_key') === '__guest__') {
        onClose();
        return;
      }
      if (localStorage.getItem(LEGACY_EVAL_STORAGE_KEY) === 'new_install') {
        try {
          if (localStorage.getItem('gv_data_owner_key') !== '__guest__') {
            localStorage.removeItem('gv_unlocked_achievements');
          }
        } catch {}
      }
      const guestProfile = {
        uid: 'guest_' + Math.random().toString(36).substring(2, 9),
        username: currentLang === 'tr' ? 'Misafir Gezgin' : 'Guest Traveler',
        avatar: '🧭',
        bio: currentLang === 'tr' ? 'Haritayı keşfeden misafir gezgin' : 'Guest exploring the world map',
        createdAt: new Date().toISOString(),
        isGuest: true
      };
      setAnalyticsUser(null);
      setAnalyticsUserProperties({ account_type: 'guest' });
      trackEvent('login', { method: 'guest' });
      saveAndCompleteLogin(guestProfile, false);
    });

    container.querySelector('#btn-forgot-password')?.addEventListener('click', async (e) => {
      e.preventDefault();
      clearAuthMessage();
      syncFormState();
      const email = (emailInput?.value || emailVal || '').trim().toLowerCase();
      if (!email || !EMAIL_REGEX.test(email)) {
        showAuthMessage(
          currentLang === 'tr' ? 'Lütfen önce geçerli bir e-posta adresi yazın.' : 'Please enter a valid email address first.',
          'error',
          '#auth-email'
        );
        return;
      }
      if (!navigator.onLine) {
        showAuthMessage(
          currentLang === 'tr' ? 'Şifre sıfırlama işlemi için internet bağlantısı gereklidir.' : 'Internet connection is required for password reset.',
          'error'
        );
        return;
      }
      if (!auth) {
        showAuthMessage(
          currentLang === 'tr' ? 'Kimlik doğrulama servisine şu anda ulaşılamıyor.' : 'Authentication service is currently unavailable.',
          'error'
        );
        return;
      }
      try {
        await withTimeout(sendPasswordResetEmail(auth, email), 12000);
        showAuthMessage(
          currentLang === 'tr'
            ? `Şifre sıfırlama bağlantısı ${email} adresinize gönderildi. Lütfen gelen kutunuzu (ve spam/gereksiz klasörünü) kontrol edin.`
            : `Password reset link has been sent to ${email}. Please check your inbox and spam folder.`,
          'success'
        );
      } catch (err) {
        console.warn('Password reset error:', err);
        let msg = currentLang === 'tr' ? 'Şifre sıfırlama e-postası gönderilemedi.' : 'Failed to send password reset email.';
        if (err?.code === 'auth/user-not-found') {
          msg = currentLang === 'tr' ? 'Bu e-posta adresiyle kayıtlı bir hesap bulunamadı.' : 'No user found with this email address.';
        } else if (err?.code === 'auth/invalid-email') {
          msg = currentLang === 'tr' ? 'Geçersiz e-posta formatı.' : 'Invalid email format.';
        } else if (err?.code === 'auth/network-request-failed') {
          msg = currentLang === 'tr' ? 'Bağlantı hatası veya zaman aşımı. Lütfen tekrar deneyin.' : 'Network error or timeout. Please try again.';
        }
        showAuthMessage(msg, 'error', '#auth-email');
      }
    });

    container.querySelector('#login-lang-toggle')?.addEventListener('click', () => {
      syncFormState();
      const nextLang = currentLang === 'tr' ? 'en' : 'tr';
      setLanguage(nextLang);
      render();
    });

    // ── Social sign-in helpers (REAL provider tokens only; no password derivation, no fake sheets) ──
    const NATIVE_PLATFORM = window.Capacitor?.getPlatform?.() || 'web';
    const hasAndroidGoogleBridge = !!(window.NativeAuthBridge && typeof window.NativeAuthBridge.signInWithGoogle === 'function');
    const hasIosAuthBridge = !!(window.webkit?.messageHandlers?.nativeAuth);

    const isCancelledError = (err) => {
      const code = String(err?.code || '');
      return code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'native/cancelled';
    };

    const socialErrorMessage = (err, providerLabel) => {
      const code = String(err?.code || '');
      if (code === 'native/APPLE_1000') {
        return currentLang === 'tr'
          ? 'Apple ile Giriş başlatılamadı (Hata 1000). Cihazınızın Ayarlar > Apple Hesabı oturumunu kontrol edip tekrar deneyin.'
          : 'Sign in with Apple could not be started (Error 1000). Please check your Apple Account in device Settings and try again.';
      }
      if (code === 'native/APPLE_EMPTY_TOKEN') {
        return currentLang === 'tr'
          ? 'Apple kimlik doğrulama belirteci alınamadı. Lütfen tekrar deneyin.'
          : 'Could not retrieve the Apple authentication token. Please try again.';
      }
      if (code === 'auth/operation-not-allowed') {
        return currentLang === 'tr'
          ? `${providerLabel} ile giriş şu anda etkin değil. Lütfen e-posta ile giriş yapın.`
          : `${providerLabel} sign-in is not enabled right now. Please sign in with email.`;
      }
      if (code === 'auth/account-exists-with-different-credential') {
        return currentLang === 'tr'
          ? 'Bu e-posta başka bir giriş yöntemiyle kayıtlı. Önce o yöntemle giriş yapın.'
          : 'This email is registered with a different sign-in method. Please use that method first.';
      }
      if (code === 'auth/network-request-failed') {
        return currentLang === 'tr' ? 'İnternet bağlantısı hatası. Lütfen tekrar deneyin.' : 'Network error. Please try again.';
      }
      if (code === 'auth/popup-blocked') {
        return currentLang === 'tr' ? 'Açılır pencere engellendi. Lütfen izin verip tekrar deneyin.' : 'Popup was blocked. Please allow popups and try again.';
      }
      if (code === 'auth/invalid-credential' || code === 'auth/invalid-app-credential') {
        return currentLang === 'tr' ? `${providerLabel} girişi doğrulanamadı. Lütfen tekrar deneyin.` : `Could not verify ${providerLabel} sign-in. Please try again.`;
      }
      return currentLang === 'tr'
        ? `${providerLabel} ile giriş tamamlanamadı. Lütfen tekrar deneyin veya e-posta ile giriş yapın.`
        : `Could not complete ${providerLabel} sign-in. Please try again or use email.`;
    };

    const setBtnLoading = (btn, loading) => {
      if (!btn) return;
      btn.disabled = loading;
      btn.style.opacity = loading ? '0.7' : '1';
      btn.style.pointerEvents = loading ? 'none' : 'auto';
    };

    // Complete app login for a user that Firebase has ALREADY authenticated with a verified provider credential.
    // Same email => same Firebase account (Firebase links by email), so cloud data always matches.
    const finishFirebaseSocialLogin = async (user, providerName, nameHint = '', isNewUser = false) => {
      if (!user) throw new Error('No Firebase user');
      const email = String(user.email || user.providerData?.find(p => p?.email)?.email || '').trim().toLowerCase();
      const defaultFallback = currentLang === 'tr' ? 'Gezgin' : 'Explorer';
      const isPrivateRelay = email.endsWith('@privaterelay.appleid.com');
      const emailPrefix = (!isPrivateRelay && email) ? email.split('@')[0] : '';
      const rawName = user.displayName || nameHint || emailPrefix || defaultFallback;
      const username = sanitizeText(String(rawName).slice(0, 20), 20) || defaultFallback;
      if (!user.displayName && nameHint) {
        await updateProfile(user, { displayName: username }).catch(() => {});
      }
      setAnalyticsUser(user.uid);
      setAnalyticsUserProperties({ account_type: 'auth' });
      trackEvent(isNewUser ? 'sign_up' : 'login', { method: providerName });
      await saveAndCompleteLogin({
        uid: user.uid,
        username,
        email,
        avatar: selectedAvatar || (providerName === 'google' ? '✈️' : '🧭'),
        photoUrl: user.photoURL || null,
        authProvider: providerName,
        createdAt: new Date().toISOString()
      }, rememberMe, { isNewAccount: Boolean(isNewUser) });
    };

    const requestNativeGoogleIdToken = () => new Promise((resolve, reject) => {
      window.__onNativeGoogleAuthResult = (res) => {
        window.__onNativeGoogleAuthResult = null;
        if (res?.idToken) return resolve(res.idToken);
        const err = new Error(res?.error || 'cancelled');
        err.code = res?.error ? `native/error-${res.code ?? 'unknown'}` : 'native/cancelled';
        reject(err);
      };
      if (hasAndroidGoogleBridge) {
        window.NativeAuthBridge.signInWithGoogle();
      } else {
        window.webkit.messageHandlers.nativeAuth.postMessage({ action: 'signInWithGoogle' });
      }
    });

    const randomNonce = () => {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    };

    const requestNativeAppleToken = (hashedNonce) => new Promise((resolve, reject) => {
      window.__onNativeAppleAuthResult = (res) => {
        window.__onNativeAppleAuthResult = null;
        if (res?.identityToken) return resolve(res);
        const err = new Error(res?.error || 'cancelled');
        err.code = res?.error ? `native/${res.error}` : 'native/cancelled';
        reject(err);
      };
      window.webkit.messageHandlers.nativeAuth.postMessage({ action: 'signInWithApple', nonce: hashedNonce });
    });

    // ── Google ──
    const googleBtn = container.querySelector('#btn-google-auth');
    googleBtn?.addEventListener('click', async () => {
      clearAuthMessage();
      syncFormState();
      if (!navigator.onLine) {
        showAuthMessage(
          currentLang === 'tr' ? 'Google ile giriş yapmak için internet bağlantısı gereklidir.' : 'Internet connection is required to sign in with Google.',
          'error'
        );
        return;
      }
      if (!auth) {
        showAuthMessage(
          currentLang === 'tr' ? 'Kimlik doğrulama servisine şu anda ulaşılamıyor. Lütfen e-posta ile giriş yapın.' : 'Authentication service is unavailable. Please sign in with email.',
          'error'
        );
        return;
      }
      setBtnLoading(googleBtn, true);
      try {
        try {
          await withTimeout(setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence), 3500);
        } catch {}
        let cred;
        if (hasAndroidGoogleBridge || hasIosAuthBridge) {
          const idToken = await requestNativeGoogleIdToken();
          cred = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
        } else {
          const provider = new GoogleAuthProvider();
          provider.setCustomParameters({ prompt: 'select_account' });
          cred = await signInWithPopup(auth, provider);
        }
        await finishFirebaseSocialLogin(cred.user, 'google', '', Boolean(getAdditionalUserInfo(cred)?.isNewUser));
      } catch (err) {
        if (!isCancelledError(err)) {
          console.warn('Google sign-in error:', err?.code, err?.message);
          showAuthMessage(socialErrorMessage(err, 'Google'), 'error');
        }
      } finally {
        setBtnLoading(googleBtn, false);
      }
    });

    // ── Apple ──
    const appleBtn = container.querySelector('#btn-apple-auth');
    appleBtn?.addEventListener('click', async () => {
      clearAuthMessage();
      syncFormState();
      if (!navigator.onLine) {
        showAuthMessage(
          currentLang === 'tr' ? 'Apple ile giriş yapmak için internet bağlantısı gereklidir.' : 'Internet connection is required to sign in with Apple.',
          'error'
        );
        return;
      }
      if (!auth) {
        showAuthMessage(
          currentLang === 'tr' ? 'Kimlik doğrulama servisine şu anda ulaşılamıyor. Lütfen e-posta ile giriş yapın.' : 'Authentication service is unavailable. Please sign in with email.',
          'error'
        );
        return;
      }
      setBtnLoading(appleBtn, true);
      try {
        try {
          await withTimeout(setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence), 3500);
        } catch {}
        const appleProvider = new OAuthProvider('apple.com');
        appleProvider.addScope('email');
        appleProvider.addScope('name');
        let nameHint = '';
        if (hasIosAuthBridge) {
          const rawNonce = randomNonce();
          const res = await requestNativeAppleToken(await sha256Hex(rawNonce));
          nameHint = res.fullName || '';
          const cred = await signInWithCredential(auth, appleProvider.credential({ idToken: res.identityToken, rawNonce }));
          await finishFirebaseSocialLogin(cred.user, 'apple', nameHint, Boolean(getAdditionalUserInfo(cred)?.isNewUser));
        } else {
          const cred = await signInWithPopup(auth, appleProvider);
          await finishFirebaseSocialLogin(cred.user, 'apple', nameHint, Boolean(getAdditionalUserInfo(cred)?.isNewUser));
        }
      } catch (err) {
        if (!isCancelledError(err)) {
          console.warn('Apple sign-in error:', err?.code, err?.message);
          showAuthMessage(socialErrorMessage(err, 'Apple'), 'error');
        }
      } finally {
        setBtnLoading(appleBtn, false);
      }
    });

    // Avatar pick in registration
    container.querySelectorAll('.avatar-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.avatar-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        const emo = btn.getAttribute('data-emoji');
        if (ALLOWED_AVATARS.includes(emo)) {
          selectedAvatar = emo;
          const badge = container.querySelector('.avatar-current-badge');
          if (badge) badge.textContent = emo;
        }
      });
    });

    // Form submission with Firebase Auth
    const form = container.querySelector('#auth-main-form');
    const handleSubmit = async () => {
      if (_isSubmitting) return;
      _isSubmitting = true;
      try {
        clearAuthMessage();
        syncFormState();

        if (!navigator.onLine) {
          showAuthMessage(
            currentLang === 'tr'
              ? 'Giriş yapmak veya kayıt olmak için internet bağlantısı gereklidir. Çevrimdışı devam etmek için "Misafir Olarak Devam Et" seçeneğini kullanabilirsiniz.'
              : 'Internet connection is required to sign in or register. You can use "Continue as Guest" to use offline.',
            'error'
          );
          return;
        }

        if (!auth) {
          showAuthMessage(
            currentLang === 'tr'
              ? 'Kimlik doğrulama servisine şu anda ulaşılamıyor. Lütfen daha sonra tekrar deneyin.'
              : 'Authentication service is currently unavailable. Please try again later.',
            'error'
          );
          return;
        }

        let profileUsername = '';

        if (authMode === 'login') {
          if (!emailVal) {
            showAuthMessage(
              currentLang === 'tr' ? 'Lütfen e-posta adresinizi veya kullanıcı adınızı girin.' : 'Please enter your email or username.',
              'error',
              '#auth-email'
            );
            return;
          }

          if (!emailVal.includes('@')) {
            const cleanInput = emailVal.trim().toLowerCase().replace(/^@/, '');
            let rememberedEmail = null;
            try {
              const remembered = JSON.parse(localStorage.getItem('gv_remembered_accounts') || '{}');
              if (remembered && remembered[cleanInput]) {
                rememberedEmail = remembered[cleanInput];
              }
            } catch {}

            if (rememberedEmail) {
              emailVal = String(rememberedEmail).trim().toLowerCase();
            } else {
              const hint = await getUsernameLoginHint(cleanInput);
              if (hint.exists && hint.authProvider === 'google') {
                showAuthMessage(
                  currentLang === 'tr'
                    ? 'Bu kullanıcı adı Google hesabına bağlı. Lütfen yukarıdaki "Google ile Giriş Yap" butonunu kullanın.'
                    : 'This username is linked to a Google account. Please use the "Sign in with Google" button above.',
                  'info',
                  '#auth-email'
                );
                return;
              }
              if (hint.exists && hint.authProvider === 'apple') {
                showAuthMessage(
                  currentLang === 'tr'
                    ? 'Bu kullanıcı adı Apple hesabına bağlı. Lütfen yukarıdaki "Apple ile Giriş Yap" butonunu kullanın.'
                    : 'This username is linked to an Apple account. Please use the "Sign in with Apple" button above.',
                  'info',
                  '#auth-email'
                );
                return;
              }
              if (hint.exists && hint.emailHint) {
                showAuthMessage(
                  currentLang === 'tr'
                    ? `Bu kullanıcı adı (${hint.emailHint}) e-postasına bağlı. Güvenlik gereği yeni oturumda e-posta adresinizle giriş yapmanız gerekir.`
                    : `This username is linked to (${hint.emailHint}). For security, please sign in with your email address on a new session.`,
                  'info',
                  '#auth-email'
                );
                return;
              }
              if (hint.exists) {
                showAuthMessage(
                  currentLang === 'tr'
                    ? 'Bu kullanıcı adı kayıtlı ancak e-posta bilgisi bulunamadı. Hesabı açtığınız e-posta adresini veya Google/Apple butonunu kullanın.'
                    : 'This username is registered but email info could not be found. Please use your email address or Google/Apple sign-in.',
                  'info',
                  '#auth-email'
                );
                return;
              }
              showAuthMessage(
                currentLang === 'tr'
                  ? 'Bu kullanıcı adı ile kayıtlı bir hesap bulunamadı. Yeni hesap için "Kayıt Ol" sekmesini kullanabilirsiniz.'
                  : 'No account found with this username. You can use the "Register" tab to create a new account.',
                'error',
                '#auth-email'
              );
              return;
            }
          } else {
            emailVal = emailVal.trim().toLowerCase();
          }

          if (!passwordVal || passwordVal.length < 4) {
            showAuthMessage(
              currentLang === 'tr' ? 'Lütfen şifrenizi girin (en az 4 karakter).' : 'Please enter your password (at least 4 characters).',
              'error',
              '#auth-password'
            );
            return;
          }

          // In login mode, only reuse stored profile username if it belongs to this same email
          let existingName = emailVal.split('@')[0];
          try {
            const stored = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
            if (stored) {
              const p = JSON.parse(stored);
              if (p?.username && p?.email && String(p.email).toLowerCase().trim() === emailVal) {
                existingName = p.username;
              }
            }
          } catch {}
          profileUsername = existingName;
        } else {
          // Register mode validations
          const rawUser = usernameVal.trim();
          profileUsername = sanitizeText(rawUser.slice(0, 20), 20);
          if (!profileUsername || profileUsername.length < 3) {
            showAuthMessage(
              currentLang === 'tr'
                ? 'Kullanıcı adı en az 3 karakter olmalıdır.'
                : 'Username must be at least 3 characters.',
              'error',
              '#auth-username'
            );
            return;
          }

          emailVal = emailVal.trim().toLowerCase();
          if (!emailVal || !EMAIL_REGEX.test(emailVal)) {
            showAuthMessage(
              currentLang === 'tr' ? 'Lütfen geçerli bir e-posta adresi girin.' : 'Please enter a valid email address.',
              'error',
              '#auth-email'
            );
            return;
          }

          if (!passwordVal || passwordVal.length < 6) {
            showAuthMessage(
              currentLang === 'tr' ? 'Şifre en az 6 karakter olmalıdır.' : 'Password must be at least 6 characters.',
              'error',
              '#auth-password'
            );
            return;
          }

          const isAvail = await isUsernameAvailableAsync(profileUsername);
          if (!isAvail) {
            const hint = await getUsernameLoginHint(profileUsername);
            let extra = '';
            if (hint.exists && hint.emailHint) {
              extra = ` (${hint.emailHint})`;
            }
            showAuthMessage(
              currentLang === 'tr'
                ? `"${profileUsername}" kullanıcı adı zaten kullanımda${extra}. Bu hesap size aitse "Giriş Yap" sekmesinden giriş yapabilirsiniz.`
                : `Username "${profileUsername}" is already taken${extra}. If this is your account, please sign in from the "Sign In" tab.`,
              'error',
              '#auth-username'
            );
            return;
          }
        }

        // Authenticate via real Firebase Auth
        let isNewEmailUser = false;
        try {
          try {
            await withTimeout(setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence), 3500);
          } catch {}

          if (authMode === 'register') {
            const cred = await withTimeout(createUserWithEmailAndPassword(auth, emailVal, passwordVal), 20000);
            isNewEmailUser = true;
            if (cred?.user) {
              await withTimeout(updateProfile(cred.user, { displayName: profileUsername }), 4000).catch(() => {});
            }
          } else {
            const cred = await withTimeout(signInWithEmailAndPassword(auth, emailVal, passwordVal), 20000);
            if (cred?.user?.displayName) {
              profileUsername = cred.user.displayName;
            }
          }
        } catch (fbErr) {
          console.warn('Firebase auth notice:', fbErr?.code || fbErr?.message);
          let msg = fbErr?.message || (currentLang === 'tr' ? 'Giriş başarısız. Lütfen tekrar deneyin.' : 'Sign in failed. Please try again.');
          let fieldSel = null;
          if (fbErr?.code === 'auth/wrong-password' || fbErr?.code === 'auth/invalid-credential') {
            msg = currentLang === 'tr'
              ? 'E-posta veya şifre hatalı. Bu hesabı Google/Apple ile açtıysanız o butonla giriş yapın.'
              : 'Incorrect email or password. If you created this account with Google/Apple, use that button instead.';
            fieldSel = '#auth-password';
          } else if (fbErr?.code === 'auth/user-not-found') {
            msg = currentLang === 'tr' ? 'Bu e-posta ile kayıtlı kullanıcı bulunamadı.' : 'No account found with this email.';
            fieldSel = '#auth-email';
          } else if (fbErr?.code === 'auth/email-already-in-use') {
            msg = currentLang === 'tr' ? 'Bu e-posta adresi zaten kullanımda.' : 'This email is already registered.';
            fieldSel = '#auth-email';
          } else if (fbErr?.code === 'auth/invalid-email') {
            msg = currentLang === 'tr' ? 'Geçersiz e-posta adresi formatı. Lütfen kontrol edin.' : 'Invalid email address format. Please check and try again.';
            fieldSel = '#auth-email';
          } else if (fbErr?.code === 'auth/weak-password') {
            msg = currentLang === 'tr' ? 'Şifre çok zayıf. En az 6 karakter kullanın.' : 'Password too weak. Use at least 6 characters.';
            fieldSel = '#auth-password';
          } else if (fbErr?.code === 'auth/too-many-requests') {
            msg = currentLang === 'tr' ? 'Çok fazla başarısız deneme. Lütfen daha sonra tekrar deneyin.' : 'Too many failed attempts. Please try again later.';
          } else if (fbErr?.code === 'auth/operation-not-allowed') {
            msg = currentLang === 'tr'
              ? 'E-posta ile kayıt/giriş şu anda etkin değil. Lütfen daha sonra tekrar deneyin.'
              : 'Email sign-in/registration is currently disabled. Please try again later.';
          } else if (fbErr?.code === 'auth/network-request-failed') {
            msg = currentLang === 'tr'
              ? 'İnternet bağlantısı hatası veya zaman aşımı. Lütfen bağlantınızı kontrol edip tekrar deneyin.'
              : 'Network error or request timed out. Please check your connection and try again.';
          }
          showAuthMessage(msg, 'error', fieldSel);
          return;
        }

        const profile = {
          username: profileUsername,
          email: emailVal,
          avatar: selectedAvatar,
          createdAt: new Date().toISOString()
        };

        await saveAndCompleteLogin(profile, rememberMe, { isNewAccount: isNewEmailUser });
        setAnalyticsUser(profile.uid || auth?.currentUser?.uid || null);
        setAnalyticsUserProperties({ account_type: 'auth' });
        trackEvent(isNewEmailUser ? 'sign_up' : 'login', { method: 'email' });
      } finally {
        _isSubmitting = false;
      }
    };

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = container.querySelector('#auth-submit-btn');
        const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.style.opacity = '0.7';
          submitBtn.style.pointerEvents = 'none';
          const loadingLabel = authMode === 'register'
            ? (currentLang === 'tr' ? 'Kayıt olunuyor...' : 'Registering...')
            : (currentLang === 'tr' ? 'Giriş yapılıyor...' : 'Signing in...');
          submitBtn.innerHTML = `<span>⏳</span><span>${loadingLabel}</span>`;
        }
        await handleSubmit();
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.style.opacity = '1';
          submitBtn.style.pointerEvents = 'auto';
          if (originalBtnHtml) submitBtn.innerHTML = originalBtnHtml;
        }
      });
    }
  }

  render();
}
