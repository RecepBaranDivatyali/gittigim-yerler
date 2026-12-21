import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  getCountryVisaInfo,
  setGlobalVisaMatrixForTest,
  lookupGlobalVisaEntry,
  isGlobalVisaMatrixLoaded,
  getPassportVisualMeta
} from '../src/data/worldVisaData.js';
import { getVisaBadgeInfo } from '../src/data/countryGuideData.js';
import { TRANSLATIONS } from '../src/utils/i18n.js';
import { getActiveVisas, getVisaCoverageForCountry } from '../src/utils/storage.js';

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

test('2025-2026 küresel vize güncellemeleri ve XS Somaliland fallback doğrulaması', () => {
  setGlobalVisaMatrixForTest(matrix);

  const deGb = getCountryVisaInfo('GB', 'bordo', null, 'en', 'DE');
  assert.strictEqual(deGb?.status, 'e_vize');
  assert.strictEqual(deGb?.label, 'eTA / e-Visa');

  const frGb = getCountryVisaInfo('GB', 'bordo', null, 'en', 'FR');
  assert.strictEqual(frGb?.status, 'e_vize');
  assert.strictEqual(frGb?.label, 'eTA / e-Visa');

  const ieGb = getCountryVisaInfo('GB', 'bordo', null, 'en', 'IE');
  assert.strictEqual(ieGb?.status, 'vizesiz');

  const usBr = getCountryVisaInfo('BR', 'bordo', null, 'en', 'US');
  assert.strictEqual(usBr?.status, 'e_vize');

  const gbCn = getCountryVisaInfo('CN', 'bordo', null, 'en', 'GB');
  assert.strictEqual(gbCn?.status, 'vizesiz');
  assert.strictEqual(gbCn?.days, 30);

  const caCn = getCountryVisaInfo('CN', 'bordo', null, 'en', 'CA');
  assert.strictEqual(caCn?.status, 'vizesiz');
  assert.strictEqual(caCn?.days, 30);

  const ruCn = getCountryVisaInfo('CN', 'bordo', null, 'en', 'RU');
  assert.strictEqual(ruCn?.status, 'vizesiz');
  assert.strictEqual(ruCn?.days, 30);

  const usCn = getCountryVisaInfo('CN', 'bordo', null, 'en', 'US');
  assert.strictEqual(usCn?.status, 'vize');

  const cnTr = getCountryVisaInfo('TR', 'bordo', null, 'en', 'CN');
  assert.strictEqual(cnTr?.status, 'vizesiz');
  assert.strictEqual(cnTr?.days, 90);

  const trMeBordo = getCountryVisaInfo('ME', 'bordo', null, 'tr', 'TR');
  const trMeYesil = getCountryVisaInfo('ME', 'yesil', null, 'tr', 'TR');
  assert.strictEqual(trMeBordo?.status, 'vize');
  assert.strictEqual(trMeYesil?.status, 'vizesiz');

  const meTr = getCountryVisaInfo('TR', 'bordo', null, 'en', 'ME');
  assert.strictEqual(meTr?.status, 'vize');

  const trLyBordo = getCountryVisaInfo('LY', 'bordo', null, 'tr', 'TR');
  assert.strictEqual(trLyBordo?.status, 'e_vize');

  const trHome = getCountryVisaInfo('TR', 'bordo', null, 'tr', 'TR');
  assert.strictEqual(trHome?.status, 'home');
  assert.strictEqual(trHome?.label, 'Ana Ülkeniz');

  const usXs = getCountryVisaInfo('XS', 'bordo', null, 'en', 'US');
  assert.ok(usXs !== null);
  assert.strictEqual(usXs?.status, 'kapida_vize');
});

test('getPassportVisualMeta gerçek ülke kapak rengi ve ICAO ISO3 kodu döndürür', () => {
  assert.deepStrictEqual(getPassportVisualMeta('US'), { coverTheme: 'navy', iso3: 'USA' });
  assert.deepStrictEqual(getPassportVisualMeta('GB'), { coverTheme: 'navy', iso3: 'GBR' });
  assert.deepStrictEqual(getPassportVisualMeta('DE'), { coverTheme: 'bordo', iso3: 'DEU' });
  assert.deepStrictEqual(getPassportVisualMeta('NZ'), { coverTheme: 'black', iso3: 'NZL' });
  assert.deepStrictEqual(getPassportVisualMeta('SA'), { coverTheme: 'yesil', iso3: 'SAU' });
  assert.deepStrictEqual(getPassportVisualMeta('TR', 'bordo'), { coverTheme: 'bordo', iso3: 'TUR' });
  assert.deepStrictEqual(getPassportVisualMeta('TR', 'yesil'), { coverTheme: 'yesil', iso3: 'TUR' });
  assert.deepStrictEqual(getPassportVisualMeta(''), { coverTheme: 'navy', iso3: 'GLB' });
});

test('getActiveVisas validFrom kontrolü, AT/AU çakışma düzeltmesi ve roamo.app temizliği', () => {
  const prevStorage = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
  try {
    const visas = [
      { id: 'future', visaType: 'other', singleCountry: 'JP', validFrom: '2099-01-01', validUntil: '2099-12-31' },
      { id: 'expired', visaType: 'other', singleCountry: 'CA', validFrom: '2019-01-01', validUntil: '2020-01-01' },
      { id: 'active_at', visaType: 'schengen', issuingCountry: 'AUT', validFrom: '2020-01-01', validUntil: '2099-12-31' }
    ];
    globalThis.localStorage.setItem('gv_user_visas_v1', JSON.stringify(visas));

    const active = getActiveVisas();
    assert.deepStrictEqual(active.map(v => v.id), ['active_at']);

    // Avusturya (AUT) vizesi Avustralya'yı (AU) eşleştirmemeli, Avusturya'yı (AT) eşleştirmeli
    assert.strictEqual(getVisaCoverageForCountry('AU'), null);
    assert.strictEqual(getVisaCoverageForCountry('AT')?.id, 'active_at');

    // Avustralya vizesi hâlâ AU'yu doğru eşleştirmeli
    globalThis.localStorage.setItem('gv_user_visas_v1', JSON.stringify([
      { id: 'active_au', visaType: 'australia', issuingCountry: 'AUS', validFrom: '2020-01-01', validUntil: '2099-12-31' }
    ]));
    assert.strictEqual(getVisaCoverageForCountry('AU')?.id, 'active_au');
    assert.strictEqual(getVisaCoverageForCountry('AT'), null);

    // Sahiplenilmemiş roamo.app adresi posterlerde kalmamalı
    const profileSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'ProfileView.js'), 'utf8');
    const statsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'StatsView.js'), 'utf8');
    assert.doesNotMatch(profileSrc, /roamo\.app/);
    assert.doesNotMatch(statsSrc, /roamo\.app/);
  } finally {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }
});
