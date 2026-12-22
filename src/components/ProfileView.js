import L from 'leaflet';
import confetti from 'canvas-confetti';
import { 
  getStorageData, calculateStats, resetTravelData, 
  getBucketRanks, saveBucketRanks, 
  getUserAirlines, saveUserAirlines, toggleUserAirline,
  getUserAircraft, saveUserAircraft, toggleUserAircraft,
  AIRLINE_ALLIANCES, ALL_AIRLINES, AIRCRAFT_MODELS, AIRCRAFT_FAMILIES, getAircraftBlueprint,
  getSavedFriends, saveFriend, deleteFriend,
  getHomeCountry, setHomeCountry,
  getPassportType, setPassportType,
  getUpcomingTrip, saveUpcomingTrip, deleteUpcomingTrip,
  getAllSavedPlaces, getTotalPlacesCount,
  getUserVisas, saveUserVisa, deleteUserVisa, getActiveVisas, generateVisaNumber,
  getCountryVisits, setCountryFeaturedVisit, cleanNote,
  saveWorldVisit, saveTurkeyVisit,
  exportBackup, importBackup, addTripVisit, clearPlanStatus,
  LEGACY_EVAL_STORAGE_KEY
} from '../utils/storage.js';
import { auth } from '../services/firebase.js';
import { trackEvent, trackScreenView, setAnalyticsUserProperties, resetAnalyticsSession } from '../services/analyticsService.js';
import { getAllPhotos, getTotalPhotoCount, deletePhoto, stashPhotos, restorePhotos, deleteStashedPhotos } from '../utils/photoStorage.js';
import { getAchievementCategories, getEarnedAchievements, getVisibleAchievements } from '../data/achievements.js';
import { TRAVEL_CHALLENGES, calculateChallengesProgress } from '../data/challengesData.js';
import { WORLD_COUNTRIES, getContinentName } from '../data/worldData.js';
import { ensureGlobalVisaMatrixLoaded, getPassportVisualMeta } from '../data/worldVisaData.js';
import { TURKEY_PROVINCES } from '../data/turkeyData.js';
import { getAirlineCountryLabel } from '../data/airlineData.js';
import { t, getLanguage, setLanguage, applyDocumentLanguage, getCountryDisplayName, getCountryFlagHtml } from '../utils/i18n.js';
import { THEMES, ARTISTIC_THEME_IDS, CLASSIC_THEME_IDS, getTheme, setTheme, COLOR_PALETTES, getStatusColor, setStatusColor, getUiSize, setUiSize, getThemeConfig, isLightTheme, isAppIconSyncEnabled, setAppIconSyncEnabled, resolveAppIconSpec, buildArtisticSvgDefsMarkup, resolveThemeFill } from '../utils/theme.js';
import { toPng } from 'html-to-image';
import { escapeHtml, sanitizeText, sanitizePhotoUrl } from '../utils/security.js';
import { 
  searchTravelersByUsername, searchTravelersByUsernameAsync,
  getTravelerByUsername, getTravelerByUsernameAsync,
  registerOrUpdateCurrentUser, getAllCommunityTravelers,
  isUsernameAvailable, isUsernameAvailableAsync
} from '../utils/userDatabase.js';
import { getSyncStatus, onSyncStatusChange, queueCloudSync, deleteUserCloudAccountData, reauthenticateCurrentUser, flushCloudSync } from '../services/syncService.js';
import { getCountryStampStyle, STAMP_SHAPES } from '../utils/stampStyles.js';
import { isAppInstalledOrNative, isIosDevice, triggerAppInstallation } from '../utils/pwaInstall.js';
import { fetchGeoDataWithCache } from '../utils/geoDataCache.js';
import { renderMedalTokenHtml, attachMedalSpotlightListeners } from '../utils/medalDesigns.js';
import { calculateBudgetStats, formatMoney, formatMultiCurrencyTotals, EXPENSE_CATEGORIES } from '../utils/travelBudget.js';
import { BUCKET_LISTS, calculateBucketListProgress, applyBucketListToWishlist } from '../data/bucketLists.js';
import { openQuickCountryWizard } from './OnboardingTour.js';
import { exportPngDataUrl, hasNativeFileBridge, showExportToast, dataUrlToBlob } from '../utils/nativeFileExport.js';
import { isSimulatorAllowed } from './PhoneSimulator.js';
import { getLocalTodayIso } from '../utils/dateUtils.js';
import { showAppToast, showConfirmDialog } from '../utils/uiDialogs.js';
import { isNotificationsMuted, setNotificationsMuted } from '../utils/notifications.js';
import { getBlockedCommunityUsers, unblockAllCommunityUsers } from '../services/communityService.js';

// Friendly Place Name helper for Photo Album & Showcase
function getFriendlyPlaceName(targetId) {
  const lang = getLanguage();
  if (!targetId) return { name: lang === 'tr' ? 'Seyahat Hatırası' : 'Travel Memory', flag: '📸', sub: '' };

  // Turkey province: "TR::34" or "34"
  if (targetId.startsWith('TR::') || (/^\d{1,2}$/.test(targetId) && parseInt(targetId, 10) >= 1 && parseInt(targetId, 10) <= 81)) {
    const pId = targetId.startsWith('TR::') ? targetId.replace('TR::', '') : targetId;
    const prov = TURKEY_PROVINCES.find(p => String(p.id).padStart(2, '0') === String(pId).padStart(2, '0'));
    const trCountryLabel = lang === 'tr' ? 'Türkiye' : 'Turkey';
    if (prov) return { name: prov.name, flag: '🇹🇷', sub: trCountryLabel };
    return { name: lang === 'tr' ? `İl #${pId}` : `Province #${pId}`, flag: '🇹🇷', sub: trCountryLabel };
  }

  // Country: "TR", "FR", "DE"
  if (targetId.length === 2 && !targetId.includes('::')) {
    const cObj = WORLD_COUNTRIES.find(c => c.code.toUpperCase() === targetId.toUpperCase());
    if (cObj) {
      const flag = (cObj.code === 'IL') ? '' : (cObj.flag || '🌍');
      return { name: getCountryDisplayName(cObj), flag, sub: '' };
    }
    return { name: targetId, flag: '🌍', sub: '' };
  }

  // City or Subregion: "FR::Paris" or "US::New York"
  if (targetId.includes('::')) {
    const parts = targetId.split('::');
    const cCode = parts[0];
    const place = parts[1];
    const cObj = WORLD_COUNTRIES.find(c => c.code.toUpperCase() === cCode.toUpperCase());
    const flag = (cObj && cObj.code !== 'IL') ? (cObj.flag || '📍') : '📍';
    const cName = cObj ? getCountryDisplayName(cObj) : cCode;
    return { name: place, flag, sub: cName };
  }

  return { name: targetId, flag: '📍', sub: '' };
}

function normalizeJournalStr(str) {
  if (!str || typeof str !== 'string') return '';
  const locale = getLanguage() === 'tr' ? 'tr-TR' : 'en-US';
  return str
    .toLocaleLowerCase(locale)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function formatJournalDate(dateStr, lang) {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const monthsTr = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
      const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const mIdx = parseInt(parts[1], 10) - 1;
      const month = (lang === 'tr' ? monthsTr[mIdx] : monthsEn[mIdx]) || parts[1];
      const day = parseInt(parts[2], 10);
      return `${day} ${month} ${parts[0]}`;
    }
  } catch {}
  return dateStr;
}

function renderRatingStarsHtml(rating) {
  const r = Number(rating) || 0;
  if (r <= 0) return '';
  const isTenScale = r > 5;
  const starCount = isTenScale ? Math.max(1, Math.min(5, Math.round(r / 2))) : Math.max(1, Math.min(5, Math.round(r)));
  const scoreText = isTenScale ? `${r}/10` : `${r}/5`;

  let stars = '';
  for (let i = 1; i <= 5; i++) {
    stars += `<span class="j-star ${i <= starCount ? 'j-star-filled' : 'j-star-empty'}">${i <= starCount ? '★' : '☆'}</span>`;
  }

  return `
    <div class="journal-rating-badge" title="${scoreText}">
      <span class="j-stars-group">${stars}</span>
      <span class="j-score-text">${scoreText}</span>
    </div>
  `;
}

function getTravelJournalNotes(storageData, currentLang) {
  const notesList = [];
  if (!storageData) return notesList;

  const transportLabels = {
    flight: currentLang === 'tr' ? 'Uçak' : 'Flight',
    train: currentLang === 'tr' ? 'Tren' : 'Train',
    car: currentLang === 'tr' ? 'Araba' : 'Car',
    bus: currentLang === 'tr' ? 'Otobüs' : 'Bus',
    ship: currentLang === 'tr' ? 'Gemi' : 'Ship',
    walk: currentLang === 'tr' ? 'Yürüyüş' : 'Walking'
  };

  const transportIcons = {
    flight: '✈️',
    train: '🚆',
    car: '🚗',
    bus: '🚌',
    ship: '🚢',
    walk: '🚶'
  };

  // 1. Turkey Provinces
  const turkeyVisits = storageData.turkeyVisits || {};
  Object.entries(turkeyVisits).forEach(([pid, v]) => {
    if (!v) return;
    const cNote = cleanNote(v.notes || v.journal?.text || '');
    const r = Number(v.rating) || 0;
    const hasExplicitRating = r > 0 && (r !== 5 || cNote || v.hasCustomRating);
    if (!cNote && !hasExplicitRating) return;

    const p = TURKEY_PROVINCES.find(x => String(x.id).padStart(2, '0') === String(pid).padStart(2, '0') || String(x.id) === String(pid));
    const name = p ? p.name : (currentLang === 'tr' ? `İl #${pid}` : `Province #${pid}`);
    const date = v.entryDate || v.date || '';
    const transKey = v.entryTransport || 'car';
    const transIcon = transportIcons[transKey] || '🚗';
    const transLabel = transportLabels[transKey] || transKey;

    notesList.push({
      id: `TR::${pid}`,
      name,
      flag: '🇹🇷',
      sub: currentLang === 'tr' ? 'Türkiye' : 'Turkey',
      date,
      transportKey: transKey,
      transportIcon: transIcon,
      transportLabel: transLabel,
      rating: hasExplicitRating ? r : 0,
      note: cNote,
      type: 'province'
    });
  });

  // 2. World Visits (Countries & Subregions)
  const worldVisits = storageData.worldVisits || {};
  Object.entries(worldVisits).forEach(([code, v]) => {
    if (!v) return;
    const cNote = cleanNote(v.notes || v.journal?.text || '');
    const r = Number(v.rating) || 0;
    const hasExplicitRating = r > 0 && (r !== 5 || cNote || v.hasCustomRating);

    if (hasExplicitRating || cNote) {
      const friendly = getFriendlyPlaceName(code);
      const date = v.entryDate || v.date || '';
      const transKey = v.entryTransport || 'flight';
      const transIcon = transportIcons[transKey] || '✈️';
      const transLabel = transportLabels[transKey] || transKey;

      notesList.push({
        id: code,
        name: friendly.name,
        flag: friendly.flag,
        sub: friendly.sub || '',
        date,
        transportKey: transKey,
        transportIcon: transIcon,
        transportLabel: transLabel,
        rating: hasExplicitRating ? r : 0,
        note: cNote,
        type: code.includes('::') ? 'subregion' : 'country'
      });
    }

    // Additional sub-visits with separate notes
    if (Array.isArray(v.visits) && v.visits.length > 1) {
      const featIdx = v.featuredVisitIndex || 0;
      v.visits.forEach((subV, sIdx) => {
        if (sIdx === featIdx) return;
        const subNote = cleanNote(subV.notes || subV.journal?.text || '');
        const subR = Number(subV.rating) || 0;
        const subHasRating = subR > 0 && (subR !== 5 || subNote || subV.hasCustomRating);
        if (!subNote && !subHasRating) return;

        const friendly = getFriendlyPlaceName(code);
        const date = subV.entryDate || subV.date || '';
        const transKey = subV.entryTransport || 'flight';
        const transIcon = transportIcons[transKey] || '✈️';
        const transLabel = transportLabels[transKey] || transKey;

        notesList.push({
          id: `${code}::visit_${sIdx}`,
          name: `${friendly.name} (${currentLang === 'tr' ? `${sIdx + 1}. Gezi` : `Trip ${sIdx + 1}`})`,
          flag: friendly.flag,
          sub: friendly.sub || '',
          date,
          transportKey: transKey,
          transportIcon: transIcon,
          transportLabel: transLabel,
          rating: subHasRating ? subR : 0,
          note: subNote,
          type: 'visit'
        });
      });
    }
  });

  // 3. World Cities (visited cities)
  const worldCities = storageData.worldCities || [];
  if (Array.isArray(worldCities)) {
    worldCities.forEach((city, idx) => {
      if (!city) return;
      const cNote = cleanNote(city.notes || '');
      const r = Number(city.rating) || 0;
      if (!cNote && r <= 0) return;

      const cObj = WORLD_COUNTRIES.find(c => c.code.toUpperCase() === (city.countryCode || '').toUpperCase());
      const flag = (cObj && cObj.code !== 'IL') ? (cObj.flag || '📍') : '📍';
      const cName = cObj ? getCountryDisplayName(cObj) : (city.countryCode || '');
      const cityName = city.cityName || (currentLang === 'tr' ? 'Şehir' : 'City');
      const transKey = city.transport || 'flight';
      const transIcon = transportIcons[transKey] || '✈️';
      const transLabel = transportLabels[transKey] || transKey;

      notesList.push({
        id: `city::${city.countryCode}::${cityName}::${idx}`,
        name: cityName,
        flag,
        sub: cName,
        date: city.date || '',
        transportKey: transKey,
        transportIcon: transIcon,
        transportLabel: transLabel,
        rating: r > 0 ? r : 0,
        note: cNote,
        type: 'city'
      });
    });
  }

  // Sort: newest date first, then place name
  notesList.sort((a, b) => {
    if (a.date && b.date) return b.date.localeCompare(a.date);
    if (a.date) return -1;
    if (b.date) return 1;
    return a.name.localeCompare(b.name);
  });

  return notesList;
}


const ALLOWED_AVATARS = [
  '🧭', '🗺️', '✈️', '🚀', '🏔️', '🏖️', '🎒', '🌊', '🚢', '🚂', 
  '🚁', '🏕️', '⛺', '🗿', '🗽', '🗼', '⛩️', '🌍', '🌎', '🌏',
  '🦅', '🐉', '🦁', '🐺', '🦊', '🐯', '🐻', '🐼', '🐨', '🐬', 
  '🐋', '🐧', '🦉', '🐪', '🐎', '🐤', '🐥', '🌺', '🌴', '🌲', 
  '🌋', '🌅', '🌌', '🪐', '⭐', '🔥', '⚡', '🌈', '💎', '🤠', 
  '🧳', '📸', '🏄', '🧗', '🚵', '🎿', '⛵', '🛰️', '🪂'
];

export function renderProfileView(container, onBack, options = {}) {
  let activeTab = 'profile'; // profile, medals, compare, settings
  let activeCountdownTimerId = null;
  let activeSyncUnsubscribe = null;
  let activeOutsideCountryClickHandler = null;
  const expandedAlliances = new Set();
  const expandedAircraftFamilies = new Set();
  const expandedAircraftDetails = new Set();

  function openLoginModal() {
    (options?.onOpenLogin || window.__openRoamoLogin)?.();
  }

  function clearActiveTimers() {
    if (activeCountdownTimerId) {
      clearInterval(activeCountdownTimerId);
      activeCountdownTimerId = null;
    }
    if (typeof activeSyncUnsubscribe === 'function') {
      activeSyncUnsubscribe();
      activeSyncUnsubscribe = null;
    }
    if (activeOutsideCountryClickHandler) {
      document.removeEventListener('click', activeOutsideCountryClickHandler);
      activeOutsideCountryClickHandler = null;
    }
  }

  function render(preserveScroll = true) {
    clearActiveTimers();
    const currentLang = getLanguage();
    const currentTheme = getTheme();
    const currentUiSize = getUiSize();

    let prevScrollTop = 0;
    const oldContentArea = document.getElementById('profile-content-area');
    if (preserveScroll && oldContentArea) {
      prevScrollTop = oldContentArea.scrollTop;
    }

    let currentUserProfile = null;
    try {
      const pRaw = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
      if (pRaw) currentUserProfile = JSON.parse(pRaw);
    } catch {}
    const isGuest = Boolean(currentUserProfile?.isGuest) || localStorage.getItem('gv_data_owner_key') === '__guest__';

    container.innerHTML = `
      <div class="profile-overlay">
        <div class="profile-topbar">
          <button class="profile-back-btn" id="profile-back">${t('backToMap')}</button>
          <div class="profile-tabs">
            <button class="ptab ${activeTab === 'profile' ? 'active' : ''}" data-tab="profile"><span class="tab-icon">👤</span><span class="tab-label">${t('tabProfile')}</span></button>
            <button class="ptab ${activeTab === 'medals' ? 'active' : ''}" data-tab="medals"><span class="tab-icon">🏅</span><span class="tab-label">${t('tabMedals')}</span></button>
            <button class="ptab ${activeTab === 'bucket' ? 'active' : ''}" data-tab="bucket"><span class="tab-icon">🎯</span><span class="tab-label">${t('tabBucket')}</span></button>
            <button class="ptab ${activeTab === 'flights' ? 'active' : ''}" data-tab="flights"><span class="tab-icon">✈️</span><span class="tab-label">${t('tabFlights')}</span></button>
            <button class="ptab ${activeTab === 'compare' ? 'active' : ''}" data-tab="compare"><span class="tab-icon">⚔️</span><span class="tab-label">${t('tabCompare')}</span></button>
            <button class="ptab ${activeTab === 'settings' ? 'active' : ''}" data-tab="settings"><span class="tab-icon">⚙️</span><span class="tab-label">${t('settings')}</span></button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${isGuest ? `
              <button id="profile-guest-signin" class="profile-guest-signin-btn">${escapeHtml(t('guest_sign_in_cta'))}</button>
            ` : `
              <button id="profile-logout" class="profile-logout-btn" style="background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.35);color:${isLightTheme(getTheme()) ? '#dc2626' : '#f87171'};border-radius:10px;padding:8px 14px;font-size:0.85rem;cursor:pointer;font-family:inherit;font-weight:600;">${t('logout')}</button>
            `}
          </div>
        </div>
        <div class="profile-content" id="profile-content-area"></div>
      </div>
    `;

    document.getElementById('profile-back').addEventListener('click', () => {
      clearActiveTimers();
      onBack();
    });

    const guestSignInBtn = document.getElementById('profile-guest-signin');
    if (guestSignInBtn) {
      guestSignInBtn.addEventListener('click', () => {
        clearActiveTimers();
        openLoginModal();
      });
    }

    const logoutBtn = document.getElementById('profile-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        const wantsLogout = await showConfirmDialog({
          title: currentLang === 'tr' ? 'Çıkış Yap' : 'Sign Out',
          message: t('logoutConfirm'),
          confirmText: currentLang === 'tr' ? 'Çıkış Yap' : 'Sign Out',
          danger: true
        });
        if (wantsLogout) {
          let currentProf = null;
          try {
            const pRaw = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
            if (pRaw) currentProf = JSON.parse(pRaw);
          } catch {}
          if (!currentProf?.isGuest) {
            let synced = false;
            try {
              if (navigator.onLine) {
                synced = await flushCloudSync();
              }
            } catch (syncErr) {
              console.warn('Logout cloud sync notice:', syncErr);
            }
            if (!synced) {
              const proceedUnsynced = await showConfirmDialog({
                title: currentLang === 'tr' ? 'Eşitlenmemiş Veriler' : 'Unsynced Changes',
                message: t('logoutUnsynced'),
                confirmText: currentLang === 'tr' ? 'Yine de Çıkış Yap' : 'Sign Out Anyway',
                danger: true
              });
              if (!proceedUnsynced) return;
            }
          }
          // Fotoğraflar yalnızca bu cihazda: temizlikten önce hesabın gizli alanına taşı.
          const photoOwner = auth?.currentUser?.uid || currentProf?.uid || `local:${currentProf?.username || currentProf?.email || 'user'}`;
          if (!(await stashPhotos(photoOwner)) && (await getTotalPhotoCount()) > 0) {
            await restorePhotos(photoOwner);
            showAppToast(t('logoutPhotoError'), { type: 'error', duration: 4500 });
            return;
          }
          try {
            if (auth) await auth.signOut();
          } catch (e) {
            console.warn('Firebase signOut error:', e);
          }
          localStorage.removeItem('gv_logged_in');
          localStorage.removeItem('gv_profile');
          localStorage.removeItem('gv_admin_active');
          localStorage.removeItem('gv_data_owner_key');
          localStorage.setItem(LEGACY_EVAL_STORAGE_KEY, 'new_install');
          localStorage.removeItem('gv_community_travelers');
          localStorage.removeItem('gv_city_notes');
          localStorage.removeItem('gv_custom_routes');
          localStorage.removeItem('gv_visa_data');
          sessionStorage.removeItem('gv_logged_in');
          sessionStorage.removeItem('gv_profile');
          try {
            await resetTravelData({ skipCloudSync: true });
          } catch {}
          await resetAnalyticsSession();
          try { sessionStorage.setItem('gv_open_login_after_logout', '1'); } catch {}
          location.reload();
        }
      });
    }
    
    const TAB_SCREEN_NAMES = {
      profile: 'Profile',
      medals: 'Medals',
      bucket: 'Wishlist',
      flights: 'Flights & Trips',
      compare: 'Compare Maps',
      settings: 'Settings'
    };
    const tabs = container.querySelectorAll('.ptab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        activeTab = e.target.closest('.ptab').getAttribute('data-tab');
        const screenTitle = TAB_SCREEN_NAMES[activeTab] || 'Profile';
        trackScreenView(screenTitle, screenTitle);
        render(false);
      });
    });

    const contentArea = document.getElementById('profile-content-area');
    if (activeTab === 'profile') renderProfileTab(contentArea);
    else if (activeTab === 'medals') renderMedalsTab(contentArea);
    else if (activeTab === 'bucket') renderBucketTab(contentArea);
    else if (activeTab === 'flights') renderFlightsTab(contentArea);
    else if (activeTab === 'compare') renderCompareTab(contentArea);
    else if (activeTab === 'settings') renderSettingsTab(contentArea);

    if (preserveScroll && contentArea && prevScrollTop > 0) {
      contentArea.scrollTop = prevScrollTop;
    }

    if (window.__openPosterOnProfile) {
      window.__openPosterOnProfile = false;
      setTimeout(() => openPosterModal(), 200);
    }
    if (window.__openPassportOnProfile) {
      window.__openPassportOnProfile = false;
      setTimeout(() => openPassportModal(1), 200);
    }
  }

  function renderProfileTab(contentArea) {
    const currentLang = getLanguage();
    let profile = { username: currentLang === 'tr' ? 'Kullanıcı' : 'Traveler', avatar: '🧭', bio: '' };
    try {
      const profileStr = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
      if (profileStr) {
        const parsed = JSON.parse(profileStr);
        if (parsed && typeof parsed === 'object') profile = parsed;
      }
    } catch (e) {
      console.error('Error parsing profile', e);
    }
    
    const currentHomeCountry = getHomeCountry();
    let earnedMedals = [];
    let visibleMedals = [];
    let storageData = { worldVisits: {}, turkeyVisits: {}, worldCities: [] };
    let baseStats = { worldCountryCount: 0, turkeyCount: 0, worldCityCount: 0, worldTargetCount: 0, continentCounts: {} };
    
    try {
      storageData = getStorageData();
      baseStats = calculateStats();
      earnedMedals = getEarnedAchievements(storageData, baseStats, currentHomeCountry);
      visibleMedals = getVisibleAchievements(earnedMedals, currentHomeCountry);
    } catch(e) { console.error('Error fetching stats', e); }

    const totalPlacesCount = getTotalPlacesCount();
    const homeCountryObj = currentHomeCountry
      ? (WORLD_COUNTRIES.find(c => c.code === currentHomeCountry) || null)
      : null;
    const homeFlagHtml = homeCountryObj
      ? getCountryFlagHtml(homeCountryObj.code, homeCountryObj.flag, { width: 20, height: 14 })
      : '🌐';
    let isGermanHome = currentHomeCountry === 'DE';
    let homeStateCount = 0;
    let homeSubdivisionCount = 0;
    let homeSubdivisionLabel = t('regionsVisited');
    if (!currentHomeCountry) {
      homeSubdivisionCount = Object.entries(storageData.worldVisits || {}).filter(([k, v]) => k.includes('::') && v?.status === 'visited').length;
      homeSubdivisionLabel = `🌐 ${t('regionsVisited')}`;
    } else if (currentHomeCountry === 'TR') {
      homeSubdivisionCount = baseStats.turkeyCount || 0;
      homeSubdivisionLabel = `${homeFlagHtml} ${t('provincesVisited')}`;
    } else if (isGermanHome) {
      const stateNames = [
        'Baden-Württemberg', 'Bayern', 'Berlin', 'Brandenburg', 'Bremen',
        'Hamburg', 'Hessen', 'Mecklenburg-Vorpommern', 'Niedersachsen',
        'Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Saarland', 'Sachsen',
        'Sachsen-Anhalt', 'Schleswig-Holstein', 'Thüringen'
      ];
      homeStateCount = stateNames.filter(sName => storageData.worldVisits?.[`DE::${sName}`]?.status === 'visited').length;
      const subregionPrefix = 'DE::';
      homeSubdivisionCount = Object.entries(storageData.worldVisits || {}).filter(([k, v]) => k.startsWith(subregionPrefix) && !stateNames.includes(k.slice(4)) && v?.status === 'visited').length;
    } else {
      const prefix = `${currentHomeCountry}::`;
      homeSubdivisionCount = Object.entries(storageData.worldVisits || {}).filter(([k, v]) => k.startsWith(prefix) && v?.status === 'visited').length;
      const label = ['US', 'AU', 'BR', 'MX', 'IN', 'CA', 'AT', 'CH', 'NG'].includes(currentHomeCountry)
        ? (t('statesVisited') || (currentLang === 'tr' ? 'Eyalet Gezildi' : 'States Visited'))
        : (t('regionsVisited') || (currentLang === 'tr' ? 'Bölge Gezildi' : 'Regions Visited'));
      homeSubdivisionLabel = `${homeFlagHtml} ${label}`;
    }

    const currentPassportType = getPassportType();
    const isYesilPassport = currentPassportType === 'yesil';
    const pVisual = getPassportVisualMeta(currentHomeCountry, currentPassportType);
    const lightMode = isLightTheme(getTheme());
    const heroPassportFlagHtml = currentHomeCountry === 'TR'
      ? getCountryFlagHtml('TR', '🇹🇷', { width: 24, height: 16 })
      : (homeCountryObj
        ? getCountryFlagHtml(homeCountryObj.code, homeCountryObj.flag, { width: 24, height: 16 })
        : '<span style="font-size:1.2rem;line-height:1;">🌐</span>');
    const heroPassportChip = currentHomeCountry === 'TR'
      ? (isYesilPassport ? (currentLang === 'tr' ? 'YEŞİL' : 'GREEN') : (currentLang === 'tr' ? 'BORDO' : 'BURGUNDY'))
      : (homeCountryObj ? escapeHtml(homeCountryObj.code) : 'GLOBAL');

    const isGuest = Boolean(profile?.isGuest) || localStorage.getItem('gv_data_owner_key') === '__guest__';

    contentArea.innerHTML = `
      <div class="profile-main">
        ${isGuest ? `
          <div class="guest-profile-cta-card">
            <div class="guest-profile-cta-text">
              <div class="guest-profile-cta-title">☁️ ${escapeHtml(t('guest_profile_banner_title'))}</div>
              <div class="guest-profile-cta-desc">${escapeHtml(t('guest_profile_banner_desc'))}</div>
            </div>
            <button type="button" id="btn-profile-guest-backup" class="guest-profile-cta-btn">${escapeHtml(t('guest_sign_in_cta'))}</button>
          </div>
        ` : ''}
        <div class="profile-card">
          <button type="button" id="btn-trigger-poster" class="profile-compact-poster-btn" title="${t('createPoster')}">
            <span class="poster-icon-emoji">📸</span>
          </button>
          <div class="profile-header">
            <div class="profile-avatar">${sanitizePhotoUrl(profile.photoUrl) ? `<img src="${sanitizePhotoUrl(profile.photoUrl)}" class="avatar-custom-img" alt="" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';" /><span style="display:none;">${escapeHtml(profile.avatar || '🧭')}</span>` : escapeHtml(profile.avatar || '🧭')}</div>
            <div class="profile-user-info">
              <div class="profile-user-title-row">
                <div class="profile-username ${profile.username && profile.username.length > 14 ? 'profile-username-long' : ''}">${escapeHtml(profile.username || 'Gezgin')}</div>
                <div class="profile-title-badges">
                  <button type="button" class="profile-cloud-sync-pill" id="profile-cloud-sync-pill" title="${currentLang === 'tr' ? 'Bulut Senkronizasyonu - Tıkla ve Eşitle' : 'Cloud Sync - Click to Sync'}">
                    <span class="cloud-sync-dot"></span>
                    <span class="cloud-sync-text">${currentLang === 'tr' ? 'Eşitlendi' : 'Synced'}</span>
                  </button>
                </div>
              </div>
              <div class="profile-bio">${escapeHtml(profile.bio) || (currentLang === 'tr' ? 'Dünyayı geziyor...' : 'Exploring the world...')}</div>
            </div>
          </div>

          <!-- Sanal Pasaport Hero Card (Satır Boyunca Tam Genişlik - User Request) -->
          <div class="profile-passport-full-row">
            <button id="btn-trigger-passport" class="profile-hero-passport-btn ${pVisual.coverTheme} passport-theme-${pVisual.coverTheme}" title="${currentLang === 'tr' ? 'Sanal Roamo Pasaportu' : 'Virtual Roamo Passport'}">
              <div class="passport-hero-badge-icon">
                <span class="hero-emblem-flag">${heroPassportFlagHtml}</span>
                <span class="hero-p-chip">${heroPassportChip}</span>
              </div>
              <div class="passport-hero-info">
                <div class="passport-hero-title">
                  <span class="passport-hero-title-main">🛂 ${currentLang === 'tr' ? 'SANAL PASAPORT' : 'VIRTUAL PASSPORT'}</span>
                </div>
                <div class="passport-hero-sub">
                  ${currentLang === 'tr' ? `${baseStats.worldCountryCount || 0} Ülke Mührü • Damgalar ve Vize Belgeleri ➔` : `${baseStats.worldCountryCount || 0} Country Seals • View Stamps & Visas ➔`}
                </div>
              </div>
            </button>
          </div>
          <div class="profile-stats">
            <div class="pstat"><span class="pstat-num" style="color:var(--status-visited, #ff5722)">${baseStats.worldCountryCount || 0}</span><span class="pstat-lbl">${t('countriesVisited')}</span></div>
            ${isGermanHome ? `
              <div class="pstat"><span class="pstat-num" style="color:var(--status-visited, #ff5722)">${homeStateCount}</span><span class="pstat-lbl">🏛️ ${t('statesVisited')}</span></div>
              <div class="pstat"><span class="pstat-num" style="color:var(--status-visited, #ff5722)">${homeSubdivisionCount}</span><span class="pstat-lbl">${homeFlagHtml} ${t('provincesVisited')}</span></div>
            ` : `
              <div class="pstat"><span class="pstat-num" style="color:var(--status-visited, #ff5722)">${homeSubdivisionCount}</span><span class="pstat-lbl">${homeSubdivisionLabel}</span></div>
            `}
            <div class="pstat"><span class="pstat-num" style="color:#3b82f6">${baseStats.worldCityCount || 0}</span><span class="pstat-lbl">${t('citiesVisited')}</span></div>
            <div class="pstat"><span class="pstat-num" style="color:#10b981">${earnedMedals.length}/${visibleMedals.length}</span><span class="pstat-lbl">${t('tabMedals')}</span></div>
            <div class="pstat"><span class="pstat-num" style="color:#f59e0b">${totalPlacesCount}</span><span class="pstat-lbl">🍽️ ${currentLang === 'tr' ? 'Mekanlar' : 'Places'}</span></div>
            <div class="pstat"><span class="pstat-num" style="color:#ec4899" id="profile-stat-photos">0</span><span class="pstat-lbl">📸 ${currentLang === 'tr' ? 'Fotoğraf' : 'Photos'}</span></div>
            <div class="pstat"><span class="pstat-num" style="color:#06b6d4">${currentLang === 'tr' ? '%' + (baseStats.landAreaPercent || 0) : (baseStats.landAreaPercent || 0) + '%'}</span><span class="pstat-lbl">🌐 ${currentLang === 'tr' ? 'Karasal Alan' : 'Land Area'}</span></div>
            <div class="pstat"><span class="pstat-num" style="color:#a855f7">${currentLang === 'tr' ? '%' + (baseStats.populationPercent || 0) : (baseStats.populationPercent || 0) + '%'}</span><span class="pstat-lbl">👥 ${currentLang === 'tr' ? 'Dünya Nüfusu' : 'World Population'}</span></div>
          </div>
        </div>

        <!-- 🎖️ 3D Hatıra Madalyaları Vitrini Card -->
        <div class="profile-medals-showcase-card">
          <div class="profile-medals-topbar" id="profile-medals-topbar" style="cursor:pointer;" title="${currentLang === 'tr' ? 'Tüm koleksiyonu incelemek için tıkla' : 'Click to inspect full collection'}">
            <div class="medals-title-wrap">
              <span class="medals-title-icon">🎖️</span>
              <div class="medals-title-text-group">
                <span class="medals-title-text">${currentLang === 'tr' ? 'Kazanılan Hatıra Madalyaları' : 'Earned Commemorative Medals'}</span>
                <span class="medals-hint-text">${currentLang === 'tr' ? 'Tüm koleksiyonu incelemek için tıkla &rsaquo;' : 'Click to inspect full collection &rsaquo;'}</span>
              </div>
            </div>
            <span class="medals-count-badge">${earnedMedals.length} / ${visibleMedals.length}</span>
          </div>
          ${earnedMedals.length > 0 ? `
            <div class="profile-medals-tray">
              ${earnedMedals.map(m => renderMedalTokenHtml(m, { size: 'md' })).join('')}
            </div>
          ` : `
            <div style="color:${lightMode ? '#475569' : '#64748b'};font-size:0.85rem;padding:16px;background:${lightMode ? 'rgba(15,23,42,0.04)' : 'rgba(10,15,29,0.5)'};border-radius:12px;border:1px dashed ${lightMode ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.1)'};text-align:center;">
              ${currentLang === 'tr' ? 'Henüz madalya kazanılmadı. Haritada yerleri işaretleyerek 3D koleksiyon madalyalarını topla!' : 'No medals earned yet. Mark places on the map to collect 3D commemorative medals!'}
            </div>
          `}
        </div>

        <!-- 📸 Seyahat Albümü & Fotoğraf Vitrini Card -->
        <div class="profile-photo-showcase-card" id="profile-photo-showcase">
          <div class="photo-showcase-header">
            <div class="photo-showcase-title">
              <span>📸 ${currentLang === 'tr' ? 'Seyahat Albümü & Hatıralar' : 'Travel Photo Album'}</span>
              <span class="photo-showcase-badge" id="photo-showcase-count">0 ${currentLang === 'tr' ? 'Fotoğraf' : 'Photos'}</span>
            </div>
            <span style="font-size:0.8rem;color:var(--theme-text-muted,#94a3b8);">${currentLang === 'tr' ? 'Haritada yerlere eklediğiniz anı fotoğrafları' : 'Memories added to places on map'}</span>
          </div>
          <div class="photo-showcase-grid" id="photo-showcase-grid">
            <div class="photo-showcase-empty">
              <span style="font-size:2rem;display:block;margin-bottom:6px;">📸</span>
              <div>${currentLang === 'tr' ? 'Henüz fotoğraf eklenmemiş.' : 'No photos added yet.'}</div>
              <div style="font-size:0.75rem;color:#64748b;margin-top:4px;">${currentLang === 'tr' ? 'Haritada gezdiğin yerlere tıklayıp "📸 Günlük" çekmecesinden anılarını ekleyebilirsin!' : 'Click any visited place on the map and add photos from the "📸 Journal" tab!'}</div>
            </div>
          </div>
        </div>

        <!-- 🎯 Hazır Keşif Rotaları & Hedef Paketleri Vitrini -->
        <div class="profile-bucket-packages-card" style="margin-top: 14px; background: var(--bg-card, rgba(15, 23, 42, 0.6)); border: 1px solid var(--border, rgba(255, 255, 255, 0.08)); border-radius: 16px; padding: 16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom: 14px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:1.3rem;">🎯</span>
              <div>
                <div style="font-weight:700; font-size:1rem; color:var(--theme-text-main, #f8fafc);">${currentLang === 'tr' ? 'Keşif Rotaları & Hedef Paketleri' : 'Discovery Routes & Bucket Lists'}</div>
                <div style="font-size:0.75rem; color:var(--theme-text-muted, #94a3b8);">${currentLang === 'tr' ? 'Popüler tematik seyahat rotalarını keşfet, hedefine ekle' : 'Explore curated travel routes and add to your wishlist'}</div>
              </div>
            </div>
            <button type="button" id="btn-quick-country-wizard" class="bucket-wizard-launch-btn" style="
              display:inline-flex; align-items:center; gap:6px; padding:8px 14px; border-radius:10px;
              background:linear-gradient(135deg, #f59e0b 0%, #ea580c 100%); color:#ffffff; border:none;
              font-weight:600; font-size:0.82rem; cursor:pointer; box-shadow:0 2px 8px rgba(245,158,11,0.25);
              transition:transform 0.15s ease;
            ">
              <span>⚡</span> <span>${currentLang === 'tr' ? 'Hızlı Ülke Seçim Sihirbazı' : 'Quick Country Selector'}</span>
            </button>
          </div>

          <div class="bucket-list-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px;">
            ${BUCKET_LISTS.map(list => {
              const progress = calculateBucketListProgress(list, storageData.worldVisits, storageData.turkeyVisits);
              const title = currentLang === 'tr' ? list.titleTr : list.titleEn;
              const isCompleted = progress.remaining === 0;

              return `
                <div class="bucket-card" style="
                  background: ${lightMode ? 'rgba(241, 245, 249, 0.9)' : 'rgba(10, 15, 29, 0.45)'}; border: 1px solid ${lightMode ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.08)'}; border-radius: 12px;
                  padding: 12px; display: flex; flex-direction: column; gap: 8px; transition: border-color 0.2s ease;
                ">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                      <span style="font-size:1.25rem;">${list.icon}</span>
                      <span style="font-weight:600; font-size:0.9rem; color:var(--theme-text-main, #f8fafc);">${escapeHtml(title)}</span>
                    </div>
                    <span style="font-size:0.75rem; font-weight:700; padding:2px 8px; border-radius:99px; background:${isCompleted ? 'rgba(16,185,129,0.2)' : 'rgba(59,130,246,0.15)'}; color:${isCompleted ? (lightMode ? '#059669' : '#10b981') : (lightMode ? '#2563eb' : '#60a5fa')};">
                      ${progress.visited}/${progress.total} (${currentLang === 'tr' ? `%${progress.percentage}` : `${progress.percentage}%`})
                    </span>
                  </div>

                  <!-- Progress Bar -->
                  <div class="bucket-progress-bar" style="height:6px; background:${lightMode ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.08)'}; border-radius:99px; overflow:hidden;">
                    <div class="bucket-progress-fill" style="width:${progress.percentage}%; height:100%; background:${isCompleted ? '#10b981' : 'linear-gradient(90deg, #3b82f6, #8b5cf6)'}; border-radius:99px; transition:width 0.3s ease;"></div>
                  </div>

                  <!-- Country Chips -->
                  <div class="bucket-country-chips" style="display:flex; flex-wrap:wrap; gap:5px; margin: 2px 0;">
                    ${list.countries.map(item => {
                      const code = typeof item === 'string' ? item : (item?.code || '');
                      const isVis = progress.visitedCountries.some(vc => (typeof vc === 'string' ? vc : vc?.code) === code);
                      const rawSt = storageData.worldVisits?.[code]?.status;
                      const st = isVis ? 'visited' : (rawSt === 'wishlist' || rawSt === 'planned' ? rawSt : 'unvisited');
                      const cObj = WORLD_COUNTRIES.find(x => x.code === code);
                      const cName = (typeof item === 'object' && (currentLang === 'tr' ? item.nameTr : item.nameEn)) || (cObj ? getCountryDisplayName(cObj) : code);
                      const flag = (code === 'IL') ? '' : ((typeof item === 'object' && item.flag) || cObj?.flag || '🌍');
                      const isWish = st === 'wishlist' || st === 'planned';
                      const chipBg = isVis ? (lightMode ? 'rgba(16,185,129,0.15)' : 'rgba(16,185,129,0.2)') : (isWish ? (lightMode ? 'rgba(168,85,247,0.15)' : 'rgba(168,85,247,0.2)') : (lightMode ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.05)'));
                      const chipBorder = isVis ? 'rgba(16,185,129,0.4)' : (isWish ? 'rgba(168,85,247,0.4)' : (lightMode ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.08)'));
                      const chipColor = isVis ? (lightMode ? '#047857' : '#34d399') : (isWish ? (lightMode ? '#7e22ce' : '#c084fc') : (lightMode ? '#334155' : 'inherit'));

                      return `
                        <span class="bucket-country-chip ${st}" title="${escapeHtml(cName)}" style="
                          display:inline-flex; align-items:center; gap:4px; padding:2px 7px; border-radius:6px;
                          background:${chipBg}; border:1px solid ${chipBorder}; color:${chipColor}; font-size:0.75rem;
                        ">
                          <span style="display:inline-flex;align-items:center;">${getCountryFlagHtml(code, flag, { width: 16, height: 12 })}</span>
                          <span>${escapeHtml(cName)}</span>
                          ${isVis ? '<span style="font-size:0.7rem;">✓</span>' : ''}
                        </span>
                      `;
                    }).join('')}
                  </div>

                  <!-- Action Button -->
                  <div style="margin-top:auto; padding-top:4px;">
                    ${isCompleted ? `
                      <button type="button" class="bucket-action-btn completed" disabled style="
                        width:100%; padding:7px 12px; border-radius:8px; background:rgba(16,185,129,0.15);
                        border:1px solid rgba(16,185,129,0.3); color:${lightMode ? '#047857' : '#10b981'}; font-size:0.8rem; font-weight:600; cursor:default;
                      ">
                        🏆 ${currentLang === 'tr' ? 'Tamamlandı!' : 'Completed!'}
                      </button>
                    ` : `
                      <button type="button" class="bucket-action-btn" data-list-id="${escapeHtml(list.id)}" style="
                        width:100%; padding:7px 12px; border-radius:8px; background:${lightMode ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.06)'};
                        border:1px solid ${lightMode ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.12)'}; color:${lightMode ? '#0f172a' : 'var(--theme-text-main, #f8fafc)'}; font-size:0.8rem;
                        font-weight:600; cursor:pointer; transition:all 0.15s ease;
                      ">
                        🎯 ${currentLang === 'tr' ? 'Kalanları Hedefe Ekle' : 'Add Remaining to Wishlist'}
                      </button>
                    `}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- 📖 Seyahat Günlüğü & Gezgin Notları Card -->
        <div class="profile-journal-showcase-card" id="profile-journal-showcase">
          <div class="journal-showcase-header">
            <div class="journal-showcase-title-row">
              <div class="journal-showcase-title">
                <span>📖 ${currentLang === 'tr' ? 'Seyahat Günlüğü & Gezgin Notları' : 'Travel Journal & Notes'}</span>
                <span class="journal-showcase-badge" id="journal-notes-count">0 ${currentLang === 'tr' ? 'Anı' : 'Memories'}</span>
              </div>
              <div class="journal-search-wrap">
                <span class="journal-search-icon">🔍</span>
                <input type="text" id="journal-search-input" class="journal-search-input" placeholder="${currentLang === 'tr' ? 'Notlarda veya yerlerde ara...' : 'Search in notes or places...'}" autocomplete="off" />
                <button type="button" id="journal-search-clear" class="journal-search-clear" style="display:none;" title="${currentLang === 'tr' ? 'Temizle' : 'Clear'}">&times;</button>
              </div>
            </div>
            <span class="journal-showcase-subtitle">${currentLang === 'tr' ? 'Gezdiğiniz yerlerde aldığınız samimi seyahat notları, ipuçları ve puanlarınız' : 'Memories, travel notes and scores from places you visited'}</span>
          </div>
          <div class="journal-notes-list" id="journal-notes-list"></div>
        </div>

        <!-- 💰 Seyahat Cüzdanı & Harcama Özeti Card -->
        <div class="profile-budget-showcase-card" id="profile-budget-showcase">
          <div class="budget-showcase-header">
            <div class="budget-showcase-title-row">
              <div class="budget-showcase-title">
                <span class="budget-title-icon">💰</span>
                <span>${currentLang === 'tr' ? 'Seyahat Cüzdanı & Harcamalar' : 'Travel Wallet & Expenses'}</span>
              </div>
              <button type="button" id="budget-toggle-privacy-btn" class="budget-privacy-toggle-btn" title="${currentLang === 'tr' ? 'Tutarları Gizle / Göster' : 'Hide / Show Amounts'}">
                <span id="budget-privacy-icon">👁️</span>
                <span id="budget-privacy-text" class="budget-privacy-text">${currentLang === 'tr' ? 'Gizle' : 'Hide'}</span>
              </button>
            </div>
            <span class="budget-showcase-subtitle">${currentLang === 'tr' ? 'Gezdiğiniz yerlerdeki harcamalarınız, döviz toplamları ve bütçe dağılımı' : 'Trip costs, multi-currency totals and category budget distribution'}</span>
          </div>
          <div class="budget-showcase-body" id="budget-showcase-body"></div>
        </div>

        <!-- Upcoming Trip Countdown Card -->
        <div id="trip-countdown-container"></div>
      </div>
    `;

    document.getElementById('btn-profile-guest-backup')?.addEventListener('click', () => {
      clearActiveTimers();
      openLoginModal();
    });

    document.getElementById('btn-trigger-poster')?.addEventListener('click', () => {
      openPosterModal();
    });

    document.getElementById('btn-trigger-passport')?.addEventListener('click', () => {
      openPassportModal();
    });

    // 9. Hazır Keşif Rotaları & Hızlı Ülke Seçim Sihirbazı (Profil sekmesinde çizilen butonlar)
    contentArea.querySelector('#btn-quick-country-wizard')?.addEventListener('click', () => {
      openQuickCountryWizard(() => {
        render(false);
      });
    });

    contentArea.querySelectorAll('.bucket-action-btn[data-list-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const listId = btn.dataset.listId;
        const count = applyBucketListToWishlist(listId);
        if (count > 0) {
          try { confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } }); } catch {}
          showExportToast(currentLang === 'tr'
            ? `✓ ${count} ülke İstek Listene eklendi!`
            : `✓ Added ${count} countries to your Wishlist!`);
          try { window.__refreshMapVisuals?.(); } catch {}
        } else {
          showExportToast(currentLang === 'tr'
            ? 'Bu paketteki kalan ülkeler zaten İstek Listende.'
            : 'All remaining countries are already in your Wishlist.');
        }
        render(false);
      });
    });

    // 🎖️ 3D Hatıra Madalyaları Spotlight Modalı
    attachMedalSpotlightListeners(contentArea, earnedMedals, currentLang);

    contentArea.querySelector('#profile-medals-topbar')?.addEventListener('click', () => {
      container.querySelector('.ptab[data-tab="medals"]')?.click();
    });

    // Cloud Sync Pill Logic
    const syncPill = document.getElementById('profile-cloud-sync-pill');
    if (syncPill) {
      const updateSyncPillUI = (status) => {
        const dot = syncPill.querySelector('.cloud-sync-dot');
        const text = syncPill.querySelector('.cloud-sync-text');
        if (!dot || !text) return;

        syncPill.classList.remove('sync-synced', 'sync-syncing', 'sync-offline', 'sync-error', 'sync-local');
        if (status.status === 'syncing') {
          syncPill.classList.add('sync-syncing');
          text.textContent = currentLang === 'tr' ? 'Eşitleniyor...' : 'Syncing...';
          syncPill.title = currentLang === 'tr' ? 'Bulut ile eşitleniyor...' : 'Syncing with cloud...';
        } else if (status.status === 'offline') {
          syncPill.classList.add('sync-offline');
          text.textContent = currentLang === 'tr' ? 'Çevrimdışı Mod' : 'Offline Mode';
          syncPill.title = currentLang === 'tr' ? 'İnternet yok, verileriniz cihazda güvenle saklanıyor' : 'Offline, changes saved locally';
        } else if (status.status === 'local') {
          syncPill.classList.add('sync-local');
          text.textContent = currentLang === 'tr' ? 'Cihaza Kaydedildi' : 'Saved Locally';
          syncPill.title = currentLang === 'tr' ? 'Verileriniz bu cihazda güvende saklanıyor.' : 'Changes safely saved on this device.';
        } else if (status.status === 'error') {
          syncPill.classList.add('sync-error');
          text.textContent = currentLang === 'tr' ? 'Eşitleme Hatası' : 'Sync Error';
          syncPill.title = status.error || (currentLang === 'tr' ? 'Eşitleme hatası, tekrar denemek için tıklayın' : 'Sync error, click to retry');
        } else {
          syncPill.classList.add('sync-synced');
          text.textContent = currentLang === 'tr' ? 'Bulut Eşitlendi' : 'Cloud Synced';
          syncPill.title = currentLang === 'tr' ? 'Tüm seyahatleriniz Google Firebase bulutunda güncel' : 'All travels synced to cloud';
        }
      };

      updateSyncPillUI(getSyncStatus());
      activeSyncUnsubscribe = onSyncStatusChange(updateSyncPillUI);
      syncPill.addEventListener('click', async () => {
        const cur = getSyncStatus();
        if (isGuest || cur.status === 'local') {
          clearActiveTimers();
          openLoginModal();
          return;
        }
        await queueCloudSync(true);
      });
    }

    // Fetch photos for profile showcase & counter
    function refreshPhotoShowcase() {
      getTotalPhotoCount().then(totalCount => {
        const pCountEl = document.getElementById('profile-stat-photos');
        const sCountEl = document.getElementById('photo-showcase-count');
        if (pCountEl) pCountEl.textContent = totalCount;
        if (sCountEl) sCountEl.textContent = `${totalCount} ${currentLang === 'tr' ? 'Fotoğraf' : 'Photos'}`;
      }).catch(() => {});

      getAllPhotos(36).then(photos => {
        const gridEl = document.getElementById('photo-showcase-grid');

        if (!gridEl) return;
        if (photos.length === 0) {
          gridEl.innerHTML = `
            <div class="photo-showcase-empty">
              <div style="font-size:1.8rem;margin-bottom:6px;">📸</div>
              <div>${currentLang === 'tr' ? 'Henüz fotoğraf eklenmedi.' : 'No photos added yet.'}</div>
              <div style="font-size:0.75rem;opacity:0.7;margin-top:4px;">${currentLang === 'tr' ? 'Haritada bir yere tıklayıp gezi damgası eklerken fotoğraf yükleyebilirsiniz.' : 'Click a place on the map to add photos with travel stamps.'}</div>
            </div>
          `;
          return;
        }

        gridEl.innerHTML = photos.map(p => {
          const friendly = getFriendlyPlaceName(p.targetId);
          const safeSrc = sanitizePhotoUrl(p.dataUrl) || '';
          return `
            <div class="photo-showcase-item" data-id="${escapeHtml(p.id)}">
              <img src="${safeSrc}" alt="${escapeHtml(friendly.name)}" loading="lazy" />
              <div class="photo-showcase-overlay">
                <div class="photo-showcase-tag">
                  <span class="photo-showcase-flag">${friendly.flag}</span>
                  <span class="photo-showcase-name">${escapeHtml(friendly.name)}</span>
                </div>
              </div>
            </div>
          `;
        }).join('');

        gridEl.querySelectorAll('.photo-showcase-item').forEach(item => {
          item.addEventListener('click', () => {
            const photoId = item.dataset.id;
            const photoObj = photos.find(p => p.id === photoId);
            if (!photoObj) return;
            const friendly = getFriendlyPlaceName(photoObj.targetId);
            const existing = document.getElementById('photo-lightbox-modal');
            if (existing) existing.remove();

            const modal = document.createElement('div');
            modal.id = 'photo-lightbox-modal';
            modal.className = 'photo-lightbox-overlay';
            const safeLightboxSrc = sanitizePhotoUrl(photoObj.dataUrl) || '';
            modal.innerHTML = `
              <div class="photo-lightbox-content">
                <button type="button" class="photo-lightbox-close" id="btn-close-lightbox">&times;</button>
                <div class="photo-lightbox-img-wrap">
                  <img src="${safeLightboxSrc}" class="photo-lightbox-img" alt="${escapeHtml(friendly.name)}" />
                </div>
                <div class="photo-lightbox-footer">
                  <div class="photo-lightbox-header-row">
                    <div class="photo-lightbox-place">
                      <span class="photo-lightbox-flag">${friendly.flag}</span>
                      <div class="photo-lightbox-titles">
                        <div class="photo-lightbox-title">${escapeHtml(friendly.name)}</div>
                        ${friendly.sub ? `<div class="photo-lightbox-sub">${escapeHtml(friendly.sub)}</div>` : ''}
                      </div>
                    </div>
                    <div class="photo-lightbox-actions">
                      <button type="button" class="photo-lightbox-del-btn" id="btn-del-lightbox-photo" title="${currentLang === 'tr' ? 'Fotoğrafı Sil' : 'Delete Photo'}">
                        🗑️ <span>${currentLang === 'tr' ? 'Sil' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                  ${photoObj.caption ? `<div class="photo-lightbox-caption">${escapeHtml(photoObj.caption)}</div>` : ''}
                  ${photoObj.createdAt ? `<div class="photo-lightbox-date">📅 ${new Date(photoObj.createdAt).toLocaleDateString(currentLang === 'tr' ? 'tr-TR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</div>` : ''}
                </div>
              </div>
            `;
            document.body.appendChild(modal);
            modal.querySelector('#btn-close-lightbox')?.addEventListener('click', () => modal.remove());
            modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

            modal.querySelector('#btn-del-lightbox-photo')?.addEventListener('click', async () => {
              const confirmMsg = currentLang === 'tr' 
                ? 'Bu fotoğrafı seyahat albümünüzden silmek istediğinize emin misiniz?' 
                : 'Are you sure you want to delete this photo from your travel album?';
              const confirmedPhotoDel = await showConfirmDialog({
                title: currentLang === 'tr' ? 'Fotoğrafı Sil' : 'Delete Photo',
                message: confirmMsg,
                confirmText: currentLang === 'tr' ? 'Sil' : 'Delete',
                danger: true
              });
              if (confirmedPhotoDel) {
                try {
                  await deletePhoto(photoObj.id);
                  modal.remove();
                  refreshPhotoShowcase();
                } catch (delErr) {
                  console.warn('Photo deletion error:', delErr);
                }
              }
            });
          });
        });
      }).catch(err => console.warn('Could not load profile photos', err));
    }
    refreshPhotoShowcase();

    // 📖 Seyahat Günlüğü & Gezgin Notları Vitrini
    const journalNotes = getTravelJournalNotes(storageData, currentLang);
    const journalListEl = document.getElementById('journal-notes-list');
    const journalCountEl = document.getElementById('journal-notes-count');
    const journalSearchInput = document.getElementById('journal-search-input');
    const journalSearchClear = document.getElementById('journal-search-clear');

    function renderJournalItems(filterText = '') {
      if (!journalListEl) return;
      const q = normalizeJournalStr(filterText);
      const filtered = journalNotes.filter(item => {
        if (!q) return true;
        return (
          normalizeJournalStr(item.name).includes(q) ||
          normalizeJournalStr(item.sub).includes(q) ||
          normalizeJournalStr(item.note).includes(q) ||
          normalizeJournalStr(item.date).includes(q) ||
          normalizeJournalStr(item.transportLabel).includes(q)
        );
      });

      if (journalCountEl) {
        journalCountEl.textContent = `${filtered.length} ${currentLang === 'tr' ? 'Anı' : 'Memories'}`;
      }

      if (journalNotes.length === 0) {
        journalListEl.innerHTML = `
          <div class="journal-empty-state">
            <span class="journal-empty-icon">📖</span>
            <div class="journal-empty-title">${currentLang === 'tr' ? 'Henüz bir seyahat notu eklenmedi.' : 'No travel notes added yet.'}</div>
            <div class="journal-empty-desc">${currentLang === 'tr' ? 'Haritada gezdiğin yerlere tıklayarak anılarını kaydedebilirsin!' : 'Click any visited place on the map to save your memories and notes!'}</div>
          </div>
        `;
        return;
      }

      if (filtered.length === 0) {
        journalListEl.innerHTML = `
          <div class="journal-empty-state journal-search-empty">
            <span class="journal-empty-icon">🔍</span>
            <div class="journal-empty-title">${currentLang === 'tr' ? 'Aramanıza uygun seyahat notu bulunamadı.' : 'No travel notes found matching your search.'}</div>
            <div class="journal-empty-desc">${currentLang === 'tr' ? 'Farklı bir kelime aramayı veya filtreyi temizlemeyi deneyin.' : 'Try a different search term or clear the filter.'}</div>
          </div>
        `;
        return;
      }

      journalListEl.innerHTML = filtered.map(item => {
        const formattedDate = formatJournalDate(item.date, currentLang);
        const ratingHtml = renderRatingStarsHtml(item.rating);

        return `
          <div class="journal-note-card" data-id="${escapeHtml(item.id)}">
            <div class="journal-note-header">
              <div class="journal-note-place-wrap">
                <span class="journal-note-flag">${item.flag}</span>
                <div class="journal-note-place-text">
                  <span class="journal-note-name">${escapeHtml(item.name)}</span>
                  ${item.sub ? `<span class="journal-note-sub">${escapeHtml(item.sub)}</span>` : ''}
                </div>
              </div>
              ${ratingHtml}
            </div>
            
            <div class="journal-note-meta-row">
              ${formattedDate ? `
                <div class="journal-meta-badge" title="${currentLang === 'tr' ? 'Ziyaret Tarihi' : 'Visit Date'}">
                  <span class="journal-meta-icon">📅</span>
                  <span>${escapeHtml(formattedDate)}</span>
                </div>
              ` : ''}
              <div class="journal-meta-badge" title="${escapeHtml(item.transportLabel)}">
                <span class="journal-meta-icon">${item.transportIcon}</span>
                <span>${escapeHtml(item.transportLabel)}</span>
              </div>
            </div>

            ${item.note ? `
              <div class="journal-note-body">
                <span class="journal-quote-mark start">“</span>
                <p class="journal-note-text">${escapeHtml(item.note)}</p>
                <span class="journal-quote-mark end">”</span>
              </div>
            ` : `
              <div class="journal-note-body journal-note-body-empty">
                <span class="journal-no-note-hint">⭐ ${currentLang === 'tr' ? 'Yalnızca değerlendirme puanı girildi.' : 'Rating submitted without notes.'}</span>
              </div>
            `}
          </div>
        `;
      }).join('');
    }

    renderJournalItems();

    if (journalSearchInput) {
      journalSearchInput.addEventListener('input', (e) => {
        const val = e.target.value;
        if (journalSearchClear) {
          journalSearchClear.style.display = val ? 'flex' : 'none';
        }
        renderJournalItems(val);
      });
    }

    if (journalSearchClear) {
      journalSearchClear.addEventListener('click', () => {
        if (journalSearchInput) {
          journalSearchInput.value = '';
          journalSearchClear.style.display = 'none';
          renderJournalItems('');
          journalSearchInput.focus();
        }
      });
    }

    // 💰 Seyahat Cüzdanı & Harcama Özeti Mantığı
    let isExpensesHidden = localStorage.getItem('gz_hide_expenses') === 'true';

    function renderBudgetShowcase() {
      const bodyEl = document.getElementById('budget-showcase-body');
      const privIcon = document.getElementById('budget-privacy-icon');
      const privText = document.getElementById('budget-privacy-text');
      if (privIcon) privIcon.textContent = isExpensesHidden ? '🙈' : '👁️';
      if (privText) privText.textContent = isExpensesHidden ? (currentLang === 'tr' ? 'Göster' : 'Show') : (currentLang === 'tr' ? 'Gizle' : 'Hide');

      if (!bodyEl) return;

      const currentStorageData = getStorageData();
      const budgetStats = calculateBudgetStats(currentStorageData);

      if (!budgetStats.hasExpenses) {
        bodyEl.innerHTML = `
          <div class="budget-empty-state">
            <div class="budget-empty-icon">💳</div>
            <div class="budget-empty-title">${currentLang === 'tr' ? 'Henüz Harcama Kaydı Yok' : 'No Expenses Recorded Yet'}</div>
            <div class="budget-empty-desc">${currentLang === 'tr' ? 'Henüz harcama kaydı eklenmedi. Haritada gezdiğin yerlere tıklayıp çekmeceden seyahat masraflarını kolayca not edebilirsin!' : 'No travel expenses recorded yet. Tap on visited places on the map to log your trip costs effortlessly!'}</div>
          </div>
        `;
        return;
      }

      // Döviz bazında toplamlar
      const currencyEntries = Object.entries(budgetStats.totalsByCurrency);
      const activeCategories = budgetStats.categories.filter(c => c.total > 0);

      bodyEl.innerHTML = `
        <div class="budget-showcase-inner">
          <!-- Döviz Toplamları Rozetleri -->
          <div class="budget-totals-row">
            ${currencyEntries.map(([currCode, sum]) => `
              <div class="budget-total-pill">
                <span class="budget-pill-curr">${escapeHtml(currCode)}</span>
                <span class="budget-pill-val">${escapeHtml(formatMoney(sum, currCode, isExpensesHidden))}</span>
              </div>
            `).join('')}
          </div>

          <!-- Kategori Dağılımı Çubukları -->
          ${activeCategories.length > 0 ? `
            <div class="budget-categories-block">
              <div class="budget-block-title">📊 ${currentLang === 'tr' ? 'Kategori Dağılımı' : 'Category Breakdown'}</div>
              <div class="budget-cat-list">
                ${activeCategories.map(cat => {
                  const catLabel = currentLang === 'tr' ? cat.labelTr : cat.labelEn;
                  return `
                    <div class="budget-cat-item">
                      <div class="budget-cat-header">
                        <span class="budget-cat-label">
                          <span class="budget-cat-icon" style="background:${cat.color}22;color:${cat.color};">${cat.icon}</span>
                          <span class="budget-cat-name">${escapeHtml(catLabel)}</span>
                          <span class="budget-cat-count">(${cat.count})</span>
                        </span>
                        <span class="budget-cat-amount-wrap">
                          <span class="budget-cat-amount">${escapeHtml(formatMultiCurrencyTotals(cat.totalsByCurrency, isExpensesHidden))}</span>
                          <span class="budget-cat-pct">${currentLang === 'tr' ? `%${cat.percentage}` : `${cat.percentage}%`}</span>
                        </span>
                      </div>
                      <div class="budget-cat-bar-bg">
                        <div class="budget-cat-bar-fill" style="width: ${Math.max(cat.percentage, 4)}%; background: ${cat.color};"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <!-- En Çok Harcama Yapılan İlk 3 Yer -->
          ${budgetStats.topPlaces.length > 0 ? `
            <div class="budget-top-places-block">
              <div class="budget-block-title">🏆 ${currentLang === 'tr' ? 'En Çok Harcama Yapılan Yerler' : 'Top Expense Destinations'}</div>
              <div class="budget-top-places-list">
                ${budgetStats.topPlaces.map((pl, idx) => {
                  const rankIcons = ['🥇', '🥈', '🥉'];
                  return `
                    <div class="budget-place-item">
                      <div class="budget-place-rank">${rankIcons[idx] || '#' + (idx + 1)}</div>
                      <div class="budget-place-info">
                        <span class="budget-place-name">${escapeHtml(pl.name)}</span>
                        <span class="budget-place-meta">${pl.itemCount} ${currentLang === 'tr' ? 'masraf kalemi' : 'expenses'}</span>
                      </div>
                      <div class="budget-place-total">
                        ${escapeHtml(formatMultiCurrencyTotals(pl.totalsByCurrency, isExpensesHidden))}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }

    renderBudgetShowcase();

    const budgetPrivacyBtn = document.getElementById('budget-toggle-privacy-btn');
    if (budgetPrivacyBtn) {
      budgetPrivacyBtn.addEventListener('click', () => {
        isExpensesHidden = !isExpensesHidden;
        localStorage.setItem('gz_hide_expenses', isExpensesHidden ? 'true' : 'false');
        renderBudgetShowcase();
      });
    }

    // Render and manage Upcoming Trip Countdown
    const countdownContainer = document.getElementById('trip-countdown-container');

    function normalizeStr(str) {
      if (!str || typeof str !== 'string') return '';
      const locale = currentLang === 'tr' ? 'tr-TR' : 'en-US';
      return str
        .toLocaleLowerCase(locale)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
    }

    function findMatchedPlace(destString) {
      if (!destString || typeof destString !== 'string') return null;
      const rawNorm = normalizeStr(destString);
      const parts = destString.split(/[,/\-–—|•]+/).map(p => normalizeStr(p)).filter(Boolean);
      const searchTerms = [rawNorm, ...parts];

      // 1. Turkey Provinces check
      for (const term of searchTerms) {
        if (!term || term.length < 2) continue;
        const prov = TURKEY_PROVINCES.find(p => {
          const pNorm = normalizeStr(p.name);
          return pNorm === term || term.includes(pNorm) || (term.length >= 4 && pNorm.includes(term));
        });
        if (prov) {
          return { type: 'turkey', id: prov.id, name: prov.name, display: `${prov.name} (${currentLang === 'tr' ? 'Türkiye' : 'Turkey'})` };
        }
      }

      // Common Turkey regional aliases
      if (rawNorm.includes('kapadokya') || rawNorm.includes('cappadocia')) {
        const nev = TURKEY_PROVINCES.find(p => p.id === 50 || normalizeStr(p.name) === 'nevsehir');
        if (nev) return { type: 'turkey', id: nev.id, name: nev.name, display: `${nev.name} (Kapadokya)` };
      }
      if (rawNorm.includes('bodrum') || rawNorm.includes('fethiye') || rawNorm.includes('marmaris')) {
        const mug = TURKEY_PROVINCES.find(p => p.id === 48 || normalizeStr(p.name) === 'mugla');
        if (mug) return { type: 'turkey', id: mug.id, name: mug.name, display: `${mug.name} (Muğla)` };
      }
      if (rawNorm.includes('alanya') || rawNorm.includes('kas') || rawNorm.includes('kemer')) {
        const ant = TURKEY_PROVINCES.find(p => p.id === 7 || normalizeStr(p.name) === 'antalya');
        if (ant) return { type: 'turkey', id: ant.id, name: ant.name, display: `${ant.name} (Antalya)` };
      }

      // 2. World Countries exact / containment
      for (const term of searchTerms) {
        if (!term || term.length < 2) continue;
        const country = WORLD_COUNTRIES.find(c => {
          const cTr = normalizeStr(c.name);
          const cEn = normalizeStr(c.nameEn);
          const cCode = (c.code || '').toLowerCase();
          return cTr === term || cEn === term || cCode === term;
        });
        if (country) {
          return { type: 'world', code: country.code, name: country.name, flag: country.flag || '🌍', display: `${country.flag || '🌍'} ${country.name}` };
        }
      }

      // 3. Substring search for country
      for (const term of searchTerms) {
        if (!term || term.length < 3) continue;
        const country = WORLD_COUNTRIES.find(c => {
          const cTr = normalizeStr(c.name);
          const cEn = normalizeStr(c.nameEn);
          return (cTr && term.includes(cTr)) || (cEn && term.includes(cEn));
        });
        if (country) {
          return { type: 'world', code: country.code, name: country.name, flag: country.flag || '🌍', display: `${country.flag || '🌍'} ${country.name}` };
        }
      }

      // 4. Well-known international cities & aliases
      const cityAliasMap = {
        'paris': 'FR', 'nice': 'FR', 'lyon': 'FR', 'marseille': 'FR',
        'roma': 'IT', 'rome': 'IT', 'milano': 'IT', 'milan': 'IT', 'venedik': 'IT', 'venice': 'IT', 'florensa': 'IT', 'florence': 'IT',
        'berlin': 'DE', 'munih': 'DE', 'munich': 'DE', 'frankfurt': 'DE', 'koln': 'DE', 'cologne': 'DE', 'hamburg': 'DE',
        'londra': 'GB', 'london': 'GB', 'edinburgh': 'GB', 'manchester': 'GB', 'liverpool': 'GB',
        'madrid': 'ES', 'barcelona': 'ES', 'barselona': 'ES', 'sevilla': 'ES', 'valencia': 'ES',
        'amsterdam': 'NL', 'rotterdam': 'NL',
        'viyana': 'AT', 'vienna': 'AT', 'salzburg': 'AT',
        'prag': 'CZ', 'prague': 'CZ',
        'budapeste': 'HU', 'budapest': 'HU',
        'atina': 'GR', 'athens': 'GR', 'selanik': 'GR', 'thessaloniki': 'GR', 'rodos': 'GR', 'santorini': 'GR', 'mykonos': 'GR', 'girit': 'GR',
        'tokyo': 'JP', 'osaka': 'JP', 'kyoto': 'JP',
        'seul': 'KR', 'seoul': 'KR',
        'pekin': 'CN', 'beijing': 'CN', 'sanghay': 'CN', 'shanghai': 'CN', 'hong kong': 'HK',
        'bangkok': 'TH', 'phuket': 'TH', 'pattaya': 'TH',
        'bali': 'ID', 'jakarta': 'ID',
        'singapur': 'SG', 'singapore': 'SG',
        'kuala lumpur': 'MY',
        'dubai': 'AE', 'abu dabi': 'AE', 'abu dhabi': 'AE', 'bae': 'AE', 'uae': 'AE',
        'doha': 'QA',
        'new york': 'US', 'los angeles': 'US', 'chicago': 'US', 'miami': 'US', 'san francisco': 'US', 'las vegas': 'US', 'abd': 'US', 'usa': 'US', 'amerika': 'US',
        'toronto': 'CA', 'montreal': 'CA', 'vancouver': 'CA',
        'kahire': 'EG', 'cairo': 'EG', 'sarm el seyh': 'EG', 'sharm el sheikh': 'EG',
        'cape town': 'ZA', 'johannesburg': 'ZA',
        'sydney': 'AU', 'melbourne': 'AU',
        'buenos aires': 'AR',
        'rio de janeiro': 'BR', 'rio': 'BR', 'sao paulo': 'BR',
        'baku': 'AZ', 'bakü': 'AZ',
        'tiflis': 'GE', 'tbilisi': 'GE', 'batum': 'GE', 'batumi': 'GE',
        'saraybosna': 'BA', 'sarajevo': 'BA', 'mostar': 'BA',
        'belgrad': 'RS', 'belgrade': 'RS',
        'uskup': 'MK', 'skopje': 'MK', 'ohrid': 'MK',
        'dublin': 'IE',
        'varsova': 'PL', 'warsaw': 'PL', 'krakow': 'PL',
        'kiev': 'UA', 'kyiv': 'UA', 'lviv': 'UA',
        'tiran': 'AL', 'tirana': 'AL',
        'podgorica': 'ME', 'kotor': 'ME', 'budva': 'ME',
        'bruksel': 'BE', 'brussels': 'BE', 'bruges': 'BE',
        'zurih': 'CH', 'zurich': 'CH', 'cenevre': 'CH', 'geneva': 'CH',
        'lizbon': 'PT', 'lisbon': 'PT', 'porto': 'PT',
        'kopenhag': 'DK', 'copenhagen': 'DK',
        'stockholm': 'SE',
        'oslo': 'NO',
        'helsinki': 'FI',
        'reykjavik': 'IS',
        'kibris': 'CY', 'kktc': 'CY',
        'taskent': 'UZ', 'tashkent': 'UZ', 'semerkant': 'UZ', 'samarkand': 'UZ',
        'almati': 'KZ', 'almaty': 'KZ', 'astana': 'KZ'
      };

      for (const term of searchTerms) {
        for (const [alias, code] of Object.entries(cityAliasMap)) {
          if (term.includes(alias) || rawNorm.includes(alias)) {
            const country = WORLD_COUNTRIES.find(c => c.code === code);
            if (country) {
              return { type: 'world', code: country.code, name: country.name, flag: country.flag || '🌍', display: `${country.flag || '🌍'} ${country.name}` };
            }
          }
        }
      }

      return null;
    }

    function openTripStampPickerModal(trip) {
      const modal = document.createElement('div');
      modal.className = 'trip-modal-overlay';
      modal.innerHTML = `
        <div class="trip-modal-dialog">
          <div class="trip-modal-top">
            <h3>🛂 ${currentLang === 'tr' ? 'Hedefi Mühürle' : 'Stamp Destination'}</h3>
            <button class="trip-modal-close" id="picker-modal-close-btn">&times;</button>
          </div>
          <div class="trip-modal-body">
            <p style="font-size:0.8rem;color:#94a3b8;margin-bottom:10px;">
              ${currentLang === 'tr' 
                ? `<b>"${escapeHtml(trip.destination)}"</b> rotası için haritanda mühürlenecek ülke veya ili seç:` 
                : `Select the country or province to stamp for <b>"${escapeHtml(trip.destination)}"</b>:`}
            </p>
            <input type="text" id="trip-picker-search" class="trip-form-input" placeholder="${currentLang === 'tr' ? 'Ülke veya şehir ara...' : 'Search country or city...'}" autofocus>
            <div class="trip-picker-list" id="trip-picker-results"></div>
            <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;">
              <button type="button" id="btn-picker-archive-only" class="trip-arrived-btn new" style="padding:7px 12px;font-size:0.75rem;">
                ${currentLang === 'tr' ? 'Yalnızca Seyahati Bitir (Mühürsüz)' : 'Complete Trip Without Stamping'}
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const close = () => modal.remove();
      modal.querySelector('#picker-modal-close-btn').addEventListener('click', close);
      modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

      const searchInput = modal.querySelector('#trip-picker-search');
      const resultsContainer = modal.querySelector('#trip-picker-results');

      function filterResults(query) {
        const qNorm = normalizeStr(query);
        const matches = [];

        // Check Turkey
        for (const p of TURKEY_PROVINCES) {
          if (!qNorm || normalizeStr(p.name).includes(qNorm)) {
            matches.push({ type: 'turkey', id: p.id, title: p.name, sub: currentLang === 'tr' ? 'Türkiye İli' : 'Turkish Province' });
            if (matches.length >= 8) break;
          }
        }
        // Check World
        for (const c of WORLD_COUNTRIES) {
          if (!qNorm || normalizeStr(c.name).includes(qNorm) || normalizeStr(c.nameEn).includes(qNorm) || (c.code || '').toLowerCase().includes(qNorm)) {
            matches.push({ type: 'world', code: c.code, title: `${c.flag || '🌍'} ${getCountryDisplayName(c)}`, sub: getContinentName(c.continent, currentLang) || c.code });
            if (matches.length >= 25) break;
          }
        }

        if (matches.length === 0) {
          resultsContainer.innerHTML = `<div style="text-align:center;padding:16px;color:#64748b;font-size:0.8rem;">${currentLang === 'tr' ? 'Sonuç bulunamadı' : 'No matches found'}</div>`;
          return;
        }

        resultsContainer.innerHTML = matches.map((m, idx) => `
          <div class="trip-picker-item" data-idx="${idx}">
            <span>${escapeHtml(m.title)}</span>
            <span class="trip-picker-tag">${escapeHtml(m.sub)}</span>
          </div>
        `).join('');

        resultsContainer.querySelectorAll('.trip-picker-item').forEach(el => {
          el.addEventListener('click', () => {
            const item = matches[Number(el.dataset.idx)];
            if (!item) return;
            const isProvince = item.type === 'turkey';
            addTripVisit(isProvince ? `TR::${item.id}` : item.code, {
              entryDate: trip.date?.slice(0, 10),
              entryTransport: trip.transport || (isProvince ? 'car' : 'flight'),
              note: trip.notes
            });
            deleteUpcomingTrip();
            try {
              confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
            } catch {}
            close();
            render(true);
          });
        });
      }

      searchInput.value = trip.destination || '';
      filterResults(searchInput.value);
      searchInput.addEventListener('input', (e) => filterResults(e.target.value));

      modal.querySelector('#btn-picker-archive-only')?.addEventListener('click', () => {
        deleteUpcomingTrip();
        close();
        renderTripCountdown();
      });
    }

    function renderTripCountdown() {
      clearActiveTimers();
      if (!countdownContainer) return;

      const upcomingTrip = getUpcomingTrip();
      const transportIcons = { flight: '✈️', train: '🚆', car: '🚗', bus: '🚌', ship: '🚢' };

      if (!upcomingTrip) {
        countdownContainer.innerHTML = `
          <div class="trip-countdown-card empty" id="btn-create-trip">
            <div class="trip-empty-inner">
              <div class="trip-empty-icon">⏳</div>
              <div class="trip-empty-info">
                <div class="trip-empty-title">${currentLang === 'tr' ? 'Yaklaşan Seyahat Geri Sayımı Ekle' : 'Add Upcoming Trip Countdown'}</div>
                <div class="trip-empty-sub">${currentLang === 'tr' ? 'Bir sonraki rotanı belirle, gün ve saniyeleri canlı geri say!' : 'Set your next destination and count down the days & seconds!'}</div>
              </div>
              <button type="button" class="trip-add-btn">+ ${currentLang === 'tr' ? 'Seyahat Planla' : 'Plan Trip'}</button>
            </div>
          </div>
        `;
        document.getElementById('btn-create-trip')?.addEventListener('click', () => openTripModal());
        return;
      }

      const transIcon = transportIcons[upcomingTrip.transport] || '✈️';
      const targetMs = new Date(upcomingTrip.date).getTime();
      const nowMs = Date.now();
      const isArrived = (targetMs - nowMs) <= 0;

      if (isArrived) {
        const matchedPlace = findMatchedPlace(upcomingTrip.destination);

        countdownContainer.innerHTML = `
          <div class="trip-countdown-card active arrived">
            <div class="trip-countdown-header">
              <div class="trip-countdown-badge arrived-badge">
                <span class="arrived-pulse-dot"></span>
                🎉 ${currentLang === 'tr' ? 'SEYAHAT ZAMANI GELDİ!' : 'TIME TO TRAVEL!'}
              </div>
              <div class="trip-countdown-actions">
                <button type="button" class="trip-action-icon-btn" id="btn-edit-trip" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">✏️</button>
                <button type="button" class="trip-action-icon-btn del" id="btn-del-trip" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}">🗑️</button>
              </div>
            </div>

            <div class="trip-arrived-content">
              <div class="trip-arrived-hero">
                <div class="trip-arrived-icon-wrap">
                  <span class="trip-arrived-main-icon">${transIcon}</span>
                  <span class="trip-arrived-sparkle">✨</span>
                </div>
                <div class="trip-arrived-details">
                  <div class="trip-arrived-title">${escapeHtml(upcomingTrip.destination || (currentLang === 'tr' ? 'Seyahat' : 'Trip'))}</div>
                  <div class="trip-arrived-sub">
                    ${currentLang === 'tr' 
                      ? 'İyi yolculuklar! Bu rotayı şimdi haritana ve pasaportuna mühürleyebilirsin.' 
                      : 'Have a wonderful journey! You can now stamp this route to your map & passport.'}
                  </div>
                  ${matchedPlace ? `
                    <div class="trip-arrived-detected-pill">
                      <span>🎯</span>
                      <span>${currentLang === 'tr' ? 'Eşleşen Rota:' : 'Matched:'} <b>${escapeHtml(matchedPlace.display)}</b></span>
                    </div>
                  ` : ''}
                  ${upcomingTrip.notes ? `<div class="trip-target-meta" style="margin-top:4px;">📅 ${new Date(upcomingTrip.date).toLocaleDateString(currentLang === 'tr' ? 'tr-TR' : 'en-US')} • <i>"${escapeHtml(upcomingTrip.notes)}"</i></div>` : ''}
                </div>
              </div>

              <div class="trip-arrived-actions">
                <button type="button" class="trip-arrived-btn stamp" id="btn-trip-mark-visited">
                  <span>🛂</span>
                  <span>
                    ${matchedPlace 
                      ? (currentLang === 'tr' ? `${matchedPlace.name} Ziyaretini Mühürle` : `Stamp ${matchedPlace.name} Visited`)
                      : (currentLang === 'tr' ? 'Haritada ve Pasaportta Mühürle' : 'Stamp on Map & Passport')
                    }
                  </span>
                </button>
                <button type="button" class="trip-arrived-btn new" id="btn-trip-plan-next">
                  <span>✈️</span>
                  <span>${currentLang === 'tr' ? 'Yeni Seyahat Planla' : 'Plan Next Trip'}</span>
                </button>
              </div>
            </div>
          </div>
        `;

        document.getElementById('btn-edit-trip')?.addEventListener('click', () => openTripModal(upcomingTrip));
        document.getElementById('btn-del-trip')?.addEventListener('click', async () => {
          const confirmedTrip = await showConfirmDialog({
            title: currentLang === 'tr' ? 'Seyahat Kaydını Sil' : 'Delete Trip Record',
            message: currentLang === 'tr' ? 'Bu seyahat kaydını kaldırmak istediğine emin misin?' : 'Delete this trip record?',
            confirmText: currentLang === 'tr' ? 'Sil' : 'Delete',
            danger: true
          });
          if (confirmedTrip) {
            deleteUpcomingTrip();
            renderTripCountdown();
          }
        });
        document.getElementById('btn-trip-plan-next')?.addEventListener('click', () => {
          openTripModal();
        });

        document.getElementById('btn-trip-mark-visited')?.addEventListener('click', () => {
          if (matchedPlace) {
            const isProvince = matchedPlace.type === 'turkey';
            addTripVisit(isProvince ? `TR::${matchedPlace.id}` : matchedPlace.code, {
              entryDate: upcomingTrip.date?.slice(0, 10),
              entryTransport: upcomingTrip.transport || (isProvince ? 'car' : 'flight'),
              note: upcomingTrip.notes
            });
            deleteUpcomingTrip();
            try {
              confetti({
                particleCount: 110,
                spread: 85,
                origin: { y: 0.55 },
                colors: ['#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#ffffff']
              });
            } catch {}

            countdownContainer.innerHTML = `
              <div class="trip-countdown-card arrived-success">
                <div class="trip-success-sparkle">🎉</div>
                <div>
                  <div class="trip-success-title">${escapeHtml(matchedPlace.name)} ${currentLang === 'tr' ? 'Pasaportuna ve Haritana Mühürlendi!' : 'Stamped onto Map & Passport!'}</div>
                  <div class="trip-success-sub">${currentLang === 'tr' ? 'Harika anılar dileriz! İstatistiklerin ve rozetlerin güncellendi.' : 'Wishing you great memories! Your stats and stamps have updated.'}</div>
                </div>
              </div>
            `;

            setTimeout(() => {
              render(true);
            }, 1800);
          } else {
            openTripStampPickerModal(upcomingTrip);
          }
        });

        return;
      }

      // Countdown still in the future:
      countdownContainer.innerHTML = `
        <div class="trip-countdown-card active">
          <div class="trip-countdown-header">
            <div class="trip-countdown-badge">⏳ ${currentLang === 'tr' ? 'YAKLAŞAN SEYAHAT GERİ SAYIMI' : 'UPCOMING TRIP COUNTDOWN'}</div>
            <div class="trip-countdown-actions">
              <button type="button" class="trip-action-icon-btn" id="btn-edit-trip" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">✏️</button>
              <button type="button" class="trip-action-icon-btn del" id="btn-del-trip" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}">🗑️</button>
            </div>
          </div>
          <div class="trip-target-info">
            <span class="trip-trans-icon">${transIcon}</span>
            <div style="flex:1;min-width:0;">
              <div class="trip-dest-name">${escapeHtml(upcomingTrip.destination || (currentLang === 'tr' ? 'Yeni Rota' : 'New Trip'))}</div>
              <div class="trip-target-meta">📅 ${new Date(upcomingTrip.date).toLocaleString(currentLang === 'tr' ? 'tr-TR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })}${upcomingTrip.notes ? ` • <i>"${escapeHtml(upcomingTrip.notes)}"</i>` : ''}</div>
            </div>
          </div>
          <div class="countdown-timer-grid">
            <div class="timer-unit-box">
              <span class="timer-val" id="cd-days">00</span>
              <span class="timer-lbl">${currentLang === 'tr' ? 'GÜN' : 'DAYS'}</span>
            </div>
            <div class="timer-sep">:</div>
            <div class="timer-unit-box">
              <span class="timer-val" id="cd-hours">00</span>
              <span class="timer-lbl">${currentLang === 'tr' ? 'SAAT' : 'HOURS'}</span>
            </div>
            <div class="timer-sep">:</div>
            <div class="timer-unit-box">
              <span class="timer-val" id="cd-mins">00</span>
              <span class="timer-lbl">${currentLang === 'tr' ? 'DAKİKA' : 'MINUTES'}</span>
            </div>
            <div class="timer-sep">:</div>
            <div class="timer-unit-box">
              <span class="timer-val" id="cd-secs">00</span>
              <span class="timer-lbl">${currentLang === 'tr' ? 'SANİYE' : 'SECONDS'}</span>
            </div>
          </div>
        </div>
      `;

      document.getElementById('btn-edit-trip')?.addEventListener('click', () => openTripModal(upcomingTrip));
      document.getElementById('btn-del-trip')?.addEventListener('click', async () => {
        const confirmedUpcoming = await showConfirmDialog({
          title: currentLang === 'tr' ? 'Geri Sayımı Kaldır' : 'Delete Countdown',
          message: currentLang === 'tr' ? 'Bu seyahat geri sayımını kaldırmak istediğine emin misin?' : 'Delete this upcoming trip countdown?',
          confirmText: currentLang === 'tr' ? 'Sil' : 'Delete',
          danger: true
        });
        if (confirmedUpcoming) {
          deleteUpcomingTrip();
          renderTripCountdown();
        }
      });

      function updateClock() {
        const targetMs = new Date(upcomingTrip.date).getTime();
        const nowMs = Date.now();
        const diff = targetMs - nowMs;

        if (diff <= 0) {
          clearActiveTimers();
          try {
            confetti({
              particleCount: 90,
              spread: 80,
              origin: { y: 0.6 }
            });
          } catch {}
          renderTripCountdown();
          return;
        }

        const d = Math.floor(diff / (1000 * 60 * 60 * 24));
        const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);

        const elDays = document.getElementById('cd-days');
        if (elDays) {
          elDays.textContent = String(d).padStart(2, '0');
          document.getElementById('cd-hours').textContent = String(h).padStart(2, '0');
          document.getElementById('cd-mins').textContent = String(m).padStart(2, '0');
          document.getElementById('cd-secs').textContent = String(s).padStart(2, '0');
        }
      }

      updateClock();
      activeCountdownTimerId = setInterval(updateClock, 1000);
    }

    renderTripCountdown();

    function openTripModal(existingTrip = null) {
      const modal = document.createElement('div');
      modal.className = 'trip-modal-overlay';
      const getLocalDatetimeStr = (dateObj) => {
        const d = dateObj || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const offset = d.getTimezoneOffset() * 60000;
        return new Date(d.getTime() - offset).toISOString().slice(0, 16);
      };
      const defaultDate = existingTrip ? (existingTrip.date ? getLocalDatetimeStr(new Date(existingTrip.date)) : getLocalDatetimeStr()) : getLocalDatetimeStr();
      let selectedTrans = existingTrip ? existingTrip.transport : 'flight';

      modal.innerHTML = `
        <div class="trip-modal-dialog">
          <div class="trip-modal-top">
            <h3>⏳ ${existingTrip ? (currentLang === 'tr' ? 'Seyahati Düzenle' : 'Edit Trip') : (currentLang === 'tr' ? 'Yeni Seyahat Planla' : 'Plan New Trip')}</h3>
            <button class="trip-modal-close" id="trip-modal-close-btn">&times;</button>
          </div>
          <div class="trip-modal-body">
            <div class="trip-form-group">
              <label>${currentLang === 'tr' ? 'Hedef Ülke veya Şehir' : 'Destination Country / City'}</label>
              <input type="text" id="trip-in-dest" class="trip-form-input" placeholder="${currentLang === 'tr' ? 'Örn: Roma, İtalya veya Tokyo, Japonya' : 'e.g. Rome, Italy or Tokyo, Japan'}" value="${existingTrip ? escapeHtml(existingTrip.destination) : ''}" maxlength="40">
            </div>
            <div class="trip-form-group">
              <label>${currentLang === 'tr' ? 'Seyahat Tarihi & Saati' : 'Date & Time'}</label>
              <input type="datetime-local" id="trip-in-date" class="trip-form-input" value="${defaultDate}">
            </div>
            <div class="trip-form-group">
              <label>${currentLang === 'tr' ? 'Ulaşım Aracı' : 'Mode of Transport'}</label>
              <div class="trip-trans-row">
                <button type="button" class="trip-trans-btn ${selectedTrans === 'flight' ? 'active' : ''}" data-trans="flight">✈️ <span>${currentLang === 'tr' ? 'Uçak' : 'Flight'}</span></button>
                <button type="button" class="trip-trans-btn ${selectedTrans === 'train' ? 'active' : ''}" data-trans="train">🚆 <span>${currentLang === 'tr' ? 'Tren' : 'Train'}</span></button>
                <button type="button" class="trip-trans-btn ${selectedTrans === 'car' ? 'active' : ''}" data-trans="car">🚗 <span>${currentLang === 'tr' ? 'Araba' : 'Car'}</span></button>
                <button type="button" class="trip-trans-btn ${selectedTrans === 'bus' ? 'active' : ''}" data-trans="bus">🚌 <span>${currentLang === 'tr' ? 'Otobüs' : 'Bus'}</span></button>
                <button type="button" class="trip-trans-btn ${selectedTrans === 'ship' ? 'active' : ''}" data-trans="ship">🚢 <span>${currentLang === 'tr' ? 'Gemi' : 'Ship'}</span></button>
              </div>
            </div>
            <div class="trip-form-group">
              <label>${currentLang === 'tr' ? 'Kısa Not / Heyecan Notu (İsteğe bağlı)' : 'Short Note (Optional)'}</label>
              <input type="text" id="trip-in-notes" class="trip-form-input" placeholder="${currentLang === 'tr' ? 'Örn: Biletler hazır, otel rezervasyonu tamam!' : 'e.g. Tickets booked, hotel confirmed!'}" value="${existingTrip ? escapeHtml(existingTrip.notes || '') : ''}" maxlength="60">
            </div>
            <button type="button" class="trip-submit-btn" id="trip-save-btn">💾 ${currentLang === 'tr' ? 'Geri Sayımı Başlat' : 'Start Countdown'}</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      modal.querySelectorAll('.trip-trans-btn').forEach(b => {
        b.addEventListener('click', () => {
          modal.querySelectorAll('.trip-trans-btn').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
          selectedTrans = b.dataset.trans;
        });
      });

      const close = () => modal.remove();
      modal.querySelector('#trip-modal-close-btn').addEventListener('click', close);
      modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

      modal.querySelector('#trip-save-btn').addEventListener('click', () => {
        const dest = sanitizeText(modal.querySelector('#trip-in-dest')?.value || '', 40);
        const dt = modal.querySelector('#trip-in-date')?.value;
        const notes = sanitizeText(modal.querySelector('#trip-in-notes')?.value || '', 60);

        if (!dest) {
          showAppToast(currentLang === 'tr' ? 'Lütfen bir seyahat hedefi girin.' : 'Please enter a destination.', { type: 'warning' });
          return;
        }
        if (!dt) {
          showAppToast(currentLang === 'tr' ? 'Lütfen seyahat tarihini seçin.' : 'Please select travel date.', { type: 'warning' });
          return;
        }

        saveUpcomingTrip({
          destination: dest,
          date: dt,
          transport: selectedTrans,
          notes
        });

        close();
        renderTripCountdown();
      });
    }
  }


  function renderSettingsTab(contentArea) {
    const currentLang = getLanguage();
    const currentTheme = getTheme();
    const currentUiSize = getUiSize();
    const currentHomeCountry = getHomeCountry();
    const visitedColor = getStatusColor('visited');
    const plannedColor = getStatusColor('planned');
    const wishlistColor = getStatusColor('wishlist');

    let userProfile = { username: 'Gezgin', avatar: '🧭', bio: '' };
    try {
      const raw = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') userProfile = p;
      }
    } catch (e) {}

    const homeCountryObj = currentHomeCountry
      ? (WORLD_COUNTRIES.find(c => c.code === currentHomeCountry) || null)
      : null;
    const homeCountryFlagHtml = homeCountryObj
      ? getCountryFlagHtml(homeCountryObj.code, homeCountryObj.flag, { width: 34, height: 24 })
      : '<span style="font-size:1.35rem;line-height:1;">🌍</span>';
    const homeCountryLabel = homeCountryObj
      ? (currentLang === 'tr' ? (homeCountryObj.name || homeCountryObj.nameEn) : (homeCountryObj.nameEn || homeCountryObj.name))
      : (currentLang === 'tr' ? 'Seçilmedi' : 'Not selected — choose in Settings');

    const sortedCountries = [...WORLD_COUNTRIES].sort((a, b) => {
      const nameA = currentLang === 'tr' ? (a.name || a.nameEn) : (a.nameEn || a.name);
      const nameB = currentLang === 'tr' ? (b.name || b.nameEn) : (b.nameEn || b.name);
      return nameA.localeCompare(nameB, currentLang === 'tr' ? 'tr' : 'en');
    });

    const currentPassportType = getPassportType();

    const mapThemeItem = (id) => {
      const cfg = THEMES[id];
      if (!cfg) return null;
      return {
        id: cfg.id,
        name: currentLang === 'tr' ? cfg.name : cfg.nameEn,
        badge: currentLang === 'tr' ? (cfg.badge || '') : (cfg.badgeEn || ''),
        artStyle: cfg.artStyle || '',
        icon: cfg.icon,
        colors: cfg.swatchColors || [cfg.oceanBg, cfg.landFill, cfg.accentColor]
      };
    };
    const artisticThemeList = ARTISTIC_THEME_IDS.map(mapThemeItem).filter(Boolean);
    const classicThemeList = CLASSIC_THEME_IDS.map(mapThemeItem).filter(Boolean);

    const uiScaleOptions = [
      { id: 'small', name: currentLang === 'tr' ? 'Kompakt' : 'Compact', pct: currentLang === 'tr' ? '%88' : '88%', icon: '🔍' },
      { id: 'medium', name: currentLang === 'tr' ? 'Standart' : 'Standard', pct: currentLang === 'tr' ? '%100' : '100%', icon: '⚖️' },
      { id: 'large', name: currentLang === 'tr' ? 'Büyük' : 'Large', pct: currentLang === 'tr' ? '%120' : '120%', icon: '🔎' }
    ];

    contentArea.innerHTML = `
      <div class="settings-container">
        
        <!-- 1. Traveler Identity & Profile Customization -->
        <div class="settings-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">👤 ${t('profileSettingsTitle')}</h3>
          </div>
          <p class="settings-card-desc">${t('profileSettingsDesc')}</p>
          
          <div class="settings-profile-preview">
            <div class="settings-profile-avatar" id="settings-preview-avatar">
              ${sanitizePhotoUrl(userProfile.photoUrl) ? `<img src="${sanitizePhotoUrl(userProfile.photoUrl)}" class="avatar-custom-img" alt="" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';" /><span style="display:none;">${escapeHtml(userProfile.avatar || '🧭')}</span>` : escapeHtml(userProfile.avatar || '🧭')}
            </div>
            <div class="settings-profile-info">
              <div class="settings-profile-name">
                <span>${escapeHtml(userProfile.username || 'Gezgin')}</span>
              </div>
              <div class="settings-profile-bio">${escapeHtml(userProfile.bio) || (currentLang === 'tr' ? 'Dünyayı keşfediyor...' : 'Exploring the world...')}</div>
            </div>
            <button type="button" class="settings-edit-toggle-btn" id="settings-toggle-edit-btn">
              ✏️ ${t('editProfile')}
            </button>
          </div>

          <!-- Collapsible Profile Edit Drawer -->
          <div class="settings-edit-drawer" id="settings-edit-drawer" style="display:none;">
            <div class="settings-input-group">
              <label>${currentLang === 'tr' ? 'Özel Profil Fotoğrafı' : 'Custom Profile Photo'}</label>
              <div class="settings-photo-actions-row">
                <input type="file" id="settings-photo-upload" accept="image/*" style="display:none;" />
                <button type="button" class="settings-photo-upload-btn" id="btn-choose-photo">
                  📷 <span>${currentLang === 'tr' ? 'Fotoğraf Yükle' : 'Upload Photo'}</span>
                </button>
                <button type="button" class="settings-photo-remove-btn" id="btn-remove-photo" style="display:${userProfile.photoUrl ? 'inline-flex' : 'none'};">
                  🗑️ <span>${currentLang === 'tr' ? 'Kaldır' : 'Remove'}</span>
                </button>
              </div>
              <label style="font-size:0.8rem;color:var(--theme-text-muted,#94a3b8);">${t('selectAvatar')}</label>
              <div class="settings-avatar-picker-grid" id="settings-avatar-picker-grid">
                ${ALLOWED_AVATARS.map(em => `
                  <button type="button" class="settings-avatar-pick-btn ${em === (userProfile.avatar || '🧭') && !userProfile.photoUrl ? 'selected' : ''}" data-avatar="${em}">${em}</button>
                `).join('')}
              </div>
            </div>
            <div class="settings-input-group">
              <label for="settings-edit-username">${t('username')} (Max 20)</label>
              <input type="text" id="settings-edit-username" class="settings-text-input" maxlength="20" value="${escapeHtml(userProfile.username || '')}" placeholder="${t('usernamePlaceholder')}">
            </div>
            <div class="settings-input-group">
              <label for="settings-edit-bio">${t('bio')} (Max 60)</label>
              <input type="text" id="settings-edit-bio" class="settings-text-input" maxlength="60" value="${escapeHtml(userProfile.bio || '')}" placeholder="${t('bioPlaceholder')}">
            </div>
            <button type="button" class="settings-save-profile-btn" id="settings-save-profile-btn">
              💾 ${t('saveProfile')}
            </button>
          </div>

          <div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(148,163,184,0.14);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span style="font-size:0.78rem;color:var(--theme-text-muted,#94a3b8);">
              ${currentLang === 'tr' ? 'Hesap ve kişisel veri yönetimi' : 'Account & personal data management'}
            </span>
            <button type="button" id="profile-top-delete-account-btn" style="background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.35);color:#ef4444;border-radius:10px;padding:7px 12px;font-size:0.8rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
              <span>🗑️</span>
              <span>${currentLang === 'tr' ? 'Hesabımı Sil' : 'Delete Account'}</span>
            </button>
          </div>
        </div>

        <!-- 2. Theme & Atmosphere Studio -->
        <div class="settings-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">🎨 ${t('themeStudio')}</h3>
          </div>
          <p class="settings-card-desc">${t('themeStudioDesc')}</p>

          <div class="theme-studio-group-label">
            <span>✨ ${currentLang === 'tr' ? 'Sanatsal Harita Çizimleri' : 'Artistic Map Styles'}</span>
            <span class="theme-studio-group-pill">${currentLang === 'tr' ? 'Doku & Çizim' : 'Textured'}</span>
          </div>
          <div class="settings-themes-grid settings-artistic-themes-grid">
            ${artisticThemeList.map(th => {
              const isActive = currentTheme === th.id;
              return `
                <button type="button" class="theme-card-btn is-artistic-theme ${isActive ? 'active' : ''}" data-theme="${th.id}" data-art-card="${th.artStyle}">
                  ${isActive ? `<span class="theme-active-tag">✓</span>` : ''}
                  <span class="theme-card-icon">${th.icon}</span>
                  <span class="theme-card-name">${th.name}</span>
                  ${th.badge ? `<span class="theme-style-badge">${escapeHtml(th.badge)}</span>` : ''}
                  <div class="theme-swatch-bar" data-art-swatch="${th.artStyle}">
                    <span style="background:${th.colors[0]};"></span>
                    <span style="background:${th.colors[1]};"></span>
                    <span style="background:${th.colors[2]};"></span>
                  </div>
                </button>
              `;
            }).join('')}
          </div>

          <div class="theme-studio-group-label is-classic-label">
            <span>🌈 ${currentLang === 'tr' ? 'Klasik Renk Temaları' : 'Classic Color Themes'}</span>
          </div>
          <div class="settings-themes-grid">
            ${classicThemeList.map(th => {
              const isActive = currentTheme === th.id;
              return `
                <button type="button" class="theme-card-btn ${isActive ? 'active' : ''}" data-theme="${th.id}">
                  ${isActive ? `<span class="theme-active-tag">✓</span>` : ''}
                  <span class="theme-card-icon">${th.icon}</span>
                  <span class="theme-card-name">${th.name}</span>
                  <div class="theme-swatch-bar">
                    <span style="background:${th.colors[0]};"></span>
                    <span style="background:${th.colors[1]};"></span>
                    <span style="background:${th.colors[2]};"></span>
                  </div>
                </button>
              `;
            }).join('')}
          </div>

          ${(() => {
            const iconSpec = resolveAppIconSpec(currentTheme);
            const syncEnabled = isAppIconSyncEnabled();
            return `
              <label class="settings-toggle-row theme-app-icon-sync-row" for="toggle-sync-app-icon">
                <div class="theme-app-icon-preview-wrap">
                  <img
                    id="settings-app-icon-preview"
                    src="${escapeHtml(iconSpec.web192)}"
                    alt=""
                    width="40"
                    height="40"
                    class="theme-app-icon-preview-img ${iconSpec.variant === 'pixel' ? 'is-pixel' : ''}"
                  />
                  <div class="settings-toggle-text">
                    <div class="settings-toggle-label">${escapeHtml(t('syncAppIconTitle'))}</div>
                    <div class="settings-toggle-desc">${escapeHtml(t('syncAppIconDesc'))}</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  id="toggle-sync-app-icon"
                  class="settings-toggle-checkbox"
                  role="switch"
                  aria-checked="${syncEnabled ? 'true' : 'false'}"
                  ${syncEnabled ? 'checked' : ''}
                />
              </label>
            `;
          })()}
        </div>

        <!-- 3. UI & Font Scale -->
        <div class="settings-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">📐 ${t('uiScaleTitle')}</h3>
          </div>
          <p class="settings-card-desc">${t('uiScaleDesc')}</p>
          <div class="settings-scale-grid">
            ${uiScaleOptions.map(opt => `
              <button type="button" class="scale-card-btn scale-btn ${currentUiSize === opt.id ? 'active' : ''}" data-size="${opt.id}">
                <span class="scale-card-icon">${opt.icon}</span>
                <span class="scale-card-name">${opt.name}</span>
                <span class="scale-card-pct">${opt.pct}</span>
              </button>
            `).join('')}
          </div>
        </div>

        ${isSimulatorAllowed() ? `<!-- 3B. Screen & View Mode (Desktop Fullscreen vs Mobile Phone Frame) -->
        <div class="settings-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">📱 ${currentLang === 'tr' ? 'Ekran Görünüm Modu' : 'Display View Mode'}</h3>
          </div>
          <p class="settings-card-desc">${currentLang === 'tr' ? 'Masaüstü bilgisayarlarda telefon çerçevesi veya tam ekran harita arasında geçiş yapın:' : 'Switch between mobile phone simulator or fullscreen map on desktop:'}</p>
          <div class="settings-mode-stack">
            <button type="button" class="settings-mode-btn ${localStorage.getItem('gv_simulator_mode') === 'phone' ? 'active' : ''}" id="btn-set-mode-phone">
              <span class="settings-mode-icon">📱</span>
              <div class="settings-mode-text">
                <span class="settings-mode-title">${currentLang === 'tr' ? 'Mobil Telefon Çerçevesi' : 'Mobile Phone Frame'}</span>
                <span class="settings-mode-sub">390 × 844 px</span>
              </div>
            </button>
            <button type="button" class="settings-mode-btn ${localStorage.getItem('gv_simulator_mode') !== 'phone' ? 'active' : ''}" id="btn-set-mode-fullscreen">
              <span class="settings-mode-icon">🖥️</span>
              <div class="settings-mode-text">
                <span class="settings-mode-title">${currentLang === 'tr' ? 'Masaüstü Tam Ekran' : 'Desktop Fullscreen'}</span>
                <span class="settings-mode-sub">${currentLang === 'tr' ? 'Geniş harita görünümü' : 'Wide map view'}</span>
              </div>
            </button>
          </div>
        </div>` : ''}

        <!-- 4. Language & Region -->
        <div class="settings-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">🌐 ${t('language')}</h3>
          </div>
          <p class="settings-card-desc">${currentLang === 'tr' ? 'Uygulama arayüzünün dilini seçin:' : 'Select application interface language:'}</p>
          <div class="lang-btn-group">
            <button type="button" class="lang-btn ${currentLang === 'tr' ? 'active' : ''}" data-lang="tr">
              <span style="font-size:1.25rem;">🇹🇷</span>
              <span style="font-weight:700;">Türkçe</span>
            </button>
            <button type="button" class="lang-btn ${currentLang === 'en' ? 'active' : ''}" data-lang="en">
              <span style="font-size:1.25rem;">🇬🇧</span>
              <span style="font-weight:700;">English</span>
            </button>
          </div>
        </div>

        <!-- 5. Home Country (Ana Ülke) -->
        <div class="settings-card settings-card-country-picker">
          <div class="settings-card-header">
            <h3 class="settings-card-title">📍 ${t('homeCountry')}</h3>
          </div>
          <p class="settings-card-desc">${t('homeCountryDesc')}</p>
          <div class="country-picker-container" id="country-picker-container">
            <button type="button" class="country-picker-trigger" id="country-picker-trigger" aria-expanded="false" aria-haspopup="listbox">
              <div class="country-picker-trigger-content">
                <span class="country-picker-trigger-flag">${homeCountryFlagHtml}</span>
                <span class="country-picker-trigger-name" style="${!homeCountryObj ? 'color:var(--theme-text-muted,#94a3b8);font-weight:500;' : ''}">${escapeHtml(homeCountryLabel)}</span>
              </div>
              <span class="country-picker-trigger-chevron">▾</span>
            </button>
            <div class="country-picker-dropdown" id="country-picker-dropdown" style="display:none;" role="listbox">
              <div class="country-picker-search-box">
                <span class="country-picker-search-icon">🔍</span>
                <input type="text" id="country-picker-search-input" class="country-picker-search-input" placeholder="${currentLang === 'tr' ? 'Ülke ara...' : 'Search country...'}" autocomplete="off" />
              </div>
              <div class="country-picker-options-list" id="country-picker-options-list">
                ${sortedCountries.map(c => {
                  const flagHtml = getCountryFlagHtml(c.code, c.flag, { width: 24, height: 16 });
                  const cName = currentLang === 'tr' ? (c.name || c.nameEn) : (c.nameEn || c.name);
                  const isSelected = c.code === currentHomeCountry;
                  return `
                    <div class="country-picker-option ${isSelected ? 'selected' : ''}" data-code="${c.code}" data-name="${escapeHtml(cName.toLowerCase())}" role="option" aria-selected="${isSelected}">
                      <div class="country-picker-option-left">
                        <span class="country-picker-option-flag">${flagHtml}</span>
                        <span class="country-picker-option-name">${escapeHtml(cName)}</span>
                      </div>
                      ${isSelected ? '<span class="country-picker-option-check">✓</span>' : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- 5B. Passport Type & Visa Privilege (Sadece Türkiye için geçerli) -->
        ${currentHomeCountry === 'TR' ? `
        <div class="settings-card" id="settings-passport-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">🛂 ${currentLang === 'tr' ? 'Pasaport Türü & Vize Ayrımı' : 'Passport Type & Visa Rules'}</h3>
          </div>
          <p class="settings-card-desc">${currentLang === 'tr' ? 'Harita pop-up\'larında ve gezgin rehberinde doğru vize kurallarını görebilmek için pasaportunuzu seçin:' : 'Select your passport type to display accurate visa rules across the map and country popups:'}</p>
          <div class="passport-type-switch-row">
            <button type="button" class="passport-type-btn ${currentPassportType === 'bordo' ? 'active' : ''}" data-passport="bordo">
              <div class="passport-type-icon">📕</div>
              <div class="passport-type-info">
                <span class="passport-type-title">${currentLang === 'tr' ? 'Bordo Pasaport' : 'Ordinary (Burgundy)'}</span>
                <span class="passport-type-desc">${currentLang === 'tr' ? 'Umuma Mahsus Türk Pasaportu' : 'Standard Turkish Citizen Passport'}</span>
              </div>
            </button>
            <button type="button" class="passport-type-btn ${currentPassportType === 'yesil' ? 'active' : ''}" data-passport="yesil">
              <div class="passport-type-icon">📗</div>
              <div class="passport-type-info">
                <span class="passport-type-title">${currentLang === 'tr' ? 'Yeşil Pasaport' : 'Special (Green)'}</span>
                <span class="passport-type-desc">${currentLang === 'tr' ? 'Hususi Damgalı Pasaport (Schengen vizesiz)' : 'Special Passport (Schengen Visa-Free)'}</span>
              </div>
            </button>
          </div>
        </div>
        ` : ''}

        <!-- 6. Custom Map Status Colors -->
        <div class="settings-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">🌈 ${t('customizeColors')}</h3>
          </div>
          <p class="settings-card-desc">${currentLang === 'tr' ? 'Haritada gezdiğiniz, planladığınız ve istek listenizdeki yerlerin parlak vurgu renklerini belirleyin:' : 'Customize highlighting colors for visited, planned and wishlist locations:'}</p>

          <!-- Visited Color Selection -->
          <div class="color-status-group">
            <div class="color-status-header">
              <span class="color-status-dot" style="background:${visitedColor};color:${visitedColor};"></span>
              <span class="color-status-title">✅ ${t('colorVisited')}</span>
            </div>
            <div class="color-chips-row">
              ${COLOR_PALETTES.map(p => {
                const isSelected = p.color.toLowerCase() === visitedColor.toLowerCase();
                return `
                  <button type="button" class="settings-color-chip ${isSelected ? 'selected' : ''}"
                          data-status="visited" data-color="${p.color}" title="${currentLang === 'tr' ? p.name : p.nameEn}"
                          style="background:${p.color};box-shadow:${isSelected ? '0 0 12px ' + p.color : 'none'};">
                    ${isSelected ? '<span class="chip-check">✓</span>' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Planned Color Selection -->
          <div class="color-status-group">
            <div class="color-status-header">
              <span class="color-status-dot" style="background:${plannedColor};color:${plannedColor};"></span>
              <span class="color-status-title">⏳ ${t('colorPlanned')}</span>
            </div>
            <div class="color-chips-row">
              ${COLOR_PALETTES.map(p => {
                const isSelected = p.color.toLowerCase() === plannedColor.toLowerCase();
                return `
                  <button type="button" class="settings-color-chip ${isSelected ? 'selected' : ''}"
                          data-status="planned" data-color="${p.color}" title="${currentLang === 'tr' ? p.name : p.nameEn}"
                          style="background:${p.color};box-shadow:${isSelected ? '0 0 12px ' + p.color : 'none'};">
                    ${isSelected ? '<span class="chip-check">✓</span>' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Wishlist Color Selection -->
          <div class="color-status-group">
            <div class="color-status-header">
              <span class="color-status-dot" style="background:${wishlistColor};color:${wishlistColor};"></span>
              <span class="color-status-title">💜 ${t('colorWishlist')}</span>
            </div>
            <div class="color-chips-row">
              ${COLOR_PALETTES.map(p => {
                const isSelected = p.color.toLowerCase() === wishlistColor.toLowerCase();
                return `
                  <button type="button" class="settings-color-chip ${isSelected ? 'selected' : ''}"
                          data-status="wishlist" data-color="${p.color}" title="${currentLang === 'tr' ? p.name : p.nameEn}"
                          style="background:${p.color};box-shadow:${isSelected ? '0 0 12px ' + p.color : 'none'};">
                    ${isSelected ? '<span class="chip-check">✓</span>' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <button type="button" class="reset-colors-btn" id="settings-reset-colors-btn">
              <span>↺</span> <span>${t('resetColors')}</span>
            </button>
          </div>
        </div>

        <!-- 6A. Popups & Community Moderation -->
        <div class="settings-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">🔔 ${escapeHtml(t('settingsNotificationsTitle'))}</h3>
          </div>
          <label class="settings-toggle-row" for="settings-mute-popups-toggle">
            <div class="settings-toggle-text">
              <div class="settings-toggle-label">${escapeHtml(t('mutePopupsLabel'))}</div>
              <div class="settings-toggle-desc">${escapeHtml(t('mutePopupsDesc'))}</div>
            </div>
            <input type="checkbox" id="settings-mute-popups-toggle" class="settings-toggle-checkbox" role="switch" aria-checked="${isNotificationsMuted() ? 'true' : 'false'}" ${isNotificationsMuted() ? 'checked' : ''} />
          </label>
          <div class="settings-blocked-row">
            <span class="settings-blocked-label">🚫 ${escapeHtml(t('blockedUsersLabel'))}: <strong id="settings-blocked-users-count">${getBlockedCommunityUsers().length}</strong></span>
            <button type="button" id="settings-unblock-users-btn" class="settings-secondary-btn settings-unblock-btn" ${getBlockedCommunityUsers().length === 0 ? 'disabled' : ''}>
              ${escapeHtml(t('unblockAllBtn'))}
            </button>
          </div>
        </div>

        <!-- 6B. Backup & Restore -->
        <div class="settings-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title">💾 ${currentLang === 'tr' ? 'Veri Yedekleme ve Geri Yükleme' : 'Backup & Restore Data'}</h3>
          </div>
          <p class="settings-card-desc">
            ${currentLang === 'tr'
              ? 'Tüm işaretli ülke/şehirlerinizi, tarihleri, notları, rotaları ve vize kayıtlarınızı JSON dosyası olarak yedekleyip geri yükleyebilirsiniz. Gizlilik gereği cihazdaki fotoğraflar yerel albüm depolamasında kalır ve JSON yedeğine dahil edilmez.'
              : 'Export or restore all your marked countries, cities, dates, notes, routes, and visa records as a JSON file. For privacy, device photos remain in local album storage and are not included in JSON backups.'}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;">
            <button type="button" id="settings-export-backup-btn" class="settings-secondary-btn" style="flex:1;min-width:140px;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;border-radius:10px;background:rgba(59,130,246,0.15);border:1px solid rgba(59,130,246,0.35);color:#60a5fa;font-weight:600;cursor:pointer;">
              <span>📥</span> <span>${currentLang === 'tr' ? 'Yedek İndir (.json)' : 'Export Backup (.json)'}</span>
            </button>
            <button type="button" id="settings-import-backup-btn" class="settings-secondary-btn" style="flex:1;min-width:140px;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;border-radius:10px;background:rgba(16,185,129,0.15);border:1px solid rgba(16,185,129,0.35);color:#34d399;font-weight:600;cursor:pointer;">
              <span>📤</span> <span>${currentLang === 'tr' ? 'Yedek Yükle' : 'Restore Backup'}</span>
            </button>
            <input type="file" id="settings-import-backup-input" accept=".json,application/json" style="display:none;" />
          </div>
        </div>

        <!-- 7. Danger Zone -->
        <div class="settings-card settings-danger-card">
          <div class="settings-card-header">
            <h3 class="settings-card-title" style="color:#ef4444;">⚠️ ${t('dangerZone')}</h3>
          </div>
          <p class="settings-card-desc">${t('resetDataDesc')}</p>
          <button type="button" id="profile-reset-map-btn" class="settings-danger-btn">
            <span>🗑️</span> <span>${t('reset')}</span>
          </button>

          <div style="margin-top:16px;padding-top:16px;border-top:1px solid rgba(239,68,68,0.22);">
            <h4 style="margin:0 0 6px 0;font-size:0.95rem;font-weight:700;color:#ef4444;">
              🚨 ${currentLang === 'tr' ? 'Hesabı Kalıcı Olarak Sil' : 'Delete Account Permanently'}
            </h4>
            <p class="settings-card-desc" style="margin-bottom:12px;">
              ${currentLang === 'tr'
                ? 'Hesabınızı, profil bilgilerinizi, bulut yedeklerinizi ve tüm seyahat verilerinizi sunucularımızdan ve bu cihazdan kalıcı olarak siler. Bu işlem geri alınamaz.'
                : 'Permanently deletes your account, profile details, cloud backups, and all travel data from our servers and this device. This action cannot be undone.'}
            </p>
            <button type="button" id="profile-delete-account-btn" class="settings-danger-btn" style="background:linear-gradient(135deg,#dc2626,#991b1b);color:#ffffff;border-color:#ef4444;font-weight:700;">
              <span>⚠️</span>
              <span>${currentLang === 'tr' ? 'Hesabımı Kalıcı Olarak Sil' : 'Delete My Account Permanently'}</span>
            </button>
          </div>
        </div>

        <!-- 8. App Installation Card (Only shown if NOT already installed or native) -->
        ${!isAppInstalledOrNative() ? `
        <div class="settings-card settings-install-card" id="settings-install-app-card">
          <div class="settings-card-header">
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="font-size:1.8rem;line-height:1;">📲</span>
              <div>
                <h3 class="settings-card-title" style="color:#38bdf8;">${currentLang === 'tr' ? 'Uygulamayı Cihazına Yükle' : 'Install App on Device'}</h3>
                <div style="font-size:0.75rem;color:#94a3b8;margin-top:2px;">
                  ${isIosDevice() 
                    ? (currentLang === 'tr' ? 'iPhone ana ekranına ekle, Safari çubukları olmadan tam ekran kullan!' : 'Add to iPhone home screen for full-screen experience!') 
                    : (currentLang === 'tr' ? 'Tek tıkla telefonuna veya bilgisayarına yükle' : 'Install with one click on your phone or desktop')}
                </div>
              </div>
            </div>
          </div>
          <p class="settings-card-desc" style="margin-bottom:14px;">
            ${currentLang === 'tr' 
              ? 'Roamo\'yu cihazınıza yükleyerek internet bağlantınız zayıf olsa bile anında açabilir, seyahat haritanızı gerçek bir uygulama konforunda tam ekran yönetebilirsiniz.' 
              : 'Install Roamo to your home screen for quick offline access and full-screen traveler experience.'}
          </p>
          <button type="button" class="settings-install-btn" id="btn-install-pwa">
            <span style="font-size:1.2rem;">📥</span>
            <span>${currentLang === 'tr' ? (isIosDevice() ? 'iPhone\'a Yükle (Nasıl Yapılır?)' : 'Uygulamayı Yükle') : 'Install App'}</span>
          </button>
        </div>
        ` : ''}

        <!-- 9. App Info & Security Footnote -->
        <div class="settings-about-box">
          <div class="settings-about-logo">
            <img src="./icon-192.png" alt="Roamo" style="width:40px;height:40px;border-radius:10px;object-fit:cover;box-shadow:0 3px 10px rgba(0,0,0,0.3);border:1px solid rgba(255,255,255,0.12);" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline';" />
            <span style="font-size:1.8rem;display:none;">🧭</span>
            <div>
              <div class="settings-about-title">${t('appName')}</div>
              <div class="settings-about-sub">${t('appInfoDesc')}</div>
            </div>
          </div>
          <div class="settings-about-actions">
            <a href="mailto:barandivatyali@gmail.com" rel="noopener noreferrer" class="settings-support-link">
              <span>✉️</span>
              <span>${t('supportContact')}</span>
            </a>
            <div class="settings-privacy-badge">
              <span>🛡️</span>
              <span>%100 Offline & Safe</span>
            </div>
          </div>
        </div>

      </div>
    `;

    // ── Bind Interactive Event Handlers ──────────────────────────────────────────

    // 1. Profile Edit Drawer Toggle, Avatar Picker & Photo Upload
    const toggleEditBtn = document.getElementById('settings-toggle-edit-btn');
    const editDrawer = document.getElementById('settings-edit-drawer');
    let selectedAvatarEmoji = userProfile.avatar || '🧭';
    let uploadedPhotoUrl = userProfile.photoUrl || null;

    toggleEditBtn?.addEventListener('click', () => {
      const isHidden = editDrawer.style.display === 'none';
      editDrawer.style.display = isHidden ? 'flex' : 'none';
      toggleEditBtn.textContent = isHidden ? (currentLang === 'tr' ? '✕ Kapat' : '✕ Close') : `✏️ ${t('editProfile')}`;
    });

    const photoInput = document.getElementById('settings-photo-upload');
    const choosePhotoBtn = document.getElementById('btn-choose-photo');
    const removePhotoBtn = document.getElementById('btn-remove-photo');

    choosePhotoBtn?.addEventListener('click', () => {
      photoInput?.click();
    });

    photoInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        const rawDataUrl = evt.target?.result;
        if (!rawDataUrl) return;
        const img = new Image();
        img.onload = () => {
          const targetDim = 512;
          const canvas = document.createElement('canvas');
          canvas.width = targetDim;
          canvas.height = targetDim;
          const ctx = canvas.getContext('2d');
          
          // Center crop square to preserve aspect ratio without distortion
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;

          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetDim, targetDim);
          const MAX_PHOTO_CHARS = 350000;
          uploadedPhotoUrl = canvas.toDataURL('image/jpeg', 0.92);
          for (const q of [0.8, 0.65, 0.5]) {
            if (uploadedPhotoUrl.length <= MAX_PHOTO_CHARS) break;
            uploadedPhotoUrl = canvas.toDataURL('image/jpeg', q);
          }
          if (uploadedPhotoUrl.length > MAX_PHOTO_CHARS) {
            const smallDim = 384;
            const smallCanvas = document.createElement('canvas');
            smallCanvas.width = smallDim;
            smallCanvas.height = smallDim;
            const smallCtx = smallCanvas.getContext('2d');
            smallCtx.drawImage(img, sx, sy, minSide, minSide, 0, 0, smallDim, smallDim);
            for (const q of [0.8, 0.65, 0.5]) {
              uploadedPhotoUrl = smallCanvas.toDataURL('image/jpeg', q);
              if (uploadedPhotoUrl.length <= MAX_PHOTO_CHARS) break;
            }
          }

          const preview = document.getElementById('settings-preview-avatar');
          if (preview) {
            preview.innerHTML = `<img src="${sanitizePhotoUrl(uploadedPhotoUrl) || ''}" class="avatar-custom-img" alt="Avatar">`;
          }
          if (removePhotoBtn) removePhotoBtn.style.display = 'inline-flex';
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });

    removePhotoBtn?.addEventListener('click', () => {
      uploadedPhotoUrl = null;
      const preview = document.getElementById('settings-preview-avatar');
      if (preview) preview.textContent = selectedAvatarEmoji;
      removePhotoBtn.style.display = 'none';
    });

    document.querySelectorAll('.settings-avatar-pick-btn').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.settings-avatar-pick-btn').forEach(btn => btn.classList.remove('selected'));
        b.classList.add('selected');
        selectedAvatarEmoji = b.getAttribute('data-avatar');
        uploadedPhotoUrl = null;
        const preview = document.getElementById('settings-preview-avatar');
        if (preview) preview.textContent = selectedAvatarEmoji;
        if (removePhotoBtn) removePhotoBtn.style.display = 'none';
      });
    });

    document.getElementById('settings-save-profile-btn')?.addEventListener('click', async () => {
      const saveBtn = document.getElementById('settings-save-profile-btn');
      const nameInput = document.getElementById('settings-edit-username');
      const bioInput = document.getElementById('settings-edit-bio');
      const rawName = (nameInput?.value || '').trim();
      if (!rawName || rawName.length < 3) {
        showAppToast(currentLang === 'tr'
          ? 'Kullanıcı adı en az 3 karakter olmalıdır.'
          : 'Username must be at least 3 characters.', { type: 'warning' });
        return;
      }
      const newName = sanitizeText(rawName, 20);
      if (newName.length < 3) {
        showAppToast(currentLang === 'tr'
          ? 'Kullanıcı adı en az 3 karakter olmalıdır.'
          : 'Username must be at least 3 characters.', { type: 'warning' });
        return;
      }
      const cleanCurrent = (userProfile.username || '').trim().toLowerCase();
      const cleanNew = newName.trim().toLowerCase();
      if (cleanNew !== cleanCurrent) {
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.style.opacity = '0.6';
        }
        try {
          const isAvail = await isUsernameAvailableAsync(newName);
          if (!isAvail) {
            showAppToast(currentLang === 'tr'
              ? `"${newName}" kullanıcı adı zaten başka bir gezgin tarafından kullanılıyor. Lütfen başka bir kullanıcı adı seçin.`
              : `Username "${newName}" is already taken by another traveler. Please choose another.`, { type: 'warning', duration: 4200 });
            return;
          }
        } finally {
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.style.opacity = '1';
          }
        }
      }
      const newBio = sanitizeText(bioInput?.value || '', 60);

      const updated = {
        ...userProfile,
        username: newName,
        bio: newBio,
        avatar: selectedAvatarEmoji,
        photoUrl: uploadedPhotoUrl
      };

      try {
        localStorage.setItem('gv_profile', JSON.stringify(updated));
        registerOrUpdateCurrentUser({
          username: newName,
          avatar: selectedAvatarEmoji,
          photoUrl: uploadedPhotoUrl,
          bio: newBio
        });
        window.dispatchEvent(new CustomEvent('gv-profile-updated', { detail: updated }));
      } catch (e) {
        console.warn('Could not save profile', e);
      }

      showAppToast(t('profileSaved'), { type: 'success' });
      render();
    });

    // 2. Theme Selection
    contentArea.querySelectorAll('.theme-card-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const prevVariant = resolveAppIconSpec(getTheme()).variant;
        const tid = btn.getAttribute('data-theme');
        setTheme(tid);
        const nextSpec = resolveAppIconSpec(getTheme());
        const previewImg = document.getElementById('settings-app-icon-preview');
        if (previewImg) {
          previewImg.src = nextSpec.web192;
          previewImg.classList.toggle('is-pixel', nextSpec.variant === 'pixel');
        }
        if (
          typeof window !== 'undefined' &&
          typeof window.NativeAuthBridge?.setAppIconVariant === 'function' &&
          isAppIconSyncEnabled() &&
          nextSpec.variant !== prevVariant
        ) {
          showAppToast(t('syncAppIconHomeNote'), { type: 'info' });
        }
        setAnalyticsUserProperties({ app_theme: tid });
        trackEvent('change_theme', { theme: tid });
        render();
      });
    });

    // 2B. App Icon Theme Sync Toggle
    const syncAppIconToggle = document.getElementById('toggle-sync-app-icon');
    syncAppIconToggle?.addEventListener('change', (e) => {
      const checked = Boolean(e.target?.checked);
      const nextSpec = setAppIconSyncEnabled(checked, getTheme());
      syncAppIconToggle.setAttribute('aria-checked', checked ? 'true' : 'false');
      const previewImg = document.getElementById('settings-app-icon-preview');
      if (previewImg) {
        previewImg.src = nextSpec.web192;
        previewImg.classList.toggle('is-pixel', nextSpec.variant === 'pixel');
      }
      if (typeof window !== 'undefined' && typeof window.NativeAuthBridge?.setAppIconVariant === 'function') {
        showAppToast(t('syncAppIconHomeNote'), { type: 'info' });
      }
    });

    // 3. UI Scale Selection
    contentArea.querySelectorAll('.scale-btn[data-size]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sizeKey = btn.getAttribute('data-size');
        if (sizeKey) {
          setUiSize(sizeKey);
          render();
        }
      });
    });

    // 3B. Display View Mode Selection
    contentArea.querySelector('#btn-set-mode-phone')?.addEventListener('click', () => {
      localStorage.setItem('gv_simulator_mode', 'phone');
      window.location.reload();
    });
    contentArea.querySelector('#btn-set-mode-fullscreen')?.addEventListener('click', () => {
      localStorage.setItem('gv_simulator_mode', 'fullscreen');
      window.location.reload();
    });

    // 4. Language Selection
    contentArea.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextLang = btn.getAttribute('data-lang');
        setLanguage(nextLang);
        applyDocumentLanguage(nextLang);
        setAnalyticsUserProperties({ app_language: nextLang });
        trackEvent('change_language', { language: nextLang });
        render();
      });
    });

    // 5. Custom Searchable Country Picker Selection
    const countryTrigger = contentArea.querySelector('#country-picker-trigger');
    const countryDropdown = contentArea.querySelector('#country-picker-dropdown');
    const countrySearchInput = contentArea.querySelector('#country-picker-search-input');
    const countryOptions = contentArea.querySelectorAll('.country-picker-option');

    if (countryTrigger && countryDropdown) {
      countryTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = countryDropdown.style.display !== 'none';
        if (isOpen) {
          countryDropdown.style.display = 'none';
          countryTrigger.setAttribute('aria-expanded', 'false');
        } else {
          countryDropdown.style.display = 'block';
          countryTrigger.setAttribute('aria-expanded', 'true');
          if (countrySearchInput) {
            countrySearchInput.value = '';
            countrySearchInput.focus();
            countryOptions.forEach(opt => { opt.style.display = 'flex'; });
          }
          const selectedOpt = countryDropdown.querySelector('.country-picker-option.selected');
          if (selectedOpt) {
            selectedOpt.scrollIntoView({ block: 'nearest' });
          }
        }
      });

      if (countrySearchInput) {
        countrySearchInput.addEventListener('input', (e) => {
          const q = e.target.value.trim().toLowerCase();
          countryOptions.forEach(opt => {
            const name = opt.getAttribute('data-name') || '';
            const code = (opt.getAttribute('data-code') || '').toLowerCase();
            const match = !q || name.includes(q) || code.includes(q);
            opt.style.display = match ? 'flex' : 'none';
          });
        });
        countrySearchInput.addEventListener('click', (e) => e.stopPropagation());
      }

      countryOptions.forEach(opt => {
        opt.addEventListener('click', (e) => {
          e.stopPropagation();
          const newCode = opt.getAttribute('data-code');
          if (newCode) {
            setHomeCountry(newCode);
            if (newCode !== 'TR') {
              ensureGlobalVisaMatrixLoaded().then(() => window.__refreshMapVisuals?.());
            }
            window.__refreshMapVisuals?.();
            if (window.__refreshMapStats) {
              window.__refreshMapStats();
            }
            render();
          }
        });
      });

      const handleOutsideCountryClick = (e) => {
        if (!contentArea.querySelector('#country-picker-container')?.contains(e.target)) {
          if (countryDropdown) countryDropdown.style.display = 'none';
          if (countryTrigger) countryTrigger.setAttribute('aria-expanded', 'false');
        }
      };
      activeOutsideCountryClickHandler = handleOutsideCountryClick;
      document.addEventListener('click', activeOutsideCountryClickHandler);
    }

    // 5B. Passport Type Selection
    contentArea.querySelectorAll('.passport-type-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const pType = e.currentTarget.getAttribute('data-passport');
        setPassportType(pType);
        trackEvent('change_passport', { passport_type: pType });
        render();
      });
    });

    // 6. Color Chips Selection
    contentArea.querySelectorAll('.settings-color-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const statusKey = btn.getAttribute('data-status');
        const color = btn.getAttribute('data-color');
        setStatusColor(statusKey, color);
        render();
      });
    });

    // Reset Colors to Default
    document.getElementById('settings-reset-colors-btn')?.addEventListener('click', () => {
      setStatusColor('visited', '#ff5722');
      setStatusColor('planned', '#f59e0b');
      setStatusColor('wishlist', '#8b5cf6');
      showAppToast(t('colorsReset'), { type: 'success' });
      render();
    });

    // 6A. Popups & Community Moderation Handlers
    const mutePopupsToggle = document.getElementById('settings-mute-popups-toggle');
    mutePopupsToggle?.addEventListener('change', (e) => {
      const checked = Boolean(e.target?.checked);
      setNotificationsMuted(checked);
      mutePopupsToggle.setAttribute('aria-checked', checked ? 'true' : 'false');
    });
    document.getElementById('settings-unblock-users-btn')?.addEventListener('click', () => {
      unblockAllCommunityUsers();
      showAppToast(t('unblockAllDone'), { type: 'success' });
      render();
    });

    // 6B. Backup & Restore Handlers
    document.getElementById('settings-export-backup-btn')?.addEventListener('click', () => {
      const onExported = (ev) => {
        window.removeEventListener('RoamoBackupExported', onExported);
        const res = ev?.detail || {};
        if (res.cancelled) return;
        if (!res.ok) {
          showExportToast(currentLang === 'tr' ? 'Yedek dosyası oluşturulamadı, tekrar dene.' : 'Could not export the backup file, please try again.');
        } else if (res.savedToDownloads) {
          showExportToast(currentLang === 'tr' ? '✓ Yedek İndirilenler/Roamo klasörüne kaydedildi!' : '✓ Backup saved to Downloads/Roamo!');
        } else {
          showExportToast(currentLang === 'tr' ? '✓ Yedek dosyası dışa aktarıldı!' : '✓ Backup file exported!');
        }
      };
      window.addEventListener('RoamoBackupExported', onExported);
      exportBackup();
    });
    const importBackupBtn = document.getElementById('settings-import-backup-btn');
    const importBackupInput = document.getElementById('settings-import-backup-input');
    importBackupBtn?.addEventListener('click', () => {
      importBackupInput?.click();
    });
    importBackupInput?.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const content = ev.target?.result;
        if (typeof content !== 'string') return;
        const confirmedImport = await showConfirmDialog({
          title: currentLang === 'tr' ? 'Yedeği Geri Yükle' : 'Restore Backup',
          message: t('importBackupConfirm'),
          confirmText: currentLang === 'tr' ? 'Geri Yükle' : 'Restore'
        });
        if (confirmedImport && importBackup(content)) {
          showAppToast(currentLang === 'tr' ? 'Yedek başarıyla geri yüklendi!' : 'Backup restored successfully!', { type: 'success' });
          render();
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // 7. Danger Zone - Reset Data
    document.getElementById('profile-reset-map-btn')?.addEventListener('click', async () => {
      const confirmedReset = await showConfirmDialog({
        title: currentLang === 'tr' ? 'Harita Verilerini Sıfırla' : 'Reset Map Data',
        message: t('resetConfirm'),
        confirmText: currentLang === 'tr' ? 'Sıfırla' : 'Reset',
        danger: true
      });
      if (confirmedReset) {
        await resetTravelData();
        showAppToast(currentLang === 'tr' ? 'Harita verileri başarıyla sıfırlandı.' : 'Map data reset successfully.', { type: 'success' });
        render();
      }
    });

    // 7B. Permanent Account Deletion Flow (Apple Guideline 5.1.1(v))
    const openDeleteAccountModal = () => {
      const existing = document.getElementById('delete-account-modal-backdrop');
      if (existing) existing.remove();

      const backdrop = document.createElement('div');
      backdrop.id = 'delete-account-modal-backdrop';
      backdrop.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.78);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;';

      const currentUsername = escapeHtml(userProfile?.username || 'Gezgin');
      const currentEmail = escapeHtml(userProfile?.email || auth?.currentUser?.email || '');

      backdrop.innerHTML = `
        <div style="width:100%;max-width:420px;background:var(--bg-card, #0f172a);color:var(--text-main, #f8fafc);border-radius:20px;border:1px solid var(--border-glass, rgba(239,68,68,0.4));box-shadow:0 24px 64px rgba(0,0,0,0.65);overflow:hidden;font-family:inherit;">
          <div style="padding:20px 22px;background:rgba(239,68,68,0.12);border-bottom:1px solid var(--border-glass, rgba(239,68,68,0.25));display:flex;align-items:center;gap:12px;">
            <span style="font-size:1.75rem;line-height:1;">⚠️</span>
            <div>
              <h3 style="margin:0;font-size:1.08rem;font-weight:800;color:#ef4444;">
                ${currentLang === 'tr' ? 'Hesabı Kalıcı Olarak Sil' : 'Delete Account Permanently'}
              </h3>
              <div style="font-size:0.78rem;color:var(--text-muted, #94a3b8);margin-top:2px;">
                ${currentUsername}${currentEmail ? ` (${currentEmail})` : ''}
              </div>
            </div>
          </div>

          <div id="delete-account-modal-body" style="padding:20px 22px;">
            <p style="margin:0 0 12px 0;font-size:0.88rem;line-height:1.5;color:var(--text-main, #f8fafc);">
              ${currentLang === 'tr'
                ? 'Hesabınızı silmek üzeresiniz. Bu işlem onaylandığında aşağıdaki verileriniz <strong>kalıcı olarak silinecek ve geri getirilemeyecektir</strong>:'
                : 'You are about to permanently delete your account. Once confirmed, the following data will be <strong>permanently deleted and cannot be recovered</strong>:'}
            </p>
            <ul style="margin:0 0 16px 0;padding-left:20px;font-size:0.83rem;line-height:1.6;color:var(--text-muted, #94a3b8);">
              <li>${currentLang === 'tr' ? 'Kullanıcı profiliniz, kullanıcı adınız ve giriş kimliğiniz' : 'Your user profile, username, and login credentials'}</li>
              <li>${currentLang === 'tr' ? 'Bulut veritabanındaki tüm seyahat haritası ve şehir kayıtlarınız' : 'All cloud travel map, country, and city records'}</li>
              <li>${currentLang === 'tr' ? 'Fotoğraf albümünüz, pasaport/vize kayıtlarınız ve değerlendirmeleriniz' : 'Your photo album, passport/visa logs, and ratings'}</li>
            </ul>

            <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.28);border-radius:12px;padding:12px;margin-bottom:18px;">
              <label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;font-size:0.83rem;color:var(--text-main, #f8fafc);line-height:1.4;">
                <input type="checkbox" id="delete-account-confirm-check" style="margin-top:2px;accent-color:#ef4444;width:16px;height:16px;flex-shrink:0;" />
                <span>${currentLang === 'tr'
                  ? 'Hesabımın ve tüm kişisel verilerimin kalıcı olarak silineceğini anlıyorum ve onaylıyorum.'
                  : 'I understand and confirm that my account and all personal data will be permanently deleted.'}</span>
              </label>
            </div>

            <div id="delete-account-error" style="display:none;margin-bottom:14px;padding:10px 12px;border-radius:10px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.4);color:#ef4444;font-size:0.82rem;line-height:1.45;"></div>

            <div style="display:flex;gap:10px;">
              <button type="button" id="delete-account-cancel-btn" style="flex:1;min-height:44px;padding:12px 14px;border-radius:12px;border:1px solid var(--border-glass, rgba(255,255,255,0.12));background:rgba(148,163,184,0.16);color:var(--text-main, #f8fafc);font-size:0.9rem;font-weight:600;cursor:pointer;">
                ${currentLang === 'tr' ? 'Vazgeç' : 'Cancel'}
              </button>
              <button type="button" id="delete-account-confirm-btn" disabled style="flex:1.3;min-height:44px;padding:12px 14px;border-radius:12px;border:none;background:linear-gradient(135deg,#dc2626,#991b1b);color:#ffffff;font-size:0.9rem;font-weight:700;cursor:not-allowed;opacity:0.45;transition:all 0.2s;">
                ${currentLang === 'tr' ? 'Hesabımı Kalıcı Sil' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);

      const checkEl = backdrop.querySelector('#delete-account-confirm-check');
      const confirmBtn = backdrop.querySelector('#delete-account-confirm-btn');
      const cancelBtn = backdrop.querySelector('#delete-account-cancel-btn');
      const bodyEl = backdrop.querySelector('#delete-account-modal-body');
      const initialErrEl = backdrop.querySelector('#delete-account-error');
      let isProcessingDelete = false;

      const closeModalSafe = () => {
        if (!isProcessingDelete) backdrop.remove();
      };

      const deletedAccountUid = auth?.currentUser?.uid || userProfile?.uid || null;
      const finalizeLocalAccountDeletion = async () => {
        try {
          await deleteStashedPhotos(deletedAccountUid);
          const ownerKey = localStorage.getItem('gv_data_owner_key');
          if (ownerKey && ownerKey !== deletedAccountUid) {
            await deleteStashedPhotos(ownerKey);
          }
          await resetTravelData({ skipCloudSync: true });
          localStorage.removeItem('gv_logged_in');
          localStorage.removeItem('gv_profile');
          localStorage.removeItem('gv_admin_active');
          localStorage.removeItem('gv_data_owner_key');
          localStorage.removeItem('gv_blocked_users_v1');
          localStorage.removeItem('gv_reported_items_v1');
          localStorage.removeItem('gv_mute_notifications');
          localStorage.setItem(LEGACY_EVAL_STORAGE_KEY, 'new_install');
          sessionStorage.removeItem('gv_logged_in');
          sessionStorage.removeItem('gv_profile');
          await resetAnalyticsSession();
        } catch (cleanupErr) {
          console.warn('Local storage cleanup warning:', cleanupErr);
        }

        if (bodyEl) {
          bodyEl.innerHTML = `
            <div style="text-align:center;padding:12px 4px;">
              <div style="font-size:2.4rem;margin-bottom:10px;">✅</div>
              <h4 style="margin:0 0 8px 0;font-size:1.05rem;color:#16a34a;">
                ${currentLang === 'tr' ? 'Hesabınız Kalıcı Olarak Silindi' : 'Your Account Has Been Permanently Deleted'}
              </h4>
              <p style="margin:0 0 18px 0;font-size:0.85rem;color:var(--text-main, #f8fafc);line-height:1.5;">
                ${currentLang === 'tr'
                  ? 'Hesabınız ve tüm kişisel verileriniz sunucularımızdan ve bu cihazdan başarıyla kaldırıldı.'
                  : 'Your account and all personal data have been permanently removed from our servers and this device.'}
              </p>
              <button type="button" id="delete-account-done-btn" style="width:100%;min-height:44px;padding:12px 16px;border-radius:12px;border:none;background:#22c55e;color:#052e16;font-size:0.92rem;font-weight:800;cursor:pointer;">
                ${currentLang === 'tr' ? 'Tamam (Giriş Ekranına Dön)' : 'Done (Return to Sign In)'}
              </button>
            </div>
          `;
          bodyEl.querySelector('#delete-account-done-btn')?.addEventListener('click', () => {
            window.location.reload();
          });
        } else {
          window.location.reload();
        }
      };

      const getReauthProviderId = () => {
        const providerIds = (auth?.currentUser?.providerData || []).map(p => p?.providerId).filter(Boolean);
        if (providerIds.includes('apple.com')) return 'apple.com';
        if (providerIds.includes('google.com')) return 'google.com';
        if (providerIds.includes('password')) return 'password';
        const rawProvider = String(userProfile?.authProvider || '').toLowerCase();
        if (rawProvider.includes('apple')) return 'apple.com';
        if (rawProvider.includes('google')) return 'google.com';
        return 'password';
      };

      const getReauthErrorMessage = (err) => {
        const code = String(err?.code || '').toLowerCase();
        const msg = String(err?.message || '').toLowerCase();
        if (err?.message === 'OFFLINE_REQUIRED') {
          return currentLang === 'tr'
            ? 'Bulut hesabınızı kalıcı olarak silmek için internet bağlantısı gereklidir.'
            : 'An internet connection is required to permanently delete your cloud account.';
        }
        if (err?.message === 'AUTH_SESSION_EXPIRED' || code === 'auth/no-current-user' || err?.message === 'NO_CURRENT_USER') {
          return currentLang === 'tr'
            ? 'Oturum süreniz doldu. Bulut hesabınızı kalıcı olarak silmek için lütfen çıkış yapıp tekrar giriş yapın.'
            : 'Your sign-in session has expired. Please sign out and sign in again to permanently delete your cloud account.';
        }
        if (
          code.includes('cancelled') ||
          code.includes('popup-closed-by-user') ||
          code.includes('cancelled-popup-request') ||
          msg.includes('cancelled')
        ) {
          return currentLang === 'tr'
            ? 'Kimlik doğrulama iptal edildi. Hesabınız silinmedi ve verileriniz güvende.'
            : 'Verification was cancelled. Your account was not deleted and your data remains safe.';
        }
        if (
          code.includes('wrong-password') ||
          code.includes('invalid-credential') ||
          code.includes('invalid-login-credentials') ||
          code === 'auth/password-required' ||
          msg === 'password_required'
        ) {
          return currentLang === 'tr'
            ? 'Girilen şifre hatalı. Lütfen şifrenizi kontrol edip tekrar deneyin.'
            : 'Incorrect password. Please check your password and try again.';
        }
        if (code.includes('too-many-requests')) {
          return currentLang === 'tr'
            ? 'Çok fazla başarısız deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.'
            : 'Too many failed attempts. Please wait a moment and try again.';
        }
        if (code.includes('network-request-failed')) {
          return currentLang === 'tr'
            ? 'İnternet bağlantısı hatası. Bağlantınızı kontrol edip tekrar deneyin.'
            : 'Network error. Please check your internet connection and try again.';
        }
        return currentLang === 'tr'
          ? 'Kimlik doğrulama tamamlanamadı. Hesabınız korunuyor; lütfen tekrar deneyin.'
          : 'Identity verification could not be completed. Your account remains safe; please try again.';
      };

      const renderReauthStep = () => {
        if (!bodyEl) return;
        const providerId = getReauthProviderId();
        const isApple = providerId === 'apple.com';
        const isGoogle = providerId === 'google.com';
        const isPassword = !isApple && !isGoogle;

        const titleText = isApple
          ? (currentLang === 'tr' ? 'Güvenlik için Apple ile kimliğinizi doğrulayın' : 'Verify your identity with Apple to complete deletion')
          : isGoogle
            ? (currentLang === 'tr' ? 'Güvenlik için Google ile kimliğinizi doğrulayın' : 'Verify your identity with Google to complete deletion')
            : (currentLang === 'tr' ? 'Güvenlik için mevcut şifrenizi girin' : 'Enter your current password to verify');

        const descText = currentLang === 'tr'
          ? 'Hesabınızı kalıcı olarak silmeden önce güvenliğiniz için yakın zamanda giriş yaptığınızı doğrulamamız gerekiyor.'
          : 'For your security, please verify your recent sign-in before permanently deleting your account.';

        const actionBtnLabel = isApple
          ? (currentLang === 'tr' ? '🍎 Apple ile Doğrula & Sil' : '🍎 Verify with Apple & Delete')
          : isGoogle
            ? (currentLang === 'tr' ? '🔐 Google ile Doğrula & Sil' : '🔐 Verify with Google & Delete')
            : (currentLang === 'tr' ? 'Doğrula ve Hesabı Sil' : 'Verify & Delete Account');

        bodyEl.innerHTML = `
          <div>
            <div style="display:flex;align-items:flex-start;gap:10px;padding:12px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.34);margin-bottom:14px;">
              <span style="font-size:1.25rem;line-height:1.2;">🔐</span>
              <div>
                <div style="font-size:0.9rem;font-weight:700;color:#d97706;margin-bottom:4px;">${escapeHtml(titleText)}</div>
                <div style="font-size:0.8rem;color:var(--text-main, #f8fafc);line-height:1.45;">${escapeHtml(descText)}</div>
              </div>
            </div>

            ${isPassword ? `
              <div style="margin-bottom:14px;">
                <label for="delete-reauth-password" style="display:block;font-size:0.8rem;font-weight:600;color:var(--text-main, #f8fafc);margin-bottom:6px;">
                  ${currentLang === 'tr' ? 'Mevcut Şifreniz' : 'Current Password'}
                </label>
                <input type="password" id="delete-reauth-password" autocomplete="current-password" placeholder="${currentLang === 'tr' ? 'Şifrenizi girin...' : 'Enter your password...'}" style="width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px;border-radius:10px;border:1px solid var(--border-glass, rgba(255,255,255,0.12));background:var(--bg-dark, #0f172a);color:var(--text-main, #f8fafc);font-size:0.92rem;outline:none;" />
              </div>
            ` : ''}

            <div id="delete-reauth-error" style="display:none;margin-bottom:14px;padding:10px 12px;border-radius:10px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.4);color:#ef4444;font-size:0.82rem;line-height:1.45;"></div>

            <div style="display:flex;gap:10px;">
              <button type="button" id="delete-reauth-cancel-btn" style="flex:1;min-height:44px;padding:12px 14px;border-radius:12px;border:1px solid var(--border-glass, rgba(255,255,255,0.12));background:rgba(148,163,184,0.16);color:var(--text-main, #f8fafc);font-size:0.88rem;font-weight:600;cursor:pointer;">
                ${currentLang === 'tr' ? 'Vazgeç' : 'Cancel'}
              </button>
              <button type="button" id="delete-reauth-submit-btn" style="flex:1.4;min-height:44px;padding:12px 14px;border-radius:12px;border:none;background:linear-gradient(135deg,#dc2626,#991b1b);color:#ffffff;font-size:0.88rem;font-weight:700;cursor:pointer;">
                ${actionBtnLabel}
              </button>
            </div>
          </div>
        `;

        const pwdInput = bodyEl.querySelector('#delete-reauth-password');
        const reauthErrEl = bodyEl.querySelector('#delete-reauth-error');
        const reauthCancelBtn = bodyEl.querySelector('#delete-reauth-cancel-btn');
        const reauthSubmitBtn = bodyEl.querySelector('#delete-reauth-submit-btn');

        if (pwdInput) setTimeout(() => pwdInput.focus(), 50);

        reauthCancelBtn?.addEventListener('click', closeModalSafe);

        const handleReauthSubmit = async () => {
          if (isProcessingDelete) return;
          if (reauthErrEl) {
            reauthErrEl.style.display = 'none';
            reauthErrEl.textContent = '';
          }

          let passwordVal = '';
          if (isPassword) {
            passwordVal = pwdInput?.value || '';
            if (!passwordVal) {
              if (reauthErrEl) {
                reauthErrEl.textContent = currentLang === 'tr' ? 'Lütfen mevcut şifrenizi girin.' : 'Please enter your current password.';
                reauthErrEl.style.display = 'block';
              }
              pwdInput?.focus();
              return;
            }
          }

          isProcessingDelete = true;
          if (reauthSubmitBtn) {
            reauthSubmitBtn.disabled = true;
            reauthSubmitBtn.style.opacity = '0.7';
            reauthSubmitBtn.textContent = currentLang === 'tr' ? 'Doğrulanıyor...' : 'Verifying...';
          }
          if (reauthCancelBtn) reauthCancelBtn.disabled = true;
          if (pwdInput) pwdInput.disabled = true;

          try {
            await reauthenticateCurrentUser(isPassword ? { password: passwordVal } : {});
            if (reauthSubmitBtn) {
              reauthSubmitBtn.textContent = currentLang === 'tr' ? 'Hesap Siliniyor...' : 'Deleting Account...';
            }
            await deleteUserCloudAccountData({ skipFreshnessCheck: true });
            isProcessingDelete = false;
            await finalizeLocalAccountDeletion();
          } catch (reauthErr) {
            isProcessingDelete = false;
            if (reauthSubmitBtn) {
              reauthSubmitBtn.disabled = false;
              reauthSubmitBtn.style.opacity = '1';
              reauthSubmitBtn.textContent = actionBtnLabel;
            }
            if (reauthCancelBtn) reauthCancelBtn.disabled = false;
            if (pwdInput) {
              pwdInput.disabled = false;
              pwdInput.focus();
            }
            if (reauthErrEl) {
              reauthErrEl.textContent = getReauthErrorMessage(reauthErr);
              reauthErrEl.style.display = 'block';
            }
          }
        };

        reauthSubmitBtn?.addEventListener('click', handleReauthSubmit);
        pwdInput?.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleReauthSubmit();
          }
        });
      };

      checkEl?.addEventListener('change', () => {
        if (checkEl.checked) {
          confirmBtn.disabled = false;
          confirmBtn.style.opacity = '1';
          confirmBtn.style.cursor = 'pointer';
        } else {
          confirmBtn.disabled = true;
          confirmBtn.style.opacity = '0.45';
          confirmBtn.style.cursor = 'not-allowed';
        }
      });

      cancelBtn?.addEventListener('click', closeModalSafe);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModalSafe();
      });

      confirmBtn?.addEventListener('click', async () => {
        if (!checkEl?.checked || isProcessingDelete) return;
        isProcessingDelete = true;
        confirmBtn.disabled = true;
        cancelBtn.disabled = true;
        confirmBtn.textContent = currentLang === 'tr' ? 'Siliniyor...' : 'Deleting...';
        if (initialErrEl) {
          initialErrEl.style.display = 'none';
          initialErrEl.textContent = '';
        }

        try {
          await deleteUserCloudAccountData();
          isProcessingDelete = false;
          await finalizeLocalAccountDeletion();
        } catch (err) {
          isProcessingDelete = false;
          if (err?.message === 'RECENT_LOGIN_REQUIRED' || err?.code === 'auth/requires-recent-login') {
            renderReauthStep();
            return;
          }
          console.warn('Account deletion failed; local session preserved:', err);
          confirmBtn.disabled = false;
          cancelBtn.disabled = false;
          confirmBtn.style.opacity = '1';
          confirmBtn.textContent = currentLang === 'tr' ? 'Hesabımı Kalıcı Sil' : 'Permanently Delete';
          if (initialErrEl) {
            if (err?.message === 'OFFLINE_REQUIRED') {
              initialErrEl.textContent = currentLang === 'tr'
                ? 'Bulut hesabınızı kalıcı olarak silmek için internet bağlantısı gereklidir.'
                : 'An internet connection is required to permanently delete your cloud account.';
            } else if (err?.message === 'AUTH_SESSION_EXPIRED') {
              initialErrEl.textContent = currentLang === 'tr'
                ? 'Oturum süreniz doldu. Bulut hesabınızı kalıcı olarak silmek için lütfen çıkış yapıp tekrar giriş yapın.'
                : 'Your sign-in session has expired. Please sign out and sign in again to permanently delete your cloud account.';
            } else {
              initialErrEl.textContent = currentLang === 'tr'
                ? 'Hesap silme işlemi tamamlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin; verileriniz korundu.'
                : 'Account deletion could not be completed. Please check your connection and try again; your data remains safe.';
            }
            initialErrEl.style.display = 'block';
          }
        }
      });
    };

    document.getElementById('profile-delete-account-btn')?.addEventListener('click', openDeleteAccountModal);
    document.getElementById('profile-top-delete-account-btn')?.addEventListener('click', openDeleteAccountModal);

    // 8. PWA / Mobile App Installation Trigger
    document.getElementById('btn-install-pwa')?.addEventListener('click', () => {
      triggerAppInstallation(currentLang);
    });
  }

  function renderMedalsTab(contentArea) {
    const currentLang = getLanguage();
    const currentHomeCountry = getHomeCountry();
    let earnedIds = [];
    let achievements = getVisibleAchievements([], currentHomeCountry);
    const categoriesMap = getAchievementCategories(currentHomeCountry);
    const catEntries = categoriesMap ? Object.entries(categoriesMap) : [];
    let challengesList = [];

    try {
      const _sd = getStorageData();
      const _bs = calculateStats();
      const earned = getEarnedAchievements(_sd, _bs, currentHomeCountry);
      earnedIds = earned.map(e => e.id);
      achievements = getVisibleAchievements(earnedIds, currentHomeCountry);

      const visitedCodes = Object.keys(_sd.worldVisits || {}).filter(k => !k.includes('::') && _sd.worldVisits[k]?.status === 'visited');
      if ((_bs.turkeyCount || 0) > 0 && !visitedCodes.includes('TR')) visitedCodes.push('TR');
      challengesList = calculateChallengesProgress(visitedCodes);
    } catch(e) { console.error(e); }

    const total = achievements.length;
    const earnedCount = achievements.filter(a => earnedIds.includes(a.id)).length;
    const percent = total > 0 ? Math.round((earnedCount / total) * 100) : 0;
    const completedChallengesCount = challengesList.filter(c => c.isCompleted).length;

    let html = `
      <div class="achievements-view">
        <div class="ach-header">
          <div class="ach-progress-text">${t('medalsEarned', { count: earnedCount, total, percent })}</div>
          <div class="ach-progress-bar-wrap">
            <div class="ach-progress-bar" style="width: ${percent}%"></div>
          </div>
        </div>

        <!-- 🗺️ Rota Koleksiyonları & Seyahat Challenge'ları -->
        <div class="challenges-section">
          <div class="challenges-header">
            <div class="challenges-title-row">
              <span class="challenges-main-title">🗺️ ${currentLang === 'tr' ? "Roamo Challenge'ları & Rota Koleksiyonları" : 'Route Collections & Challenges'}</span>
              <span class="challenges-badge-count">${completedChallengesCount} / ${challengesList.length} ${currentLang === 'tr' ? 'Tamamlandı' : 'Completed'}</span>
            </div>
            <p class="challenges-desc">${currentLang === 'tr' ? 'Dünyanın en ikonik rotalarını tamamla, özel unvan ve koleksiyon rozetlerini kazan!' : 'Complete the world\'s most iconic routes and unlock exclusive title badges!'}</p>
          </div>

          <div class="challenges-scroll-track">
            ${challengesList.map(ch => {
              const title = currentLang === 'en' ? (ch.titleEn || ch.title) : ch.title;
              const desc = currentLang === 'en' ? (ch.descEn || ch.desc) : ch.desc;
              const badge = currentLang === 'en' ? (ch.badgeEn || ch.badge) : ch.badge;
              return `
                <div class="challenge-card ${ch.isCompleted ? 'completed' : ''}">
                  <div class="challenge-card-top">
                    <div class="challenge-icon-wrap">${ch.icon}</div>
                    <div class="challenge-title-info">
                      <div class="challenge-card-title">${escapeHtml(title)}</div>
                      <div class="challenge-badge-tag ${ch.isCompleted ? 'earned' : 'locked'}">
                        ${ch.isCompleted ? `<span>🎉 ${escapeHtml(badge)}</span>` : `<span>🔒 ${escapeHtml(badge)}</span>`}
                      </div>
                    </div>
                  </div>
                  <div class="challenge-card-desc">${escapeHtml(desc)}</div>
                  
                  <div class="challenge-progress-box">
                    <div class="challenge-progress-bar-bg">
                      <div class="challenge-progress-bar-fill" style="width: ${ch.percentage}%"></div>
                    </div>
                    <div class="challenge-progress-labels">
                      <span class="ch-count">${ch.count} / ${ch.total} ${currentLang === 'tr' ? 'Ülke' : 'Countries'}</span>
                      <span class="ch-percent">${currentLang === 'tr' ? `%${ch.percentage}` : `${ch.percentage}%`}</span>
                    </div>
                  </div>

                  <div class="challenge-flags-row">
                    ${ch.countries.map(code => {
                      const isVis = ch.visitedCodes.includes(code);
                      const cObj = WORLD_COUNTRIES.find(x => x.code === code);
                      const cName = cObj ? getCountryDisplayName(cObj) : code;
                      const flag = cObj?.flag || '🌍';
                      return `
                        <span class="challenge-flag-chip ${isVis ? 'visited' : 'missing'}" title="${escapeHtml(cName)}: ${isVis ? (currentLang === 'tr' ? 'Ziyaret Edildi ✓' : 'Visited ✓') : (currentLang === 'tr' ? 'Henüz Gidilmedi' : 'Not Visited')}">
                          <span class="flag-icon">${flag}</span>
                          ${isVis ? '<span class="flag-check-dot">✓</span>' : ''}
                        </span>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
    `;

    catEntries.forEach(([catId, cat]) => {
      const catAchs = achievements.filter(a => a.category === catId);
      if (catAchs.length === 0) return;

      const catEarned = catAchs.filter(a => earnedIds.includes(a.id)).length;
      const catTitle = currentLang === 'en' ? (cat.labelEn || cat.label) : cat.label;

      html += `
        <div class="ach-category">
          <div class="ach-cat-title" style="color:${cat.color}">
            ${escapeHtml(catTitle)} <span style="font-size:0.8rem;color:#64748b;font-weight:500;">(${catEarned}/${catAchs.length})</span>
          </div>
          <div class="ach-grid">
            ${catAchs.map(ach => {
              const isEarned = earnedIds.includes(ach.id);
              const title = currentLang === 'en' ? (ach.titleEn || ach.title) : ach.title;
              const desc = currentLang === 'en' ? (ach.descEn || ach.desc) : ach.desc;
              return `
                <div class="ach-card ${isEarned ? 'earned' : 'locked'}${ach.legacy ? ' legacy' : ''}" data-medal-id="${escapeHtml(ach.id)}" data-medal-locked="${isEarned ? '0' : '1'}" tabindex="0" role="button" aria-label="${escapeHtml(title)}">
                  ${isEarned ? '<div class="ach-check">✓</div>' : '<div class="ach-lock">🔒</div>'}
                  ${ach.legacy && isEarned ? `<span class="legacy-badge-pill">${escapeHtml(t('legacyBadge'))}</span>` : ''}
                  <div class="ach-icon">${renderMedalTokenHtml(ach, { size: 'lg', isLocked: !isEarned })}</div>
                  <div class="ach-name">${escapeHtml(title)}</div>
                  <div class="ach-desc">${escapeHtml(desc)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    });

    html += `</div>`;
    contentArea.innerHTML = html;

    // 🎖️ 3D Hatıra Madalyaları Spotlight Modalı
    attachMedalSpotlightListeners(contentArea, achievements, currentLang);
  }


  // ─── 🎯 Bucket List Priority Ranking Tab ──────────────────────────────────────
  function renderBucketTab(contentArea) {
    const currentLang = getLanguage();
    const storageData = getStorageData();
    let savedRanks = getBucketRanks();

    // Collect all planned and wishlist places
    const bucketItems = [];

    // Turkey provinces
    Object.entries(storageData.turkeyVisits || {}).forEach(([pid, data]) => {
      if (data.status === 'planned' || data.status === 'wishlist' || data.status === 'target') {
        const prov = TURKEY_PROVINCES.find(p => String(p.id) === String(pid) || String(p.id).padStart(2, '0') === String(pid).padStart(2, '0'))
          || { id: pid, name: currentLang === 'tr' ? `İl ${pid}` : `Province ${pid}` };
        bucketItems.push({
          id: `TR::${pid}`,
          name: prov.name,
          sub: currentLang === 'tr' ? 'Türkiye' : 'Turkey',
          flag: '🇹🇷',
          status: data.status === 'target' ? 'planned' : data.status,
          type: 'province'
        });
      }
    });

    // World countries
    Object.entries(storageData.worldVisits || {}).forEach(([code, data]) => {
      if (!code.includes('::') && (data.status === 'planned' || data.status === 'wishlist' || data.status === 'target')) {
        const c = WORLD_COUNTRIES.find(x => x.code === code) || { code, name: code };
        bucketItems.push({
          id: code,
          name: getCountryDisplayName(c),
          sub: getContinentName(c.continent, currentLang) || (currentLang === 'tr' ? 'Dünya' : 'World'),
          flag: code.toUpperCase() === 'IL' ? '' : `https://flagcdn.com/w40/${code.toLowerCase()}.png`,
          status: data.status === 'target' ? 'planned' : data.status,
          type: 'country'
        });
      }
    });

    // Sort according to savedRanks order if present
    if (savedRanks && savedRanks.length > 0) {
      bucketItems.sort((a, b) => {
        const idxA = savedRanks.indexOf(a.id);
        const idxB = savedRanks.indexOf(b.id);
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      });
    }

    contentArea.innerHTML = `
      <div class="profile-main">
        <div class="share-section" style="margin-top:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
            <div style="flex:1;min-width:0;">
              <h3 style="margin-bottom:4px;">🎯 ${t('tabBucket')}</h3>
              <p style="color:var(--theme-text-muted, #94a3b8);font-size:0.85rem;">${currentLang === 'tr' ? 'Planladığın ve gitmek istediğin yerlerin öncelik sırasını belirle.' : 'Prioritize your planned and dream destinations.'}</p>
            </div>
            <span class="bucket-count-badge" style="white-space:nowrap;flex-shrink:0;">${bucketItems.length} ${currentLang === 'tr' ? 'Hedef' : 'Places'}</span>
          </div>

          ${bucketItems.length === 0 ? `
            <div style="text-align:center;padding:40px 20px;color:var(--theme-text-muted, #64748b);">
              <div style="font-size:3rem;margin-bottom:12px;">🗺️</div>
              <p>${currentLang === 'tr' ? 'Henüz planlanan veya istenen bir yer işaretlemediniz. Haritada ülkelere tıklayarak "Planlanıyor" veya "İsteniyor" yapın!' : 'No planned or wishlist destinations yet. Click places on the map to add them!'}</p>
            </div>
          ` : `
            <div class="bucket-list-grid" id="bucket-list-container">
              ${bucketItems.map((item, index) => {
                const isPlanned = item.status === 'planned';
                const statusBadge = isPlanned ? `<span class="bucket-status-tag planned">🟡 ${t('planned')}</span>` : `<span class="bucket-status-tag wishlist">🟣 ${t('wishlist')}</span>`;
                const safeFlagUrl = item.flag.startsWith('http') ? sanitizePhotoUrl(item.flag) : null;
                const flagHtml = safeFlagUrl ? `<img src="${safeFlagUrl}" class="bucket-item-flag" alt="" />` : `<span style="font-size:1.4rem;">${escapeHtml(item.flag)}</span>`;
                return `
                  <div class="bucket-item-card" data-id="${escapeHtml(item.id)}" data-idx="${index}">
                    <div class="bucket-rank-num">#${index + 1}</div>
                    <div class="bucket-flag-wrap">${flagHtml}</div>
                    <div class="bucket-info-wrap">
                      <div class="bucket-item-title">${escapeHtml(item.name)}</div>
                      <div class="bucket-item-sub">${escapeHtml(item.sub)}</div>
                    </div>
                    ${statusBadge}
                    <div class="bucket-order-btns">
                      <button type="button" class="bucket-move-btn btn-up" data-idx="${index}" ${index === 0 ? 'disabled' : ''} title="${currentLang === 'tr' ? 'Yukarı' : 'Move Up'}">▲</button>
                      <button type="button" class="bucket-move-btn btn-down" data-idx="${index}" ${index === bucketItems.length - 1 ? 'disabled' : ''} title="${currentLang === 'tr' ? 'Aşağı' : 'Move Down'}">▼</button>
                      <button type="button" class="bucket-delete-btn" data-id="${escapeHtml(item.id)}" title="${currentLang === 'tr' ? 'Listeden Çıkar' : 'Remove from List'}" style="background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.3);border-radius:6px;color:#ef4444;padding:4px 8px;cursor:pointer;font-size:0.9rem;">🗑</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    `;

    // Order change handlers
    const orderBtns = contentArea.querySelectorAll('.bucket-move-btn');
    orderBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        const isUp = btn.classList.contains('btn-up');
        const targetIdx = isUp ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= bucketItems.length) return;

        // Swap
        const temp = bucketItems[idx];
        bucketItems[idx] = bucketItems[targetIdx];
        bucketItems[targetIdx] = temp;

        // Save ranks
        const newRanks = bucketItems.map(b => b.id);
        saveBucketRanks(newRanks);

        renderBucketTab(contentArea);
      });
    });
    const deleteBtns = contentArea.querySelectorAll('.bucket-delete-btn');
    deleteBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        const itemId = btn.dataset.id;
        const confirmedRemove = await showConfirmDialog({
          title: currentLang === 'tr' ? 'Listeden Çıkar' : 'Remove Place',
          message: currentLang === 'tr' ? 'Bu yeri listeden çıkarmak istediğinizden emin misiniz?' : 'Remove this place from your bucket list?',
          confirmText: currentLang === 'tr' ? 'Çıkar' : 'Remove',
          danger: true
        });
        if (!confirmedRemove) return;
        
        // Only drop the plan status; notes, expenses and photos are kept
        clearPlanStatus(itemId);

        // Remove from bucketItems array and saved ranks
        const removeIdx = bucketItems.findIndex(b => b.id === itemId);
        if (removeIdx !== -1) {
          bucketItems.splice(removeIdx, 1);
          const newRanks = bucketItems.map(b => b.id);
          saveBucketRanks(newRanks);
        }
        renderBucketTab(contentArea);
      });
    });
  }

  // ─── ✈️ Airlines & Aircraft Fleet Collection Tab ───────────────────────────
  let flightSubTab = 'alliances'; // 'alliances' | 'aircraft'

  function renderFlightsTab(contentArea) {
    const currentLang = getLanguage();
    const userAirlines = getUserAirlines();
    const userAircraft = getUserAircraft();
    
    // Calculate flown airline and aircraft counts
    let flownAirlinesCount = 0;
    Object.values(userAirlines).forEach(a => {
      if (a && a.flown) {
        flownAirlinesCount++;
      }
    });

    const flownAircraftCount = Object.values(userAircraft).filter(a => a && a.flown).length;
    const completedAlliancesCount = AIRLINE_ALLIANCES.filter(al => {
      return al.airlines.length > 0 && al.airlines.every(line => userAirlines[line.id]?.flown);
    }).length;

    contentArea.innerHTML = `
      <div class="profile-main">
        <div class="share-section" style="margin-top:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">
            <div>
              <h3 style="margin-bottom:4px;">✈️ ${t('tabFlights')} & ${currentLang === 'tr' ? 'Koleksiyon' : 'Collection'}</h3>
              <p style="color:var(--theme-text-muted, #94a3b8);font-size:0.85rem;">${currentLang === 'tr' ? 'Bindiğin havayolu birliklerini tamamla ve uçak modelleri filonu oluştur.' : 'Collect airline alliances and track your aircraft fleet.'}</p>
            </div>
          </div>

          <!-- Top Aviation Stats Grid (Single Row - 3 Columns) -->
          <div class="aviation-stats-grid">
            <div class="pstat">
              <span class="pstat-num" style="color:#10b981;">${flownAirlinesCount} / ${ALL_AIRLINES.length}</span>
              <span class="pstat-lbl">${currentLang === 'tr' ? 'Uçulan Havayolu' : 'Flown Airlines'}</span>
            </div>
            <div class="pstat">
              <span class="pstat-num" style="color:#8b5cf6;">${flownAircraftCount} / ${AIRCRAFT_MODELS.length}</span>
              <span class="pstat-lbl">${currentLang === 'tr' ? 'Uçak Modeli' : 'Aircraft'}</span>
            </div>
            <div class="pstat">
              <span class="pstat-num" style="color:#f59e0b;">${completedAlliancesCount} / ${AIRLINE_ALLIANCES.length}</span>
              <span class="pstat-lbl">${currentLang === 'tr' ? 'Kazanılan Birlik' : 'Completed Alliances'}</span>
            </div>
          </div>

          <!-- Aviation Subtabs Switcher -->
          <div class="aviation-subtabs-row" style="margin-bottom:20px;">
            <button type="button" class="aviation-subtab-btn ${flightSubTab === 'alliances' ? 'active' : ''}" id="tab-btn-alliances">
              🏢 ${currentLang === 'tr' ? 'Havayolu Birlikleri' : 'Airline Alliances'}
            </button>
            <button type="button" class="aviation-subtab-btn ${flightSubTab === 'aircraft' ? 'active' : ''}" id="tab-btn-aircraft">
              🛩️ ${currentLang === 'tr' ? 'Uçak Filosu' : 'Aircraft Fleet'}
            </button>
          </div>

          <!-- PANE 1: ALLIANCES & AIRLINES COLLECTION -->
          <div id="flight-pane-alliances" style="display:${flightSubTab === 'alliances' ? 'block' : 'none'};">
            ${AIRLINE_ALLIANCES.map(alliance => {
              const allianceAirlines = alliance.airlines;
              const completedCount = allianceAirlines.filter(al => userAirlines[al.id]?.flown).length;
              const totalCount = allianceAirlines.length;
              const percent = Math.round((completedCount / totalCount) * 100);
              const isFull = completedCount === totalCount;
              const isExpanded = expandedAlliances.has(alliance.id);

              return `
                <div class="alliance-set-card" style="border-left: 4px solid ${alliance.color}; margin-bottom: 16px;">
                  <div class="alliance-set-header alliance-toggle-trigger" data-alliance="${alliance.id}" style="cursor:pointer;user-select:none;">
                    <div class="alliance-title-wrap">
                      <span class="alliance-icon">${alliance.icon}</span>
                      <div>
                        <div class="alliance-name">${escapeHtml(currentLang === 'en' ? (alliance.nameEn || alliance.name) : alliance.name)}</div>
                        <div class="alliance-sub">${escapeHtml(currentLang === 'en' ? (alliance.descEn || alliance.desc) : alliance.desc)}</div>
                      </div>
                    </div>
                  </div>

                  <!-- Alliance Meta Row: Percentage Badge on Left, "Havayollarını Göster" on Right (above gray bar, at percentage level) -->
                  <div class="alliance-meta-row">
                    <div class="alliance-count-badge" style="color:${alliance.color};background:${alliance.color}18;border-color:${alliance.color}44;">
                      ${isFull ? '🏆 ' : ''}${completedCount} / ${totalCount} (${percent}%)
                    </div>
                    <div class="alliance-expand-pill alliance-toggle-trigger" data-alliance="${alliance.id}" role="button" style="cursor:pointer;user-select:none;">
                      <span class="alliance-expand-text">${isExpanded ? (currentLang === 'tr' ? 'Havayollarını Gizle' : 'Hide Airlines') : (currentLang === 'tr' ? 'Havayollarını Göster' : 'Show Airlines')}</span>
                      <span class="alliance-chevron-bottom" style="color:${alliance.color};">${isExpanded ? '▲' : '▼'}</span>
                    </div>
                  </div>

                  <!-- Hot Wheels Style Progress Bar -->
                  <div class="alliance-progress-bar-bg">
                    <div class="alliance-progress-bar-fill" style="width:${percent}%;background:${alliance.color};"></div>
                  </div>

                  <!-- Grid of Airlines in this Alliance (Collapsible) -->
                  <div class="airlines-grid" style="margin-top:14px; display:${isExpanded ? 'grid' : 'none'};">
                    ${allianceAirlines.map(airline => {
                      const uData = userAirlines[airline.id] || {};
                      const isFlown = !!uData.flown;
                      const airlineDisplayName = currentLang === 'en'
                        ? ({ 'Türk Hava Yolları': 'Turkish Airlines', 'Pegasus Hava Yolları': 'Pegasus Airlines' }[airline.name] || airline.nameEn || airline.name)
                        : airline.name;
                      return `
                        <div class="airline-card ${isFlown ? 'active' : ''}" data-id="${airline.id}" style="cursor:pointer;">
                          <div class="airline-top">
                            <div class="airline-logo-badge">
                              <img src="https://images.kiwi.com/airlines/64/${airline.code}.png"
                                   alt="${escapeHtml(airlineDisplayName)}"
                                   class="airline-logo-img"
                                   loading="lazy"
                                   onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline';" />
                              <span class="airline-flag-fallback" style="display:none;">${airline.flag}</span>
                            </div>
                            <span class="airline-code">${airline.code}</span>
                            <button type="button" class="airline-check-btn ${isFlown ? 'checked' : ''}" aria-label="${currentLang === 'tr' ? 'Seç' : 'Select'}">${isFlown ? '✓' : ''}</button>
                          </div>
                          <div class="airline-name">${escapeHtml(airlineDisplayName)}</div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- PANE 2: AIRCRAFT FLEET MODELS TRACKER (Collapsible Families & Single-line Rows) -->
          <div id="flight-pane-aircraft" style="display:${flightSubTab === 'aircraft' ? 'block' : 'none'};">
            ${AIRCRAFT_FAMILIES.map(family => {
              const familyModels = AIRCRAFT_MODELS.filter(m => m.familyId === family.id);
              const completedCount = familyModels.filter(m => userAircraft[m.id]?.flown).length;
              const totalCount = familyModels.length;
              const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
              const isFull = completedCount === totalCount && totalCount > 0;
              const isFamilyExpanded = expandedAircraftFamilies.has(family.id);

              return `
                <div class="alliance-set-card" style="border-left: 4px solid ${family.color}; margin-bottom: 20px;">
                  <div class="alliance-set-header family-toggle-trigger" data-family="${family.id}" style="cursor:pointer;user-select:none;">
                    <div class="alliance-title-wrap">
                      <span class="alliance-icon">${family.icon}</span>
                      <div>
                        <div class="alliance-name">${escapeHtml(currentLang === 'en' ? (family.nameEn || family.name) : family.name)}</div>
                        <div class="alliance-sub">${escapeHtml(currentLang === 'en' ? (family.descEn || family.desc) : family.desc)}</div>
                      </div>
                    </div>
                  </div>

                  <!-- Family Meta Row: Percentage Badge on Left, "Uçak Modellerini Göster" on Right (above gray bar, at percentage level) -->
                  <div class="alliance-meta-row">
                    <div class="alliance-count-badge" style="color:${family.color};background:${family.color}18;border-color:${family.color}44;">
                      ${isFull ? '🏆 ' : ''}${completedCount} / ${totalCount} (${percent}%)
                    </div>
                    <div class="alliance-expand-pill family-toggle-trigger" data-family="${family.id}" role="button" style="cursor:pointer;user-select:none;">
                      <span class="alliance-expand-text">${isFamilyExpanded ? (currentLang === 'tr' ? 'Modelleri Gizle' : 'Hide Models') : (currentLang === 'tr' ? 'Uçak Modellerini Göster' : 'Show Aircraft Models')}</span>
                      <span class="alliance-chevron-bottom" style="color:${family.color};">${isFamilyExpanded ? '▲' : '▼'}</span>
                    </div>
                  </div>

                  <!-- Hot Wheels Style Progress Bar -->
                  <div class="alliance-progress-bar-bg">
                    <div class="alliance-progress-bar-fill" style="width:${percent}%;background:${family.color};"></div>
                  </div>

                  <!-- Collapsible Models List (Single-line Compact Rows) -->
                  <div class="aircraft-models-list" style="margin-top: 14px; display: ${isFamilyExpanded ? 'flex' : 'none'}; flex-direction: column; gap: 8px;">
                    ${familyModels.map(model => {
                      const isFlown = !!userAircraft[model.id]?.flown;
                      const isDetailOpen = expandedAircraftDetails.has(model.id);
                      const blueprintSvg = getAircraftBlueprint(model.id, currentLang);
                      const rawModelType = currentLang === 'en' ? (model.typeEn || model.type) : model.type;
                      const shortType = rawModelType
                        ? rawModelType
                          .replace(' Yolcu Uçağı', '')
                          .replace('Çift Motorlu ', '')
                          .replace('Dört Motorlu ', '')
                          .replace(' Airliner', '')
                          .replace('Twin-Engine ', '')
                          .replace('Quad-Engine ', '')
                        : '';
                      const modelCountry = currentLang === 'en'
                        ? (model.countryEn || getAirlineCountryLabel(model.country, currentLang) || '-')
                        : (model.country || '-');
                      const modelBadge = currentLang === 'en' ? (model.badgeEn || model.badge) : model.badge;
                      const modelDesc = currentLang === 'en' ? (model.descEn || model.desc) : model.desc;

                      return `
                        <div class="aircraft-row-wrapper">
                          <div class="aircraft-row-item ${isFlown ? 'active' : ''} ${isDetailOpen ? 'detail-open' : ''}" data-model="${model.id}" style="--aircraft-accent:${model.color}; cursor:pointer;" title="${currentLang === 'tr' ? 'Detayları görmek için tıkla' : 'Click to view details'}">
                            <div class="aircraft-row-left">
                              <div class="aircraft-badge-icon" style="background:${model.color}1c;border-color:${model.color}44;color:${model.color};">
                                ${model.icon}
                              </div>
                              <div class="aircraft-row-names">
                                <div class="aircraft-row-title">${escapeHtml(model.name)}</div>
                                <div class="aircraft-row-sub-line">
                                  <span class="aircraft-type-chip">${escapeHtml(shortType)}</span>
                                  <span class="aircraft-row-sub">💺 ${model.seats}</span>
                                </div>
                              </div>
                            </div>
                            <div class="aircraft-row-right">
                              ${isFlown ? `<span class="aircraft-row-flown-tag">${currentLang === 'tr' ? '✓ Binildi' : '✓ Flown'}</span>` : ''}
                              <span class="aircraft-row-chevron ${isDetailOpen ? 'open' : ''}">${isDetailOpen ? '▲' : '▼'}</span>
                            </div>
                          </div>

                          ${isDetailOpen ? `
                            <div class="aircraft-detail-card" style="--aircraft-accent:${model.color}; margin-bottom:8px;">
                              <!-- Detail Card Header with Action Button inside expanded card (User Request) -->
                              <div class="aircraft-detail-header-row">
                                <div class="aircraft-detail-header-left">
                                  <span class="hud-tech-badge">✈️ ${currentLang === 'tr' ? 'TEKNİK VERİLER & KROKİ' : 'TECHNICAL SPECS'}</span>
                                  <span class="hud-country-pill">${escapeHtml(modelCountry)}</span>
                                </div>
                                <button type="button" class="aircraft-tech-flown-btn ${isFlown ? 'flown' : ''}" data-action="toggle-flown" data-model="${model.id}" title="${isFlown ? (currentLang === 'tr' ? 'Bu uçak modeline bindin (+)' : 'Flown (+)') : (currentLang === 'tr' ? 'Bu uçak modeline binilmedi (–)' : 'Not flown (–)')}">
                                  <span class="aircraft-flown-symbol">${isFlown ? '+' : '–'}</span>
                                </button>
                              </div>

                              <div class="aircraft-blueprint-wrap">
                                <div class="aircraft-blueprint-art">
                                  ${blueprintSvg}
                                  <div class="aircraft-badge" style="color:${model.color};border-color:${model.color}44;">${escapeHtml(modelBadge || '')}</div>
                                </div>
                                <div class="aircraft-telemetry-hud">
                                  <div class="hud-grid-compact">
                                    <div class="hud-stat-cell" title="${model.id === 'a380' ? (currentLang === 'tr' ? 'Alt Kat (Ana Gövde): 3-4-3 | Üst Kat: 2-4-2' : 'Lower Deck: 3-4-3 | Upper Deck: 2-4-2') : escapeHtml(model.seatLayout || '-')}">
                                      <span class="hud-lbl">💺 ${currentLang === 'tr' ? 'Düzen' : 'Layout'}</span>
                                      <span class="hud-val" style="${model.id === 'a380' ? `font-size:0.62rem;line-height:1.2;color:${isLightTheme() ? '#0f172a' : '#f8fafc'};` : ''}">${model.id === 'a380' ? (currentLang === 'tr' ? 'Alt 3-4-3<br>Üst 2-4-2' : 'Lower 3-4-3<br>Upper 2-4-2') : escapeHtml(model.seatLayout || '-')}</span>
                                    </div>
                                    <div class="hud-stat-cell">
                                      <span class="hud-lbl">👥 ${currentLang === 'tr' ? 'Koltuk' : 'Seats'}</span>
                                      <span class="hud-val">${model.seats}</span>
                                    </div>
                                    <div class="hud-stat-cell">
                                      <span class="hud-lbl">📅 ${currentLang === 'tr' ? 'İlk Uçuş' : 'First Flight'}</span>
                                      <span class="hud-val">${model.firstFlight || '-'}</span>
                                    </div>
                                    <div class="hud-stat-cell">
                                      <span class="hud-lbl">🛫 ${currentLang === 'tr' ? 'Menzil' : 'Range'}</span>
                                      <span class="hud-val">${model.range}</span>
                                    </div>
                                    <div class="hud-stat-cell">
                                      <span class="hud-lbl">⚡ ${currentLang === 'tr' ? 'Hız' : 'Speed'}</span>
                                      <span class="hud-val">${model.speed ? model.speed.split(' ')[0] : '-'}</span>
                                    </div>
                                    <div class="hud-stat-cell">
                                      <span class="hud-lbl">📐 ${currentLang === 'tr' ? 'Kanat' : 'Wingspan'}</span>
                                      <span class="hud-val">${model.wingspan || '-'}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <div class="aircraft-card-content" style="padding:12px;">
                                <div class="aircraft-desc" style="font-size:0.8rem;color:var(--theme-text-muted,#94a3b8);line-height:1.4;">${escapeHtml(modelDesc || '')}</div>
                              </div>
                            </div>
                          ` : ''}
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    // Subtab click handlers
    contentArea.querySelector('#tab-btn-alliances')?.addEventListener('click', () => {
      flightSubTab = 'alliances';
      renderFlightsTab(contentArea);
    });

    contentArea.querySelector('#tab-btn-aircraft')?.addEventListener('click', () => {
      flightSubTab = 'aircraft';
      renderFlightsTab(contentArea);
    });

    // Alliance toggle header click
    contentArea.querySelectorAll('.alliance-toggle-trigger').forEach(hdr => {
      hdr.addEventListener('click', (e) => {
        e.stopPropagation();
        const aid = hdr.dataset.alliance;
        if (expandedAlliances.has(aid)) expandedAlliances.delete(aid);
        else expandedAlliances.add(aid);
        renderFlightsTab(contentArea);
      });
    });

    // Airline card click toggles flown status directly
    contentArea.querySelectorAll('.airline-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        if (!id) return;
        toggleUserAirline(id);
        renderFlightsTab(contentArea);
      });
    });

    // Family toggle header click
    contentArea.querySelectorAll('.family-toggle-trigger').forEach(hdr => {
      hdr.addEventListener('click', (e) => {
        e.stopPropagation();
        const fid = hdr.dataset.family;
        if (expandedAircraftFamilies.has(fid)) expandedAircraftFamilies.delete(fid);
        else expandedAircraftFamilies.add(fid);
        renderFlightsTab(contentArea);
      });
    });

    // Aircraft row click toggles expanded detailed card (User Request)
    contentArea.querySelectorAll('.aircraft-row-item').forEach(row => {
      row.addEventListener('click', () => {
        const mid = row.dataset.model;
        if (expandedAircraftDetails.has(mid)) expandedAircraftDetails.delete(mid);
        else expandedAircraftDetails.add(mid);
        renderFlightsTab(contentArea);
      });
    });

    // Aircraft toggle flown button click inside expanded card (User Request)
    contentArea.querySelectorAll('[data-action="toggle-flown"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mid = btn.dataset.model;
        toggleUserAircraft(mid);
        renderFlightsTab(contentArea);
      });
    });
  }

  // ─── 📸 Instagram / Story Travel Poster Generator Modal ───────────────────────
  let _cachedPosterSvg = null;
  async function openPosterModal() {
    trackScreenView('Map Poster', 'Map Poster');
    if (!_cachedPosterSvg) {
      const m = await import('../data/posterWorldMapSvg.js');
      _cachedPosterSvg = m.POSTER_WORLD_MAP_SVG || m.POSTER_WORLD_PATHS;
    }
    const POSTER_WORLD_MAP_SVG = _cachedPosterSvg;
    const currentLang = getLanguage();
    const currentTheme = getTheme();
    const storageData = getStorageData();
    const stats = calculateStats();
    let profile = { username: 'Gezgin', avatar: '🧭' };
    try {
      const profileStr = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
      if (profileStr) {
        const parsed = JSON.parse(profileStr);
        if (parsed && typeof parsed === 'object') profile = parsed;
      }
    } catch (e) {
      console.error('Profile parse error', e);
    }
    const currentHomeCountry = getHomeCountry();
    const earnedMedals = getEarnedAchievements(storageData, stats, currentHomeCountry);
    const visibleMedals = getVisibleAchievements(earnedMedals, currentHomeCountry);
    const visitedColor = getStatusColor('visited');
    const themeCfg = getThemeConfig(currentTheme);

    // Visited country codes
    const visitedCodes = Object.keys(storageData.worldVisits || {}).filter(k => !k.includes('::') && storageData.worldVisits[k]?.status === 'visited' && k.toUpperCase() !== 'IL');
    if (stats.turkeyCount > 0 && !visitedCodes.includes('TR')) visitedCodes.push('TR');

    const modal = document.createElement('div');
    modal.className = 'poster-modal-overlay';
    modal.innerHTML = `
      <div class="poster-modal-dialog">
        <div class="poster-modal-top">
          <h3>📸 ${t('createPoster')}</h3>
          <button class="poster-modal-close" id="poster-close-btn">&times;</button>
        </div>

        <div class="poster-format-switcher" role="tablist">
          <button type="button" class="poster-format-btn active" data-format="poster" role="tab" aria-selected="true">🖼️ ${t('posterFormatCard')}</button>
          <button type="button" class="poster-format-btn" data-format="story" role="tab" aria-selected="false">📱 ${t('posterFormatStory')}</button>
        </div>

        <div class="poster-preview-container">
          <!-- The Rendered World Map Poster Card -->
          <div id="travel-poster-canvas" class="travel-poster-card theme-${currentTheme}" data-theme="${currentTheme}" style="--poster-accent:${visitedColor};">
            <div class="poster-noise-bg"></div>
            
            <div class="poster-header">
              <div class="poster-brand">
                <span class="poster-brand-icon">🧭</span>
                <span class="poster-brand-text">ROAMO</span>
              </div>
              <div class="poster-subtitle-tag">${currentLang === 'tr' ? 'DÜNYA SEYAHAT HARİTASI' : 'WORLD TRAVEL MAP'}</div>
              <div class="poster-date">${new Date().toLocaleDateString(currentLang === 'tr' ? 'tr-TR' : 'en-US', { month: 'long', year: 'numeric' })}</div>
            </div>

            <!-- Authentic Centerpiece: Vector World Map -->
            <div class="poster-map-box">
              <div class="poster-svg-wrapper">
                ${POSTER_WORLD_MAP_SVG}
              </div>
              <div class="poster-map-latlong">EQUIRECTANGULAR PROJECTION • 1:50M</div>
            </div>

            <!-- 4 Aesthetic Key Stat Badges -->
            <div class="poster-stats-grid">
              <div class="poster-stat-box">
                <span class="poster-stat-num">${stats.worldCountryCount}</span>
                <span class="poster-stat-lbl">${currentLang === 'tr' ? 'Ülke' : 'Countries'}</span>
                <span class="poster-stat-sub">${currentLang === 'tr' ? '%' + stats.worldPercentage : stats.worldPercentage + '%'} ${currentLang === 'tr' ? 'Dünya' : 'World'}</span>
              </div>
              <div class="poster-stat-box">
                <span class="poster-stat-num">${stats.turkeyCount}</span>
                <span class="poster-stat-lbl">${currentLang === 'tr' ? 'İl' : 'Provinces'}</span>
                <span class="poster-stat-sub">${currentLang === 'tr' ? '%' + stats.turkeyPercentage : stats.turkeyPercentage + '%'} ${currentLang === 'tr' ? 'Türkiye' : 'Turkey'}</span>
              </div>
              <div class="poster-stat-box">
                <span class="poster-stat-num">${stats.worldCityCount}</span>
                <span class="poster-stat-lbl">${currentLang === 'tr' ? 'Şehir' : 'Cities'}</span>
                <span class="poster-stat-sub">${currentLang === 'tr' ? 'Keşfedildi' : 'Explored'}</span>
              </div>
              <div class="poster-stat-box">
                <span class="poster-stat-num">${earnedMedals.length}</span>
                <span class="poster-stat-lbl">${currentLang === 'tr' ? 'Madalya' : 'Medals'}</span>
                <span class="poster-stat-sub">${earnedMedals.length} / ${visibleMedals.length}</span>
              </div>
            </div>

            <!-- Demographics Highlight Row -->
            <div class="poster-demographics-row">
              <span>🌐 ${currentLang === 'tr' ? 'Karasal Alan' : 'Land Area'}: <strong>${currentLang === 'tr' ? `%${stats.landAreaPercent || 0}` : `${stats.landAreaPercent || 0}%`}</strong></span>
              <span>👥 ${currentLang === 'tr' ? 'Dünya Nüfusu' : 'World Population'}: <strong>${currentLang === 'tr' ? `%${stats.populationPercent || 0}` : `${stats.populationPercent || 0}%`}</strong></span>
            </div>

            <!-- Visited Countries Flags Grid (Sadece Bayraklar) -->
            ${visitedCodes.length > 0 ? `
              <div class="poster-flags-title">${currentLang === 'tr' ? 'Ziyaret Edilen Ülkeler' : 'Visited Countries'} (${visitedCodes.length})</div>
              <div class="poster-flags-grid flags-only">
                ${visitedCodes.slice(0, 35).map(cCode => {
                  if (cCode.toUpperCase() === 'IL') return '';
                  const c = WORLD_COUNTRIES.find(x => x.code === cCode);
                  const cName = c ? getCountryDisplayName(c) : cCode;
                  return `<span class="poster-flag-chip flag-only" title="${escapeHtml(cName)}"><img src="https://flagcdn.com/w80/${cCode.toLowerCase()}.png" class="poster-chip-flag" alt="${cCode}" /></span>`;
                }).join('')}
                ${visitedCodes.length > 35 ? `<span class="poster-flag-chip more">+${visitedCodes.length - 35}</span>` : ''}
              </div>
            ` : ''}

            <div class="poster-footer">
              <div class="poster-user-sign">
                <span class="poster-user-sign-avatar">${escapeHtml(profile.avatar || '🧭')}</span>
                <span class="poster-user-sign-name">@${escapeHtml(profile.username || 'Gezgin')}</span>
              </div>
              <div class="poster-footer-brand">
                <span class="poster-tagline">${currentLang === 'tr' ? 'Gez • Keşfet • Paylaş' : 'Travel • Explore • Share'}</span>
                <span class="poster-url">gittigim-yerler.vercel.app</span>
              </div>
            </div>
          </div>
        </div>

        <div class="poster-actions-row">
          <button type="button" id="btn-download-poster" class="poster-action-btn primary">
            <span>📥</span> <span class="poster-download-label">${t('downloadPoster')}</span>
          </button>
          ${(navigator.share || hasNativeFileBridge()) ? `
            <button type="button" id="btn-share-poster" class="poster-action-btn secondary">
              <span>📲</span> <span>${t('sharePoster')}</span>
            </button>
          ` : ''}
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    trackEvent('share_poster', { action: 'open' });

    // Highlight visited countries on the poster SVG map with active theme styling
    const svgEl = modal.querySelector('.poster-world-svg') || modal.querySelector('.poster-svg-wrapper svg') || modal.querySelector('svg');
    if (svgEl) {
      if (themeCfg.artStyle) {
        const defsMarkup = buildArtisticSvgDefsMarkup(themeCfg.artStyle, { visited: visitedColor });
        if (defsMarkup) {
          let defsEl = svgEl.querySelector('defs');
          if (!defsEl) {
            defsEl = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
            svgEl.insertBefore(defsEl, svgEl.firstChild);
          }
          defsEl.innerHTML = defsMarkup;
        }
        if (themeCfg.artStyle === 'pixel') {
          svgEl.style.shapeRendering = 'crispEdges';
        }
      }
      const landFillValue = resolveThemeFill('land', themeCfg.landFill, themeCfg);
      const visitedFillValue = resolveThemeFill('visited', visitedColor, themeCfg);
      if (landFillValue) {
        svgEl.querySelectorAll('.poster-map-country, path').forEach(p => {
          p.style.fill = landFillValue;
          if (themeCfg.landBorder) p.style.stroke = themeCfg.landBorder;
        });
      }
      visitedCodes.forEach(cCode => {
        if (cCode.toUpperCase() === 'IL') return;
        const paths = svgEl.querySelectorAll(`path[data-code="${cCode}"], [id="${cCode}"]`);
        paths.forEach(p => {
          p.classList.add('visited');
          p.style.setProperty('fill', visitedFillValue, 'important');
          if (themeCfg.artStyle && themeCfg.landBorder) {
            p.style.setProperty('stroke', themeCfg.landBorder, 'important');
          }
        });
      });
    }

    const closeModal = () => {
      document.removeEventListener('keydown', handleEsc);
      modal.remove();
    };

    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (document.querySelector('.passport-visa-form-overlay, .passport-stamps-zoom-overlay')) return;
        closeModal();
      }
    };
    document.addEventListener('keydown', handleEsc);

    modal.querySelector('#poster-close-btn').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    const formatBtns = modal.querySelectorAll('.poster-format-btn');
    const posterCanvasEl = modal.querySelector('#travel-poster-canvas');
    const subtitleTagEl = modal.querySelector('.poster-subtitle-tag');
    const downloadLabelEl = modal.querySelector('#btn-download-poster .poster-download-label');
    const defaultSubtitleText = currentLang === 'tr' ? 'DÜNYA SEYAHAT HARİTASI' : 'WORLD TRAVEL MAP';

    formatBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const activeFormat = btn.dataset.format === 'story' ? 'story' : 'poster';
        const isStory = activeFormat === 'story';
        formatBtns.forEach(b => {
          const isActive = b === btn;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        if (posterCanvasEl) posterCanvasEl.classList.toggle('is-story-9x16', isStory);
        if (subtitleTagEl) subtitleTagEl.textContent = isStory ? t('storyTitleTag') : defaultSubtitleText;
        if (downloadLabelEl) downloadLabelEl.textContent = isStory ? t('storyDownloadBtn') : t('downloadPoster');
      });
    });

    // Download PNG using html-to-image
    modal.querySelector('#btn-download-poster')?.addEventListener('click', async () => {
      const node = document.getElementById('travel-poster-canvas');
      if (!node) return;
      const isStory = node.classList.contains('is-story-9x16');
      try {
        const dataUrl = await toPng(node, { quality: 0.95, pixelRatio: isStory ? 3 : 2 });
        const cleanName = (profile.username || 'Gezgin').replace(/[^a-zA-Z0-9_\-\u00C0-\u017F]/g, '_');
        const fileName = isStory
          ? (currentLang === 'tr' ? `Roamo-Hikaye-${cleanName}.png` : `Roamo-Story-${cleanName}.png`)
          : (currentLang === 'tr'
            ? `Roamo-Seyahat-Posteri-${cleanName}.png`
            : `Roamo-Travel-Poster-${cleanName}.png`);

        // Android/Huawei: yerli köprü (Galeri) · iOS/Mobil: paylaşım menüsü · Web: tarayıcı indirmesi
        const res = await exportPngDataUrl(dataUrl, fileName, {
          shareTitle: currentLang === 'tr' ? 'Roamo Seyahat Haritam' : 'My Roamo Travel Map',
          mode: 'download'
        });
        if (res.cancelled) return;
        if (res.ok === false) throw new Error('POSTER_EXPORT_FAILED');
        showExportToast(res.savedToGallery
          ? (currentLang === 'tr' ? '✓ Poster Galeriye (Pictures/Roamo) kaydedildi!' : '✓ Poster saved to Gallery (Pictures/Roamo)!')
          : (currentLang === 'tr' ? '✓ Poster indirildi!' : '✓ Poster downloaded!'));
        trackEvent('share_poster', { action: 'download', format: isStory ? 'story' : 'poster' });
      } catch (err) {
        console.error('Poster generation error', err);
        showAppToast(currentLang === 'tr' ? 'Poster oluşturulurken bir hata oluştu.' : 'Error generating poster.', { type: 'error' });
      }
    });

    // Share API
    modal.querySelector('#btn-share-poster')?.addEventListener('click', async () => {
      const node = document.getElementById('travel-poster-canvas');
      if (!node || (!navigator.share && !hasNativeFileBridge())) return;
      const isStory = node.classList.contains('is-story-9x16');
      try {
        const dataUrl = await toPng(node, { quality: 0.95, pixelRatio: isStory ? 3 : 2 });
        const shareFileName = isStory
          ? (currentLang === 'tr' ? 'roamo-hikaye.png' : 'roamo-story.png')
          : (currentLang === 'tr' ? 'roamo-posteri.png' : 'roamo-poster.png');
        if (hasNativeFileBridge()) {
          const nativeRes = await exportPngDataUrl(dataUrl, shareFileName, {
            shareTitle: `${profile.username} - Roamo`,
            mode: 'share'
          });
          if (nativeRes.ok) {
            trackEvent('share_poster', { action: 'share', format: isStory ? 'story' : 'poster' });
            return;
          }
        }
        const blob = dataUrlToBlob(dataUrl);
        const file = new File([blob], shareFileName, { type: 'image/png' });
        const shareTitle = currentLang === 'tr'
          ? `${profile.username} - Roamo Seyahat Haritası`
          : `${profile.username} - Roamo Travel Map`;
        const shareText = currentLang === 'tr'
          ? 'Gezdiğim yerleri incele! 🌍'
          : 'Check out the places I\'ve traveled! 🌍';
        if (navigator.canShare && !navigator.canShare({ files: [file] })) {
          // Fallback to text/url sharing
          await navigator.share({
            title: shareTitle,
            text: shareText,
            url: window.location.href
          });
          trackEvent('share_poster', { action: 'share', format: isStory ? 'story' : 'poster' });
        } else {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            files: [file]
          });
          trackEvent('share_poster', { action: 'share', format: isStory ? 'story' : 'poster' });
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Share error', err);
        }
      }
    });
  }

  async function openPassportModal(initialPageIndex = 0) {
    trackScreenView('Virtual Passport', 'Virtual Passport');
    const currentLang = getLanguage();
    const storageData = getStorageData();
    const stats = calculateStats();
    const passportType = getPassportType();
    
    let profile = { username: 'Gezgin', avatar: '🧭', bio: '' };
    try {
      const profileStr = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
      if (profileStr) {
        const parsed = JSON.parse(profileStr);
        if (parsed && typeof parsed === 'object') profile = parsed;
      }
    } catch (e) {
      console.error('Profile parse error', e);
    }

    const isYesil = passportType === 'yesil';
    const currentHomeCountry = getHomeCountry();
    const pVisual = getPassportVisualMeta(currentHomeCountry, passportType);
    const homeCountryObj = currentHomeCountry
      ? (WORLD_COUNTRIES.find(c => c.code === currentHomeCountry) || null)
      : null;
    const isTurkishHome = currentHomeCountry === 'TR';
    const isTurkishClassicCover = isTurkishHome && currentLang === 'tr';
    const passportLocale = currentLang === 'tr' ? 'tr-TR' : 'en-US';
    const homeCountryUpper = homeCountryObj
      ? getCountryDisplayName(homeCountryObj).toLocaleUpperCase(passportLocale)
      : '';

    const passportCoverCountry = isTurkishClassicCover
      ? 'TÜRKİYE CUMHURİYETİ'
      : (homeCountryObj ? homeCountryUpper : 'WORLD TRAVELER');
    const passportCoverSub = currentLang === 'tr' ? 'PASAPORT' : 'PASSPORT';
    const passportCoverBadge = isTurkishHome
      ? (isYesil
        ? (currentLang === 'tr' ? 'HUSUSİ DAMGALI (YEŞİL)' : 'SPECIAL PASSPORT (GREEN)')
        : (currentLang === 'tr' ? 'UMUMA MAHSUS (BORDO)' : 'ORDINARY PASSPORT (BURGUNDY)'))
      : (homeCountryObj
        ? `${homeCountryObj.code} • ${currentLang === 'tr' ? 'ROAMO PASAPORTU' : 'ROAMO PASSPORT'}`
        : (currentLang === 'tr' ? 'KÜRESEL ROAMO PASAPORTU' : 'GLOBAL ROAMO PASSPORT'));
    const passportCoverBottomLeft = isTurkishClassicCover ? 'REPUBLIC OF TÜRKIYE' : 'ROAMO';
    const passportCoverBottomRight = isTurkishClassicCover
      ? 'PASSPORT'
      : (homeCountryObj ? `${homeCountryObj.code} • PASSPORT` : 'INTL • PASSPORT');
    const passportIdTitle = isTurkishClassicCover
      ? 'TÜRKİYE CUMHURİYETİ • BİYOMETRİK KİMLİK'
      : (homeCountryObj
        ? `${homeCountryUpper} • ${currentLang === 'tr' ? 'BİYOMETRİK KİMLİK' : 'BIOMETRIC ID'}`
        : `WORLD TRAVELER • ${currentLang === 'tr' ? 'BİYOMETRİK KİMLİK' : 'BIOMETRIC ID'}`);
    const passportIsoCode = homeCountryObj ? pVisual.iso3 : 'GLOBAL';
    const passportIdType = `${homeCountryObj ? pVisual.iso3 : 'INTL'} / P`;
    const passportMrzCountry = pVisual.iso3;
    const passportFooterTitle = isTurkishClassicCover
      ? 'TÜRKİYE CUMHURİYETİ PASAPORTU'
      : (homeCountryObj
        ? `${homeCountryUpper} • ${currentLang === 'tr' ? 'ROAMO PASAPORTU' : 'ROAMO PASSPORT'}`
        : `WORLD TRAVELER • ${currentLang === 'tr' ? 'ROAMO PASAPORTU' : 'ROAMO PASSPORT'}`);
    const passportGlobeSvg = `<svg viewBox="0 0 100 100" class="passport-cover-crest-svg" width="84" height="84">
          <defs>
            <filter id="goldShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" flood-color="#000" flood-opacity="0.6"/>
            </filter>
          </defs>
          <g fill="none" stroke="#facc15" stroke-width="2.6" filter="url(#goldShadow)">
            <circle cx="50" cy="50" r="36"/>
            <ellipse cx="50" cy="50" rx="18" ry="36"/>
            <line x1="14" y1="50" x2="86" y2="50"/>
            <path d="M19 32 Q50 40 81 32"/>
            <path d="M19 68 Q50 60 81 68"/>
            <polygon points="50,6 53,13 50,11 47,13" fill="#facc15" stroke="none"/>
            <polygon points="50,94 53,87 50,89 47,87" fill="#facc15" stroke="none"/>
          </g>
        </svg>`;
    const passportCoverFlagHtml = homeCountryObj
      ? getCountryFlagHtml(homeCountryObj.code, homeCountryObj.flag, { width: 72, height: 48 })
      : '';
    const passportCoverCrestSvg = isTurkishHome
      ? `<svg viewBox="130 130 444 340" class="passport-cover-crest-svg" width="96" height="74">
          <defs>
            <filter id="goldShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" flood-color="#000" flood-opacity="0.6"/>
            </filter>
          </defs>
          <path fill="#facc15" filter="url(#goldShadow)" d="m417.504 300 135.68-44.078-83.86 115.41V228.668l83.86 115.41Zm9.25 80.21c-35.7 56.415-104.387 82.446-168.508 63.86C194.125 425.488 150 366.762 150 300s44.125-125.488 108.246-144.07c64.121-18.586 132.809 7.445 168.508 63.86-33.223-36.97-85.797-49.63-132.203-31.84C248.14 205.737 217.5 250.296 217.5 300s30.64 94.262 77.05 112.05c46.407 17.79 98.981 5.13 132.204-31.84" />
        </svg>`
      : (homeCountryObj && passportCoverFlagHtml
        ? `<div class="passport-cover-flag-emblem">${passportCoverFlagHtml}</div>`
        : passportGlobeSvg);
    const passportWatermarkSvg = isTurkishHome
      ? `<svg viewBox="130 130 444 340" class="passport-id-security-crest">
          <path fill="#0f172a" d="m417.504 300 135.68-44.078-83.86 115.41V228.668l83.86 115.41Zm9.25 80.21c-35.7 56.415-104.387 82.446-168.508 63.86C194.125 425.488 150 366.762 150 300s44.125-125.488 108.246-144.07c64.121-18.586 132.809 7.445 168.508 63.86-33.223-36.97-85.797-49.63-132.203-31.84C248.14 205.737 217.5 250.296 217.5 300s30.64 94.262 77.05 112.05c46.407 17.79 98.981 5.13 132.204-31.84" />
        </svg>`
      : `<svg viewBox="0 0 100 100" class="passport-id-security-crest">
          <g fill="none" stroke="#0f172a" stroke-width="3">
            <circle cx="50" cy="50" r="38"/>
            <ellipse cx="50" cy="50" rx="19" ry="38"/>
            <line x1="12" y1="50" x2="88" y2="50"/>
            <path d="M18 32 Q50 40 82 32"/>
            <path d="M18 68 Q50 60 82 68"/>
          </g>
        </svg>`;

    const userHash = Math.abs(
      (profile.username || 'GEZGIN').split('').reduce((acc, c) => ((acc << 5) - acc) + c.charCodeAt(0), 5381)
    );
    const passportNo = 'U' + String(userHash).padStart(8, '0').slice(0, 8);

    const todayStr = getLocalTodayIso();

    const visitedCodes = Object.keys(storageData.worldVisits || {}).filter(k => !k.includes('::') && storageData.worldVisits[k]?.status === 'visited');
    if (stats.turkeyCount > 0 && !visitedCodes.includes('TR')) visitedCodes.push('TR');

    // Helper: compute exit date if not provided (3-6 days after entry date)
    const computeExitDateStr = (entryDateStr, countryCode, index) => {
      try {
        const parts = String(entryDateStr).split('-');
        if (parts.length === 3) {
          const year = parseInt(parts[0], 10);
          const month = parseInt(parts[1], 10) - 1;
          const day = parseInt(parts[2], 10);
          const d = new Date(year, month, day);
          if (!isNaN(d.getTime())) {
            const stayDays = 3 + (((countryCode ? countryCode.charCodeAt(0) : 65) + index) % 4);
            d.setDate(d.getDate() + stayDays);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const dt = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${dt}`;
          }
        }
      } catch {}
      return entryDateStr;
    };

    // Chronological sorting: oldest visit to newest visit
    const getVisitSortDate = (code) => {
      if (code === 'TR' && stats.turkeyCount > 0 && !storageData.worldVisits?.['TR']) {
        const tProvs = Object.values(storageData.turkeyVisits || {});
        const pDates = tProvs.map(p => p.entryDate || p.date).filter(Boolean);
        if (pDates.length > 0) {
          pDates.sort();
          return pDates[0];
        }
      }
      const v = storageData.worldVisits?.[code] || {};
      return v.entryDate || v.date || v.markedAt || todayStr;
    };

    visitedCodes.sort((a, b) => {
      const dateA = getVisitSortDate(a);
      const dateB = getVisitSortDate(b);
      const cmp = dateA.localeCompare(dateB);
      if (cmp !== 0) return cmp;
      return a.localeCompare(b);
    });

    const transportIcons = {
      flight: '✈️',
      train: '🚆',
      car: '🚗',
      bus: '🚌',
      ship: '🚢'
    };

    const formatDate = (dateStr) => {
      if (!dateStr) return '';
      try {
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const months = currentLang === 'tr' 
            ? ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA']
            : ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
          const mIdx = parseInt(parts[1], 10) - 1;
          return `${parts[2]} ${months[mIdx] || parts[1]} ${parts[0]}`;
        }
      } catch {}
      return dateStr;
    };

    const safeUserUpper = (profile.username || 'GEZGIN').toUpperCase().replace(/[^A-Z0-9]/g, '').padEnd(20, '<').slice(0, 20);
    const mrzLine1 = `P<${passportMrzCountry}${safeUserUpper}<<<<<<<<<<<<<<<<<<<<<<<<`;
    const mrzLine2 = `${passportNo}4${passportMrzCountry}9501018M3001015<<<<<<<<<<<<<<04`;

    // ─── Collect user visas (all of them, not just active) ──
    const userVisas = getUserVisas();
    const today = getLocalTodayIso();

    const stampPagesCount = Math.max(1, Math.ceil(visitedCodes.length / 4));
    // Page structure: Page 0 = Cover, Page 1 = Biometric ID, Pages 2..N = Visas and Stamps
    const visaPagesCount = Math.max(1, userVisas.length);
    const totalPages = 2 + visaPagesCount + stampPagesCount;

    const modal = document.createElement('div');
    modal.className = 'passport-modal-overlay';
    modal.innerHTML = `
      <div class="passport-modal-dialog">
        <div class="passport-modal-top">
          <h3>🛂 ${currentLang === 'tr' ? 'Sanal Roamo Pasaportu' : 'Virtual Roamo Passport'}</h3>
          <button class="passport-modal-close" id="passport-close-btn">&times;</button>
        </div>

        <div class="passport-modal-body">
          <!-- Passport Document Booklet Canvas (Swipeable/Slideable Carousel) -->
          <div id="traveler-passport-canvas" class="passport-book-card">
            <div class="passport-carousel-viewport" id="passport-viewport">
              <div class="passport-carousel-track" id="passport-track">

                <!-- SAYFA 1: Hakiki Pasaport Kapağı -->
                <div class="passport-page-sheet passport-cover-sheet" data-page-index="0">
                  <!-- Passport Cover Header — Authentic Gold Embossed Leather Design -->
                  <div class="passport-book-cover ${pVisual.coverTheme}">
                    <div class="passport-cover-pattern"></div>
                    <div class="passport-cover-top-row">
                      <div class="passport-cover-stars">✦ ✦ ✦</div>
                    </div>
                    <div class="passport-cover-country">${escapeHtml(passportCoverCountry)}</div>

                    <div class="passport-cover-crest-wrap">
                      ${passportCoverCrestSvg}
                    </div>

                    <div class="passport-cover-sub">${passportCoverSub}</div>
                    <div class="passport-cover-badge">${escapeHtml(passportCoverBadge)}</div>

                    <div class="passport-cover-chip-row">
                      <svg viewBox="0 0 32 20" class="passport-cover-chip-svg" width="30" height="18">
                        <rect x="1" y="1" width="30" height="18" rx="3" fill="none" stroke="#facc15" stroke-width="2"/>
                        <line x1="1" y1="10" x2="31" y2="10" stroke="#facc15" stroke-width="2"/>
                        <circle cx="16" cy="10" r="4.5" fill="#facc15"/>
                      </svg>
                    </div>

                    <div class="passport-cover-open-wrap">
                      <button type="button" class="passport-cover-open-btn" id="btn-open-passport-book">
                        <span>${currentLang === 'tr' ? 'Pasaportu Aç' : 'Open Passport'}</span>
                        <span class="cover-open-arrow">➔</span>
                      </button>
                    </div>

                    <div class="passport-cover-bottom-row">
                      <span>${escapeHtml(passportCoverBottomLeft)}</span>
                      <span>${escapeHtml(passportCoverBottomRight)}</span>
                    </div>
                  </div>
                </div>

                <!-- SAYFA 2: Biyometrik Kimlik Sayfası -->
                <div class="passport-page-sheet passport-identity-sheet" data-page-index="1">
                  <!-- Identity Page Pane — High Security Biometric Reproduction -->
                  <div class="passport-id-page">
                    <!-- Background watermark crest -->
                    ${passportWatermarkSvg}

                    <div class="passport-id-header">
                      <span class="id-title">${escapeHtml(passportIdTitle)}</span>
                      <span class="id-type">${escapeHtml(passportIdType)}</span>
                    </div>

                    <div class="passport-id-content">
                      <div class="passport-photo-frame">
                        <div class="passport-photo-avatar">
                          ${sanitizePhotoUrl(profile.photoUrl) ? `<img src="${sanitizePhotoUrl(profile.photoUrl)}" style="width:100%;height:100%;object-fit:cover;border-radius:4px;" alt="Passport Photo" />` : escapeHtml(profile.avatar || '🧭')}
                        </div>
                        <div class="passport-photo-hologram"></div>
                        <div class="passport-chip-badge" title="Biometric Chip">
                          <svg viewBox="0 0 24 16" width="16" height="10">
                            <rect x="1" y="1" width="22" height="14" rx="2" fill="none" stroke="#facc15" stroke-width="1.5"/>
                            <line x1="1" y1="8" x2="23" y2="8" stroke="#facc15" stroke-width="1.5"/>
                            <circle cx="12" cy="8" r="3" fill="#facc15"/>
                          </svg>
                        </div>
                        <div class="passport-photo-watermark">ROAMO</div>
                      </div>

                      <div class="passport-fields-grid">
                        <div class="passport-field-item">
                          <span class="f-label">${currentLang === 'tr' ? 'BELGE NO / DOC NO' : 'DOC NO'}</span>
                          <span class="f-val">${passportNo}</span>
                        </div>
                        <div class="passport-field-item">
                          <span class="f-label">${currentLang === 'tr' ? 'UYRUK / NATIONALITY' : 'NATIONALITY'}</span>
                          <span class="f-val">${escapeHtml(passportIsoCode)}</span>
                        </div>
                        <div class="passport-field-item full">
                          <span class="f-label">${currentLang === 'tr' ? 'AD SOYAD / FULL NAME' : 'FULL NAME'}</span>
                          <span class="f-val">${escapeHtml((profile.username || (currentLang === 'tr' ? 'GEZGİN' : 'TRAVELER')).toLocaleUpperCase(passportLocale))}</span>
                        </div>
                        <div class="passport-field-item">
                          <span class="f-label">${currentLang === 'tr' ? 'DÜZENLEYEN / AUTHORITY' : 'AUTHORITY'}</span>
                          <span class="f-val">ROAMO APP</span>
                        </div>
                        <div class="passport-field-item">
                          <span class="f-label">${currentLang === 'tr' ? 'GEÇERLİLİK / VALID UNTIL' : 'VALID UNTIL'}</span>
                          <span class="f-val">${currentLang === 'tr' ? 'ÖMÜR BOYU' : 'LIFETIME'}</span>
                        </div>
                      </div>
                    </div>

                    <!-- Travel Stats Cards Row -->
                    <div class="passport-stats-cards-row">
                      <div class="passport-stat-card">
                        <span class="pstat-num">${stats.worldCountryCount}</span>
                        <span class="pstat-label">${currentLang === 'tr' ? 'Ülke' : 'Countries'}</span>
                      </div>
                      <div class="passport-stat-card">
                        <span class="pstat-num">${stats.worldCityCount}</span>
                        <span class="pstat-label">${currentLang === 'tr' ? 'Şehir' : 'Cities'}</span>
                      </div>
                      <div class="passport-stat-card">
                        <span class="pstat-num">${currentLang === 'tr' ? `%${stats.worldPercentage}` : `${stats.worldPercentage}%`}</span>
                        <span class="pstat-label">${currentLang === 'tr' ? 'Dünya' : 'World'}</span>
                      </div>
                      <div class="passport-stat-card">
                        <span class="pstat-num">${visitedCodes.length}</span>
                        <span class="pstat-label">${currentLang === 'tr' ? 'Damga' : 'Stamps'}</span>
                      </div>
                    </div>

                    <div class="passport-mrz-box">
                      <div class="passport-mrz-line">${escapeHtml(mrzLine1)}</div>
                      <div class="passport-mrz-line">${escapeHtml(mrzLine2)}</div>
                    </div>
                  </div>
                </div>

                <!-- SAYFA 2..M: Kullanıcı Vize Sayfaları (Gerçek Pasaport Vize Yaprağı) -->
                ${Array.from({ length: visaPagesCount }).map((_, vIdx) => {
                  const visa = userVisas[vIdx];
                  const isExpired = visa && visa.validUntil && today > visa.validUntil;
                  const isActive = visa && !isExpired;
                  const visaPageIndex = vIdx + 1;
                  const sheetIndex = 2 + vIdx;

                  const visaTypeLabels = {
                    schengen: { title: 'SCHENGENER STAATEN / SCHENGEN STATES', flag: '🇪🇺', color: '#1a4ca3' },
                    us: { title: 'UNITED STATES OF AMERICA', flag: '🇺🇸', color: '#b22234' },
                    uk: { title: 'UNITED KINGDOM - STANDARD VISITOR', flag: '🇬🇧', color: '#012169' },
                    canada: { title: 'CANADA - TEMPORARY RESIDENT VISA', flag: '🇨🇦', color: '#ff0000' },
                    japan: { title: 'JAPAN - SHORT STAY VISA', flag: '🇯🇵', color: '#bc002d' },
                    australia: { title: 'AUSTRALIA - VISITOR VISA (600)', flag: '🇦🇺', color: '#00008b' },
                    uae: { title: 'UNITED ARAB EMIRATES', flag: '🇦🇪', color: '#007a3d' },
                    other: { title: currentLang === 'tr' ? 'VİZE / VISA' : 'VISA', flag: '🌍', color: '#374151' }
                  };

                  if (!visa) {
                    // Empty visa page - add button
                    return `
                      <div class="passport-page-sheet passport-visa-sheet passport-visa-empty-sheet" data-page-index="${sheetIndex}">
                        <div class="passport-visa-leaf-bg">
                          <div class="passport-visa-guilloche-pattern"></div>
                        </div>
                        <div class="passport-visa-empty-content">
                          <div class="passport-visa-empty-icon">🛂</div>
                          <div class="passport-visa-empty-title">${currentLang === 'tr' ? 'Vize Sayfası' : 'Visa Page'}</div>
                          <p class="passport-visa-empty-desc">${currentLang === 'tr' ? 'Henüz vize eklenmedi. Sahip olduğunuz Schengen, ABD, İngiltere gibi vizeleri ekleyin — pasaportunuzda gerçek resmi vize gibi görünsün!' : 'No visas added yet. Add your Schengen, US, UK visas and they\'ll appear here as authentic-looking full-page visa stickers!'}</p>
                          <button type="button" class="passport-add-visa-btn" id="btn-passport-add-visa-empty">
                            <span>➕</span> <span>${currentLang === 'tr' ? 'Yeni Vize Ekle' : 'Add New Visa'}</span>
                          </button>
                        </div>
                        <div class="passport-page-sheet-footer">
                          <span>${escapeHtml(passportFooterTitle)}</span>
                          <span>${sheetIndex + 1}</span>
                        </div>
                      </div>
                    `;
                  }

                  const vTypeInfo = visaTypeLabels[(visa.visaType || '').toLowerCase()] || visaTypeLabels.other;
                  const entriesLabel = visa.entries === 'mult' ? 'MULT' : (visa.entries === '2' ? '02' : '01');
                  const durationLabel = visa.durationDays ? String(visa.durationDays).padStart(3, '0') : '090';
                  const visaNo = visa.visaNumber || '';
                  const visaFromFmt = formatDate(visa.validFrom || '');
                  const visaUntilFmt = formatDate(visa.validUntil || '');
                  const issuingLabel = visa.issuingCountry || (visa.visaType === 'schengen' ? 'DEUTSCHLAND' : '');
                  const hologramColor = isExpired ? '#9ca3af' : vTypeInfo.color;

                  const otherCountryObj = (visa.singleCountry ? WORLD_COUNTRIES.find(x => x.code === visa.singleCountry.toUpperCase()) : null) || null;
                  const otherCountryName = otherCountryObj ? getCountryDisplayName(otherCountryObj) : (visa.customCountryName || visa.singleCountry || '');

                  // Enhanced thematic visa metadata for authentic reproduction
                  const visaMetadata = {
                    schengen: {
                      countryCode: 'EU',
                      docTypeEyebrow: currentLang === 'tr' ? 'OFFICIAL VISA • VİZE • SCHENGEN VISUM' : 'OFFICIAL VISA • SCHENGEN VISUM',
                      docTitle: 'SCHENGENER STAATEN / SCHENGEN STATES',
                      consulate: issuingLabel
                        ? `${issuingLabel.toUpperCase()} GENERALKONSULAT`
                        : (currentLang === 'tr' ? 'DEUTSCHES GENERALKONSULAT · İSTANBUL' : 'DEUTSCHES GENERALKONSULAT'),
                      validFor: 'SCHENGENER STAATEN (SCHENGEN STATES)',
                      typeCode: 'C',
                      headerGrad: isExpired
                        ? 'linear-gradient(135deg, #4b5563 0%, #374151 100%)'
                        : 'linear-gradient(135deg, #10377a 0%, #1a4da6 50%, #0c2d66 100%)',
                      starsRing: '★★★★★★★★★★★★',
                      watermark: '🇪🇺',
                      stampColor: '#1e3a8a',
                      stampTop: 'BOTSCHAFT DEUTSCHLAND',
                      stampCenter: '🦅',
                      stampBottom: 'VISA SECTION',
                      flagSvg: `<svg viewBox="0 0 640 480" width="28" height="20" class="pv-header-flag-svg" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.4);"><path fill="#003399" d="M0 0h640v480H0z"/><g fill="#ffcc00" transform="translate(320 240) scale(18)"><circle cy="-6" r="1"/><circle cy="6" r="1"/><circle cx="-6" r="1"/><circle cx="6" r="1"/><circle cx="-3" cy="-5.2" r="1"/><circle cx="3" cy="-5.2" r="1"/><circle cx="-5.2" cy="-3" r="1"/><circle cx="5.2" cy="-3" r="1"/><circle cx="-5.2" cy="3" r="1"/><circle cx="5.2" cy="3" r="1"/><circle cx="-3" cy="5.2" r="1"/><circle cx="3" cy="5.2" r="1"/></g></svg>`
                    },
                    us: {
                      countryCode: 'USA',
                      docTypeEyebrow: currentLang === 'tr' ? 'NONIMMIGRANT VISA • VİZE' : 'NONIMMIGRANT VISA',
                      docTitle: 'UNITED STATES OF AMERICA',
                      consulate: isTurkishHome ? 'EMBASSY OF THE UNITED STATES · ANKARA' : 'U.S. DEPARTMENT OF STATE · CONSULAR SECTION',
                      validFor: 'UNITED STATES',
                      typeCode: 'R / B1-B2',
                      headerGrad: isExpired
                        ? 'linear-gradient(135deg, #4b5563 0%, #374151 100%)'
                        : 'linear-gradient(135deg, #7a1520 0%, #9e2330 50%, #5e0d16 100%)',
                      starsRing: '★★★★★',
                      watermark: '🦅',
                      stampColor: '#881337',
                      stampTop: 'DEPT OF STATE USA',
                      stampCenter: '🗽',
                      stampBottom: 'CONSULAR POST',
                      flagSvg: `<svg viewBox="0 0 7410 3900" width="28" height="20" class="pv-header-flag-svg" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.4);"><rect width="7410" height="3900" fill="#b22234"/><path d="M0 450h7410v300H0zM0 1050h7410v300H0zM0 1650h7410v300H0zM0 2250h7410v300H0zM0 2850h7410v300H0zM0 3450h7410v300H0z" fill="#fff"/><rect width="2964" height="2100" fill="#3c3b6e"/></svg>`
                    },
                    uk: {
                      countryCode: 'GBR',
                      docTypeEyebrow: 'ENTRY CLEARANCE • UK VISAS',
                      docTitle: 'UNITED KINGDOM',
                      consulate: 'UK VISAS & IMMIGRATION · BRITISH CONSULATE',
                      validFor: 'UNITED KINGDOM',
                      typeCode: 'V / C',
                      headerGrad: isExpired
                        ? 'linear-gradient(135deg, #4b5563 0%, #374151 100%)'
                        : 'linear-gradient(135deg, #091a42 0%, #153275 50%, #06112c 100%)',
                      starsRing: '✦ ✦ ✦',
                      watermark: '👑',
                      stampColor: '#0f172a',
                      stampTop: 'BRITISH EMBASSY',
                      stampCenter: '🦁',
                      stampBottom: 'BORDER FORCE',
                      flagSvg: `<svg viewBox="0 0 60 30" width="28" height="20" class="pv-header-flag-svg" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.4);"><clipPath id="suk"><path d="M0 0v30h60V0z"/></clipPath><g clip-path="url(#suk)"><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" stroke="#c8102e" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#c8102e" stroke-width="6"/></g></svg>`
                    },
                    canada: {
                      countryCode: 'CAN',
                      docTypeEyebrow: currentLang === 'tr' ? 'TEMPORARY RESIDENT VISA • VİZE' : 'TEMPORARY RESIDENT VISA',
                      docTitle: 'CANADA / IMMIGRATION',
                      consulate: 'EMBASSY OF CANADA · VISA SECTION',
                      validFor: 'CANADA',
                      typeCode: 'V-1',
                      headerGrad: isExpired
                        ? 'linear-gradient(135deg, #4b5563 0%, #374151 100%)'
                        : 'linear-gradient(135deg, #871414 0%, #b82323 50%, #630c0c 100%)',
                      starsRing: '🍁 🍁 🍁',
                      watermark: '🍁',
                      stampColor: '#991b1b',
                      stampTop: 'IMMIGRATION CANADA',
                      stampCenter: '🍁',
                      stampBottom: 'OFFICIAL VISA',
                      flagSvg: `<svg viewBox="0 0 1000 500" width="28" height="20" class="pv-header-flag-svg" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.4);"><rect fill="#d52b1e" width="1000" height="500"/><rect fill="#fff" x="250" width="500" height="500"/><path fill="#d52b1e" d="M500,75 L525,185 L565,160 L545,235 L615,245 L585,290 L610,320 L535,325 L525,350 L500,425 L475,350 L465,325 L390,320 L415,290 L385,245 L455,235 L435,160 L475,185 Z"/></svg>`
                    },
                    japan: {
                      countryCode: 'JPN',
                      docTypeEyebrow: 'JAPAN VISA • 日本国査証',
                      docTitle: 'JAPAN / SHORT STAY VISA',
                      consulate: isTurkishHome ? 'CONSULATE-GENERAL OF JAPAN · ISTANBUL' : 'MINISTRY OF FOREIGN AFFAIRS OF JAPAN',
                      validFor: 'JAPAN',
                      typeCode: 'AS-1',
                      headerGrad: isExpired
                        ? 'linear-gradient(135deg, #4b5563 0%, #374151 100%)'
                        : 'linear-gradient(135deg, #78091d 0%, #ab1733 50%, #540513 100%)',
                      starsRing: '🌸 🌸 🌸',
                      watermark: '⛩️',
                      stampColor: '#9f1239',
                      stampTop: 'EMBASSY OF JAPAN',
                      stampCenter: '🌸',
                      stampBottom: 'VISA SECTION',
                      flagSvg: `<svg viewBox="0 0 900 600" width="28" height="20" class="pv-header-flag-svg" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.4);"><rect fill="#fff" width="900" height="600"/><circle fill="#bc002d" cx="450" cy="300" r="180"/></svg>`
                    },
                    australia: {
                      countryCode: 'AUS',
                      docTypeEyebrow: 'COMMONWEALTH OF AUSTRALIA · VISA',
                      docTitle: 'AUSTRALIAN VISITOR VISA',
                      consulate: 'DEPARTMENT OF HOME AFFAIRS',
                      validFor: 'AUSTRALIA',
                      typeCode: 'SUBCLASS 600',
                      headerGrad: isExpired
                        ? 'linear-gradient(135deg, #4b5563 0%, #374151 100%)'
                        : 'linear-gradient(135deg, #00205b 0%, #003893 50%, #001845 100%)',
                      starsRing: '★ ★ ★',
                      watermark: '🦘',
                      stampColor: '#00205b',
                      stampTop: 'AUSTRALIAN EMBASSY',
                      stampCenter: '🦘',
                      stampBottom: 'HOME AFFAIRS',
                      flagSvg: `<span style="font-size:1.6rem;line-height:1;">🇦🇺</span>`
                    },
                    uae: {
                      countryCode: 'ARE',
                      docTypeEyebrow: 'UNITED ARAB EMIRATES · تأشيرة',
                      docTitle: 'UAE ENTRY PERMIT / VISA',
                      consulate: 'FEDERAL AUTHORITY FOR IDENTITY & CITIZENSHIP',
                      validFor: 'UNITED ARAB EMIRATES',
                      typeCode: 'TOURIST',
                      headerGrad: isExpired
                        ? 'linear-gradient(135deg, #4b5563 0%, #374151 100%)'
                        : 'linear-gradient(135deg, #00732f 0%, #111827 55%, #ce1126 100%)',
                      starsRing: '★ ★ ★',
                      watermark: '🦅',
                      stampColor: '#00732f',
                      stampTop: 'UAE IMMIGRATION',
                      stampCenter: '🇦🇪',
                      stampBottom: 'ENTRY PERMIT',
                      flagSvg: `<span style="font-size:1.6rem;line-height:1;">🇦🇪</span>`
                    },
                    other: {
                      countryCode: (visa.singleCountry || 'INT').toUpperCase().slice(0, 3),
                      docTypeEyebrow: (otherCountryName ? `${otherCountryName.toLocaleUpperCase(passportLocale)} · ` : '') + (currentLang === 'tr' ? 'OFFICIAL VISA • VİZE' : 'OFFICIAL VISA'),
                      docTitle: otherCountryName ? `${otherCountryName.toLocaleUpperCase(passportLocale)} VISA` : (vTypeInfo.title || 'INTERNATIONAL VISA'),
                      consulate: otherCountryName ? `EMBASSY / CONSULATE OF ${otherCountryName.toLocaleUpperCase(passportLocale)}` : (issuingLabel || 'CONSULAR SECTION'),
                      validFor: otherCountryName ? otherCountryName.toLocaleUpperCase(passportLocale) : (vTypeInfo.title || 'DESTINATION STATE'),
                      typeCode: 'V',
                      headerGrad: isExpired
                        ? 'linear-gradient(135deg, #4b5563 0%, #374151 100%)'
                        : 'linear-gradient(135deg, #1e2b37 0%, #34495e 50%, #151f28 100%)',
                      starsRing: '★ ★ ★',
                      watermark: (otherCountryObj && otherCountryObj.code !== 'IL' && otherCountryObj.flag) ? otherCountryObj.flag : '🌍',
                      stampColor: '#1e293b',
                      stampTop: otherCountryName ? `${otherCountryName.toLocaleUpperCase(passportLocale)} EMBASSY` : 'CONSULAR OFFICE',
                      stampCenter: (otherCountryObj && otherCountryObj.code !== 'IL' && otherCountryObj.flag) ? otherCountryObj.flag : '🏛️',
                      stampBottom: 'VISA SECTION',
                      flagSvg: (otherCountryObj && otherCountryObj.code !== 'IL' && otherCountryObj.flag) ? `<span style="font-size:1.6rem;line-height:1;">${escapeHtml(otherCountryObj.flag)}</span>` : `<span style="font-size:1.5rem;line-height:1;">🌍</span>`
                    }
                  };
                  const vMeta = visaMetadata[(visa.visaType || 'other').toLowerCase()] || visaMetadata.other;
                  const issuingCity = visa.issuingCity || (isTurkishHome ? (currentLang === 'tr' ? 'İSTANBUL' : 'ISTANBUL') : (homeCountryObj ? homeCountryUpper : 'CONSULATE'));
                  const issueDateFmt = formatDate(visa.issueDate || visa.validFrom || '');
                  const remarksText = visa.notes || (visa.visaType === 'schengen' ? (currentLang === 'tr' ? 'TOURISM · BİREYSEL TURİSTİK · NO WORK' : 'TOURISM · VISITOR · NO WORK') : (visa.visaType === 'us' ? 'B1/B2 · BUSINESS & PLEASURE' : 'TOURIST / VISITOR'));
                  const fullName = (profile.username || (currentLang === 'tr' ? 'GEZGİN' : 'TRAVELER')).toLocaleUpperCase(passportLocale);
                  const mrzVCode = (visaNo || 'D00000000').replace(/[^A-Z0-9]/g, '').padEnd(9, '<').slice(0, 9);
                  const mrzLine1V = `VN<${vMeta.countryCode.padEnd(3,'<').slice(0,3)}${safeUserUpper.slice(0,8)}<<${fullName.replace(/[^A-Z]/g,'').padEnd(16,'<').slice(0,16)}<<<<<<<<<<<<<<<<<<`.slice(0, 44);
                  const mrzLine2V = `${mrzVCode}0${passportMrzCountry}9501018${entriesLabel.slice(0,1)}${durationLabel}<<<<<<<<<<<<<<02`.slice(0, 44);

                  return `
                    <div class="passport-page-sheet passport-visa-sheet pv3-sheet" data-page-index="${sheetIndex}">
                      <!-- Background security watermark for passport page -->
                      <div class="pv3-page-security-bg"></div>

                      <!-- Discreet top management toolbar (outside the document!) -->
                      <div class="pv-sheet-toolbar">
                        <div class="pv-sheet-toolbar-left">
                          <span class="pv-toolbar-tag">🛂 ${currentLang === 'tr' ? 'VİZE' : 'VISA'} ${visaPageIndex} / ${visaPagesCount}</span>
                        </div>
                        <div class="pv-sheet-toolbar-right">
                          <button type="button" class="pv-action-chip pv2-btn-edit" data-visa-id="${escapeHtml(visa.id)}" title="${currentLang === 'tr' ? 'Vizeyi Düzenle' : 'Edit Visa'}">
                            <span>✏️</span> <span>${currentLang === 'tr' ? 'Düzenle' : 'Edit'}</span>
                          </button>
                          <button type="button" class="pv-action-chip danger pv2-btn-delete" data-visa-id="${escapeHtml(visa.id)}" title="${currentLang === 'tr' ? 'Vizeyi Sil' : 'Delete Visa'}">
                            <span>🗑️</span> <span>${currentLang === 'tr' ? 'Sil' : 'Delete'}</span>
                          </button>
                          <button type="button" class="pv-action-chip add-btn passport-add-visa-btn small" data-add-after="${escapeHtml(visa.id)}" title="${currentLang === 'tr' ? 'Yeni Vize Ekle' : 'Add Visa'}">
                            <span>➕</span> <span>${currentLang === 'tr' ? 'Yeni Ekle' : 'Add'}</span>
                          </button>
                        </div>
                      </div>

                      <!-- === THE PHYSICAL VISA VIGNETTE / STICKER === -->
                      <div class="pv-vignette ${isExpired ? 'is-expired' : ''}">
                        <!-- Security background pattern layer -->
                        <div class="pv-vignette-bg">
                          <div class="pv-guilloche-canvas"></div>
                          <div class="pv-center-watermark">${escapeHtml(vMeta.watermark)}</div>
                          <div class="pv-microtext-overlay">SCHENGENSTATES•ETATSSCHENGEN•SCHENGENERSTAATEN•EUROPEANUNION•OFFICIALDOCUMENT•</div>
                        </div>

                        <!-- Header bar -->
                        <div class="pv-header" style="background:${vMeta.headerGrad};">
                          <div class="pv-header-emblem-col">
                            ${vMeta.flagSvg}
                            ${vMeta.starsRing ? `<span class="pv-stars-ring">${vMeta.starsRing}</span>` : ''}
                          </div>
                          <div class="pv-header-title-col">
                            <div class="pv-doc-type-eyebrow">${escapeHtml(vMeta.docTypeEyebrow)}</div>
                            <div class="pv-doc-title">${escapeHtml(vMeta.docTitle)}</div>
                            <div class="pv-doc-consulate">${escapeHtml(vMeta.consulate)}</div>
                          </div>
                          <div class="pv-header-serial-col">
                            <div class="pv-serial-num">${escapeHtml(visaNo)}</div>
                            <div class="pv-status-indicator ${isActive ? 'active' : 'expired'}">
                              <span class="pv-status-pip"></span>
                              <span>${isActive ? (currentLang === 'tr' ? 'GEÇERLİ' : 'VALID') : (currentLang === 'tr' ? 'SÜRESİ DOLDU' : 'EXPIRED')}</span>
                            </div>
                          </div>
                        </div>

                        <!-- Holographic Kinegram Ribbon -->
                        <div class="pv-kinegram-ribbon">
                          <div class="pv-kinegram-inner">
                            <span>★ ${escapeHtml(vMeta.countryCode)} ★ VISA ★ SECURITY FEATURE ★ ICAO DOC 9303 ★ HOLOGRAPHIC ★ ★</span>
                          </div>
                        </div>

                        <!-- Sticker Body: Photo + Stamps (Left) & Full Official Fields Grid (Right) -->
                        <div class="pv-body">
                          <div class="pv-photo-col">
                            <div class="pv-photo-box">
                              ${sanitizePhotoUrl(profile.photoUrl) 
                                ? `<img src="${sanitizePhotoUrl(profile.photoUrl)}" alt="" class="pv-photo-img"/>`
                                : `<div class="pv-avatar-fallback">${escapeHtml(profile.avatar || '🧭')}</div>`
                              }
                              <div class="pv-photo-label">${currentLang === 'tr' ? 'FOTOĞRAF / PHOTO' : 'PHOTO'}</div>
                            </div>

                            <!-- Consular Ink Stamp (Overlapping corner of photo) -->
                            <div class="pv-consular-stamp" style="--stamp-color:${vMeta.stampColor};">
                              <div class="pv-stamp-outer-ring">
                                <div class="pv-stamp-inner-ring">
                                  <div class="pv-stamp-top-text">${escapeHtml(vMeta.stampTop)}</div>
                                  <div class="pv-stamp-center-icon">${escapeHtml(vMeta.stampCenter)}</div>
                                  <div class="pv-stamp-bot-text">${escapeHtml(vMeta.stampBottom)}</div>
                                </div>
                              </div>
                            </div>

                            <!-- 2D DataMatrix Security Chip Badge -->
                            <div class="pv-datamatrix-box">
                              <svg class="pv-datamatrix-svg" viewBox="0 0 32 32" width="28" height="28">
                                <rect width="32" height="32" fill="#fff" rx="2"/>
                                <path d="M2,2 h28 v2 h-28 z M2,4 h2 v24 h-2 z M30,4 h-2 v24 h2 z M2,28 h28 v2 h-28 z M6,6 h4 v4 h-4 z M14,6 h2 v4 h-2 z M18,6 h4 v2 h-4 z M24,6 h2 v4 h-2 z M6,12 h2 v2 h-2 z M10,12 h6 v2 h-6 z M18,12 h2 v4 h-2 z M22,12 h4 v2 h-4 z M6,16 h4 v2 h-4 z M12,16 h2 v4 h-2 z M16,16 h4 v2 h-4 z M24,16 h2 v2 h-2 z M6,20 h2 v4 h-2 z M10,20 h4 v2 h-4 z M16,20 h2 v2 h-2 z M20,20 h6 v4 h-6 z M10,24 h2 v2 h-2 z M14,24 h4 v2 h-4 z" fill="#1e293b"/>
                              </svg>
                              <span class="pv-datamatrix-label">ICAO 9303</span>
                            </div>
                          </div>

                          <div class="pv-fields-col">
                            <!-- Row 1: Valid For -->
                            <div class="pv-field-block">
                              <div class="pv-label">[1] GÜLTIG FÜR / VALID FOR / VALABLE POUR</div>
                              <div class="pv-value pv-val-hero">${escapeHtml(vMeta.validFor)}</div>
                            </div>

                            <!-- Row 2: Valid From -> Valid Until -->
                            <div class="pv-field-row">
                              <div class="pv-field-block">
                                <div class="pv-label">[2] VOM / FROM</div>
                                <div class="pv-value pv-val-date">${escapeHtml(visaFromFmt)}</div>
                              </div>
                              <div class="pv-field-block">
                                <div class="pv-label">[3] BIS / UNTIL</div>
                                <div class="pv-value pv-val-date ${isExpired ? 'expired-text' : ''}">${escapeHtml(visaUntilFmt)}</div>
                              </div>
                            </div>

                            <!-- Row 3: Type, Entries, Duration -->
                            <div class="pv-field-row-3">
                              <div class="pv-field-block">
                                <div class="pv-label">[4] ART / TYPE</div>
                                <div class="pv-value pv-val-code">${escapeHtml(vMeta.typeCode)}</div>
                              </div>
                              <div class="pv-field-block">
                                <div class="pv-label">[5] ENTRIES</div>
                                <div class="pv-value pv-val-code pv-accent-code">${escapeHtml(entriesLabel)}</div>
                              </div>
                              <div class="pv-field-block">
                                <div class="pv-label">[6] DURATION</div>
                                <div class="pv-value pv-val-code">${escapeHtml(durationLabel)} <span class="pv-unit">${currentLang === 'tr' ? 'GÜN' : 'DAYS'}</span></div>
                              </div>
                            </div>

                            <!-- Row 4: Issued In, Date -->
                            <div class="pv-field-row">
                              <div class="pv-field-block">
                                <div class="pv-label">[7] AUSGESTELLT IN / ISSUED IN</div>
                                <div class="pv-value">${escapeHtml(issuingCity)}</div>
                              </div>
                              <div class="pv-field-block">
                                <div class="pv-label">[8] AM / ON</div>
                                <div class="pv-value">${escapeHtml(issueDateFmt)}</div>
                              </div>
                            </div>

                            <!-- Row 5: Passport No, Name -->
                            <div class="pv-field-row">
                              <div class="pv-field-block">
                                <div class="pv-label">[9] PASSNUMMER / PASSPORT NO</div>
                                <div class="pv-value pv-val-mono">${escapeHtml(passportNo)}</div>
                              </div>
                              <div class="pv-field-block">
                                <div class="pv-label">[10] NAME / SURNAME, NAME</div>
                                <div class="pv-value pv-val-bold">${escapeHtml(fullName)}</div>
                              </div>
                            </div>

                            <!-- Row 6: Remarks -->
                            <div class="pv-field-block">
                              <div class="pv-label">[11] ANMERKUNGEN / REMARKS</div>
                              <div class="pv-value pv-val-remarks">${escapeHtml(remarksText)}</div>
                            </div>
                          </div>
                        </div>

                        <!-- Barcode & Security Microband -->
                        <div class="pv-security-footer-row">
                          <div class="pv-barcode-visual">
                            <div class="pv-barcode-bars"></div>
                            <span class="pv-barcode-txt">AUT-SEC-${mrzVCode}</span>
                          </div>
                          <div class="pv-security-legal-note">
                            <span>VALID ONLY WITH OFFICIAL PASSPORT</span>
                            ${currentLang === 'tr' ? '<span>SADECE RESMİ PASAPORT İLE BİRLİKTE GEÇERLİDİR</span>' : ''}
                          </div>
                        </div>

                        <!-- Machine Readable Zone (MRZ) -->
                        <div class="pv-mrz-band">
                          <div class="pv-mrz-code-line">${escapeHtml(mrzLine1V)}</div>
                          <div class="pv-mrz-code-line">${escapeHtml(mrzLine2V)}</div>
                        </div>

                        <!-- Expired Stamp Overlay -->
                        ${isExpired ? `<div class="pv-expired-stamp-overlay"><span>EXPIRED</span>${currentLang === 'tr' ? '<span>SÜRESİ DOLDU</span>' : ''}</div>` : ''}
                      </div>

                      <div class="passport-page-sheet-footer">
                        <span>${escapeHtml(passportFooterTitle)}</span>
                        <span>${sheetIndex + 1}</span>
                      </div>
                    </div>
                  `;
                }).join('')}

                <!-- SAYFA M+1..N: Airbnb Tarzı Ülkeye Özel Mühürler & Damgalar -->
                ${Array.from({ length: stampPagesCount }).map((_, pageIdx) => {
                  const sliceStart = pageIdx * 4;
                  const pageCodes = visitedCodes.slice(sliceStart, sliceStart + 4);
                  const stampSheetIndex = 2 + visaPagesCount + pageIdx;
                  const pageNum = stampSheetIndex + 1;

                  return `
                    <div class="passport-page-sheet passport-stamp-page-sheet" data-page-index="${stampSheetIndex}">
                      <div class="passport-stamps-header">
                        <span class="p-title">✈️ ${currentLang === 'tr' ? 'MÜHÜRLER & RESMİ DAMGALAR' : 'STAMPS & SEALS'}</span>
                        <span class="p-count">${currentLang === 'tr' ? 'Sayfa' : 'Page'} ${pageNum} / ${totalPages}</span>
                      </div>

                      ${pageCodes.length > 0 ? `
                        <div class="passport-stamps-grid-2x2">
                          ${pageCodes.map((cCode, sIdx) => {
                            const globalIdx = sliceStart + sIdx;
                            const country = WORLD_COUNTRIES.find(c => c.code === cCode) || { code: cCode, name: cCode, flag: '🌍' };
                            const cName = getCountryDisplayName(country);
                            const visit = storageData.worldVisits?.[cCode] || {};
                            const visitsList = (Array.isArray(visit.visits) && visit.visits.length > 0) ? visit.visits : [visit];
                            const visitCount = visitsList.length;
                            const featuredIdx = (typeof visit.featuredVisitIndex === 'number' && visitsList[visit.featuredVisitIndex]) ? visit.featuredVisitIndex : 0;
                            const activeVisit = visitsList[featuredIdx] || visit;
                            
                            // If user didn't enter visit date, default to marked date or today
                            const rawEntryDate = activeVisit.entryDate || activeVisit.date || activeVisit.markedAt || visit.entryDate || visit.date || todayStr;
                            const entryDate = formatDate(rawEntryDate);
                            const defaultTrans = cCode === 'TR' ? 'car' : 'flight';
                            const entryTrans = transportIcons[activeVisit.entryTransport || defaultTrans] || '✈️';

                            // Always provide paired exit stamp (calculated realistic departure if not set)
                            const rawExitDate = activeVisit.exitDate || visit.exitDate || computeExitDateStr(rawEntryDate, cCode, globalIdx);
                            const exitDate = formatDate(rawExitDate);
                            const exitTrans = transportIcons[activeVisit.exitTransport] || entryTrans;

                            const stampStyle = getCountryStampStyle(cCode, globalIdx);
                            const stampCountryName = (cName || stampStyle.label || cCode).toUpperCase();

                            return `
                              <div class="passport-stamp-cell ${visitCount > 1 ? 'has-multi-visits' : ''}" data-ccode="${cCode}" title="${visitCount > 1 ? (currentLang === 'tr' ? `${visitCount} farklı seyahat — Damgaları görmek ve seçmek için tıkla` : `${visitCount} visits — Click to inspect and select stamp`) : (currentLang === 'tr' ? 'Damgayı yakından incele' : 'Inspect stamp')}">
                                ${visitCount > 1 ? `
                                  <div class="stamp-multiplier-badge" data-ccode="${cCode}" title="${visitCount} ${currentLang === 'tr' ? 'farklı ziyaret' : 'visits'}">
                                    <span class="multiplier-x">x</span><span class="multiplier-num">${visitCount}</span>
                                  </div>
                                ` : ''}

                                <!-- Giriş Damgası (İkonik Mimari Simge ile) -->
                                <div class="stamp-seal-item ${stampStyle.shape}" style="--stamp-ink:${stampStyle.ink};color:${stampStyle.ink};border-color:${stampStyle.ink};transform:rotate(${stampStyle.rotation}deg);">
                                  <div class="stamp-seal-inner-frame">
                                    <div class="stamp-seal-top-bar">
                                      <span class="stamp-seal-tag">${cCode}</span>
                                      <span class="stamp-seal-action">${currentLang === 'tr' ? 'GİRİŞ' : 'ENTRY'}</span>
                                      <span class="stamp-seal-star">★</span>
                                    </div>
                                    <div class="stamp-landmark-art" style="color:${stampStyle.ink};">
                                      ${stampStyle.landmarkSvg}
                                    </div>
                                    <div class="stamp-seal-country-name">${escapeHtml(stampCountryName)}</div>
                                    <div class="stamp-seal-bottom-row">
                                      <span class="stamp-transport-icon">${entryTrans}</span>
                                      <span class="stamp-seal-date-box">${entryDate}</span>
                                    </div>
                                  </div>
                                </div>

                                <!-- Çıkış Damgası (Resmi Sınır Çıkış Mührü) -->
                                <div class="stamp-seal-item exit-mini" style="--stamp-ink:${stampStyle.ink};color:${stampStyle.ink};border-color:${stampStyle.ink};transform:rotate(${stampStyle.rotation * -0.6}deg);">
                                  <div class="stamp-seal-inner-frame">
                                    <div class="stamp-seal-top-bar">
                                      <span class="stamp-seal-tag">${cCode}</span>
                                      <span class="stamp-seal-action">${currentLang === 'tr' ? 'ÇIKIŞ' : 'EXIT'}</span>
                                    </div>
                                    <div class="stamp-seal-bottom-row">
                                      <span class="stamp-transport-icon">${exitTrans}</span>
                                      <span class="stamp-seal-date-box">${exitDate}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            `;
                          }).join('')}
                        </div>
                      ` : `
                        <div class="passport-empty-stamps">
                          <div class="empty-icon">🛂</div>
                          <p>${currentLang === 'tr' ? 'Henüz damga basılmadı. Haritada bir ülkeye tıklayıp "Gittim" olarak işaretlediğinde o ülkeye özel Airbnb tarzı resmi sınır kapısı damgası bu sayfaya otomatik mühürlenecek!' : 'No stamps yet. Mark a country as visited on the map and its custom passport seal will be automatically stamped here!'}</p>
                        </div>
                      `}

                      <div class="passport-page-sheet-footer">
                        <span>${escapeHtml(passportFooterTitle)}</span>
                        <span>${pageNum}</span>
                      </div>
                    </div>
                  `;
                }).join('')}

              </div>
            </div>
          </div>

          <!-- Passport Booklet Navigation & Dots (Positioned at bottom) -->
          <div class="passport-booklet-nav">
            <div class="booklet-page-pill">
              <button type="button" class="booklet-turn-arrow-btn" id="passport-btn-prev" aria-label="${currentLang === 'tr' ? 'Önceki Sayfa' : 'Previous Page'}">◀</button>
              <span class="booklet-pill-badge" id="passport-cur-page-num">1 / ${totalPages}</span>
              <span class="booklet-pill-sep">•</span>
              <span class="booklet-pill-label" id="passport-page-label">${currentLang === 'tr' ? 'Pasaport Kapağı' : 'Passport Cover'}</span>
              <button type="button" class="booklet-turn-arrow-btn" id="passport-btn-next" aria-label="${currentLang === 'tr' ? 'Sonraki Sayfa' : 'Next Page'}">▶</button>
            </div>
            <div class="passport-dots-row" id="passport-dots-row">
              ${Array.from({ length: totalPages }).map((_, i) => `
                <button type="button" class="passport-dot-btn ${i === 0 ? 'active' : ''}" data-page="${i}" aria-label="${currentLang === 'tr' ? 'Sayfa' : 'Page'} ${i + 1}"></button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Carousel Navigation & Drag Engine
    let currentPage = Math.max(0, Math.min(totalPages - 1, initialPageIndex));
    const track = modal.querySelector('#passport-track');
    const curNumEl = modal.querySelector('#passport-cur-page-num');
    const pageLabelEl = modal.querySelector('#passport-page-label');
    const dotBtns = modal.querySelectorAll('.passport-dot-btn');
    const viewport = modal.querySelector('#passport-viewport');

    function updatePageUI(index, animate = true) {
      currentPage = Math.max(0, Math.min(totalPages - 1, index));
      if (track) {
        track.style.transition = animate ? 'transform 0.42s cubic-bezier(0.2, 0.9, 0.3, 1)' : 'none';
        track.style.transform = `translateX(-${currentPage * 100}%)`;
      }
      const sheets = modal.querySelectorAll('.passport-page-sheet');
      sheets.forEach((sheet, i) => {
        sheet.classList.remove('page-active', 'page-prev-sheet', 'page-next-sheet');
        if (i === currentPage) sheet.classList.add('page-active');
        else if (i < currentPage) sheet.classList.add('page-prev-sheet');
        else sheet.classList.add('page-next-sheet');
      });
      if (curNumEl) curNumEl.textContent = `${currentPage + 1} / ${totalPages}`;
      if (pageLabelEl) {
        if (currentPage === 0) {
          pageLabelEl.textContent = currentLang === 'tr' ? 'Pasaport Kapağı' : 'Passport Cover';
        } else if (currentPage === 1) {
          pageLabelEl.textContent = currentLang === 'tr' ? 'Biyometrik Kimlik' : 'Biometric ID';
        } else if (currentPage < 2 + visaPagesCount) {
          const vIdx = currentPage - 1;
          pageLabelEl.textContent = currentLang === 'tr' ? `Vize ${vIdx} / ${visaPagesCount}` : `Visa ${vIdx} / ${visaPagesCount}`;
        } else {
          const stampIdx = currentPage - (1 + visaPagesCount);
          pageLabelEl.textContent = `${currentLang === 'tr' ? 'Damgalar' : 'Stamps'} (${currentLang === 'tr' ? 'Sayfa' : 'Page'} ${stampIdx})`;
        }
      }
      dotBtns.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentPage);
      });
      const prevBtn = modal.querySelector('#passport-btn-prev');
      const nextBtn = modal.querySelector('#passport-btn-next');
      if (prevBtn) prevBtn.style.opacity = currentPage === 0 ? '0.35' : '1';
      if (nextBtn) nextBtn.style.opacity = currentPage === totalPages - 1 ? '0.35' : '1';
    }

    // Always initialize UI state on mount
    updatePageUI(currentPage, false);

    modal.querySelector('#passport-btn-prev')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (currentPage > 0) updatePageUI(currentPage - 1);
    });

    modal.querySelector('#passport-btn-next')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (currentPage < totalPages - 1) updatePageUI(currentPage + 1);
    });

    // "Pasaportu Aç" action on cover sheet
    modal.querySelector('#btn-open-passport-book')?.addEventListener('click', (e) => {
      e.stopPropagation();
      updatePageUI(1);
    });

    modal.querySelector('.passport-cover-sheet')?.addEventListener('click', (e) => {
      if (stampTapMoved) return;
      if (currentPage === 0 && !e.target.closest('#btn-open-passport-book')) {
        updatePageUI(1);
      }
    });

    dotBtns.forEach(dot => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        const p = parseInt(dot.dataset.page, 10);
        if (!isNaN(p)) updatePageUI(p);
      });
    });

    // Unified Pointer Events (Touch, Mouse, Pen) Drag Engine
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let currentDeltaX = 0;
    let isHorizontalDrag = null;
    let activePointerId = null;
    let stampTapMoved = false;

    const onPointerDown = (e) => {
      if (totalPages <= 1) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // Do not initiate drag or capture pointer if user tapped an interactive control
      if (e.target.closest('button, a, input, select, textarea, [role="button"], .passport-add-visa-btn, .passport-visa-edit-btn, .passport-visa-delete-btn, .passport-dot-btn, .booklet-turn-arrow-btn, .passport-action-btn')) {
        return;
      }
      stampTapMoved = false;
      isDragging = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      currentDeltaX = 0;
      isHorizontalDrag = null;
    };

    const onPointerMove = (e) => {
      if (!isDragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        stampTapMoved = true;
      }

      if (isHorizontalDrag === null) {
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          isHorizontalDrag = Math.abs(dx) >= Math.abs(dy);
          if (isHorizontalDrag) {
            try {
              viewport.setPointerCapture(activePointerId);
            } catch {}
            if (track) track.style.transition = 'none';
            if (viewport) viewport.classList.add('is-dragging');
          }
        }
      }

      if (!isHorizontalDrag) return;

      if (e.cancelable) e.preventDefault();

      let effectiveDelta = dx;
      if ((currentPage === 0 && dx > 0) || (currentPage === totalPages - 1 && dx < 0)) {
        effectiveDelta = dx * 0.32;
      }

      currentDeltaX = effectiveDelta;
      if (track) {
        track.style.transform = `translateX(calc(-${currentPage * 100}% + ${effectiveDelta}px))`;
      }
    };

    const onPointerUp = (e) => {
      if (!isDragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      isDragging = false;
      const capturedId = activePointerId;
      activePointerId = null;

      if (viewport) {
        viewport.classList.remove('is-dragging');
        if (capturedId !== null) {
          try {
            viewport.releasePointerCapture(capturedId);
          } catch {}
        }
      }

      const threshold = 32;
      let targetPage = currentPage;

      if (isHorizontalDrag && Math.abs(currentDeltaX) > threshold) {
        if (currentDeltaX < -threshold && currentPage < totalPages - 1) {
          targetPage = currentPage + 1;
        } else if (currentDeltaX > threshold && currentPage > 0) {
          targetPage = currentPage - 1;
        }
      }

      updatePageUI(targetPage, true);
      currentDeltaX = 0;
      isHorizontalDrag = null;

      if (stampTapMoved) {
        setTimeout(() => { stampTapMoved = false; }, 350);
      }
    };

    viewport?.addEventListener('pointerdown', onPointerDown);
    viewport?.addEventListener('pointermove', onPointerMove);
    viewport?.addEventListener('pointerup', onPointerUp);
    viewport?.addEventListener('pointercancel', onPointerUp);

    const handleKeyNav = (e) => {
      if (e.key === 'ArrowLeft' && currentPage > 0) {
        updatePageUI(currentPage - 1);
      } else if (e.key === 'ArrowRight' && currentPage < totalPages - 1) {
        updatePageUI(currentPage + 1);
      }
    };
    document.addEventListener('keydown', handleKeyNav);

    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (document.querySelector('.passport-visa-form-overlay, .passport-stamps-zoom-overlay')) return;
        closeModal();
      }
    };
    document.addEventListener('keydown', handleEsc);

    const closeModal = () => {
      viewport?.removeEventListener('pointerdown', onPointerDown);
      viewport?.removeEventListener('pointermove', onPointerMove);
      viewport?.removeEventListener('pointerup', onPointerUp);
      viewport?.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('keydown', handleEsc);
      document.removeEventListener('keydown', handleKeyNav);
      modal.remove();
    };

    modal.querySelector('#passport-close-btn').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    // Download PNG using html-to-image on the active page sheet
    modal.querySelector('#btn-download-passport')?.addEventListener('click', async () => {
      const activeSheet = track?.children[currentPage] || document.getElementById('traveler-passport-canvas');
      if (!activeSheet) return;
      try {
        const dataUrl = await toPng(activeSheet, { quality: 0.95, pixelRatio: 2 });
        const cleanName = (profile.username || 'Gezgin').replace(/[^a-zA-Z0-9_\-\u00C0-\u017F]/g, '_');
        const passportFileName = currentLang === 'tr'
          ? `Roamo-Pasaportum-${cleanName}-Sayfa${currentPage + 1}.png`
          : `Roamo-Passport-${cleanName}-Page${currentPage + 1}.png`;
        const res = await exportPngDataUrl(dataUrl, passportFileName, {
          shareTitle: currentLang === 'tr' ? 'Sanal Roamo Pasaportum' : 'My Virtual Roamo Passport',
          mode: 'download'
        });
        if (res.cancelled) return;
        if (res.ok === false) throw new Error('PASSPORT_EXPORT_FAILED');
        showExportToast(res.savedToGallery
          ? (currentLang === 'tr' ? '✓ Pasaport Galeriye (Pictures/Roamo) kaydedildi!' : '✓ Passport saved to Gallery (Pictures/Roamo)!')
          : (currentLang === 'tr' ? '✓ Pasaport görseli indirildi!' : '✓ Passport image downloaded!'));
      } catch (err) {
        console.error('Passport generation error', err);
        showAppToast(currentLang === 'tr' ? 'Pasaport görseli oluşturulurken bir hata oluştu.' : 'Error generating passport image.', { type: 'error' });
      }
    });

    // Share API
    modal.querySelector('#btn-share-passport')?.addEventListener('click', async () => {
      const activeSheet = track?.children[currentPage] || document.getElementById('traveler-passport-canvas');
      if (!activeSheet || (!navigator.share && !hasNativeFileBridge())) return;
      try {
        const dataUrl = await toPng(activeSheet, { quality: 0.95, pixelRatio: 2 });
        if (hasNativeFileBridge()) {
          const nativeRes = await exportPngDataUrl(dataUrl, currentLang === 'tr' ? 'roamo-pasaportum.png' : 'roamo-passport.png', {
            shareTitle: `${profile.username} - Roamo`,
            mode: 'share'
          });
          if (nativeRes.ok) return;
        }
        const blob = dataUrlToBlob(dataUrl);
        const file = new File([blob], currentLang === 'tr' ? 'roamo-pasaportum.png' : 'roamo-passport.png', { type: 'image/png' });
        const passportShareTitle = currentLang === 'tr'
          ? `${profile.username} - Sanal Roamo Pasaportu`
          : `${profile.username} - Virtual Roamo Passport`;
        const passportShareText = currentLang === 'tr'
          ? 'Damgalarımı ve gezdiğim ülkeleri incele! 🛂✈️'
          : 'Check out my passport stamps and visited countries! 🛂✈️';
        if (navigator.canShare && !navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: passportShareTitle,
            text: passportShareText,
            url: window.location.href
          });
        } else {
          await navigator.share({
            title: passportShareTitle,
            text: passportShareText,
            files: [file]
          });
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Share error', err);
        }
      }
    });

    // ─── Visa Form Logic ───────────────────────────────────────────────────

    function openVisaFormModal(existingVisa) {
      trackScreenView('Visa Manager', 'Visa Manager');
      const isEdit = !!existingVisa;
      const lang = currentLang;
      const formDialog = document.createElement('div');
      formDialog.className = 'passport-visa-form-overlay';
      const schengenPairs = [
        ['DEUTSCHLAND', 'DE', 'Germany'],
        ['AUSTRIA', 'AT', 'Austria'],
        ['BELGIUM', 'BE', 'Belgium'],
        ['BULGARIA', 'BG', 'Bulgaria'],
        ['CZECHIA', 'CZ', 'Czechia'],
        ['DENMARK', 'DK', 'Denmark'],
        ['ESTONIA', 'EE', 'Estonia'],
        ['FINLAND', 'FI', 'Finland'],
        ['FRANCE', 'FR', 'France'],
        ['CROATIA', 'HR', 'Croatia'],
        ['NETHERLANDS', 'NL', 'Netherlands'],
        ['SPAIN', 'ES', 'Spain'],
        ['SWEDEN', 'SE', 'Sweden'],
        ['SWITZERLAND', 'CH', 'Switzerland'],
        ['ITALY', 'IT', 'Italy'],
        ['ICELAND', 'IS', 'Iceland'],
        ['LATVIA', 'LV', 'Latvia'],
        ['LIECHTENSTEIN', 'LI', 'Liechtenstein'],
        ['LITHUANIA', 'LT', 'Lithuania'],
        ['LUXEMBOURG', 'LU', 'Luxembourg'],
        ['HUNGARY', 'HU', 'Hungary'],
        ['MALTA', 'MT', 'Malta'],
        ['NORWAY', 'NO', 'Norway'],
        ['POLAND', 'PL', 'Poland'],
        ['PORTUGAL', 'PT', 'Portugal'],
        ['ROMANIA', 'RO', 'Romania'],
        ['SLOVAKIA', 'SK', 'Slovakia'],
        ['SLOVENIA', 'SI', 'Slovenia'],
        ['GREECE', 'GR', 'Greece']
      ];
      const allWorldSorted = WORLD_COUNTRIES.slice().sort((a, b) => getCountryDisplayName(a).localeCompare(getCountryDisplayName(b), lang === 'tr' ? 'tr' : 'en'));

      const typeList = [
        { value: 'schengen', label: 'Schengen', flagHtml: getCountryFlagHtml('EU') },
        { value: 'us', label: lang === 'tr' ? 'ABD (B1/B2)' : 'USA (B1/B2)', flagHtml: getCountryFlagHtml('US') },
        { value: 'uk', label: lang === 'tr' ? 'İngiltere / UK' : 'United Kingdom', flagHtml: getCountryFlagHtml('GB') },
        { value: 'canada', label: lang === 'tr' ? 'Kanada' : 'Canada', flagHtml: getCountryFlagHtml('CA') },
        { value: 'japan', label: lang === 'tr' ? 'Japonya' : 'Japan', flagHtml: getCountryFlagHtml('JP') },
        { value: 'australia', label: lang === 'tr' ? 'Avustralya' : 'Australia', flagHtml: getCountryFlagHtml('AU') },
        { value: 'uae', label: lang === 'tr' ? 'BAE / UAE' : 'UAE', flagHtml: getCountryFlagHtml('AE') },
        { value: 'other', label: lang === 'tr' ? 'Diğer Ülke' : 'Other Country', flagHtml: '<span style="font-size:1.15rem;line-height:1;">🌐</span>' }
      ];

      const issuingList = schengenPairs.map(([code, isoCode, fallbackEn]) => {
        const cObj = WORLD_COUNTRIES.find(c => c.code === isoCode);
        const label = cObj ? getCountryDisplayName(cObj) : fallbackEn;
        return {
          value: code,
          label,
          flagHtml: getCountryFlagHtml(isoCode, cObj?.flag || '🇪🇺')
        };
      });

      const singleCountryList = allWorldSorted.map(c => ({
        value: c.code,
        label: `${getCountryDisplayName(c)} (${c.code})`,
        flagHtml: getCountryFlagHtml(c.code)
      }));

      const eBtn = (val, label, cond) => '<button type="button" class="visa-entry-btn' + (cond ? ' active' : '') + '" data-val="' + val + '">' + label + '</button>';
      const dBtn = (val, label, cond) => '<button type="button" class="visa-entry-btn' + (cond ? ' active' : '') + '" data-dur="' + val + '">' + label + '</button>';
      const hasCustomDur = existingVisa?.durationDays && ![30,90,180].includes(existingVisa.durationDays);

      formDialog.innerHTML =
        '<div class="passport-visa-form-dialog">' +
          '<div class="passport-visa-form-header">' +
            '<h3>' + (isEdit ? (lang==='tr'?'✏️ Vizeyi Düzenle':'✏️ Edit Visa') : (lang==='tr'?'➕ Yeni Vize Ekle':'➕ Add New Visa')) + '</h3>' +
            '<button type="button" class="visa-form-close-btn">&times;</button>' +
          '</div>' +
          '<div class="passport-visa-form-body">' +
            '<div class="visa-form-field">' +
              '<label>' + (lang==='tr'?'Vize Türü':'Visa Type') + '</label>' +
              '<div id="vf-type-container"></div>' +
            '</div>' +
            '<div class="visa-form-field" id="vf-issuing-wrap">' +
              '<label>' + (lang==='tr'?'Veren Ülke':'Issuing Country') + '</label>' +
              '<div id="vf-issuing-container"></div>' +
            '</div>' +
            '<div class="visa-form-field" id="vf-single-country-wrap" style="display:none;">' +
              '<label>' + (lang==='tr'?'Ülke Seçin':'Select Country') + '</label>' +
              '<div id="vf-single-country-container"></div>' +
            '</div>' +
            '<div class="visa-form-field">' +
              '<label>' + (lang==='tr'?'Giriş Hakkı':'Entry Type') + '</label>' +
              '<div class="visa-form-entry-btns">' +
                eBtn('mult','MULT', !existingVisa || existingVisa?.entries==='mult') +
                eBtn('2','02', existingVisa?.entries==='2') +
                eBtn('1','01', existingVisa?.entries==='1') +
              '</div>' +
              '<input type="hidden" id="vf-entries" value="' + escapeHtml(existingVisa?.entries||'mult') + '">' +
            '</div>' +
            '<div class="visa-form-field">' +
              '<label>' + (lang==='tr'?'Kalış Süresi (Gün)':'Duration (Days)') + '</label>' +
              '<div class="visa-form-entry-btns">' +
                dBtn('30','30', existingVisa?.durationDays===30) +
                dBtn('90','90', !existingVisa || existingVisa?.durationDays===90) +
                dBtn('180','180', existingVisa?.durationDays===180) +
                dBtn('custom', lang==='tr'?'Özel':'Custom', hasCustomDur) +
              '</div>' +
              '<input type="number" class="visa-form-input" id="vf-duration-custom" min="1" max="365" value="' + (hasCustomDur?escapeHtml(existingVisa.durationDays):'') + '" style="display:' + (hasCustomDur?'block':'none') + ';margin-top:8px;">' +
              '<input type="hidden" id="vf-duration" value="' + escapeHtml(existingVisa?.durationDays||90) + '">' +
            '</div>' +
            '<div class="visa-form-row-2col">' +
              '<div class="visa-form-field"><label>' + (lang==='tr'?'Başlangıç Tarihi':'Valid From') + '</label><input type="date" class="visa-form-input" id="vf-from" value="' + escapeHtml(existingVisa?.validFrom||'') + '"></div>' +
              '<div class="visa-form-field"><label>' + (lang==='tr'?'Bitiş Tarihi':'Valid Until') + '</label><input type="date" class="visa-form-input" id="vf-until" value="' + escapeHtml(existingVisa?.validUntil||'') + '"></div>' +
            '</div>' +
            '<div class="visa-form-field">' +
              '<label>' + (lang==='tr'?'Vize No (Opsiyonel)':'Visa Number (Optional)') + '</label>' +
              '<input type="text" class="visa-form-input" id="vf-visano" placeholder="' + (lang==='tr'?'Otomatik üretilir':'Auto-generated if empty') + '" value="' + escapeHtml(existingVisa?.visaNumber||'') + '">' +
            '</div>' +
          '</div>' +
          '<div class="passport-visa-form-footer">' +
            '<button type="button" class="visa-form-cancel-btn">' + (lang==='tr'?'İptal':'Cancel') + '</button>' +
            '<button type="button" class="visa-form-save-btn">💾 ' + (isEdit?(lang==='tr'?'Kaydet':'Save'):(lang==='tr'?'Ekle':'Add')) + '</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(formDialog);

      function renderCustomSelect({ containerId, inputId, items, initialVal, placeholder, searchable }) {
        const wrap = formDialog.querySelector('#' + containerId);
        if (!wrap) return;
        const curItem = items.find(it => it.value === initialVal) || (initialVal ? null : items[0]);
        wrap.innerHTML =
          '<div class="custom-flag-select" id="cfs-' + inputId + '">' +
            '<button type="button" class="custom-flag-select-trigger" id="' + inputId + '-trigger">' +
              '<span class="cfs-selected-flag">' + (curItem ? curItem.flagHtml : '') + '</span>' +
              '<span class="cfs-selected-label">' + (curItem ? escapeHtml(curItem.label) : escapeHtml(placeholder)) + '</span>' +
              '<span class="cfs-arrow">▼</span>' +
            '</button>' +
            '<div class="custom-flag-select-dropdown" id="' + inputId + '-dropdown" style="display:none;">' +
              (searchable ? '<div class="cfs-search-box"><input type="text" class="cfs-search-input" placeholder="' + (lang === 'tr' ? 'Ülke ara...' : 'Search country...') + '" autocomplete="off"></div>' : '') +
              '<div class="cfs-options-list">' +
                items.map(it =>
                  '<div class="cfs-option-item' + (it.value === (curItem ? curItem.value : '') ? ' selected' : '') + '" data-val="' + escapeHtml(it.value) + '">' +
                    '<span class="cfs-option-flag">' + it.flagHtml + '</span>' +
                    '<span class="cfs-option-label">' + escapeHtml(it.label) + '</span>' +
                  '</div>'
                ).join('') +
              '</div>' +
            '</div>' +
            '<input type="hidden" id="' + inputId + '" value="' + escapeHtml(curItem ? curItem.value : '') + '">' +
          '</div>';

        const trigger = wrap.querySelector('#' + inputId + '-trigger');
        const dropdown = wrap.querySelector('#' + inputId + '-dropdown');
        const hiddenInput = wrap.querySelector('#' + inputId);
        const searchInput = wrap.querySelector('.cfs-search-input');

        const toggleDropdown = (open) => {
          formDialog.querySelectorAll('.custom-flag-select-dropdown').forEach(dd => {
            if (dd !== dropdown) dd.style.display = 'none';
          });
          const shouldOpen = open !== undefined ? open : dropdown.style.display === 'none';
          dropdown.style.display = shouldOpen ? 'flex' : 'none';
          if (shouldOpen && searchInput) {
            searchInput.value = '';
            wrap.querySelectorAll('.cfs-option-item').forEach(el => el.style.display = 'flex');
            setTimeout(() => searchInput.focus(), 60);
          }
        };

        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleDropdown();
        });

        if (searchInput) {
          searchInput.addEventListener('input', (e) => {
            const q = e.target.value.trim().toLowerCase();
            wrap.querySelectorAll('.cfs-option-item').forEach(el => {
              const txt = el.textContent.toLowerCase();
              el.style.display = txt.includes(q) ? 'flex' : 'none';
            });
          });
          searchInput.addEventListener('click', (e) => e.stopPropagation());
        }

        wrap.querySelectorAll('.cfs-option-item').forEach(optEl => {
          optEl.addEventListener('click', (e) => {
            e.stopPropagation();
            const val = optEl.dataset.val;
            const chosen = items.find(it => it.value === val);
            if (chosen) {
              hiddenInput.value = chosen.value;
              wrap.querySelector('.cfs-selected-flag').innerHTML = chosen.flagHtml;
              wrap.querySelector('.cfs-selected-label').textContent = chosen.label;
              wrap.querySelectorAll('.cfs-option-item').forEach(el => el.classList.remove('selected'));
              optEl.classList.add('selected');
              toggleDropdown(false);
              hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
        });
      }

      formDialog.addEventListener('click', (e) => {
        if (!e.target.closest('.custom-flag-select')) {
          formDialog.querySelectorAll('.custom-flag-select-dropdown').forEach(dd => dd.style.display = 'none');
        }
      });

      renderCustomSelect({
        containerId: 'vf-type-container',
        inputId: 'vf-type',
        items: typeList,
        initialVal: existingVisa?.visaType || 'schengen',
        placeholder: lang === 'tr' ? 'Vize Türü Seçin' : 'Select Visa Type',
        searchable: false
      });

      renderCustomSelect({
        containerId: 'vf-issuing-container',
        inputId: 'vf-issuing',
        items: issuingList,
        initialVal: (existingVisa?.issuingCountry === 'GERMANY' ? 'DEUTSCHLAND' : existingVisa?.issuingCountry) || 'DEUTSCHLAND',
        placeholder: lang === 'tr' ? 'Veren Ülke Seçin' : 'Select Issuing Country',
        searchable: false
      });

      renderCustomSelect({
        containerId: 'vf-single-country-container',
        inputId: 'vf-single-country',
        items: singleCountryList,
        initialVal: existingVisa?.singleCountry || '',
        placeholder: lang === 'tr' ? '— Ülke Seçin —' : '— Select Country —',
        searchable: true
      });

      const typeInput = formDialog.querySelector('#vf-type');
      const issuingWrap = formDialog.querySelector('#vf-issuing-wrap');
      const singleWrap = formDialog.querySelector('#vf-single-country-wrap');
      const updateTypeUI = () => {
        const val = typeInput.value;
        issuingWrap.style.display = val === 'schengen' ? '' : 'none';
        singleWrap.style.display = val === 'other' ? '' : 'none';
      };
      typeInput.addEventListener('change', updateTypeUI);
      updateTypeUI();

      formDialog.querySelectorAll('.visa-entry-btn[data-val]').forEach(btn => {
        btn.addEventListener('click', () => {
          formDialog.querySelectorAll('.visa-entry-btn[data-val]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          formDialog.querySelector('#vf-entries').value = btn.dataset.val;
        });
      });

      const durInput = formDialog.querySelector('#vf-duration-custom');
      const durHidden = formDialog.querySelector('#vf-duration');
      formDialog.querySelectorAll('.visa-entry-btn[data-dur]').forEach(btn => {
        btn.addEventListener('click', () => {
          formDialog.querySelectorAll('.visa-entry-btn[data-dur]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          if (btn.dataset.dur === 'custom') { durInput.style.display = 'block'; durInput.focus(); }
          else { durInput.style.display = 'none'; durHidden.value = btn.dataset.dur; }
        });
      });
      durInput.addEventListener('input', () => { durHidden.value = durInput.value; });

      const closeFormDialog = () => formDialog.remove();
      formDialog.querySelector('.visa-form-close-btn').addEventListener('click', closeFormDialog);
      formDialog.querySelector('.visa-form-cancel-btn').addEventListener('click', closeFormDialog);
      formDialog.addEventListener('click', e => { if (e.target === formDialog) closeFormDialog(); });

      formDialog.querySelector('.visa-form-save-btn').addEventListener('click', () => {
        const visaType = typeInput.value;
        const from = formDialog.querySelector('#vf-from').value;
        const until = formDialog.querySelector('#vf-until').value;
        if (!from || !until) {
          showAppToast(lang === 'tr' ? 'Lütfen başlangıç ve bitiş tarihini girin.' : 'Please enter valid from and until dates.', { type: 'warning' });
          return;
        }
        const activeDurBtn = formDialog.querySelector('.visa-entry-btn[data-dur].active');
        const durVal = activeDurBtn?.dataset.dur === 'custom'
          ? (parseInt(durInput.value) || 90)
          : parseInt(activeDurBtn?.dataset.dur || '90');

        const selectedSingleCode = visaType === 'other' ? (formDialog.querySelector('#vf-single-country')?.value || '').toUpperCase() : '';
        const foundSingleObj = WORLD_COUNTRIES.find(x => x.code === selectedSingleCode);
        const customCName = foundSingleObj ? getCountryDisplayName(foundSingleObj) : '';

        const visaData = {
          ...(isEdit ? { id: existingVisa.id } : {}),
          visaType,
          issuingCountry: visaType === 'schengen' ? (formDialog.querySelector('#vf-issuing')?.value || '') : (selectedSingleCode || ''),
          singleCountry: selectedSingleCode,
          customCountryName: customCName,
          entries: formDialog.querySelector('#vf-entries').value || 'mult',
          durationDays: durVal,
          validFrom: from,
          validUntil: until,
          visaNumber: formDialog.querySelector('#vf-visano').value ||
            generateVisaNumber(visaType, formDialog.querySelector('#vf-issuing')?.value || selectedSingleCode || '')
        };

        saveUserVisa(visaData);
        if (!isEdit) {
          trackEvent('add_visa', { visa_type: visaType });
        }
        closeFormDialog();
        closeModal();
        openPassportModal(currentPage || 2);
      });
    }

    // ─── 🔍 Zoom-In Stamp Modal & Multi-Stamp Picker ───
    function openStampZoomModal(cCode) {
      if (document.querySelector('.passport-stamps-zoom-overlay')) return;
      const country = WORLD_COUNTRIES.find(c => c.code === cCode) || { code: cCode, name: cCode, flag: '🌍' };
      const cName = getCountryDisplayName(country);
      const visits = getCountryVisits(cCode);
      const visit = storageData.worldVisits?.[cCode] || {};
      const currentFeatIdx = typeof visit.featuredVisitIndex === 'number' ? visit.featuredVisitIndex : 0;

      const overlay = document.createElement('div');
      overlay.className = 'passport-stamps-zoom-overlay';
      overlay.innerHTML = `
        <div class="passport-stamps-zoom-modal">
          <div class="zoom-modal-header">
            <div class="zoom-modal-title-group">
              <span class="zoom-country-flag">${country.flag || '🌍'}</span>
              <div>
                <h3 class="zoom-country-name">${escapeHtml(cName)}</h3>
                <span class="zoom-country-sub">${visits.length} ${currentLang === 'tr' ? 'Farklı Ziyaret & Damga Koleksiyonu' : 'Different Visits & Stamp Collection'}</span>
              </div>
            </div>
            <button type="button" class="zoom-modal-close-btn" id="btn-close-zoom-modal">&times;</button>
          </div>

          <div class="zoom-modal-hint">
            <span>💡</span>
            <span>${currentLang === 'tr' ? 'Pasaport sayfasında gösterilmesini istediğiniz damgaya dokunun:' : 'Tap the stamp you want displayed on your passport page:'}</span>
          </div>

          <div class="zoom-stamps-cards-list">
            ${visits.map((v, vIdx) => {
              const isFeat = vIdx === currentFeatIdx;
              const vRawEntry = v.entryDate || v.date || todayStr;
              const vEntryDate = formatDate(vRawEntry);
              const vDefaultTrans = cCode === 'TR' ? 'car' : 'flight';
              const vEntryTrans = transportIcons[v.entryTransport || vDefaultTrans] || '✈️';
              const vRawExit = v.exitDate || computeExitDateStr(vRawEntry, cCode, vIdx);
              const vExitDate = formatDate(vRawExit);
              const vExitTrans = transportIcons[v.exitTransport] || vEntryTrans;
              const stampStyle = getCountryStampStyle(cCode, vIdx);
              const stampCountryName = (cName || stampStyle.label || cCode).toUpperCase();
              const buddies = Array.isArray(v.buddies) ? v.buddies : [];

              return `
                <div class="stamp-zoom-card ${isFeat ? 'is-active-stamp' : ''}" data-vidx="${vIdx}">
                  <div class="stamp-zoom-card-top">
                    <span class="stamp-zoom-card-num">${vIdx + 1}. ${currentLang === 'tr' ? 'Ziyaret' : 'Visit'}</span>
                    ${isFeat ? `
                      <span class="stamp-zoom-active-badge">✓ ${currentLang === 'tr' ? 'Pasaportta Gösteriliyor' : 'Shown on Passport'}</span>
                    ` : `
                      <span class="stamp-zoom-select-btn">🎯 ${currentLang === 'tr' ? 'Bunu Pasaporta Seç' : 'Select for Passport'}</span>
                    `}
                  </div>

                  <div class="stamp-zoom-card-stamps-row">
                    <!-- Giriş Damgası -->
                    <div class="stamp-seal-item ${stampStyle.shape}" style="--stamp-ink:${stampStyle.ink};color:${stampStyle.ink};border-color:${stampStyle.ink};transform:rotate(${stampStyle.rotation}deg);zoom:1.15;">
                      <div class="stamp-seal-inner-frame">
                        <div class="stamp-seal-top-bar">
                          <span class="stamp-seal-tag">${cCode}</span>
                          <span class="stamp-seal-action">${currentLang === 'tr' ? 'GİRİŞ' : 'ENTRY'}</span>
                          <span class="stamp-seal-star">★</span>
                        </div>
                        <div class="stamp-landmark-art" style="color:${stampStyle.ink};">
                          ${stampStyle.landmarkSvg}
                        </div>
                        <div class="stamp-seal-country-name">${escapeHtml(stampCountryName)}</div>
                        <div class="stamp-seal-bottom-row">
                          <span class="stamp-transport-icon">${vEntryTrans}</span>
                          <span class="stamp-seal-date-box">${vEntryDate}</span>
                        </div>
                      </div>
                    </div>

                    <!-- Çıkış Damgası -->
                    <div class="stamp-seal-item exit-mini" style="--stamp-ink:${stampStyle.ink};color:${stampStyle.ink};border-color:${stampStyle.ink};transform:rotate(${stampStyle.rotation * -0.6}deg);zoom:1.15;">
                      <div class="stamp-seal-inner-frame">
                        <div class="stamp-seal-top-bar">
                          <span class="stamp-seal-tag">${cCode}</span>
                          <span class="stamp-seal-action">${currentLang === 'tr' ? 'ÇIKIŞ' : 'EXIT'}</span>
                        </div>
                        <div class="stamp-seal-bottom-row">
                          <span class="stamp-transport-icon">${vExitTrans}</span>
                          <span class="stamp-seal-date-box">${vExitDate}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="stamp-zoom-card-meta">
                    <div class="stamp-zoom-meta-item">
                      <span class="meta-label">📅 ${currentLang === 'tr' ? 'Giriş - Çıkış' : 'Dates'}:</span>
                      <span class="meta-val">${vEntryDate || '—'} ➔ ${vExitDate || '—'}</span>
                    </div>
                    <div class="stamp-zoom-meta-item">
                      <span class="meta-label">🚀 ${currentLang === 'tr' ? 'Ulaşım' : 'Transport'}:</span>
                      <span class="meta-val">${vEntryTrans}</span>
                    </div>
                    ${buddies.length > 0 ? `
                      <div class="stamp-zoom-meta-item buddies">
                        <span class="meta-label">👥 ${currentLang === 'tr' ? 'Yol Arkadaşları' : 'Buddies'}:</span>
                        <div class="meta-buddies-row">
                          ${buddies.map(b => `<span class="meta-buddy-chip">${escapeHtml(b)}</span>`).join('')}
                        </div>
                      </div>
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      document.body.appendChild(overlay);

      const closeZoom = () => {
        overlay.remove();
      };

      overlay.querySelector('#btn-close-zoom-modal')?.addEventListener('click', closeZoom);
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeZoom();
      });

      overlay.querySelectorAll('.stamp-zoom-card').forEach(card => {
        card.addEventListener('click', (e) => {
          e.stopPropagation();
          const vIdx = parseInt(card.dataset.vidx, 10);
          if (!isNaN(vIdx)) {
            setCountryFeaturedVisit(cCode, vIdx);
            try {
              confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
            } catch {}
            closeZoom();
            closeModal();
            openPassportModal(currentPage);
          }
        });
      });
    }

    let lastStampModalOpenedAt = 0;
    const handleStampCellClick = (cCode) => {
      if (stampTapMoved || (Date.now() - lastStampModalOpenedAt < 400)) return;
      lastStampModalOpenedAt = Date.now();
      openStampZoomModal(cCode);
    };

    modal.querySelectorAll('.passport-stamp-cell').forEach(cell => {
      cell.addEventListener('click', (e) => {
        if (stampTapMoved) return;
        const cCode = cell.dataset.ccode;
        if (cCode) handleStampCellClick(cCode);
      });
    });

    // Delegated stamp click fallback for child SVG and frames
    modal.addEventListener('click', (e) => {
      if (stampTapMoved) return;
      const cell = e.target.closest('.passport-stamp-cell');
      if (cell && cell.dataset.ccode) {
        handleStampCellClick(cell.dataset.ccode);
      }
    });

    // Direct click bindings for visa buttons to guarantee immediate response
    modal.querySelectorAll('#btn-passport-add-visa-empty, .passport-add-visa-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openVisaFormModal(null);
      });
    });

    modal.querySelectorAll('.passport-visa-edit-btn, .pv2-btn-edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const visaId = btn.dataset.visaId;
        const v = getUserVisas().find(v2 => v2.id === visaId);
        if (v) openVisaFormModal(v);
      });
    });

    modal.querySelectorAll('.passport-visa-delete-btn, .pv2-btn-delete').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const visaId = btn.dataset.visaId;
        const confirmedVisaDel = await showConfirmDialog({
          title: currentLang === 'tr' ? 'Vizeyi Sil' : 'Delete Visa',
          message: currentLang === 'tr' ? 'Bu vizeyi silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this visa?',
          confirmText: currentLang === 'tr' ? 'Sil' : 'Delete',
          danger: true
        });
        if (confirmedVisaDel) {
          deleteUserVisa(visaId); closeModal(); openPassportModal(Math.max(1, currentPage - 1));
        }
      });
    });

    // Delegated visa action clicks (backup)
    modal.addEventListener('click', async (e) => {
      const addBtn = e.target.closest('#btn-passport-add-visa-empty') || e.target.closest('.passport-add-visa-btn');
      if (addBtn) {
        e.stopPropagation(); openVisaFormModal(null); return;
      }
      const editBtn = e.target.closest('.passport-visa-edit-btn, .pv2-btn-edit');
      if (editBtn) {
        e.stopPropagation();
        const visaId = editBtn.dataset.visaId;
        const v = getUserVisas().find(v2 => v2.id === visaId);
        if (v) openVisaFormModal(v); return;
      }
      const delBtn = e.target.closest('.passport-visa-delete-btn, .pv2-btn-delete');
      if (delBtn) {
        e.stopPropagation();
        const visaId = delBtn.dataset.visaId;
        const confirmedVisaDel2 = await showConfirmDialog({
          title: currentLang === 'tr' ? 'Vizeyi Sil' : 'Delete Visa',
          message: currentLang === 'tr' ? 'Bu vizeyi silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this visa?',
          confirmText: currentLang === 'tr' ? 'Sil' : 'Delete',
          danger: true
        });
        if (confirmedVisaDel2) {
          deleteUserVisa(visaId); closeModal(); openPassportModal(Math.max(1, currentPage - 1));
        }
        return;
      }
    });

  }

  function renderCompareTab(contentArea) {
    const currentLang = getLanguage();
    const savedFriends = getSavedFriends();

    contentArea.innerHTML = `
      <div class="compare-view">
        <!-- Saved Friends Bar -->
        ${savedFriends.length > 0 ? `
          <div class="saved-friends-panel" id="saved-friends-panel">
            <div class="saved-friends-header">
              <div class="sf-header-title">
                <span class="sf-icon">👥</span>
                <span class="sf-title-text">${t('savedFriends')}</span>
                <span class="saved-friends-count">${savedFriends.length}</span>
              </div>
              <span class="sf-header-hint">${currentLang === 'tr' ? 'Kıyaslamak için dokun' : 'Tap to compare'}</span>
            </div>
            <div class="saved-friends-chips-row">
              ${savedFriends.map(f => {
                const worldCount = Object.keys(f.data?.worldVisits || {}).filter(k => !k.includes('::') && f.data?.worldVisits[k]?.status === 'visited').length;
                return `
                <div class="saved-friend-chip" data-id="${escapeHtml(f.id)}" title="${currentLang === 'tr' ? 'Bu arkadaşla haritanı kıyasla' : 'Compare with this friend'}">
                  <div class="sf-avatar-wrap">
                    <span class="sf-avatar">${sanitizePhotoUrl(f.photoUrl) ? `<img src="${sanitizePhotoUrl(f.photoUrl)}" class="avatar-custom-img" alt="Avatar" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';" /><span style="display:none;">${escapeHtml(f.avatar || '🌍')}</span>` : escapeHtml(f.avatar || '🌍')}</span>
                  </div>
                  <div class="sf-info">
                    <span class="sf-name">${escapeHtml(f.username || (currentLang === 'tr' ? 'Arkadaş' : 'Friend'))}</span>
                    ${worldCount > 0 ? `<span class="sf-sub">${worldCount} ${currentLang === 'tr' ? 'ülke' : 'countries'}</span>` : ''}
                  </div>
                  <button type="button" class="sf-del-btn" data-id="${escapeHtml(f.id)}" title="${currentLang === 'tr' ? 'Listeden Kaldır' : 'Remove'}">✕</button>
                </div>
              `;}).join('')}
            </div>
          </div>
        ` : ''}

        <div class="compare-top">
          <div class="compare-mine" id="compare-mine-area"></div>
          <div class="compare-vs">⚔️ VS</div>
          <div class="compare-other">
            <div id="compare-input-area" class="compare-input-card">
              <h3 style="color:var(--theme-text-main, #f8fafc);margin-bottom:6px;font-size:1.15rem;">👥 ${currentLang === 'tr' ? 'Gezgin Arkadaşını Ara & Ekle' : 'Search & Add Traveler Friend'}</h3>
              <p style="color:var(--theme-text-muted, #94a3b8);font-size:0.82rem;margin-bottom:14px;">${currentLang === 'tr' ? 'Kullanıcı adı ile arayın, tek tıkla listenize ekleyin veya seyahat haritalarınızı karşılaştırın.' : 'Search by username, add to your list with 1-click or compare maps.'}</p>
              
              <div class="friend-search-input-wrap">
                <span class="friend-search-icon">🔍</span>
                <input type="text" id="friend-search-input" class="friend-search-input" placeholder="${currentLang === 'tr' ? 'Kullanıcı adı yazın (örn: @ahmet, @merve...)' : 'Type username (e.g. @alex, @sam)...'}" autocomplete="off" />
              </div>

              <!-- Live search / suggestions dropdown -->
              <div id="friend-search-results" class="friend-search-results" style="display:none; margin-top:12px;"></div>
            </div>
            <div id="compare-other-card" style="display:none;"></div>
          </div>
        </div>

        <div id="compare-results-area" style="display:none;"></div>
      </div>
    `;

    // Render my profile in compare
    let myProfile = { username: currentLang === 'tr' ? 'Sen' : 'You', avatar: '🧭', bio: '' };
    try {
      const myProfileStr = localStorage.getItem('gv_profile') || sessionStorage.getItem('gv_profile');
      if (myProfileStr) {
        const parsed = JSON.parse(myProfileStr);
        if (parsed && typeof parsed === 'object') myProfile = parsed;
      }
    } catch (e) {
      console.error('My profile parse error', e);
    }
    const myStorage = getStorageData();
    const myStats = calculateStats();
    const myMedals = getEarnedAchievements(myStorage, myStats, getHomeCountry());

    document.getElementById('compare-mine-area').innerHTML = `
      <div class="profile-card">
        <div class="profile-header">
          <div class="profile-avatar">${sanitizePhotoUrl(myProfile.photoUrl) ? `<img src="${sanitizePhotoUrl(myProfile.photoUrl)}" class="avatar-custom-img" alt="" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';" /><span style="display:none;">${escapeHtml(myProfile.avatar || '🧭')}</span>` : escapeHtml(myProfile.avatar || '🧭')}</div>
          <div class="profile-user-info">
            <div class="profile-user-title-row">
              <span class="profile-username">${escapeHtml(myProfile.username || (currentLang === 'tr' ? 'Sen' : 'You'))}</span>
              <span class="profile-card-label" style="background:rgba(59,130,246,0.2);border-color:rgba(59,130,246,0.3);color:#3b82f6;">${currentLang === 'tr' ? 'SENİN PROFİLİN' : 'YOUR PROFILE'}</span>
            </div>
            <div class="profile-bio">${escapeHtml(myProfile.bio || '')}</div>
          </div>
        </div>
        <div class="profile-stats" style="grid-template-columns:repeat(2,1fr);">
          <div class="pstat"><span class="pstat-num" style="color:var(--status-visited, #ff5722);">${myStats.worldCountryCount}</span><span class="pstat-lbl">${t('countriesVisited')}</span></div>
          <div class="pstat"><span class="pstat-num" style="color:var(--status-visited, #ff5722);">${myStats.turkeyCount}</span><span class="pstat-lbl">${t('provincesVisited')}</span></div>
          <div class="pstat"><span class="pstat-num" style="color:#3b82f6;">${myStats.worldCityCount}</span><span class="pstat-lbl">${t('citiesVisited')}</span></div>
          <div class="pstat"><span class="pstat-num" style="color:#10b981;">${myMedals.length}</span><span class="pstat-lbl">${t('tabMedals')}</span></div>
        </div>
      </div>
    `;

    // Function to load and render decoded friend data
    function applyFriendComparison(otherProfile, otherWorldVisits, otherTurkeyVisits, otherCities, rawCode = '') {
      const safeProfile = otherProfile || { username: currentLang === 'tr' ? 'Arkadaş' : 'Friend', avatar: '✈️', bio: '' };
      const safeWorldVisits = (otherWorldVisits && typeof otherWorldVisits === 'object') ? otherWorldVisits : {};
      const safeTurkeyVisits = (otherTurkeyVisits && typeof otherTurkeyVisits === 'object') ? otherTurkeyVisits : {};
      const safeCities = Array.isArray(otherCities) ? otherCities : [];

      const otherCountriesCount = Object.keys(safeWorldVisits).filter(k => !k.includes('::') && safeWorldVisits[k]?.status === 'visited').length;
      const otherTurkeyCount = Object.keys(safeTurkeyVisits).filter(k => safeTurkeyVisits[k]?.status === 'visited').length;
      const otherTotalCountries = otherCountriesCount + (otherTurkeyCount > 0 && !safeWorldVisits['TR'] ? 1 : 0);
      const otherCitiesCount = safeCities.length + Object.keys(safeWorldVisits).filter(k => k.includes('::') && safeWorldVisits[k]?.status === 'visited').length + otherTurkeyCount;

      const currentFriends = getSavedFriends();
      const isAlreadySaved = currentFriends.some(f => 
        (f.username && safeProfile.username && f.username.toLowerCase() === safeProfile.username.toLowerCase()) || 
        (rawCode && f.code === rawCode)
      );

      document.getElementById('compare-input-area').style.display = 'none';
      const otherCard = document.getElementById('compare-other-card');
      otherCard.style.display = 'block';
      otherCard.innerHTML = `
        <div class="profile-card" style="position:relative;">
          <button type="button" id="btn-close-compare" class="compare-close-btn" title="${currentLang === 'tr' ? 'Karşılaştırmayı Kapat' : 'Close Comparison'}">✕</button>
          <div class="profile-header">
            <div class="profile-avatar">${sanitizePhotoUrl(safeProfile.photoUrl) ? `<img src="${sanitizePhotoUrl(safeProfile.photoUrl)}" class="avatar-custom-img" alt="Avatar" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';" /><span style="display:none;">${escapeHtml(safeProfile.avatar || '✈️')}</span>` : escapeHtml(safeProfile.avatar || '✈️')}</div>
            <div class="profile-user-info">
              <div class="profile-user-title-row">
                <span class="profile-username ${safeProfile.username && safeProfile.username.length > 14 ? 'profile-username-long' : ''}">${escapeHtml(safeProfile.username || (currentLang === 'tr' ? 'Arkadaş' : 'Friend'))}</span>
                <span class="profile-card-label" style="background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.3);color:#10b981;">${currentLang === 'tr' ? 'ARKADAŞININ PROFİLİ' : 'FRIEND\'S PROFILE'}</span>
              </div>
              <div class="profile-bio">${escapeHtml(safeProfile.bio || '')}</div>
            </div>
            <div class="profile-header-actions" style="display:flex;flex-direction:column;gap:6px;">
              ${!isAlreadySaved ? `
                <button type="button" id="btn-save-this-friend" class="save-friend-action-btn">⭐ ${t('saveFriend')}</button>
              ` : ''}
            </div>
          </div>
          <div class="profile-stats" style="grid-template-columns:repeat(2,1fr);">
            <div class="pstat"><span class="pstat-num" style="color:var(--status-visited, #ff5722);">${otherTotalCountries}</span><span class="pstat-lbl">${t('countriesVisited')}</span></div>
            <div class="pstat"><span class="pstat-num" style="color:var(--status-visited, #ff5722);">${otherTurkeyCount}</span><span class="pstat-lbl">${t('provincesVisited')}</span></div>
            <div class="pstat"><span class="pstat-num" style="color:#3b82f6;">${otherCitiesCount}</span><span class="pstat-lbl">${t('citiesVisited')}</span></div>
            <div class="pstat"><span class="pstat-num" style="color:#10b981;">${Object.keys(safeWorldVisits).length}</span><span class="pstat-lbl">${currentLang === 'tr' ? 'Kayıt' : 'Marks'}</span></div>
          </div>
        </div>
      `;

      // Back / Close comparison handler
      const handleCloseComparison = () => {
        document.getElementById('compare-input-area').style.display = 'block';
        document.getElementById('compare-other-card').style.display = 'none';
        document.getElementById('compare-results-area').style.display = 'none';
      };
      document.getElementById('btn-close-compare')?.addEventListener('click', handleCloseComparison);
      document.getElementById('btn-compare-back-search')?.addEventListener('click', handleCloseComparison);

      // Save friend button handler
      document.getElementById('btn-save-this-friend')?.addEventListener('click', (e) => {
        const btn = e.currentTarget;
        saveFriend({
          username: safeProfile.username,
          avatar: safeProfile.avatar,
          photoUrl: safeProfile.photoUrl || null,
          bio: safeProfile.bio,
          code: rawCode,
          data: { profile: safeProfile, worldVisits: safeWorldVisits, turkeyVisits: safeTurkeyVisits, worldCities: safeCities }
        });
        btn.textContent = '✓ ' + t('friendSaved');
        btn.disabled = true;
        btn.style.opacity = '0.7';
      });

      // ── Calculate Country Comparison ──
      const myCountryCodes = Object.keys(myStorage.worldVisits || {}).filter(k => !k.includes('::') && myStorage.worldVisits[k]?.status === 'visited');
      if (myStats.turkeyCount > 0 && !myCountryCodes.includes('TR')) myCountryCodes.push('TR');

      const otherCountryCodes = Object.keys(safeWorldVisits).filter(k => !k.includes('::') && safeWorldVisits[k]?.status === 'visited');
      if (otherTurkeyCount > 0 && !otherCountryCodes.includes('TR')) otherCountryCodes.push('TR');

      const commonCountries = myCountryCodes.filter(c => otherCountryCodes.includes(c));
      const onlyMyCountries = myCountryCodes.filter(c => !otherCountryCodes.includes(c));
      const onlyOtherCountries = otherCountryCodes.filter(c => !myCountryCodes.includes(c));

      const getCName = (code) => {
        const c = WORLD_COUNTRIES.find(x => x.code === code);
        return c ? getCountryDisplayName(c) : code;
      };

      // ── Calculate Turkey Provinces Comparison ──
      const myProvIds = Object.keys(myStorage.turkeyVisits || {}).filter(pid => myStorage.turkeyVisits[pid]?.status === 'visited');
      const otherProvIds = Object.keys(safeTurkeyVisits).filter(pid => safeTurkeyVisits[pid]?.status === 'visited');

      const commonProvs = myProvIds.filter(p => otherProvIds.includes(p));
      const onlyMyProvs = myProvIds.filter(p => !otherProvIds.includes(p));
      const onlyOtherProvs = otherProvIds.filter(p => !myProvIds.includes(p));

      const getPName = (pid) => {
        const p = TURKEY_PROVINCES.find(x => String(x.id) === String(pid));
        return p ? p.name : (currentLang === 'tr' ? `İl ${pid}` : `Province ${pid}`);
      };

      // ── Calculate World Cities Comparison ──
      const extractCities = (worldVisitsObj, worldCitiesArr) => {
        const map = new Map();
        if (Array.isArray(worldCitiesArr)) {
          worldCitiesArr.forEach(item => {
            let cName = '';
            let cCountry = '';
            if (typeof item === 'string' && item.trim()) {
              cName = item.trim();
            } else if (item && typeof item === 'object') {
              cName = (item.cityName || item.name || '').trim();
              cCountry = (item.countryCode || '').trim();
            }
            if (cName) {
              const normKey = (cCountry ? `${cCountry}::` : '') + cName.toLowerCase();
              const displayName = cCountry ? `${cName} (${cCountry})` : cName;
              if (!map.has(normKey)) {
                map.set(normKey, { displayName, normKey, cName: cName.toLowerCase() });
              }
            }
          });
        }
        Object.keys(worldVisitsObj || {}).forEach(k => {
          if (k.includes('::') && worldVisitsObj[k]?.status === 'visited') {
            const parts = k.split('::');
            const cCountry = parts[0]?.trim() || '';
            const cityName = parts[1]?.trim();
            if (cityName) {
              const normKey = (cCountry ? `${cCountry}::` : '') + cityName.toLowerCase();
              const displayName = `${cityName} (${cCountry})`;
              map.set(normKey, { displayName, normKey, cName: cityName.toLowerCase() });
            }
          }
        });
        return Array.from(map.values());
      };

      const myCitiesList = extractCities(myStorage.worldVisits, myStorage.worldCities);
      const otherCitiesList = extractCities(safeWorldVisits, safeCities);

      const isCityMatch = (c1, c2) => (c1.normKey === c2.normKey) || (c1.cName === c2.cName);
      const commonCities = myCitiesList.filter(c => otherCitiesList.some(oc => isCityMatch(c, oc))).map(c => c.displayName);
      const onlyMyCities = myCitiesList.filter(c => !otherCitiesList.some(oc => isCityMatch(c, oc))).map(c => c.displayName);
      const onlyOtherCities = otherCitiesList.filter(oc => !myCitiesList.some(mc => isCityMatch(mc, oc))).map(oc => oc.displayName);

      const resultsArea = document.getElementById('compare-results-area');
      resultsArea.style.display = 'block';
      resultsArea.innerHTML = `
        <div class="share-section" style="margin-top:0;">
          <!-- Category Tabs: Countries / World Cities / Turkey 81 Provinces / Reviews / Duo Map -->
          <div class="compare-subtabs-row">
            <button type="button" class="compare-subtab active" data-sub="countries">🌍 ${currentLang === 'tr' ? 'Ülkeler' : 'Countries'}</button>
            <button type="button" class="compare-subtab" data-sub="cities">🏙️ ${currentLang === 'tr' ? 'Dünya Şehirleri' : 'World Cities'}</button>
            <button type="button" class="compare-subtab" data-sub="provinces">🇹🇷 ${currentLang === 'tr' ? 'Türkiye (81 İl)' : 'Turkey (81 Provinces)'}</button>
            <button type="button" class="compare-subtab" data-sub="reviews">📝 ${currentLang === 'tr' ? 'Yorumlar & Puanlar' : 'Reviews & Scores'}</button>
            <button type="button" class="compare-subtab" data-sub="duomap">🗺️ ${currentLang === 'tr' ? 'Karşılaştırma Haritası' : 'Duo Map'}</button>
          </div>

          <!-- Section 1: Countries -->
          <div id="compare-pane-countries" class="compare-pane active">
            <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:16px;">
              <div class="comp-card-box">
                <div style="font-weight:700;color:#10b981;margin-bottom:8px;">🤝 ${currentLang === 'tr' ? 'İkinizin de Gittiği Ortak Ülkeler' : 'Common Countries'} (${commonCountries.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${commonCountries.length > 0 ? commonCountries.map(c => `• ${escapeHtml(getCName(c))}`).join('<br>') : (currentLang === 'tr' ? 'Ortak ülke bulunamadı.' : 'No common countries.')}
                </div>
              </div>

              <div class="comp-card-box">
                <div style="font-weight:700;color:#3b82f6;margin-bottom:8px;">⭐ ${currentLang === 'tr' ? 'Sadece Senin Gittiğin Ülkeler' : 'Only You Visited'} (${onlyMyCountries.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${onlyMyCountries.length > 0 ? onlyMyCountries.map(c => `• ${escapeHtml(getCName(c))}`).join('<br>') : (currentLang === 'tr' ? 'Farklı ülke yok.' : 'No unique countries.')}
                </div>
              </div>

              <div class="comp-card-box">
                <div style="font-weight:700;color:#f59e0b;margin-bottom:8px;">🚀 ${currentLang === 'tr' ? `Sadece ${escapeHtml(safeProfile.username)}'in Gittiği Ülkeler` : `Only ${escapeHtml(safeProfile.username)}`} (${onlyOtherCountries.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${onlyOtherCountries.length > 0 ? onlyOtherCountries.map(c => `• ${escapeHtml(getCName(c))}`).join('<br>') : (currentLang === 'tr' ? 'Farklı ülke yok.' : 'No unique countries.')}
                </div>
              </div>
            </div>
          </div>

          <!-- Section 1B: World Cities -->
          <div id="compare-pane-cities" class="compare-pane" style="display:none;">
            <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:16px;">
              <div class="comp-card-box">
                <div style="font-weight:700;color:#10b981;margin-bottom:8px;">🤝 ${currentLang === 'tr' ? 'Ortak Gezilen Dünya Şehirleri' : 'Common World Cities'} (${commonCities.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${commonCities.length > 0 ? commonCities.map(c => `• ${escapeHtml(c)}`).join('<br>') : (currentLang === 'tr' ? 'Ortak şehir bulunamadı.' : 'No common cities.')}
                </div>
              </div>

              <div class="comp-card-box">
                <div style="font-weight:700;color:#3b82f6;margin-bottom:8px;">⭐ ${currentLang === 'tr' ? 'Sadece Senin Gezdiğin Şehirler' : 'Only You Visited'} (${onlyMyCities.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${onlyMyCities.length > 0 ? onlyMyCities.map(c => `• ${escapeHtml(c)}`).join('<br>') : (currentLang === 'tr' ? 'Farklı şehir yok.' : 'No unique cities.')}
                </div>
              </div>

              <div class="comp-card-box">
                <div style="font-weight:700;color:#f59e0b;margin-bottom:8px;">🚀 ${currentLang === 'tr' ? `Sadece ${escapeHtml(safeProfile.username)}'in Gezdiği Şehirler` : `Only ${escapeHtml(safeProfile.username)}`} (${onlyOtherCities.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${onlyOtherCities.length > 0 ? onlyOtherCities.map(c => `• ${escapeHtml(c)}`).join('<br>') : (currentLang === 'tr' ? 'Farklı şehir yok.' : 'No unique cities.')}
                </div>
              </div>
            </div>
          </div>

          <!-- Section 2: Turkey 81 Provinces -->
          <div id="compare-pane-provinces" class="compare-pane" style="display:none;">
            <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:16px;">
              <div class="comp-card-box">
                <div style="font-weight:700;color:#10b981;margin-bottom:8px;">🤝 ${currentLang === 'tr' ? 'Ortak Gezilen İller' : 'Common Provinces'} (${commonProvs.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${commonProvs.length > 0 ? commonProvs.map(pid => `• ${escapeHtml(getPName(pid))}`).join('<br>') : (currentLang === 'tr' ? 'Ortak il bulunamadı.' : 'No common provinces.')}
                </div>
              </div>

              <div class="comp-card-box">
                <div style="font-weight:700;color:#3b82f6;margin-bottom:8px;">⭐ ${currentLang === 'tr' ? 'Sadece Senin Gezdiğin İller' : 'Only You Visited'} (${onlyMyProvs.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${onlyMyProvs.length > 0 ? onlyMyProvs.map(pid => `• ${escapeHtml(getPName(pid))}`).join('<br>') : (currentLang === 'tr' ? 'Farklı il yok.' : 'No unique provinces.')}
                </div>
              </div>

              <div class="comp-card-box">
                <div style="font-weight:700;color:#f59e0b;margin-bottom:8px;">🚀 ${currentLang === 'tr' ? `Sadece ${escapeHtml(safeProfile.username)}'in Gezdiği İller` : `Only ${escapeHtml(safeProfile.username)}`} (${onlyOtherProvs.length})</div>
                <div style="font-size:0.85rem;color:var(--theme-text-main, #cbd5e1);line-height:1.6;max-height:220px;overflow-y:auto;">
                  ${onlyOtherProvs.length > 0 ? onlyOtherProvs.map(pid => `• ${escapeHtml(getPName(pid))}`).join('<br>') : (currentLang === 'tr' ? 'Farklı il yok.' : 'No unique provinces.')}
                </div>
              </div>
            </div>
          </div>

          <!-- Section 3: Reviews & Scores (1-10) -->
          <div id="compare-pane-reviews" class="compare-pane" style="display:none;">
            <div class="compare-reviews-grid" style="gap:16px;">
              <!-- My Reviews -->
              <div class="comp-card-box">
                <div style="font-weight:700;color:#3b82f6;margin-bottom:12px;">📝 ${currentLang === 'tr' ? 'Senin Yorumların & Puanların' : 'Your Reviews & Scores'}</div>
                <div style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;">
                  ${(() => {
                    const reviews = [];
                    Object.entries(myStorage.worldVisits || {}).forEach(([k, v]) => {
                      const cNote = cleanNote(v?.notes);
                      const r = Number(v?.rating) || 0;
                      const hasExplicitRating = r > 0 && (r !== 5 || cNote || v?.hasCustomRating);
                      if (v && (hasExplicitRating || cNote)) {
                        const c = WORLD_COUNTRIES.find(x => x.code === k);
                        reviews.push({ 
                          name: c ? getCountryDisplayName(c) : k, 
                          flag: (k === 'IL') ? '' : (c?.flag || '🌍'), 
                          rating: hasExplicitRating ? r : 0, 
                          notes: cNote 
                        });
                      }
                    });
                    Object.entries(myStorage.turkeyVisits || {}).forEach(([pid, v]) => {
                      const cNote = cleanNote(v?.notes);
                      const r = Number(v?.rating) || 0;
                      const hasExplicitRating = r > 0 && (r !== 5 || cNote || v?.hasCustomRating);
                      if (v && (hasExplicitRating || cNote)) {
                        const p = TURKEY_PROVINCES.find(x => String(x.id) === String(pid));
                        reviews.push({ 
                          name: p?.name || (currentLang === 'tr' ? `İl ${pid}` : `Province ${pid}`), 
                          flag: '🇹🇷', 
                          rating: hasExplicitRating ? r : 0, 
                          notes: cNote 
                        });
                      }
                    });
                    if (reviews.length === 0) return `<span style="color:#64748b;font-size:0.85rem;">${currentLang === 'tr' ? 'Henüz puan veya not girmediniz.' : 'No reviews or notes yet.'}</span>`;
                    return reviews.map(r => `
                      <div class="comp-review-item" style="border-radius:8px;padding:8px 10px;font-size:0.85rem;">
                        <div class="comp-review-title" style="display:flex;justify-content:space-between;align-items:center;font-weight:600;">
                          <span>${escapeHtml(r.flag)} ${escapeHtml(r.name)}</span>
                          ${r.rating > 0 ? `<span style="color:#f59e0b;font-size:0.8rem;background:rgba(245,158,11,0.15);padding:2px 6px;border-radius:6px;">⭐ ${r.rating}/10</span>` : ''}
                        </div>
                        ${r.notes ? `<div style="color:var(--theme-text-muted, #94a3b8);font-size:0.78rem;margin-top:4px;font-style:italic;">"${escapeHtml(r.notes)}"</div>` : ''}
                      </div>
                    `).join('');
                  })()}
                </div>
              </div>

              <!-- Friend's Reviews -->
              <div class="comp-card-box">
                <div style="font-weight:700;color:#10b981;margin-bottom:12px;">📝 ${currentLang === 'tr' ? `${escapeHtml(safeProfile.username)} Yorumları & Puanları` : `${escapeHtml(safeProfile.username)} Reviews`}</div>
                <div style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;">
                  ${(() => {
                    const reviews = [];
                    Object.entries(safeWorldVisits).forEach(([k, v]) => {
                      const cNote = cleanNote(v?.notes);
                      const r = Number(v?.rating) || 0;
                      const hasExplicitRating = r > 0 && (r !== 5 || cNote || v?.hasCustomRating);
                      if (v && (hasExplicitRating || cNote)) {
                        const c = WORLD_COUNTRIES.find(x => x.code === k);
                        reviews.push({ 
                          name: c ? getCountryDisplayName(c) : k, 
                          flag: (k === 'IL') ? '' : (c?.flag || '🌍'), 
                          rating: hasExplicitRating ? r : 0, 
                          notes: cNote 
                        });
                      }
                    });
                    Object.entries(safeTurkeyVisits).forEach(([pid, v]) => {
                      const cNote = cleanNote(v?.notes);
                      const r = Number(v?.rating) || 0;
                      const hasExplicitRating = r > 0 && (r !== 5 || cNote || v?.hasCustomRating);
                      if (v && (hasExplicitRating || cNote)) {
                        const p = TURKEY_PROVINCES.find(x => String(x.id) === String(pid));
                        reviews.push({ 
                          name: p?.name || (currentLang === 'tr' ? `İl ${pid}` : `Province ${pid}`), 
                          flag: '🇹🇷', 
                          rating: hasExplicitRating ? r : 0, 
                          notes: cNote 
                        });
                      }
                    });
                    if (reviews.length === 0) return `<span style="color:#64748b;font-size:0.85rem;">${currentLang === 'tr' ? 'Arkadaşının henüz yorumu yok.' : 'Friend has no reviews yet.'}</span>`;
                    return reviews.map(r => `
                      <div class="comp-review-item" style="border-radius:8px;padding:8px 10px;font-size:0.85rem;">
                        <div class="comp-review-title" style="display:flex;justify-content:space-between;align-items:center;font-weight:600;">
                          <span>${escapeHtml(r.flag)} ${escapeHtml(r.name)}</span>
                          ${r.rating > 0 ? `<span style="color:#f59e0b;font-size:0.8rem;background:rgba(245,158,11,0.15);padding:2px 6px;border-radius:6px;">⭐ ${r.rating}/10</span>` : ''}
                        </div>
                        ${r.notes ? `<div style="color:var(--theme-text-muted, #94a3b8);font-size:0.78rem;margin-top:4px;font-style:italic;">"${escapeHtml(r.notes)}"</div>` : ''}
                      </div>
                    `).join('');
                  })()}
                </div>
              </div>
            </div>

            <!-- Favorite Places & Eats Comparison -->
            <div style="margin-top:20px;">
              <div style="font-weight:700;color:var(--theme-text-main, #f8fafc);margin-bottom:12px;display:flex;align-items:center;gap:6px;">
                <span>🍽️</span> <span>${currentLang === 'tr' ? 'Keşfedilen Mekanlar & Lezzet Durakları' : 'Favorite Places & Gourmet Spots'}</span>
              </div>
              <div class="compare-reviews-grid" style="gap:16px;">
                <!-- My Places -->
                <div class="comp-card-box">
                  <div style="font-weight:700;color:#3b82f6;margin-bottom:12px;">🍽️ ${currentLang === 'tr' ? 'Senin Kaydettiğin Mekanlar' : 'Your Saved Places'}</div>
                  <div style="display:flex;flex-direction:column;gap:8px;max-height:240px;overflow-y:auto;">
                    ${(() => {
                      const places = [];
                      const extract = (vObj) => {
                        Object.entries(vObj || {}).forEach(([k, v]) => {
                          if (Array.isArray(v?.places) && v.places.length > 0) {
                            v.places.forEach(p => places.push({ ...p, location: k }));
                          }
                        });
                      };
                      extract(myStorage.worldVisits);
                      extract(myStorage.turkeyVisits);
                      if (places.length === 0) return `<span style="color:#64748b;font-size:0.85rem;">${currentLang === 'tr' ? 'Henüz kaydedilmiş mekan yok.' : 'No saved places yet.'}</span>`;
                      const catIcons = { restaurant: '🍽️', cafe: '☕', museum: '🏛️', nature: '🏖️', shopping: '🛍️', hotel: '🏨' };
                      return places.map(pl => {
                        const r = (pl.rating !== undefined && pl.rating !== null && pl.rating !== '') ? Math.max(0, Math.min(5, Math.floor(Number(pl.rating) || 0))) : 0;
                        return `
                        <div class="comp-review-item" style="border-radius:8px;padding:8px 10px;font-size:0.85rem;">
                          <div class="comp-review-title" style="display:flex;justify-content:space-between;align-items:center;font-weight:600;">
                            <span>${catIcons[pl.category] || '📍'} ${escapeHtml(pl.name)}</span>
                            <span style="color:#f59e0b;font-size:0.75rem;">${r > 0 ? '⭐'.repeat(r) : `<span style="color:var(--theme-text-muted,#64748b);font-size:0.72rem;font-weight:400;">(${currentLang === 'tr' ? 'Puansız' : 'Unrated'})</span>`}</span>
                          </div>
                          ${pl.note ? `<div style="color:var(--theme-text-muted, #94a3b8);font-size:0.78rem;margin-top:4px;font-style:italic;">"${escapeHtml(pl.note)}"</div>` : ''}
                        </div>
                      `;
                      }).join('');
                    })()}
                  </div>
                </div>

                <!-- Friend's Places -->
                <div class="comp-card-box">
                  <div style="font-weight:700;color:#10b981;margin-bottom:12px;">🍽️ ${currentLang === 'tr' ? `${escapeHtml(safeProfile.username)} Mekanları` : `${escapeHtml(safeProfile.username)} Places`}</div>
                  <div style="display:flex;flex-direction:column;gap:8px;max-height:240px;overflow-y:auto;">
                    ${(() => {
                      const places = [];
                      const extract = (vObj) => {
                        Object.entries(vObj || {}).forEach(([k, v]) => {
                          if (Array.isArray(v?.places) && v.places.length > 0) {
                            v.places.forEach(p => places.push({ ...p, location: k }));
                          }
                        });
                      };
                      extract(safeWorldVisits);
                      extract(safeTurkeyVisits);
                      if (places.length === 0) return `<span style="color:#64748b;font-size:0.85rem;">${currentLang === 'tr' ? 'Arkadaşının kayıtlı mekanı yok.' : 'Friend has no saved places.'}</span>`;
                      const catIcons = { restaurant: '🍽️', cafe: '☕', museum: '🏛️', nature: '🏖️', shopping: '🛍️', hotel: '🏨' };
                      return places.map(pl => {
                        const r = (pl.rating !== undefined && pl.rating !== null && pl.rating !== '') ? Math.max(0, Math.min(5, Math.floor(Number(pl.rating) || 0))) : 0;
                        return `
                        <div class="comp-review-item" style="border-radius:8px;padding:8px 10px;font-size:0.85rem;">
                          <div class="comp-review-title" style="display:flex;justify-content:space-between;align-items:center;font-weight:600;">
                            <span>${catIcons[pl.category] || '📍'} ${escapeHtml(pl.name)}</span>
                            <span style="color:#f59e0b;font-size:0.75rem;">${r > 0 ? '⭐'.repeat(r) : `<span style="color:var(--theme-text-muted,#64748b);font-size:0.72rem;font-weight:400;">(${currentLang === 'tr' ? 'Puansız' : 'Unrated'})</span>`}</span>
                          </div>
                          ${pl.note ? `<div style="color:var(--theme-text-muted, #94a3b8);font-size:0.78rem;margin-top:4px;font-style:italic;">"${escapeHtml(pl.note)}"</div>` : ''}
                        </div>
                      `;
                      }).join('');
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Section 4: Duo Comparison Map -->
          <div id="compare-pane-duomap" class="compare-pane" style="display:none;">
            <div class="duo-map-legend-row">
              <span class="duo-legend-chip common">🟡 ${currentLang === 'tr' ? 'İkiniz de Gezdiniz' : 'Both Visited'} (${commonCountries.length})</span>
              <span class="duo-legend-chip mine">🟢 ${currentLang === 'tr' ? 'Sadece Sen' : 'Only You'} (${onlyMyCountries.length})</span>
              <span class="duo-legend-chip other">🔵 ${currentLang === 'tr' ? `Sadece ${escapeHtml(safeProfile.username)}` : 'Only Friend'} (${onlyOtherCountries.length})</span>
            </div>
            <div id="duo-map-container" class="duo-map-frame" style="width:100%;height:440px;border-radius:16px;overflow:hidden;background:#090d16;position:relative;border:1px solid rgba(255,255,255,0.1);"></div>
          </div>
        </div>
      `;

      // Subtab switching & Duo Map initialization
      let duoMapInstance = null;

      async function initDuoMap() {
        if (duoMapInstance) {
          duoMapInstance.invalidateSize();
          return;
        }

        const mapEl = document.getElementById('duo-map-container');
        if (!mapEl) return;

        duoMapInstance = L.map(mapEl, {
          center: [25, 10],
          zoom: 2,
          minZoom: 1.8,
          maxZoom: 10,
          zoomSnap: 0.25,
          zoomDelta: 0.5,
          wheelPxPerZoomLevel: 60,
          wheelDebounceTime: 0,
          zoomControl: false,
          attributionControl: false
        });

        const baseUrl = import.meta.env.BASE_URL || '/';
        const cleanBase = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
        
        try {
          const geoData = await fetchGeoDataWithCache(`${cleanBase}data/world-countries.json`, 'world-countries');
          if (!geoData || !geoData.features) return;

          const resolveCountryCode = (feature) => {
            const p = feature?.properties || {};
            const directCode = p['ISO3166-1-Alpha-2'] || p.ISO_A2 || p.iso_a2 || feature.id;
            if (directCode && directCode !== '-99') return directCode;
            const cName = p.name || p.NAME || p.admin || p.ADMIN;
            if (cName) {
              const found = WORLD_COUNTRIES.find(x => x.nameEn === cName || x.name === cName);
              if (found) return found.code;
            }
            return directCode || null;
          };

          const duoGeoLayer = L.geoJSON(geoData, {
            style: (feature) => {
              const code = resolveCountryCode(feature);
              const isCommon = commonCountries.includes(code);
              const isMine = onlyMyCountries.includes(code);
              const isOther = onlyOtherCountries.includes(code);

              if (isCommon) {
                return { fillColor: '#f59e0b', fillOpacity: 0.85, color: '#d97706', weight: 1.5 };
              } else if (isMine) {
                return { fillColor: '#10b981', fillOpacity: 0.85, color: '#059669', weight: 1.5 };
              } else if (isOther) {
                return { fillColor: '#3b82f6', fillOpacity: 0.85, color: '#2563eb', weight: 1.5 };
              } else {
                return { fillColor: '#1e293b', fillOpacity: 0.5, color: '#334155', weight: 0.7 };
              }
            },
            onEachFeature: (feature, layer) => {
              const code = resolveCountryCode(feature);
              const cObj = WORLD_COUNTRIES.find(x => x.code === code);
              const cName = cObj ? getCountryDisplayName(cObj) : (feature.properties?.name || code);

              const isCommon = commonCountries.includes(code);
              const isMine = onlyMyCountries.includes(code);
              const isOther = onlyOtherCountries.includes(code);

              let statusBadge = `<span style="color:#94a3b8;">${currentLang === 'tr' ? 'Henüz ikiniz de gitmediniz' : 'Neither visited yet'}</span>`;
              if (isCommon) {
                statusBadge = `<span style="color:#f59e0b;font-weight:700;">🤝 ${currentLang === 'tr' ? 'İkiniz de gezdiniz!' : 'Both of you visited!'}</span>`;
              } else if (isMine) {
                statusBadge = `<span style="color:#10b981;font-weight:700;">⭐ ${currentLang === 'tr' ? 'Sadece Sen gezdin!' : 'Only you visited!'}</span>`;
              } else if (isOther) {
                statusBadge = `<span style="color:#3b82f6;font-weight:700;">🚀 ${currentLang === 'tr' ? `Sadece ${escapeHtml(safeProfile.username)} gezdi!` : 'Only friend visited!'}</span>`;
              }

              const flagIcon = (code === 'IL') ? '' : (cObj?.flag || '🌍');

              layer.bindPopup(`
                <div style="font-family:inherit;padding:6px 8px;text-align:center;min-width:140px;">
                  ${flagIcon ? `<div style="font-size:1.3rem;margin-bottom:2px;">${flagIcon}</div>` : ''}
                  <div style="font-weight:800;color:#0f172a;font-size:0.95rem;">${escapeHtml(cName)}</div>
                  <div style="margin-top:6px;font-size:0.8rem;">${statusBadge}</div>
                </div>
              `);

              layer.on('mouseover', function () {
                if (isCommon || isMine || isOther) {
                  this.setStyle({ weight: 2.5, fillOpacity: 1 });
                }
              });
              layer.on('mouseout', function () {
                duoGeoLayer.resetStyle(this);
              });
            }
          }).addTo(duoMapInstance);

          duoMapInstance.invalidateSize();
          setTimeout(() => duoMapInstance && duoMapInstance.invalidateSize(), 150);
          setTimeout(() => duoMapInstance && duoMapInstance.invalidateSize(), 350);
        } catch (err) {
          console.error('Duo Map load error', err);
        }
      }

      resultsArea.querySelectorAll('.compare-subtab').forEach(btn => {
        btn.addEventListener('click', () => {
          resultsArea.querySelectorAll('.compare-subtab').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const sub = btn.dataset.sub;
          const pCountries = document.getElementById('compare-pane-countries');
          const pCities = document.getElementById('compare-pane-cities');
          const pProvinces = document.getElementById('compare-pane-provinces');
          const pReviews = document.getElementById('compare-pane-reviews');
          const pDuoMap = document.getElementById('compare-pane-duomap');

          if (pCountries) pCountries.style.display = sub === 'countries' ? 'block' : 'none';
          if (pCities) pCities.style.display = sub === 'cities' ? 'block' : 'none';
          if (pProvinces) pProvinces.style.display = sub === 'provinces' ? 'block' : 'none';
          if (pReviews) pReviews.style.display = sub === 'reviews' ? 'block' : 'none';
          if (pDuoMap) pDuoMap.style.display = sub === 'duomap' ? 'block' : 'none';

          if (sub === 'duomap') {
            setTimeout(initDuoMap, 50);
            setTimeout(() => { if (duoMapInstance) duoMapInstance.invalidateSize(); }, 180);
            setTimeout(() => { if (duoMapInstance) duoMapInstance.invalidateSize(); }, 400);
          }
        });
      });
    }

    // Saved friend chips click
    contentArea.querySelectorAll('.saved-friend-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        if (e.target.closest('.sf-del-btn')) return;
        contentArea.querySelectorAll('.saved-friend-chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        const fid = chip.dataset.id;
        const friend = savedFriends.find(f => f.id === fid);
        if (friend && friend.data) {
          applyFriendComparison(
            friend.data.profile || { username: friend.username, avatar: friend.avatar, photoUrl: friend.photoUrl },
            friend.data.worldVisits || {},
            friend.data.turkeyVisits || {},
            friend.data.worldCities || [],
            friend.code
          );
        }
      });
    });

    // Delete saved friend handler
    contentArea.querySelectorAll('.sf-del-btn').forEach(delBtn => {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const fid = delBtn.dataset.id;
        deleteFriend(fid);
        renderCompareTab(contentArea);
      });
    });

    // ── Live Username Friend Search ──
    const searchInput = contentArea.querySelector('#friend-search-input');
    const searchResults = contentArea.querySelector('#friend-search-results');

    function renderSearchResults(travelers) {
      if (!searchResults) return;
      if (!travelers || travelers.length === 0) {
        searchResults.style.display = 'block';
        searchResults.innerHTML = `
          <div style="padding:14px;text-align:center;color:var(--theme-text-muted,#94a3b8);font-size:0.85rem;">
            ${currentLang === 'tr' ? 'Eşleşen gezgin bulunamadı.' : 'No travelers found.'}
          </div>
        `;
        return;
      }

      const currentSaved = getSavedFriends();

      searchResults.style.display = 'block';
      searchResults.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${travelers.map(tr => {
            const isSaved = currentSaved.some(f => f.username?.toLowerCase() === tr.username?.toLowerCase());
            const countryCount = Number(
              tr.stats?.worldCountryCount ??
              tr.worldCountryCount ??
              (tr.worldVisits ? Object.keys(tr.worldVisits).filter(k => !k.includes('::') && tr.worldVisits[k]?.status === 'visited').length : 0)
            );
            const provCount = Number(
              tr.stats?.turkeyCount ??
              tr.turkeyCount ??
              (tr.turkeyVisits ? Object.keys(tr.turkeyVisits).filter(k => tr.turkeyVisits[k]?.status === 'visited').length : 0)
            );
            const cityCount = Number(
              tr.stats?.worldCityCount ??
              tr.worldCityCount ??
              (Array.isArray(tr.worldCities) ? tr.worldCities.length : 0)
            );

            return `
              <div class="friend-search-item" data-username="${escapeHtml(tr.username)}">
                <div class="friend-search-user-info">
                  <div class="friend-search-avatar">
                    ${sanitizePhotoUrl(tr.photoUrl) ? `<img src="${sanitizePhotoUrl(tr.photoUrl)}" class="avatar-custom-img" alt="Avatar" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';" /><span style="display:none;">${escapeHtml(tr.avatar || '🌍')}</span>` : escapeHtml(tr.avatar || '🌍')}
                  </div>
                  <div class="friend-search-meta">
                    <div class="friend-search-name-row">
                      <span class="friend-search-name">${escapeHtml(tr.name || tr.username)}</span>
                      <span class="friend-search-handle">@${escapeHtml(tr.username)}</span>
                    </div>
                    <div class="friend-search-sub">
                      ${countryCount} ${currentLang === 'tr' ? 'Ülke' : 'Countries'} • ${provCount} ${currentLang === 'tr' ? 'İl' : 'Provinces'}${cityCount > 0 ? ` • ${cityCount} ${currentLang === 'tr' ? 'Şehir' : 'Cities'}` : ''}${tr.bio ? ` • ${escapeHtml(tr.bio)}` : ''}
                    </div>
                  </div>
                </div>
                <div class="friend-search-actions">
                  <button type="button" class="btn-compare-traveler" data-username="${escapeHtml(tr.username)}">
                    <span>⚔️</span> <span class="btn-label-text">${currentLang === 'tr' ? 'Kıyasla' : 'Compare'}</span>
                  </button>
                  ${isSaved ? `
                    <button type="button" class="btn-friend-saved" disabled>
                      <span>✓</span> <span class="btn-label-text">${currentLang === 'tr' ? 'Arkadaşın' : 'Friend'}</span>
                    </button>
                  ` : `
                    <button type="button" class="btn-add-traveler" data-username="${escapeHtml(tr.username)}">
                      <span>+</span> <span class="btn-label-text">${currentLang === 'tr' ? 'Ekle' : 'Add'}</span>
                    </button>
                  `}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      searchResults.querySelectorAll('.btn-compare-traveler').forEach(btn => {
        btn.addEventListener('click', async () => {
          const uName = btn.dataset.username;
          const traveler = await getTravelerByUsernameAsync(uName);
          if (traveler) {
            applyFriendComparison(
              { username: traveler.username, avatar: traveler.avatar, photoUrl: traveler.photoUrl, bio: traveler.bio },
              traveler.worldVisits || {},
              traveler.turkeyVisits || {},
              traveler.worldCities || [],
              `@${traveler.username}`
            );
          }
        });
      });

      searchResults.querySelectorAll('.btn-add-traveler').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const uName = btn.dataset.username;
          const traveler = await getTravelerByUsernameAsync(uName);
          if (traveler) {
            saveFriend({
              username: traveler.username,
              avatar: traveler.avatar,
              photoUrl: traveler.photoUrl || null,
              bio: traveler.bio,
              code: `@${traveler.username}`,
              data: {
                profile: { username: traveler.username, avatar: traveler.avatar, photoUrl: traveler.photoUrl, bio: traveler.bio },
                worldVisits: traveler.worldVisits || {},
                turkeyVisits: traveler.turkeyVisits || {},
                worldCities: traveler.worldCities || []
              }
            });
            renderCompareTab(contentArea);
          }
        });
      });
    }

    if (searchInput) {
      let searchTimeout = null;
      const doSearch = async () => {
        const val = searchInput.value.trim();
        const cleanVal = val.replace(/^@+/, '').trim();
        if (cleanVal.length < 3) {
          if (searchResults) {
            searchResults.style.display = 'none';
            searchResults.innerHTML = '';
          }
          return;
        }
        // Immediate local search for instant 0ms feedback
        const localList = searchTravelersByUsername(cleanVal);
        renderSearchResults(localList);
        
        // Cloud search merge
        try {
          const mergedList = await searchTravelersByUsernameAsync(cleanVal);
          if (searchInput.value.trim().replace(/^@+/, '').trim() === cleanVal) {
            renderSearchResults(mergedList);
          }
        } catch (err) {
          console.warn('Async search failed, staying with local list', err);
        }
      };

      searchInput.addEventListener('input', () => {
        if (searchTimeout) clearTimeout(searchTimeout);
        const val = searchInput.value.trim().replace(/^@+/, '').trim();
        if (val.length < 3) {
          if (searchResults) {
            searchResults.style.display = 'none';
            searchResults.innerHTML = '';
          }
          return;
        }
        searchTimeout = setTimeout(() => {
          doSearch();
        }, 200);
      });
    }
  }

  // Mount and render profile view
  render();
}
