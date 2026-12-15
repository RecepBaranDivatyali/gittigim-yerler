import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  getUsernameLookupKeys,
  isUsernameAvailableInCloud,
  getUsernameLoginHint
} from '../src/services/syncService.js';

test('getUsernameLookupKeys - alt tire, nokta ve tire içeren kullanıcı adını korur ve legacy fallback üretir', () => {
  assert.deepStrictEqual(getUsernameLookupKeys('gezgin_mert'), ['gezgin_mert', 'gezgin mert']);
  assert.deepStrictEqual(getUsernameLookupKeys('  @Gezgin_Mert  '), ['gezgin_mert', 'gezgin mert']);
  assert.deepStrictEqual(getUsernameLookupKeys('gezgin.mert-01'), ['gezgin.mert-01', 'gezgin mert 01']);
  assert.deepStrictEqual(getUsernameLookupKeys('gezginmert'), ['gezginmert']);
  assert.deepStrictEqual(getUsernameLookupKeys(''), []);
  assert.deepStrictEqual(getUsernameLookupKeys(null), []);
});

test('isUsernameAvailableInCloud & getUsernameLoginHint - geçersiz girdilerde güvenli varsayılan döner', async () => {
  assert.strictEqual(await isUsernameAvailableInCloud(''), false);
  assert.strictEqual(await isUsernameAvailableInCloud('ab'), false);
  assert.strictEqual(await isUsernameAvailableInCloud(null), false);

  assert.deepStrictEqual(await getUsernameLoginHint(''), { exists: false });
  assert.deepStrictEqual(await getUsernameLoginHint(null), { exists: false });
});

test('firebase.js - Capacitor native platform için initializeAuth ve persistentSingleTabManager yapılandırması içerir', () => {
  const src = fs.readFileSync(new URL('../src/services/firebase.js', import.meta.url), 'utf8');
  assert.match(src, /initializeAuth/);
  assert.match(src, /browserLocalPersistence/);
  assert.match(src, /browserSessionPersistence/);
  assert.match(src, /inMemoryPersistence/);
  assert.match(src, /persistentSingleTabManager/);
  assert.match(src, /isNativePlatform/);
});

test('LoginPage.js - novalidate, inline mesaj kutusu, kompakt avatar seçici ve alert()-siz akış kullanır', () => {
  const src = fs.readFileSync(new URL('../src/components/LoginPage.js', import.meta.url), 'utf8');
  assert.match(src, /<form id="auth-main-form" class="login-form" novalidate>/);
  assert.match(src, /id="auth-inline-message"/);
  assert.match(src, /id="btn-toggle-avatars"/);
  assert.match(src, /avatar-section-compact/);
  assert.doesNotMatch(src, /\balert\s*\(/);
  assert.doesNotMatch(src, /profileUsername\.replace\(\/\[._-\]\/g/);
});

test('main.js - Harita-öncelikli açılış ve Android geri tuşunda login modal kapatma içerir', () => {
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(mainSrc, /restoreExistingSession/);
  assert.match(mainSrc, /ensureGuestSession/);
  assert.match(mainSrc, /window\.__openRoamoLogin\s*=\s*showLoginModal/);
  assert.match(mainSrc, /currentView\s*===\s*'login'[\s\S]*?showMap\(\)[\s\S]*?return\s+'consumed'/);
});

test('LoginPage.js - misafir/hesap geçiş izolasyonu ve legacy rozet temizliği kurallarını uygular', () => {
  const loginSrc = fs.readFileSync(new URL('../src/components/LoginPage.js', import.meta.url), 'utf8');
  assert.match(loginSrc, /export function restoreExistingSession\(/);
  assert.match(loginSrc, /export async function ensureGuestSession\(/);
  assert.match(loginSrc, /isCreatingAccount\s*=\s*Boolean\(isNewAccount\)/);
  assert.match(loginSrc, /canMigrateUnownedLegacy\s*=\s*Boolean\(migrateLegacyData\s*&&\s*!prevOwnerKey\)/);
  assert.match(loginSrc, /ensureGuestSession[\s\S]*?auth\.signOut\(\)/);
  assert.match(loginSrc, /isGuestCreatingNewAccount/);
  assert.match(loginSrc, /isGuestSigningIntoExistingAccount/);
  assert.match(loginSrc, /isSwitchingFromAccountToGuest/);
  assert.match(loginSrc, /resetTravelData\(\{\s*skipCloudSync:\s*true\s*\}\)/);
  assert.match(loginSrc, /LEGACY_FEEDBACK_ACHIEVEMENT_IDS/);
  assert.match(loginSrc, /'new_install'/);
});

test('WorldMapView.js & ProfileView.js - misafir yedekleme önerileri içerir ve sync pill alert() kullanmaz', () => {
  const mapSrc = fs.readFileSync(new URL('../src/components/WorldMapView.js', import.meta.url), 'utf8');
  const profileSrc = fs.readFileSync(new URL('../src/components/ProfileView.js', import.meta.url), 'utf8');

  assert.match(mapSrc, /guest-backup-nudge/);
  assert.match(profileSrc, /guest-profile-cta-card/);

  const syncPillMatch = profileSrc.match(/syncPill\.addEventListener\('click',[\s\S]{0,350}/);
  assert.ok(syncPillMatch, 'profile-cloud-sync-pill click listener bulunmalı');
  assert.doesNotMatch(syncPillMatch[0], /\balert\s*\(/);
});
