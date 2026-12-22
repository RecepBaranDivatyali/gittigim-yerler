// countryGuideData.js - Gezgin 2.0 Cep Seyahat Rehberi & Vize Bilgisi Bankası
import WORLD_POCKET_GUIDES from './worldPocketGuides.json' with { type: 'json' };
import { getCountryVisaInfo, getOfficialVisaData, translateVisaTextToEn } from './worldVisaData.js';
import { getUserVisaOverride } from '../utils/storage.js';
import { getLanguage } from '../utils/i18n.js';

export const COUNTRY_GUIDE_DATA = Object.fromEntries(
  Object.entries(WORLD_POCKET_GUIDES).map(([code, entry]) => {
    const officialVisa = getOfficialVisaData(code);
    return [
      code,
      {
        plug: entry.plug,
        cur: entry.cur,
        em: entry.em,
        vb: officialVisa?.vb || 'vize',
        vy: officialVisa?.vy || 'vizesiz',
        vd: officialVisa?.vd || 'Vize Gerekli',
        foods: entry.foodsTr,
        spots: entry.spotsTr
      }
    ];
  })
);

const CURRENCY_TERM_EN = [
  ['Yerel Para Birimi', 'Local Currency'],
  ['Türk Lirası', 'Turkish Lira'],
  ['Amerikan Doları', 'US Dollar'],
  ['ABD Doları', 'US Dollar'],
  ['İngiliz Sterlini', 'British Pound'],
  ['İsviçre Frangı', 'Swiss Franc'],
  ['Japon Yeni', 'Japanese Yen'],
  ['Para Birimi', 'Currency']
];

function translateCurrencyToEn(cur) {
  if (!cur) return 'Local Currency';
  let out = String(cur);
  for (const [tr, en] of CURRENCY_TERM_EN) {
    if (out.includes(tr)) {
      out = out.split(tr).join(en);
    }
  }
  return out;
}

export function getLocalizedCountryGuide(code, lang = getLanguage()) {
  if (!code) return null;
  const normalizedCode = String(code).trim().toUpperCase();
  const officialVisa = getOfficialVisaData(normalizedCode);
  const isEn = lang === 'en';
  const data = WORLD_POCKET_GUIDES[normalizedCode];

  if (data) {
    const rawVd = officialVisa?.vd || data.vd || 'Vize Gerekli';
    return {
      plug: data.plug,
      cur: isEn ? translateCurrencyToEn(data.cur) : data.cur,
      em: data.em,
      vb: officialVisa?.vb || data.vb || 'vize',
      vy: officialVisa?.vy || data.vy || 'vizesiz',
      vd: isEn ? translateVisaTextToEn(rawVd) : rawVd,
      foods: isEn ? data.foodsEn : data.foodsTr,
      spots: isEn ? data.spotsEn : data.spotsTr
    };
  }

  const fallbackVd = officialVisa ? officialVisa.vd : 'Vize Gerekli';
  return {
    plug: 'Type C / F',
    cur: isEn ? 'Local Currency' : 'Yerel Para Birimi',
    em: '112 / 911',
    vb: officialVisa ? officialVisa.vb : 'vize',
    vy: officialVisa ? officialVisa.vy : 'vizesiz',
    vd: isEn ? translateVisaTextToEn(fallbackVd) : fallbackVd,
    foods: isEn
      ? ['Traditional Cuisine', 'Street Food', 'Local Drinks']
      : ['Geleneksel Mutfak', 'Sokak Lezzetleri', 'Yöresel İçecekler'],
    spots: isEn
      ? ['Historic Old Town', 'National Parks & Nature', 'Culture & Art Museum']
      : ['Tarihi Şehir Merkezi', 'Milli Parklar & Doğal Alanlar', 'Kültür & Sanat Müzesi']
  };
}

export function getCountryGuide(countryCode, lang = getLanguage()) {
  return getLocalizedCountryGuide(countryCode, lang);
}

export function getVisaBadgeInfo(countryCode, passportType = 'bordo', customOverride = null, lang = getLanguage(), passportCountry = undefined) {
  if (!countryCode) return null;
  const code = countryCode.toUpperCase();
  const override = customOverride !== null ? customOverride : getUserVisaOverride(code);
  return getCountryVisaInfo(code, passportType, override, lang, passportCountry);
}

export { getCountryVisaInfo, getOfficialVisaData };
