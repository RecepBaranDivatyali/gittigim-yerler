import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  STORAGE_KEYS,
  LEGACY_EVAL_STORAGE_KEY,
  grantLegacyFounderAchievementsIfEligible,
  resetTravelData
} from '../src/utils/storage.js';
import {
  LEGACY_FEEDBACK_ACHIEVEMENT_IDS,
  LEGACY_FEEDBACK_CUTOFF_ISO,
  getVisibleAchievements,
  getEarnedAchievements,
  getAchievementProgress
} from '../src/data/achievements.js';
import { addCommunityPlace, saveCommunityReview } from '../src/services/communityService.js';
import { sendTripInvitation } from '../src/utils/notificationSystem.js';

function readProjectFile(relPath) {
  return fs.readFileSync(new URL(`../${relPath}`, import.meta.url), 'utf8');
}

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    }
  };
}

async function withMockBrowserGlobals(fn) {
  const keys = ['localStorage', 'sessionStorage', 'navigator'];
  const originals = keys.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const memLocal = createMemoryStorage();
  const memSession = createMemoryStorage();

  Object.defineProperty(globalThis, 'localStorage', { value: memLocal, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: memSession, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: false, language: 'en-US' },
    configurable: true,
    writable: true
  });

  try {
    return await fn({ localStorage: memLocal, sessionStorage: memSession });
  } finally {
    for (const [k, desc] of originals) {
      if (desc) {
        Object.defineProperty(globalThis, k, desc);
      } else {
        delete globalThis[k];
      }
    }
  }
}

