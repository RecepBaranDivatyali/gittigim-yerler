import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeSyncData,
  normalizeCloudData,
  dedupeWorldCities,
  isLocalDataOwnedBy,
  reconcileWithCloud,
  clearSyncState,
  flushCloudSync
} from '../src/services/syncService.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear()
  };
}
globalThis.localStorage = memoryStorage();
globalThis.sessionStorage = memoryStorage();

const WORLD = 'gittigim_yerler_world_v2';
const readWorld = () => JSON.parse(localStorage.getItem(WORLD) || '{}');
const setWorld = (v) => localStorage.setItem(WORLD, JSON.stringify(v));
const visit = (notes = '') => ({ status: 'visited', notes });

// Fake server with Firestore mergeFields semantics
function fakeServer(initial = null) {
  const server = { doc: initial, writes: 0, fail: false };
  server.run = async (fn) => {
    if (server.fail) throw new Error('unavailable');
    let pending = null;
    await fn({
      get: async () => ({ exists: () => server.doc !== null, data: () => structuredClone(server.doc) }),
      set: (data, { mergeFields }) => { pending = { data, mergeFields }; }
    });
    if (pending) {
      server.doc = { ...(server.doc || {}) };
      for (const f of pending.mergeFields) server.doc[f] = pending.data[f];
      server.writes += 1;
    }
  };
  return server;
}

const freshDevice = () => localStorage.clear();

test('failed cloud read never writes, neither cloud nor local', async () => {
  freshDevice();
  const server = fakeServer({ userId: 'u1', worldVisits: { FR: visit() } });
  server.fail = true;
  await assert.rejects(reconcileWithCloud('u1', server.run));
  assert.equal(server.writes, 0);
  assert.equal(localStorage.getItem('gv_sync_base_v1'), null);
});

test('empty device restores the cloud instead of overwriting it', async () => {
  freshDevice();
  const server = fakeServer({ userId: 'u1', worldVisits: { FR: visit() }, ratings: { FR: 5 }, legacyField: 1 });
  await reconcileWithCloud('u1', server.run);
  assert.deepEqual(Object.keys(readWorld()), ['FR']);
  assert.deepEqual(server.doc.worldVisits, { FR: visit() });
  assert.deepEqual(server.doc.ratings, { FR: 5 });
  assert.equal(server.doc.legacyField, 1);
});

test('pending deletion survives a failed sync, then replaces the whole map', async () => {
  freshDevice();
  setWorld({ FR: visit(), IT: visit() });
  const server = fakeServer();
  await reconcileWithCloud('u1', server.run);
  setWorld({ FR: visit() });
  server.fail = true;
  await assert.rejects(reconcileWithCloud('u1', server.run));
  server.fail = false;
  await reconcileWithCloud('u1', server.run);
  assert.deepEqual(Object.keys(server.doc.worldVisits), ['FR']);
  assert.deepEqual(Object.keys(readWorld()), ['FR']);
});

test('second device: newer cloud state (edits and deletions) wins over stale local state', async () => {
  freshDevice();
  setWorld({ FR: visit('old'), IT: visit() });
  localStorage.setItem('gv_upcoming_trip', JSON.stringify({ to: 'JP' }));
  const server = fakeServer();
  await reconcileWithCloud('u1', server.run);
  server.doc.worldVisits = { FR: visit('new') };
  server.doc.upcomingTrip = null;
  const writes = server.writes;
  await reconcileWithCloud('u1', server.run);
  assert.deepEqual(readWorld(), { FR: visit('new') });
  assert.equal(localStorage.getItem('gv_upcoming_trip'), null);
  assert.equal(server.writes, writes);
});

test('clearSyncState: a discarded local copy never deletes cloud data', async () => {
  freshDevice();
  setWorld({ FR: visit() });
  const server = fakeServer();
  await reconcileWithCloud('u1', server.run);
  localStorage.removeItem(WORLD);
  clearSyncState();
  await reconcileWithCloud('u1', server.run);
  assert.deepEqual(Object.keys(server.doc.worldVisits), ['FR']);
  assert.deepEqual(Object.keys(readWorld()), ['FR']);
});

