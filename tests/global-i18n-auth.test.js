import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

import { sha256Hex, sha256HexSync } from '../src/utils/security.js';
import {
  detectDefaultLanguage,
  getLanguage,
  setLanguage,
  t,
  TRANSLATIONS
} from '../src/utils/i18n.js';
import { getContinentName } from '../src/data/worldData.js';
import { getTurkeyRegionName } from '../src/data/turkeyData.js';
import { getLocalizedName } from '../src/data/regionNames.js';
import { getLocalizedVisaInfo } from '../src/data/worldVisaData.js';
import { getLocalizedCountryGuide } from '../src/data/countryGuideData.js';
import { getAirlineCountryLabel } from '../src/data/airlineData.js';
import { getAircraftBlueprint } from '../src/data/aircraftBlueprints.js';

function withMockedGlobal(prop, mockValue, fn) {
  const origDesc = Object.getOwnPropertyDescriptor(globalThis, prop);
  Object.defineProperty(globalThis, prop, {
    value: mockValue,
    configurable: true,
    writable: true
  });
  try {
    return fn();
  } finally {
    if (origDesc) {
      Object.defineProperty(globalThis, prop, origDesc);
    } else {
      delete globalThis[prop];
    }
  }
}

async function withMockedGlobalAsync(prop, mockValue, fn) {
  const origDesc = Object.getOwnPropertyDescriptor(globalThis, prop);
  Object.defineProperty(globalThis, prop, {
    value: mockValue,
    configurable: true,
    writable: true
  });
  try {
    return await fn();
  } finally {
    if (origDesc) {
      Object.defineProperty(globalThis, prop, origDesc);
    } else {
      delete globalThis[prop];
    }
  }
}

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
}

// ── 1. Pure-JS SHA-256 & Fallback Tests ──────────────────────────────────────
test('sha256HexSync & sha256Hex - RFC 6234 standart test vektörlerini doğrular', async () => {
  const vectors = [
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
    ]
  ];

  for (const [input, expected] of vectors) {
    assert.strictEqual(sha256HexSync(input), expected);
    assert.strictEqual(await sha256Hex(input), expected);
  }
});

test('sha256HexSync & sha256Hex - Türkçe UTF-8 ve çok bloklu girdilerde Node crypto ile birebir eşleşir', async () => {
  const samples = [
    'Gezgin 🇹🇷 üğşıöç İÜĞŞÖÇ',
    'İstanbul-Kapadokya-Antalya rotası 🌍✈️ ' + 'x'.repeat(140)
  ];

  for (const text of samples) {
    const expected = crypto.createHash('sha256').update(text, 'utf8').digest('hex');
    assert.strictEqual(sha256HexSync(text), expected);
    assert.strictEqual(await sha256Hex(text), expected);
  }
});

test('sha256Hex - crypto.subtle yokken veya hata verdiğinde pure-JS fallback çalışır', async () => {
  const text = 'apple-nonce-wkwebview-test-üğş';
  const expected = crypto.createHash('sha256').update(text, 'utf8').digest('hex');

  await withMockedGlobalAsync('crypto', undefined, async () => {
    assert.strictEqual(await sha256Hex(text), expected);
  });

  await withMockedGlobalAsync('crypto', {
    subtle: {
      digest: async () => {
        throw new Error('SubtleCrypto unavailable in insecure WKWebView');
      }
    }
  }, async () => {
    assert.strictEqual(await sha256Hex(text), expected);
  });
});

// ── 2. i18n & Language Detection Tests ───────────────────────────────────────
test('detectDefaultLanguage - cihaz dillerini doğru algılar ve TR dışı/tanımsızda en döner', () => {
  withMockedGlobal('navigator', undefined, () => {
    assert.strictEqual(detectDefaultLanguage(), 'en');
  });

  for (const langs of [['en-US', 'tr-TR'], ['de-DE'], ['ja-JP'], ['fr-FR']]) {
    withMockedGlobal('navigator', { languages: langs, language: langs[0] }, () => {
      assert.strictEqual(detectDefaultLanguage(), 'en');
    });
  }

  for (const langs of [['tr'], ['tr-TR', 'en-US']]) {
    withMockedGlobal('navigator', { languages: langs, language: langs[0] }, () => {
      assert.strictEqual(detectDefaultLanguage(), 'tr');
    });
  }

  withMockedGlobal('navigator', { languages: [], language: 'tr-TR' }, () => {
    assert.strictEqual(detectDefaultLanguage(), 'tr');
  });

  withMockedGlobal('navigator', { languages: [], language: 'es-ES' }, () => {
    assert.strictEqual(detectDefaultLanguage(), 'en');
  });
});

test('getLanguage - localStorage gv_language tercihi cihaz diline önceliklidir', () => {
  withMockedGlobal('navigator', { languages: ['tr-TR'], language: 'tr-TR' }, () => {
    withMockedGlobal('localStorage', createMemoryStorage({ gv_language: 'en' }), () => {
      assert.strictEqual(getLanguage(), 'en');
    });
  });

  withMockedGlobal('navigator', { languages: ['en-US'], language: 'en-US' }, () => {
    withMockedGlobal('localStorage', createMemoryStorage({ gv_language: 'tr' }), () => {
      assert.strictEqual(getLanguage(), 'tr');
    });
    withMockedGlobal('localStorage', createMemoryStorage({ gv_language: 'fr' }), () => {
      assert.strictEqual(getLanguage(), 'en');
    });
  });
});

