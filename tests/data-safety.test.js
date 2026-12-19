import test from 'node:test';
import assert from 'node:assert/strict';

// ─── Tarayıcı taklitleri ────────────────────────────────────────────────────
function memoryStorage() {
  const map = new Map();
  return {
    failKey: null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem(k, v) {
      if (k === this.failKey) {
        const err = new Error('full');
        err.name = 'QuotaExceededError';
        throw err;
      }
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
    clear: () => map.clear()
  };
}

function fakeIndexedDB() {
  const records = new Map();
  const request = (value) => {
    const req = {};
    setTimeout(() => {
      const result = value();
      req.onsuccess?.({ target: { result } });
    });
    return req;
  };
  const db = {
    objectStoreNames: { contains: () => true },
    transaction() {
      const tx = {};
      setTimeout(() => setTimeout(() => tx.oncomplete?.()));
      tx.objectStore = () => ({
        getAll: () => request(() => [...records.values()].map(r => ({ ...r }))),
        add: (r) => request(() => records.set(r.id, r)),
        put: (r) => request(() => records.set(r.id, r)),
        delete: (id) => request(() => records.delete(id)),
        index: () => ({ getAll: (t) => request(() => [...records.values()].filter(r => r.targetId === t)) })
      });
      return tx;
    }
  };
  return { records, open: () => request(() => db) };
}

const idb = fakeIndexedDB();
globalThis.localStorage = memoryStorage();
globalThis.sessionStorage = memoryStorage();
globalThis.window = { indexedDB: idb, addEventListener() {} };
globalThis.indexedDB = idb;

const storage = await import('../src/utils/storage.js');
const photos = await import('../src/utils/photoStorage.js');
const notifications = await import('../src/utils/notificationSystem.js');

const reset = () => {
  localStorage.clear();
  localStorage.failKey = null;
  sessionStorage.clear();
  idb.records.clear();
};
const world = () => storage.getStorageData().worldVisits;
const addPhoto = (id, targetId, extra = {}) => idb.records.set(id, { id, targetId, createdAt: '2026-01-01', ...extra });

test('kullanıcının yazdığı notlar otomatik not sanılıp silinmez', () => {
  for (const note of ['Sahil ziyareti harikaydı', 'Tatil ziyareti', 'Kapı otomatik olarak açıldı', 'Müze (ilk ziyareti)', 'We auto marked the trail']) {
    assert.equal(storage.cleanNote(note), note);
  }
  for (const note of ['Auto-marked', 'Auto-marked (İl ziyareti)', 'Otomatik işaretlendi (Şehir ziyareti)', 'Alt bölge ziyareti ile otomatik işaretlendi', 'Şehir ziyareti ile otomatik işaretlendi']) {
    assert.equal(storage.cleanNote(note), '', note);
  }
});

test('davet/mühürleme mevcut not ve tarihleri ezmez, yeni seyahat ekler', () => {
  reset();
  storage.saveWorldVisit('FR', 'visited', { notes: 'Benim notum', entryDate: '2020-05-01', exitDate: '2020-05-09' });
  const trip = { id: 'v_x', entryDate: '2026-03-03', note: 'Davet notu', buddies: ['@ali'] };
  storage.addTripVisit('FR', trip);
  storage.addTripVisit('FR', trip);
  const fr = world().FR;
  assert.equal(fr.notes, 'Benim notum · Davet notu');
  assert.equal(fr.entryDate, '2020-05-01');
  assert.equal(fr.exitDate, '2020-05-09');
  assert.deepEqual(fr.visits.map(v => v.entryDate), ['2020-05-01', '2026-03-03']);
});

test('davet onayı il kaydını korur; boş notla mühürleme notu silmez', async () => {
  reset();
  storage.saveTurkeyVisit('34', 'visited', { notes: 'Boğaz', entryDate: '2021-01-01' });
  localStorage.setItem('gittigim_yerler_notifications_v2', JSON.stringify([{
    id: 'inv1', placeId: 'TR::34', fromUsername: '@ali', status: 'pending', visitData: { entryDate: '2026-02-02' }
  }]));
  await notifications.acceptTripInvitation('inv1');
  storage.addTripVisit('TR::34', { id: 'v_seal', entryDate: '2026-04-04', note: '' });
  const ist = storage.getStorageData().turkeyVisits['34'];
  assert.equal(ist.notes, 'Boğaz');
  assert.equal(ist.entryDate, '2021-01-01');
  assert.equal(ist.visits.length, 3);
});

test('üst kayıt yalnızca kendine ait içeriği yoksa kaldırılır', async () => {
  reset();
  storage.saveWorldVisit('DE', 'visited');
  storage.saveWorldVisit('IT', 'visited', { notes: 'Roma' });
  storage.saveWorldVisit('ES', 'visited');
  addPhoto('p1', 'ES');
  assert.equal(await storage.releasePlaceIfEmpty('DE'), true);
  assert.equal(await storage.releasePlaceIfEmpty('IT'), false);
  assert.equal(await storage.releasePlaceIfEmpty('ES'), false);
  assert.deepEqual(Object.keys(world()).sort(), ['ES', 'IT']);
});

test('gidilmedi onayı yalnızca içerik varsa istenir (alt kayıtlar dahil)', async () => {
  reset();
  storage.saveWorldVisit('US', 'visited');
  assert.equal(await storage.hasDataAtRisk('US'), false);
  storage.saveWorldVisit('US::New York', 'visited', { rating: 8 });
  assert.equal(await storage.hasDataAtRisk('US'), true);
  storage.saveTurkeyVisit('6', 'visited');
  assert.equal(await storage.hasDataAtRisk('TR::6', { type: 'province' }), false);
  addPhoto('p1', 'TR::6');
  assert.equal(await storage.hasDataAtRisk('TR::6', { type: 'province' }), true);
});

test('istek listesinden çıkarmak yalnızca durumu kaldırır', () => {
  reset();
  storage.saveWorldVisit('JP', 'wishlist', { notes: 'Sakura zamanı' });
  storage.saveWorldVisit('PE', 'wishlist');
  storage.clearPlanStatus('JP');
  storage.clearPlanStatus('PE');
  assert.equal(world().JP.status, 'unvisited');
  assert.equal(world().JP.notes, 'Sakura zamanı');
  assert.equal(world().PE, undefined);
});

test('özel not ile günlük yalnızca aynı metinse birlikte güncellenir', () => {
  assert.equal(storage.mirrorPrivateText('a', 'b', 'a'), 'b');
  assert.equal(storage.mirrorPrivateText('a', 'b', ''), 'b');
  assert.equal(storage.mirrorPrivateText('a', 'b', 'uzun günlük'), 'uzun günlük');
});

test('yedek: boşluklu/aksanlı bölgeler kalır, tehlikeli anahtar ve oturum kimliği korunur', () => {
  reset();
  localStorage.setItem('gv_profile', JSON.stringify({ uid: 'me', isGuest: false, email: 'a@b.c', username: 'ben' }));
  const ok = storage.importBackup(`{"worldVisits":{"US::New York":{"status":"visited"},"FR::Île-de-France":{"status":"visited"},"IT::Valle d'Aosta":{"status":"visited"},"__proto__":{"status":"visited"},"<img>":{}},
    "profile":{"uid":"other","isGuest":true,"email":"x@y.z","username":"baskasi","bio":"merhaba"}}`);
  assert.equal(ok, true);
  assert.deepEqual(Object.keys(world()).sort(), ['FR::Île-de-France', "IT::Valle d'Aosta", 'US::New York']);
  assert.deepEqual(JSON.parse(localStorage.getItem('gv_profile')), { uid: 'me', isGuest: false, email: 'a@b.c', username: 'ben', bio: 'merhaba' });
});

test('yedek: alakasız dosya ve dolu depolama başarısız sayılır, eski veri korunur', () => {
  reset();
  storage.saveWorldVisit('FR', 'visited', { notes: 'eski' });
  assert.equal(storage.importBackup('{}'), false);
  assert.equal(storage.importBackup('{"name":"package"}'), false);
  localStorage.failKey = storage.STORAGE_KEYS.WORLD_CITIES;
  assert.equal(storage.importBackup('{"worldVisits":{"DE":{"status":"visited"}},"worldCities":[]}'), false);
  assert.deepEqual(Object.keys(world()), ['FR']);
});

test('fotoğraflar çıkışta saklanır, başka hesaba görünmez, sahibine geri döner', async () => {
  reset();
  addPhoto('a1', 'FR');
  assert.equal(await photos.stashPhotos('userA'), true);
  assert.equal(await photos.getTotalPhotoCount(), 0);
  assert.deepEqual(await photos.getPhotosByTarget('FR'), []);

  addPhoto('b1', 'FR');
  await photos.restorePhotos('userB');
  assert.deepEqual((await photos.getAllPhotos()).map(p => p.id), ['b1']);
  await photos.deleteAllPhotos();
  await photos.deletePhotosByTarget('FR');
  assert.equal(idb.records.has('a1'), true);

  await photos.restorePhotos('userA');
  await photos.restorePhotos('userA');
  assert.deepEqual((await photos.getPhotosByTarget('FR')).map(p => p.id), ['a1']);

  await photos.stashPhotos('userA');
  await photos.deleteStashedPhotos('userA');
  assert.equal(idb.records.size, 0);
});

test('küçük harfli sahip anahtarıyla saklanan fotoğraflar gerçek uid ile geri döner', async () => {
  reset();
  addPhoto('c1', 'IT');
  await photos.stashPhotos('abcxyz123'); // gv_data_owner_key küçük harfe çevrilmiş uid
  await photos.restorePhotos('AbcXyz123');
  assert.deepEqual((await photos.getPhotosByTarget('IT')).map(p => p.id), ['c1']);
  await photos.stashPhotos('abcxyz123');
  await photos.restorePhotos('OtherUid');
  assert.equal(await photos.getTotalPhotoCount(), 0);
  await photos.deleteStashedPhotos('AbcXyz123');
  assert.equal(idb.records.size, 0);
});

test('puan yayını not metni taşımaz', async () => {
  reset();
  const { saveCommunityReview } = await import('../src/services/communityService.js');
  await saveCommunityReview('FR', 7, 'herkese açık not');
  const rated = await saveCommunityReview('FR', 9);
  assert.equal(rated.note, 'herkese açık not');
  const first = await saveCommunityReview('DE', 5);
  assert.equal(first.note, '');
});