test('edit made while the request is in flight stays pending', async () => {
  freshDevice();
  setWorld({ FR: visit() });
  const server = fakeServer();
  await reconcileWithCloud('u1', async (fn) => {
    await server.run(fn);
    setWorld({ FR: visit(), ES: visit() });
  });
  assert.ok(readWorld().ES);
  await reconcileWithCloud('u1', server.run);
  assert.ok(server.doc.worldVisits.ES);
});

test('foreign document is never touched', async () => {
  freshDevice();
  const server = fakeServer({ userId: 'someoneElse' });
  await assert.rejects(reconcileWithCloud('u1', server.run));
  assert.equal(server.writes, 0);
});

test('friends and visa edits are sent and restored', async () => {
  freshDevice();
  localStorage.setItem('gittigim_yerler_saved_friends_v1', JSON.stringify([{ id: 'f1', username: 'Ali' }]));
  localStorage.setItem('gv_visa_overrides', JSON.stringify({ US: 'vize' }));
  const server = fakeServer();
  await reconcileWithCloud('u1', server.run);
  freshDevice();
  await reconcileWithCloud('u1', server.run);
  assert.equal(JSON.parse(localStorage.getItem('gittigim_yerler_saved_friends_v1'))[0].username, 'Ali');
  assert.deepEqual(JSON.parse(localStorage.getItem('gv_visa_overrides')), { US: 'vize' });
});

test('guest -> new account keeps guest data; first sync with existing cloud is a union', () => {
  assert.deepEqual(mergeSyncData(null, { worldVisits: { FR: 1 } }, {}).worldVisits, { FR: 1 });
  assert.deepEqual(
    mergeSyncData(null, { worldVisits: { FR: 2 } }, { worldVisits: { FR: 1, IT: 1 } }).worldVisits,
    { FR: 2, IT: 1 }
  );
});

test('worldCities dedupe by country + city, case-insensitive, repairing lists', async () => {
  const dup = [
    { countryCode: 'IT', cityName: 'Roma', notes: '' },
    { countryCode: 'IT', cityName: 'roma', notes: 'x' },
    { countryCode: 'FR', cityName: 'Roma' }
  ];
  assert.equal(dedupeWorldCities(dup).length, 2);
  assert.equal(dedupeWorldCities(dup)[0].notes, 'x');
  freshDevice();
  localStorage.setItem('gittigim_yerler_cities_v2', JSON.stringify(dup));
  const server = fakeServer({ userId: 'u1', worldCities: [...dup, ...dup] });
  await reconcileWithCloud('u1', server.run);
  assert.equal(server.doc.worldCities.length, 2);
  assert.equal(JSON.parse(localStorage.getItem('gittigim_yerler_cities_v2')).length, 2);
});

test('legacy visaData array is read as userVisas', () => {
  assert.deepEqual(normalizeCloudData({ visaData: [{ id: 'v1' }] }).userVisas, [{ id: 'v1' }]);
});

test('local data is only uploaded to its owner', () => {
  assert.equal(isLocalDataOwnedBy('AbC', { ownerKey: 'abc' }), true);
  assert.equal(isLocalDataOwnedBy('B', { ownerKey: 'a', profile: { uid: 'a' } }), false);
  assert.equal(isLocalDataOwnedBy('B', { ownerKey: '__guest__' }), false);
  assert.equal(isLocalDataOwnedBy('B', { ownerKey: '' }), false);
});

test('flushCloudSync: true for guest, false for a profile without a Firebase session', async () => {
  freshDevice();
  assert.equal(await flushCloudSync(), true);
  localStorage.setItem('gv_profile', JSON.stringify({ username: 'ali' }));
  assert.equal(await flushCloudSync(), false);
});

test('isLocalDataOwnedBy - very old profile without uid is accepted only with a matching e-mail', async () => {
  const { isLocalDataOwnedBy } = await import('../src/services/syncService.js');
  const profile = { username: 'Ahmet', email: 'a@example.com' };
  assert.equal(isLocalDataOwnedBy('uid1', { ownerKey: 'ahmet', email: 'a@example.com', profile }), true);
  assert.equal(isLocalDataOwnedBy('uid2', { ownerKey: 'ahmet', email: 'b@example.com', profile }), false);
});