test('Telegram/Feedback kaldırıldı: api/feedback.js yok, WorldMapView temiz ve ProfileView destek maili var', () => {
  const feedbackApiExists = fs.existsSync(new URL('../api/feedback.js', import.meta.url));
  assert.strictEqual(feedbackApiExists, false, 'api/feedback.js dosyası silinmiş olmalı');

  const worldMapSrc = readProjectFile('src/components/WorldMapView.js');
  assert.doesNotMatch(worldMapSrc, /#btn-open-feedback|id="btn-open-feedback"/);
  assert.doesNotMatch(worldMapSrc, /id="feedback-modal"/);
  assert.doesNotMatch(worldMapSrc, /\bsendFeedbackToTelegramDirect\b/);
  assert.match(worldMapSrc, /\bisCurrentUserSuperAdmin\b/);

  const profileSrc = readProjectFile('src/components/ProfileView.js');
  assert.match(profileSrc, /mailto:barandivatyali@gmail\.com/);
  assert.match(profileSrc, /rel="noopener noreferrer"/);
});

test('grantLegacyFounderAchievementsIfEligible - kesim tarihi ve cihaz kurulumu uygunluğunu doğru uygular', async () => {
  const beforeCutoff = new Date(Date.parse(LEGACY_FEEDBACK_CUTOFF_ISO) - 3600_000).toISOString();
  const afterCutoff = new Date(Date.parse(LEGACY_FEEDBACK_CUTOFF_ISO) + 3600_000).toISOString();

  // 1. Kesim tarihinden önceki Firebase hesabı -> 4 legacy başarımı alır
  await withMockBrowserGlobals(async ({ localStorage }) => {
    const changed = grantLegacyFounderAchievementsIfEligible({
      authUser: { metadata: { creationTime: beforeCutoff } }
    });
    assert.strictEqual(changed, true);
    const unlocked = JSON.parse(localStorage.getItem('gv_unlocked_achievements'));
    for (const id of LEGACY_FEEDBACK_ACHIEVEMENT_IDS) {
      assert.ok(unlocked.includes(id), `${id} açılmış olmalı`);
    }
    assert.strictEqual(localStorage.getItem(LEGACY_EVAL_STORAGE_KEY), 'granted');
  });

  // 2. Kesim tarihinden sonraki yeni Firebase hesabı (cihazda eski veri olsa bile) -> ALMAZ
  await withMockBrowserGlobals(async ({ localStorage }) => {
    localStorage.setItem('gv_profile', JSON.stringify({ username: 'old_local' }));
    localStorage.setItem(STORAGE_KEYS.WORLD_VISITS, JSON.stringify({ TR: { status: 'visited' } }));

    const changed = grantLegacyFounderAchievementsIfEligible({
      authUser: { metadata: { creationTime: afterCutoff } }
    });
    assert.strictEqual(changed, false);
    assert.strictEqual(localStorage.getItem('gv_unlocked_achievements'), null);
    assert.strictEqual(localStorage.getItem(LEGACY_EVAL_STORAGE_KEY), 'new_install');
  });

  // 3. Eski yerel verili cihaz (authUser yok) -> 4 legacy başarımı alır
  await withMockBrowserGlobals(async ({ localStorage }) => {
    localStorage.setItem(STORAGE_KEYS.WORLD_VISITS, JSON.stringify({ TR: { status: 'visited' } }));
    const changed = grantLegacyFounderAchievementsIfEligible();
    assert.strictEqual(changed, true);
    const unlocked = JSON.parse(localStorage.getItem('gv_unlocked_achievements'));
    assert.strictEqual(unlocked.length, 4);
    assert.strictEqual(localStorage.getItem(LEGACY_EVAL_STORAGE_KEY), 'granted');
  });

  // 4. Temiz sıfır kurulum (authUser yok, veri yok) -> ALMAZ
  await withMockBrowserGlobals(async ({ localStorage }) => {
    const changed = grantLegacyFounderAchievementsIfEligible();
    assert.strictEqual(changed, false);
    assert.strictEqual(localStorage.getItem('gv_unlocked_achievements'), null);
    assert.strictEqual(localStorage.getItem(LEGACY_EVAL_STORAGE_KEY), 'new_install');
  });

  // 5. Regresyon (a): Çıkış / resetTravelData sonrası gv_privacy_agreed='true' ve gv_unlocked_achievements='[]' kalsa bile ASLA legacy vermez
  await withMockBrowserGlobals(async ({ localStorage }) => {
    localStorage.setItem('gv_privacy_agreed', 'true');
    localStorage.setItem('gv_unlocked_achievements', JSON.stringify(LEGACY_FEEDBACK_ACHIEVEMENT_IDS));
    localStorage.setItem(STORAGE_KEYS.WORLD_VISITS, JSON.stringify({ TR: { status: 'visited' } }));
    await resetTravelData({ skipCloudSync: true });

    assert.strictEqual(localStorage.getItem(LEGACY_EVAL_STORAGE_KEY), 'new_install');
    localStorage.setItem('gv_privacy_agreed', 'true');
    localStorage.setItem('gv_unlocked_achievements', '[]');

    const changed = grantLegacyFounderAchievementsIfEligible({ authUser: null });
    assert.strictEqual(changed, false);
    const unlocked = JSON.parse(localStorage.getItem('gv_unlocked_achievements') || '[]');
    for (const id of LEGACY_FEEDBACK_ACHIEVEMENT_IDS) {
      assert.strictEqual(unlocked.includes(id), false, `${id} çıkış sonrası misafire sızmamalı`);
    }
    assert.strictEqual(localStorage.getItem(LEGACY_EVAL_STORAGE_KEY), 'new_install');
  });

  // 5b. Regresyon (a-ek): Boş JSON/string değerleri ve gv_privacy_agreed='true' tek başına legacy sayılmaz
  await withMockBrowserGlobals(async ({ localStorage }) => {
    localStorage.setItem('gv_privacy_agreed', 'true');
    localStorage.setItem('gv_unlocked_achievements', '[]');
    localStorage.setItem(STORAGE_KEYS.USER_FEEDBACKS, '[]');
    localStorage.setItem('gv_profile', '{}');
    localStorage.setItem('gv_data_owner_key', '   ');
    localStorage.setItem(STORAGE_KEYS.WORLD_VISITS, '{}');
    localStorage.setItem(STORAGE_KEYS.TURKEY_VISITS, '{}');

    const changed = grantLegacyFounderAchievementsIfEligible({ authUser: null });
    assert.strictEqual(changed, false);
    assert.strictEqual(localStorage.getItem(LEGACY_EVAL_STORAGE_KEY), 'new_install');
  });

  // 6. Regresyon (b): Cihazda 'new_install' damgası varken kesim öncesi gerçek eski Firebase hesabı giriş yaparsa 4 Legacy alır
  await withMockBrowserGlobals(async ({ localStorage }) => {
    localStorage.setItem(LEGACY_EVAL_STORAGE_KEY, 'new_install');
    localStorage.setItem('gv_unlocked_achievements', '[]');

    const changed = grantLegacyFounderAchievementsIfEligible({
      authUser: { metadata: { creationTime: '2026-11-01T00:00:00.000Z' } }
    });
    assert.strictEqual(changed, true);
    const unlocked = JSON.parse(localStorage.getItem('gv_unlocked_achievements'));
    for (const id of LEGACY_FEEDBACK_ACHIEVEMENT_IDS) {
      assert.ok(unlocked.includes(id), `${id} eski Firebase hesabı için açılmalı`);
    }
    assert.strictEqual(localStorage.getItem(LEGACY_EVAL_STORAGE_KEY), 'granted');
  });
});

test('getVisibleAchievements - yeni kullanıcıda 80, legacy sahibinde 84 başarım döner', () => {
  const freshVisible = getVisibleAchievements([]);
  assert.strictEqual(freshVisible.length, 80);
  for (const id of LEGACY_FEEDBACK_ACHIEVEMENT_IDS) {
    assert.strictEqual(freshVisible.some(a => a.id === id), false);
  }

  const legacyVisible = getVisibleAchievements(LEGACY_FEEDBACK_ACHIEVEMENT_IDS);
  assert.strictEqual(legacyVisible.length, 84);
  for (const id of LEGACY_FEEDBACK_ACHIEVEMENT_IDS) {
    assert.strictEqual(legacyVisible.some(a => a.id === id), true);
  }
});

test('getEarnedAchievements & getAchievementProgress - gv_user_feedbacks_v1 ile legacy açılmaz, sadece gv_unlocked_achievements geçerlidir', async () => {
  const emptyStorage = { worldVisits: {}, turkeyVisits: {}, worldCities: [] };
  const emptyStats = { worldCountryCount: 0, turkeyCount: 0, worldCityCount: 0 };

  await withMockBrowserGlobals(async ({ localStorage }) => {
    localStorage.setItem(
      STORAGE_KEYS.USER_FEEDBACKS,
      JSON.stringify([
        { id: 'f1', type: 'bug', status: 'resolved' },
        { id: 'f2', type: 'suggestion', status: 'resolved' },
        { id: 'f3', type: 'suggestion', status: 'resolved' },
        { id: 'f4', type: 'suggestion', status: 'resolved' }
      ])
    );

    const earned = getEarnedAchievements(emptyStorage, emptyStats);
    for (const id of LEGACY_FEEDBACK_ACHIEVEMENT_IDS) {
      assert.strictEqual(earned.some(a => a.id === id), false);
    }
    const progress = getAchievementProgress(emptyStorage, emptyStats);
    assert.strictEqual(progress.total, 80);
    assert.strictEqual(progress.earnedCount, 0);

    // Şimdi kalıcı unlockedAchievements içine eklendiğinde:
    localStorage.setItem('gv_unlocked_achievements', JSON.stringify(LEGACY_FEEDBACK_ACHIEVEMENT_IDS));
    const legacyEarned = getEarnedAchievements(emptyStorage, emptyStats);
    assert.strictEqual(legacyEarned.length, 4);
    const legacyProgress = getAchievementProgress(emptyStorage, emptyStats);
    assert.strictEqual(legacyProgress.total, 84);
    assert.strictEqual(legacyProgress.earnedCount, 4);
  });
});

test('ProfileView.js - avatar yüklemesi 350000 karakter sınırı ve 384x384 düşüş sıkıştırması içerir', () => {
  const src = readProjectFile('src/components/ProfileView.js');
  assert.match(src, /350000/);
  assert.match(src, /\[0\.8,\s*0\.65,\s*0\.5\]/);
  assert.match(src, /384/);
});

test('communityService.js - girdi boyut ve puan sınırlarını uygular, Firestore yazımlarını authUid ile korur', async () => {
  const src = readProjectFile('src/services/communityService.js');
  assert.match(src, /if \(db && authUid\)/);
  assert.match(src, /if \(db && auth\?\.currentUser\?\.uid\)/);

  await withMockBrowserGlobals(async () => {
    const place = await addCommunityPlace('TR::34', {
      name: 'N'.repeat(300),
      category: 'restaurant',
      rating: 99,
      note: 'P'.repeat(2500)
    });
    assert.strictEqual(place.name.length, 150);
    assert.strictEqual(place.rating, 10);
    assert.strictEqual(place.note.length, 2000);

    const review = await saveCommunityReview('TR::34', 42, 'R'.repeat(2500));
    assert.strictEqual(review.rating, 10);
    assert.strictEqual(review.note.length, 2000);

    const lowReview = await saveCommunityReview('TR::34', -5, 'ok');
    assert.strictEqual(lowReview.rating, 0);
  });
});

test('notificationSystem.js - gezi daveti alanlarını sınırlar ve Firestore yazımlarını auth.currentUser ile korur', async () => {
  const src = readProjectFile('src/utils/notificationSystem.js');
  assert.match(src, /if \(navigator\.onLine && db && auth\?\.currentUser\?\.uid\)/);
  assert.match(src, /if \(navigator\.onLine && db && auth\?\.currentUser/);

  await withMockBrowserGlobals(async () => {
    const notif = await sendTripInvitation({
      fromProfile: { username: 'gezgin_a', avatar: '🧭' },
      toUsername: '@Gezgin_B',
      placeId: 'FR::Paris',
      placeName: 'L'.repeat(300),
      visitData: {
        notes: 'T'.repeat(1500)
      }
    });
    assert.strictEqual(notif.targetUser, 'gezgin_b');
    assert.strictEqual(notif.placeName.length, 150);
    assert.strictEqual(notif.visitData.notes.length, 1000);
  });
});

test('firestore.rules - temel güvenlik kalkanları, sahiplik bağları ve default-deny kuralları tanımlı', () => {
  const rules = readProjectFile('firestore.rules');
  assert.match(rules, /rules_version\s*=\s*'2'/);
  assert.match(rules, /'email_verified'\s+in\s+request\.auth\.token/);
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /match\s+\/users\/\{userId\}[\s\S]*?allow\s+list:\s*if\s+false/);
  assert.match(rules, /match\s+\/community_places\/\{placeId\}[\s\S]*?request\.resource\.data\.userId\s*==\s*request\.auth\.uid/);
  assert.match(rules, /match\s+\/community_reviews\/\{reviewId\}[\s\S]*?request\.resource\.data\.userId\s*==\s*request\.auth\.uid/);
  assert.match(rules, /function\s+isVerifiedUsernameOwner\(handle\)/);
  assert.match(rules, /function\s+isVerifiedInviteRecipient\(\)/);
  assert.match(rules, /match\s+\/feedbacks\/\{feedbackId\}[\s\S]*?allow\s+read,\s*delete:\s*if\s+isAdmin\(\);[\s\S]*?allow\s+create,\s*update:\s*if\s+false;/);
  assert.match(rules, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
});
