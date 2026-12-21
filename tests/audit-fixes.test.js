import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getLocalTodayIso } from '../src/utils/dateUtils.js';
import {
  BLOCKED_USERS_KEY,
  REPORTED_ITEMS_KEY,
  getBlockedCommunityUsers,
  isCommunityUserBlocked,
  blockCommunityUser,
  unblockAllCommunityUsers,
  getReportedCommunityItemIds,
  filterModeratedCommunityItems,
  reportCommunityItem
} from '../src/services/communityService.js';
import {
  MUTE_NOTIFICATIONS_KEY,
  isNotificationsMuted,
  setNotificationsMuted
} from '../src/utils/notifications.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function listJsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...listJsFiles(full));
    else if (entry.name.endsWith('.js')) results.push(full);
  }
  return results;
}

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); }
  };
}

test('dateUtils: getLocalTodayIso formats YYYY-MM-DD in local timezone without UTC shift', () => {
  const localMidnight = new Date(2026, 11, 21, 0, 5, 0);
  assert.strictEqual(getLocalTodayIso(localMidnight), '2026-12-21');
  const localLateNight = new Date(2026, 0, 1, 23, 55, 0);
  assert.strictEqual(getLocalTodayIso(localLateNight), '2026-01-01');
  assert.match(getLocalTodayIso(new Date('invalid')), /^\d{4}-\d{2}-\d{2}$/);
});

test('Zero raw browser alert() or confirm() calls remain in src/', () => {
  const files = listJsFiles(path.join(ROOT, 'src'));
  const offenders = [];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;
      if (/(?<![.\w$])(alert|confirm)\s*\(/.test(line)) {
        offenders.push(`${path.relative(ROOT, file)}:${idx + 1}: ${trimmed}`);
      }
    });
  }
  assert.deepStrictEqual(offenders, [], `Found raw alert/confirm calls:\n${offenders.join('\n')}`);
});

test('Analytics is strictly gated behind explicit privacy consent', () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src', 'main.js'), 'utf8');
  const modalSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'PrivacyConsentModal.js'), 'utf8');
  assert.match(mainSrc, /onPrivacyConsentAccepted\(\(\)\s*=>\s*\{[\s\S]{0,120}initAnalytics\(/);
  assert.strictEqual((mainSrc.match(/\binitAnalytics\(/g) || []).length, 1);
  assert.match(modalSrc, /export function onPrivacyConsentAccepted\(/);
  assert.match(modalSrc, /strictConsentListeners/);
});

test('UGC moderation: report, block, filter, and unblock work cleanly', async () => {
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = createMemoryStorage();
  try {
    assert.deepStrictEqual(getBlockedCommunityUsers(), []);
    assert.strictEqual(blockCommunityUser({ userId: 'bad_u1', username: '@spammer' }), true);
    assert.strictEqual(isCommunityUserBlocked('bad_u1', 'other'), true);
    assert.strictEqual(isCommunityUserBlocked('other_u', 'SPAMMER'), true);
    assert.strictEqual(isCommunityUserBlocked('good_u', 'traveler'), false);

    const reportRes = await reportCommunityItem({
      targetType: 'review',
      targetId: 'rev_bad_1',
      placeId: 'FR',
      reportedUserId: 'u2',
      reportedUsername: 'troll',
      reason: 'inappropriate'
    });
    assert.strictEqual(reportRes.reported, true);
    assert.ok(getReportedCommunityItemIds().includes('rev_bad_1'));

    const filtered = filterModeratedCommunityItems([
      { id: 'rev_ok', userId: 'good_u', username: 'alice' },
      { id: 'rev_blocked', userId: 'bad_u1', username: 'spammer' },
      { id: 'rev_bad_1', userId: 'u2', username: 'troll' }
    ]);
    assert.deepStrictEqual(filtered.map(i => i.id), ['rev_ok']);

    unblockAllCommunityUsers();
    assert.strictEqual(globalThis.localStorage.getItem(BLOCKED_USERS_KEY), null);
    assert.strictEqual(isCommunityUserBlocked('bad_u1', 'spammer'), false);
    assert.ok(globalThis.localStorage.getItem(REPORTED_ITEMS_KEY));
  } finally {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }
});

test('Notifications mute toggle persists via gv_mute_notifications', () => {
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = createMemoryStorage();
  try {
    assert.strictEqual(isNotificationsMuted(), false);
    setNotificationsMuted(true);
    assert.strictEqual(globalThis.localStorage.getItem(MUTE_NOTIFICATIONS_KEY), '1');
    assert.strictEqual(isNotificationsMuted(), true);
    setNotificationsMuted(false);
    assert.strictEqual(isNotificationsMuted(), false);
  } finally {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }
});

test('Firestore rules, account deletion cleanup, accessibility, terms, and dead files', () => {
  const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.match(rules, /match\s+\/community_reports\/\{reportId\}/);
  assert.match(rules, /request\.resource\.data\.reporterUid\s*==\s*request\.auth\.uid/);
  assert.match(rules, /allow\s+read,\s*delete:\s*if\s+isAdmin\(\);/);

  const syncSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'syncService.js'), 'utf8');
  const removeStart = syncSrc.indexOf('async function removeCloudAccount(');
  const removeBody = syncSrc.slice(removeStart);
  assert.match(removeBody, /'community_reviews'/);
  assert.match(removeBody, /'community_places'/);
  assert.match(removeBody, /'trip_invitations'/);
  assert.ok(removeBody.indexOf("'trip_invitations'") < removeBody.indexOf("doc(db, 'users', userDocId)"));

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.doesNotMatch(indexHtml, /user-scalable=no/i);
  assert.doesNotMatch(indexHtml, /maximum-scale=1\.0/i);

  const privacyHtml = fs.readFileSync(path.join(ROOT, 'public', 'privacy.html'), 'utf8');
  assert.match(privacyHtml, /id="terms-tr"/);
  assert.match(privacyHtml, /id="terms-en"/);
  assert.match(privacyHtml, /Virtual Passport Disclaimer/);
  assert.match(privacyHtml, /Sanal Pasaport Uyarısı/);

  assert.strictEqual(fs.existsSync(path.join(ROOT, 'src', 'components', 'StatsView.js')), false);
  assert.strictEqual(fs.existsSync(path.join(ROOT, 'src', 'data', 'badges.js')), false);

  const css = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'main.css'), 'utf8');
  assert.match(css, /\.web-privacy-bar[\s\S]{0,300}z-index:\s*9500/);
});
