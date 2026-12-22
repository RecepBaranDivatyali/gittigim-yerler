import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { WORLD_COUNTRIES } from '../src/data/worldData.js';
import {
  COUNTRY_GUIDE_DATA,
  getLocalizedCountryGuide,
  getCountryGuide,
  getVisaBadgeInfo,
  getCountryVisaInfo,
  getOfficialVisaData
} from '../src/data/countryGuideData.js';

const ROOT = process.cwd();
const WORLD_POCKET_GUIDES = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'worldPocketGuides.json'), 'utf8')
);

const FORBIDDEN_PLACEHOLDERS = [
  'Local Currency',
  'Yerel Para Birimi',
  'Traditional Cuisine',
  'Geleneksel Mutfak',
  'Historic Old Town',
  'Tarihi Şehir Merkezi'
];

test('WORLD_POCKET_GUIDES covers 100% of WORLD_COUNTRIES with valid non-placeholder data', () => {
  assert.strictEqual(WORLD_COUNTRIES.length, 241);

  const missing = WORLD_COUNTRIES
    .map(c => c.code)
    .filter(code => !Object.prototype.hasOwnProperty.call(WORLD_POCKET_GUIDES, code));

  assert.deepStrictEqual(missing, [], `Missing ISO-2 codes: ${missing.join(', ')}`);

  for (const { code } of WORLD_COUNTRIES) {
    const entry = WORLD_POCKET_GUIDES[code];
    assert.ok(entry, `Missing entry for ${code}`);
    assert.ok(typeof entry.plug === 'string' && entry.plug.trim().length > 0, `${code}: empty plug`);
    assert.ok(typeof entry.cur === 'string' && entry.cur.trim().length > 0, `${code}: empty cur`);
    assert.ok(typeof entry.em === 'string' && entry.em.trim().length > 0, `${code}: empty em`);

    for (const arrField of ['foodsTr', 'foodsEn', 'spotsTr', 'spotsEn']) {
      assert.ok(Array.isArray(entry[arrField]), `${code}: ${arrField} must be array`);
      assert.strictEqual(entry[arrField].length, 3, `${code}: ${arrField} must have 3 items`);
      for (const item of entry[arrField]) {
        assert.ok(typeof item === 'string' && item.trim().length > 0, `${code}: empty item in ${arrField}`);
      }
    }

    const allStrings = [
      entry.plug,
      entry.cur,
      entry.em,
      ...entry.foodsTr,
      ...entry.foodsEn,
      ...entry.spotsTr,
      ...entry.spotsEn
    ];
    for (const str of allStrings) {
      for (const forbidden of FORBIDDEN_PLACEHOLDERS) {
        assert.ok(
          !str.includes(forbidden),
          `${code}: placeholder "${forbidden}" found in "${str}"`
        );
      }
    }

    assert.ok(COUNTRY_GUIDE_DATA[code], `COUNTRY_GUIDE_DATA missing ${code}`);
  }
});

test('getLocalizedCountryGuide returns authentic localized TR and EN content', () => {
  const trEn = getLocalizedCountryGuide('TR', 'en');
  assert.ok(trEn);
  assert.strictEqual(trEn.plug, 'Type C / F');
  assert.strictEqual(trEn.cur, 'TRY (₺)');
  assert.strictEqual(trEn.em, '112');
  assert.strictEqual(trEn.foods.length, 3);
  assert.strictEqual(trEn.spots.length, 3);
  assert.ok(!trEn.spots.includes('Kapadokya Peri Bacaları'));
  assert.ok(trEn.spots.includes('Cappadocia Fairy Chimneys'));

  const trTr = getLocalizedCountryGuide('TR', 'tr');
  assert.ok(trTr.spots.includes('Kapadokya Peri Bacaları'));

  const clEn = getLocalizedCountryGuide('CL', 'en');
  const clTr = getLocalizedCountryGuide('CL', 'tr');
  assert.strictEqual(clEn.plug, 'Type C / L');
  assert.strictEqual(clEn.cur, 'CLP ($)');
  assert.strictEqual(clEn.em, '133 / 131');
  assert.strictEqual(clEn.foods.length, 3);
  assert.strictEqual(clTr.spots.length, 3);

  const peEn = getLocalizedCountryGuide('PE', 'en');
  const peTr = getLocalizedCountryGuide('PE', 'tr');
  assert.strictEqual(peEn.plug, 'Type A / B / C');
  assert.strictEqual(peEn.cur, 'PEN (S/)');
  assert.strictEqual(peEn.em, '105 / 116');
  assert.ok(peEn.spots.includes('Machu Picchu'));
  assert.ok(peTr.spots.includes('Machu Picchu Antik Kenti'));

  const keEn = getLocalizedCountryGuide('KE', 'en');
  const keTr = getLocalizedCountryGuide('KE', 'tr');
  assert.strictEqual(keEn.plug, 'Type G');
  assert.strictEqual(keEn.cur, 'KES (KSh)');
  assert.strictEqual(keEn.em, '999 / 112');
  assert.ok(keEn.foods.includes('Nyama Choma'));
  assert.ok(keTr.foods.includes('Nyama Choma'));

  const psEn = getLocalizedCountryGuide('PS', 'en');
  const psTr = getLocalizedCountryGuide('PS', 'tr');
  assert.strictEqual(psEn.plug, 'Type C / H / M');
  assert.strictEqual(psEn.cur, 'ILS (₪) / JOD (د.أ)');
  assert.strictEqual(psEn.em, '100 / 101 / 102');
  assert.ok(psEn.foods.includes('Maqluba'));
  assert.ok(psTr.foods.includes('Maklube'));
  assert.ok(psEn.spots.includes('Church of the Nativity (Bethlehem)'));
  assert.ok(psTr.spots.includes('Doğuş Kilisesi (Beytüllahim)'));

  const unknown = getLocalizedCountryGuide('ZZ', 'en');
  assert.ok(unknown);
  assert.strictEqual(unknown.cur, 'Local Currency');
});

test('Preserved exports from countryGuideData remain functional', () => {
  assert.strictEqual(typeof getCountryGuide, 'function');
  assert.strictEqual(typeof getVisaBadgeInfo, 'function');
  assert.strictEqual(typeof getCountryVisaInfo, 'function');
  assert.strictEqual(typeof getOfficialVisaData, 'function');
  assert.ok(getCountryGuide('AX', 'en')?.cur.includes('EUR'));
  assert.ok(getOfficialVisaData('JP')?.vb);
});
