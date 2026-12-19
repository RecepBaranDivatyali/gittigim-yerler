import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  getCountryVisaInfo,
  setGlobalVisaMatrixForTest,
  lookupGlobalVisaEntry,
  isGlobalVisaMatrixLoaded
} from '../src/data/worldVisaData.js';
import { getVisaBadgeInfo } from '../src/data/countryGuideData.js';
import { TRANSLATIONS } from '../src/utils/i18n.js';

const ROOT = process.cwd();
const matrix = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'globalVisaMatrix.json'), 'utf8')
);

test('Global pasaport vize matrisi - gerçek ülke kuralları ve territory fallback', () => {
  setGlobalVisaMatrixForTest(matrix);
  assert.strictEqual(isGlobalVisaMatrixLoaded(), true);

  const usFr = getCountryVisaInfo('FR', 'bordo', null, 'en', 'US');
  assert.strictEqual(usFr?.status, 'vizesiz');
  assert.strictEqual(usFr?.days, 90);
  assert.strictEqual(usFr?.passportCountry, 'US');
  assert.strictEqual(usFr?.passportNote, '');

  const usGb = getCountryVisaInfo('GB', 'bordo', null, 'en', 'US');
  assert.strictEqual(usGb?.status, 'e_vize');
  assert.strictEqual(usGb?.label, 'eTA / e-Visa');

  const deFr = getCountryVisaInfo('FR', 'bordo', null, 'en', 'DE');
  assert.strictEqual(deFr?.status, 'vizesiz');

  const deUs = getCountryVisaInfo('US', 'bordo', null, 'en', 'DE');
  assert.strictEqual(deUs?.status, 'e_vize');
  assert.strictEqual(deUs?.label, 'eTA / e-Visa');

  const inGb = getCountryVisaInfo('GB', 'bordo', null, 'en', 'IN');
  assert.strictEqual(inGb?.status, 'vize');

  const gbTr = getCountryVisaInfo('TR', 'bordo', null, 'en', 'GB');
  assert.strictEqual(gbTr?.status, 'vizesiz');
  assert.strictEqual(gbTr?.days, 90);

  // Territory fallback: PR -> US -> FR
  const prFr = getCountryVisaInfo('FR', 'bordo', null, 'en', 'PR');
  assert.strictEqual(prFr?.status, 'vizesiz');
  assert.strictEqual(prFr?.days, 90);
  assert.strictEqual(lookupGlobalVisaEntry('PR', 'US')?.s, 'home');
});

test('TR pasaportu Bordo vs Yeşil ayrımı korunuyor ve seçilmemiş pasaport null döner', () => {
  setGlobalVisaMatrixForTest(matrix);

  const trDeBordo = getCountryVisaInfo('DE', 'bordo', null, 'tr', 'TR');
  const trDeYesil = getCountryVisaInfo('DE', 'yesil', null, 'tr', 'TR');
  assert.strictEqual(trDeBordo?.status, 'vize');
  assert.strictEqual(trDeYesil?.status, 'vizesiz');

  // Seçilmemiş / Global pasaport asla Türk pasaportuna düşmez
  assert.strictEqual(getCountryVisaInfo('FR', 'bordo', null, 'en', ''), null);
  assert.strictEqual(getVisaBadgeInfo('FR', 'bordo', null, 'en', ''), null);

  // Ana ülke kontrolü
  const usHome = getCountryVisaInfo('US', 'bordo', null, 'en', 'US');
  assert.strictEqual(usHome?.status, 'home');
  assert.strictEqual(usHome?.label, 'Home Country');

  const usHomeTr = getCountryVisaInfo('US', 'bordo', null, 'tr', 'US');
  assert.strictEqual(usHomeTr?.status, 'home');
  assert.strictEqual(usHomeTr?.label, 'Ana Ülkeniz');
});

test('i18n anahtarları, PassportPickerModal ve WorldMapView entegrasyonu tam', () => {
  const requiredKeys = [
    'visa_select_passport_title',
    'visa_select_passport_desc',
    'visa_select_passport_search',
    'visa_select_passport_cta',
    'visa_change_passport',
    'visa_passport_label',
    'visa_home_country',
    'visa_eta_label',
    'visa_restricted_label'
  ];
  for (const k of requiredKeys) {
    assert.ok(TRANSLATIONS.en[k], `Missing EN key: ${k}`);
    assert.ok(TRANSLATIONS.tr[k], `Missing TR key: ${k}`);
  }

  const pickerSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'PassportPickerModal.js'),
    'utf8'
  );
  assert.match(pickerSrc, /openPassportPickerModal/);
  assert.match(pickerSrc, /passport-picker-overlay/);
  assert.match(pickerSrc, /escapeHtml/);

  const mapSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'WorldMapView.js'),
    'utf8'
  );
  assert.match(mapSrc, /btn-visa-change-passport/);
  assert.match(mapSrc, /btn-popup-select-passport/);
  assert.doesNotMatch(mapSrc, /Turkish Passport Reference/);
});
