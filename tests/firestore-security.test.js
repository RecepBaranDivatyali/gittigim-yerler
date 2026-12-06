import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import feedbackHandler from '../api/feedback.js';
import {
  STORAGE_KEYS,
  saveUserFeedback,
  markUserFeedbackSyncResult,
  updateFeedbackStatus
} from '../src/utils/storage.js';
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

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    ended: false,
    setHeader(name, val) {
      this.headers[name.toLowerCase()] = val;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    }
  };
  return res;
}

test('api/feedback.js - anonim Firestore REST PATCH kaldırılmış ve Origin/Referer doğrulaması zorunlu', () => {
  const src = readProjectFile('api/feedback.js');
  assert.doesNotMatch(src, /firestore\.googleapis\.com/);
  assert.doesNotMatch(src, /method:\s*['"]PATCH['"]/);
  assert.match(src, /new URL\(referer\)\.origin/);
  assert.match(src, /!isAllowedOrigin\(refererOrigin\)/);
  assert.match(src, /res\.status\(403\)\.json\(\{\s*error:\s*['"]Origin not allowed['"]\s*\}\)/);
});

test('api/feedback.js - Origin ve Referer olmayan veya izinli olmayan istekleri 403 ile reddeder', async () => {
  const missingBoth = createMockRes();
  await feedbackHandler({ method: 'POST', headers: {}, body: { message: 'test' } }, missingBoth);
  assert.strictEqual(missingBoth.statusCode, 403);
  assert.deepStrictEqual(missingBoth.body, { error: 'Origin not allowed' });

  const badOrigin = createMockRes();
  await feedbackHandler({ method: 'POST', headers: { origin: 'https://evil.example.com' }, body: { message: 'test' } }, badOrigin);
  assert.strictEqual(badOrigin.statusCode, 403);

  const badReferer = createMockRes();
  await feedbackHandler({ method: 'POST', headers: { referer: 'https://evil.example.com/spam' }, body: { message: 'test' } }, badReferer);
  assert.strictEqual(badReferer.statusCode, 403);

  const malformedReferer = createMockRes();
  await feedbackHandler({ method: 'POST', headers: { referer: 'not-a-valid-url' }, body: { message: 'test' } }, malformedReferer);
  assert.strictEqual(malformedReferer.statusCode, 403);
});

test('api/feedback.js - Web, Capacitor Android/iOS Origin ve geçerli Referer OPTIONS isteklerine izin verir', async () => {
  for (const origin of [
    'https://gittigim-yerler.vercel.app',
    'https://localhost',
    'capacitor://localhost',
    'ionic://localhost'
  ]) {
    const res = createMockRes();
    await feedbackHandler({ method: 'OPTIONS', headers: { origin } }, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.headers['access-control-allow-origin'], origin);
  }

  const refererRes = createMockRes();
  await feedbackHandler({
    method: 'OPTIONS',
    headers: { referer: 'https://gittigim-yerler.vercel.app/map' }
  }, refererRes);
  assert.strictEqual(refererRes.statusCode, 200);
});

test('WorldMapView.js - geri bildirim önce saveUserFeedback ile kaydedilir, sonra Telegram gönderilir ve markUserFeedbackSyncResult çağrılır', () => {
  const src = readProjectFile('src/components/WorldMapView.js');
  assert.match(src, /import\s*\{[^}]*\bmarkUserFeedbackSyncResult\b[^}]*\}\s*from\s*'\.\.\/utils\/storage\.js'/);

  const saveIdx = src.indexOf('await saveUserFeedback(');
  const telegramIdx = src.indexOf('await sendFeedbackToTelegramDirect(');
  const markIdx = src.indexOf('await markUserFeedbackSyncResult(');

  assert.ok(saveIdx > 0, 'saveUserFeedback çağrısı bulunamadı');
  assert.ok(telegramIdx > 0, 'sendFeedbackToTelegramDirect çağrısı bulunamadı');
  assert.ok(markIdx > 0, 'markUserFeedbackSyncResult çağrısı bulunamadı');
  assert.ok(saveIdx < telegramIdx, 'saveUserFeedback, sendFeedbackToTelegramDirect öncesinde çağrılmalı');
  assert.ok(telegramIdx < markIdx, 'markUserFeedbackSyncResult, sendFeedbackToTelegramDirect sonrasında çağrılmalı');
});

test('storage.js - feedback yazımlarında failReason (300) ve devResponse (2000) sınırları uygulanır', async () => {
  const src = readProjectFile('src/utils/storage.js');
  assert.match(src, /export async function markUserFeedbackSyncResult/);
  assert.match(src, /updateDoc\(doc\(db,\s*'feedbacks',\s*id\)/);
  assert.match(src, /\.slice\(0,\s*300\)/);
  assert.match(src, /\.slice\(0,\s*2000\)/);

  await withMockBrowserGlobals(async ({ localStorage }) => {
    const longFail = 'f'.repeat(500);
    const longDevResp = 'd'.repeat(2500);
    const saved = await saveUserFeedback({
      id: 'fb_sec_test_1',
      type: 'bug',
      message: 'm'.repeat(2500),
      contact: 'c'.repeat(300),
      username: 'u'.repeat(200),
      failReason: longFail,
      devResponse: longDevResp,
      synced: false,
      syncedAt: null
    });

    assert.strictEqual(saved.message.length, 2000);
    assert.strictEqual(saved.contact.length, 200);
    assert.strictEqual(saved.username.length, 100);
    assert.strictEqual(saved.failReason.length, 300);
    assert.strictEqual(saved.devResponse.length, 2000);

    await markUserFeedbackSyncResult('fb_sec_test_1', {
      synced: false,
      syncedAt: null,
      failReason: 'x'.repeat(450)
    });
    let stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_FEEDBACKS));
    assert.strictEqual(stored[0].failReason.length, 300);
    assert.strictEqual(stored[0].synced, false);

    await markUserFeedbackSyncResult('fb_sec_test_1', {
      synced: true,
      syncedAt: '2026-01-01T00:00:00.000Z',
      failReason: null
    });
    stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_FEEDBACKS));
    assert.strictEqual(stored[0].synced, true);
    assert.strictEqual(stored[0].syncedAt, '2026-01-01T00:00:00.000Z');
    assert.strictEqual(stored[0].failReason, undefined);

    await updateFeedbackStatus('fb_sec_test_1', 'resolved', 'r'.repeat(2600));
    stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_FEEDBACKS));
    assert.strictEqual(stored[0].devResponse.length, 2000);
    const overrides = JSON.parse(localStorage.getItem(STORAGE_KEYS.FEEDBACK_STATUS_OVERRIDES));
    assert.strictEqual(overrides.fb_sec_test_1.devResponse.length, 2000);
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
  assert.match(rules, /match\s+\/feedbacks\/\{feedbackId\}[\s\S]*?resource\s*==\s*null\s*\|\|\s*isFeedbackOwner\(\)/);
  assert.match(rules, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
});