test('TRANSLATIONS.en ve TRANSLATIONS.tr %100 anahtar eşitliğine sahiptir', () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  const trKeys = Object.keys(TRANSLATIONS.tr).sort();
  assert.deepStrictEqual(enKeys, trKeys);
  assert.ok(enKeys.length > 100);
  for (const key of enKeys) {
    assert.strictEqual(typeof TRANSLATIONS.en[key], 'string');
    assert.strictEqual(typeof TRANSLATIONS.tr[key], 'string');
    assert.ok(TRANSLATIONS.en[key].length > 0, `Empty EN translation for ${key}`);
    assert.ok(TRANSLATIONS.tr[key].length > 0, `Empty TR translation for ${key}`);
  }
});

test('t() - parametre interpolasyonu ve EN öncelikli fallback davranışı çalışır', () => {
  withMockedGlobal('localStorage', createMemoryStorage({ gv_language: 'en' }), () => {
    assert.strictEqual(t('countriesVisited'), 'Countries Visited');
    assert.strictEqual(
      t('medalsEarned', { count: 5, total: 20, percent: 25 }),
      '5 / 20 Medals Earned (25%)'
    );
    assert.strictEqual(t('non_existent_translation_key'), 'non_existent_translation_key');
  });

  withMockedGlobal('localStorage', createMemoryStorage({ gv_language: 'tr' }), () => {
    assert.strictEqual(t('countriesVisited'), 'Ülke Gezildi');
    const savedTr = TRANSLATIONS.tr.countriesVisited;
    delete TRANSLATIONS.tr.countriesVisited;
    try {
      // TR anahtarı eksikse EN birincil yedek olarak dönmelidir
      assert.strictEqual(t('countriesVisited'), 'Countries Visited');
    } finally {
      TRANSLATIONS.tr.countriesVisited = savedTr;
    }
  });

  withMockedGlobal('localStorage', createMemoryStorage(), () => {
    setLanguage('en');
    assert.strictEqual(getLanguage(), 'en');
  });
});

// ── 3. Store Metadata Validation Tests ───────────────────────────────────────
test('store-metadata.json - Apple, Google Play, Huawei karakter sınırları ve sahne bütünlüğü geçerlidir', () => {
  const raw = fs.readFileSync(new URL('../store-metadata.json', import.meta.url), 'utf8');
  const meta = JSON.parse(raw);

  assert.strictEqual(meta.primaryLocale, 'en-US');

  for (const locale of ['en-US', 'tr']) {
    const apple = meta.apple?.[locale];
    assert.ok(apple, `Missing apple.${locale}`);
    assert.ok(apple.name.length > 0 && apple.name.length <= 30, `apple.${locale}.name length=${apple.name.length}`);
    assert.ok(apple.subtitle.length > 0 && apple.subtitle.length <= 30, `apple.${locale}.subtitle length=${apple.subtitle.length}`);
    assert.ok(apple.keywords.length > 0 && apple.keywords.length <= 100, `apple.${locale}.keywords length=${apple.keywords.length}`);
    assert.ok(apple.promotionalText.length > 0 && apple.promotionalText.length <= 170, `apple.${locale}.promotionalText length=${apple.promotionalText.length}`);
    assert.ok(apple.description.length > 0 && apple.description.length <= 4000, `apple.${locale}.description length=${apple.description.length}`);
    assert.ok(apple.whatsNew.length > 0 && apple.whatsNew.length <= 4000);
  }

  for (const locale of ['en-US', 'tr-TR']) {
    const gp = meta.googlePlay?.[locale];
    assert.ok(gp, `Missing googlePlay.${locale}`);
    assert.ok(gp.title.length > 0 && gp.title.length <= 30, `googlePlay.${locale}.title length=${gp.title.length}`);
    assert.ok(gp.shortDescription.length > 0 && gp.shortDescription.length <= 80, `googlePlay.${locale}.shortDescription length=${gp.shortDescription.length}`);
    assert.ok(gp.fullDescription.length > 0 && gp.fullDescription.length <= 4000, `googlePlay.${locale}.fullDescription length=${gp.fullDescription.length}`);
    assert.ok(gp.releaseNotes.length > 0 && gp.releaseNotes.length <= 500, `googlePlay.${locale}.releaseNotes length=${gp.releaseNotes.length}`);

    const hw = meta.huawei?.[locale];
    assert.ok(hw, `Missing huawei.${locale}`);
    assert.ok(hw.appName.length > 0 && hw.appName.length <= 30, `huawei.${locale}.appName length=${hw.appName.length}`);
    assert.ok(hw.briefInfo.length > 0 && hw.briefInfo.length <= 80, `huawei.${locale}.briefInfo length=${hw.briefInfo.length}`);
    assert.ok(hw.appDesc.length > 0 && hw.appDesc.length <= 4000, `huawei.${locale}.appDesc length=${hw.appDesc.length}`);
    assert.ok(hw.newFeatures.length > 0 && hw.newFeatures.length <= 500, `huawei.${locale}.newFeatures length=${hw.newFeatures.length}`);
  }

  const enShot = meta.screenshots?.['en-US'];
  const trShot = meta.screenshots?.['tr-TR'];
  assert.ok(enShot?.featureGraphic?.title && enShot?.featureGraphic?.subtitle);
  assert.ok(trShot?.featureGraphic?.title && trShot?.featureGraphic?.subtitle);
  assert.ok(Array.isArray(enShot?.scenes) && enShot.scenes.length >= 5);
  assert.ok(Array.isArray(trShot?.scenes) && trShot.scenes.length === enShot.scenes.length);
  assert.deepStrictEqual(
    enShot.scenes.map(s => s.id),
    trShot.scenes.map(s => s.id)
  );
  for (const scene of [...enShot.scenes, ...trShot.scenes]) {
    assert.ok(scene.id && scene.eyebrow && scene.title && scene.subtitle);
  }
});

