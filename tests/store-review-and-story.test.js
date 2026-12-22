import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORE_REVIEW_STORAGE_KEY,
  getStoreReviewUrl,
  isEligibleForStoreReview,
  maybeShowStoreReviewPrompt
} from '../src/utils/storeReviewPrompt.js';
import {
  estimateCloudPayloadBytes,
  pruneEmptyCloudEntries
} from '../src/services/syncService.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('isEligibleForStoreReview - eşikler, rated/dismissed ve 14 gün/later2 kuralları', () => {
  const dayMs = 86400 * 1000;
  const now = 1_750_000_000_000;

  assert.equal(isEligibleForStoreReview({ visitedCountries: 4, earnedMedals: 2, storage: memoryStorage() }), false);
  assert.equal(isEligibleForStoreReview({ visitedCountries: 5, earnedMedals: 0, storage: memoryStorage() }), true);
  assert.equal(isEligibleForStoreReview({ visitedCountries: 0, earnedMedals: 3, storage: memoryStorage() }), true);

  assert.equal(
    isEligibleForStoreReview({
      visitedCountries: 8,
      storage: memoryStorage({ [STORE_REVIEW_STORAGE_KEY]: 'rated' })
    }),
    false
  );
  assert.equal(
    isEligibleForStoreReview({
      earnedMedals: 5,
      storage: memoryStorage({ [STORE_REVIEW_STORAGE_KEY]: 'dismissed' })
    }),
    false
  );

  // 13 gün geçtiyse henüz gösterilmez, 14 gün dolduğunda tekrar gösterilir
  assert.equal(
    isEligibleForStoreReview({
      visitedCountries: 6,
      now,
      storage: memoryStorage({ [STORE_REVIEW_STORAGE_KEY]: `later:${now - 13 * dayMs}` })
    }),
    false
  );
  assert.equal(
    isEligibleForStoreReview({
      visitedCountries: 6,
      now,
      storage: memoryStorage({ [STORE_REVIEW_STORAGE_KEY]: `later:${now - 14 * dayMs}` })
    }),
    true
  );

  // later2 kalıcı olarak durdurur
  assert.equal(
    isEligibleForStoreReview({
      visitedCountries: 20,
      earnedMedals: 10,
      now,
      storage: memoryStorage({ [STORE_REVIEW_STORAGE_KEY]: `later2:${now - 60 * dayMs}` })
    }),
    false
  );
});

test('getStoreReviewUrl - mağaza kaynaklarına göre doğru URL döner', () => {
  assert.equal(
    getStoreReviewUrl('google_play'),
    'https://play.google.com/store/apps/details?id=com.gittigimyerler.app'
  );
  assert.equal(
    getStoreReviewUrl({ install_source: 'huawei_appgallery' }),
    'https://appgallery.huawei.com/app/C119214467'
  );
  assert.equal(
    getStoreReviewUrl({ install_source: 'ios_app_store' }),
    'https://apps.apple.com/app/id6819730129?action=write-review'
  );
  assert.equal(
    getStoreReviewUrl({ installSource: 'apple_app_store' }),
    'https://apps.apple.com/app/id6819730129?action=write-review'
  );
  assert.equal(
    getStoreReviewUrl('web'),
    'https://play.google.com/store/apps/details?id=com.gittigimyerler.app'
  );
  assert.equal(
    getStoreReviewUrl('unknown_source'),
    'https://play.google.com/store/apps/details?id=com.gittigimyerler.app'
  );
});

test('maybeShowStoreReviewPrompt - DOM olmayan Node ortamında güvenle false döner', () => {
  assert.equal(maybeShowStoreReviewPrompt({ visitedCountries: 10, earnedMedals: 5 }), false);
});

test('estimateCloudPayloadBytes - UTF-8 bayt uzunluğunu doğru hesaplar', () => {
  assert.equal(estimateCloudPayloadBytes(null), 2); // "{}"
  const payload = { note: 'İstanbul' };
  const expected = Buffer.byteLength(JSON.stringify(payload), 'utf8');
  assert.equal(estimateCloudPayloadBytes(payload), expected);
});

test('pruneEmptyCloudEntries - boş şişkinliği temizler, notları ve deletedAt tombstone kayıtlarını korur', () => {
  const original = {
    userId: 'u1',
    worldVisits: {
      AQ: {},
      KP: { status: 'unvisited' },
      VU: { status: 'unvisited', notes: '', rating: 0 },
      FR: { status: 'visited' },
      IT: { status: 'unvisited', notes: 'Sonraki rota' },
      DE: { status: 'unvisited', deletedAt: 1750000000000 },
      ES: { status: 'unvisited', updatedAt: 1750000001000 },
      JP: { status: 'unvisited', expenses: { currency: 'JPY', items: [{ amount: 3000 }] } }
    },
    turkeyVisits: {
      '01': {},
      '02': { status: 'unvisited' },
      '34': { status: 'visited', notes: 'Boğaz' },
      '06': { status: 'unvisited', deletedAt: 1750000002000 }
    }
  };

  const pruned = pruneEmptyCloudEntries(original);

  assert.deepEqual(Object.keys(pruned.worldVisits).sort(), ['DE', 'ES', 'FR', 'IT', 'JP']);
  assert.deepEqual(Object.keys(pruned.turkeyVisits).sort(), ['06', '34']);
  assert.deepEqual(pruned.worldVisits.DE, { status: 'unvisited', deletedAt: 1750000000000 });
  assert.deepEqual(pruned.worldVisits.IT, { status: 'unvisited', notes: 'Sonraki rota' });
  assert.deepEqual(pruned.turkeyVisits['06'], { status: 'unvisited', deletedAt: 1750000002000 });

  // Orijinal payload mutasyona uğramamalı
  assert.ok('AQ' in original.worldVisits);
  assert.ok('01' in original.turkeyVisits);
});