// ── 4. Data Localization Helpers Tests ───────────────────────────────────────
test('veri yerelleştirme yardımcıları - EN ve TR için beklenen çıktıları üretir', () => {
  // getContinentName
  assert.strictEqual(getContinentName('europe', 'en'), 'Europe');
  assert.strictEqual(getContinentName('europe', 'tr'), 'Avrupa');
  assert.strictEqual(getContinentName('antarctica', 'en'), 'Antarctica');
  assert.strictEqual(getContinentName('antarctica', 'tr'), 'Antarktika');

  // getTurkeyRegionName
  assert.strictEqual(getTurkeyRegionName('marmara', 'en'), 'Marmara');
  assert.strictEqual(getTurkeyRegionName('marmara', 'tr'), 'Marmara Bölgesi');
  assert.strictEqual(getTurkeyRegionName('ic_anadolu', 'en'), 'Central Anatolia');

  // getLocalizedName (regionNames.js)
  assert.strictEqual(getLocalizedName('Île-de-France', 'FR', 'tr'), 'Paris ve Çevresi');
  assert.strictEqual(getLocalizedName('Île-de-France', 'FR', 'en'), 'Île-de-France');
  assert.strictEqual(getLocalizedName('Üsküp Bölgesi (Skopje)', 'MK', 'en'), 'Skopje Region');
  assert.strictEqual(getLocalizedName('', 'FR', 'en'), 'Unknown Region');
  assert.strictEqual(getLocalizedName('', 'FR', 'tr'), 'Bilinmeyen Bölge');

  // getLocalizedVisaInfo
  const visaEn = getLocalizedVisaInfo({ vb: 'free', vd: '90 Gün Vizesiz' }, 'en');
  const visaTr = getLocalizedVisaInfo({ vb: 'free', vd: '90 Gün Vizesiz' }, 'tr');
  assert.strictEqual(visaEn.status, 'vizesiz');
  assert.strictEqual(visaEn.passportNote, 'Reference: Turkish Passport');
  assert.notStrictEqual(visaEn.label, visaTr.label);
  assert.strictEqual(visaTr.passportNote, 'Referans: Türk Pasaportu');
  withMockedGlobal('localStorage', { getItem: (k) => (k === 'gv_home_country' ? 'TR' : null) }, () => {
    assert.strictEqual(getLocalizedVisaInfo('FR', 'en')?.status, 'vize');
  });
  withMockedGlobal('localStorage', { getItem: (k) => (k === 'gv_home_country' ? '' : null) }, () => {
    assert.strictEqual(getLocalizedVisaInfo('FR', 'en'), null);
  });

  // getLocalizedCountryGuide
  const guideEn = getLocalizedCountryGuide('TR', 'en');
  const guideTr = getLocalizedCountryGuide('TR', 'tr');
  assert.ok(guideEn && guideTr);
  assert.match(guideTr.vd, /Ana Vatan/);
  assert.notStrictEqual(guideEn.vd, guideTr.vd);
  assert.strictEqual(getLocalizedCountryGuide('', 'en'), null);

  // getAirlineCountryLabel
  assert.strictEqual(getAirlineCountryLabel('Almanya', 'en'), 'Germany');
  assert.strictEqual(getAirlineCountryLabel('Almanya', 'tr'), 'Almanya');
  assert.strictEqual(getAirlineCountryLabel('İngiltere', 'en'), 'United Kingdom');

  // getAircraftBlueprint
  const svgEn = getAircraftBlueprint('b737', 'en');
  const svgTr = getAircraftBlueprint('b737', 'tr');
  assert.match(svgEn, /WINGSPAN:/);
  assert.match(svgEn, /LENGTH:/);
  assert.match(svgEn, /BLUEPRINT/);
  assert.doesNotMatch(svgEn, /KANAT:/);
  assert.match(svgTr, /KANAT:/);
});
