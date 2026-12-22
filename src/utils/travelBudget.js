/**
 * Seyahat Cüzdanı & Harcama Yönetim Modülü (Travel Budget Utility)
 * 
 * Gezgin kullanıcılarının il, ülke ve şehir ziyaretlerinde yaptıkları harcamaları
 * kategorize etme, para birimi formatlama ve bütçe istatistiklerini hesaplama altyapısı.
 */

import { getLanguage } from './i18n.js';
import { TURKEY_PROVINCES } from '../data/turkeyData.js';
import { WORLD_COUNTRIES } from '../data/worldData.js';

const TURKEY_PROVINCE_BY_PLATE = new Map(
  TURKEY_PROVINCES.map((p) => [String(p.id).padStart(2, '0'), p])
);

const WORLD_COUNTRY_BY_CODE = new Map(
  WORLD_COUNTRIES.map((c) => [String(c.code || '').toUpperCase(), c])
);

function resolveTurkeyProvinceName(rawId) {
  const raw = String(rawId ?? '').trim();
  const clean = raw.startsWith('TR::') ? raw.slice(4).trim() : raw;
  const normalizedPlate = /^\d+$/.test(clean) ? clean.padStart(2, '0') : clean;
  const prov = TURKEY_PROVINCE_BY_PLATE.get(normalizedPlate);
  if (prov?.name) return prov.name;
  return getLanguage() === 'tr' ? `İl ${raw}` : `Province ${raw}`;
}

function resolveWorldPlaceName(rawKey, lang = getLanguage()) {
  const raw = String(rawKey ?? '').trim();
  if (!raw) return '';
  if (raw.includes('::')) {
    const [rawCode, ...rest] = raw.split('::');
    const code = rawCode.trim().toUpperCase();
    const region = rest.join('::').trim();
    const country = WORLD_COUNTRY_BY_CODE.get(code);
    const countryName = country
      ? (lang === 'en' ? (country.nameEn || country.name) : country.name)
      : code;
    if (!region) return countryName;
    if (code === 'TR' && /^\d{1,2}$/.test(region)) {
      const prov = TURKEY_PROVINCE_BY_PLATE.get(region.padStart(2, '0'));
      return `${countryName} · ${prov?.name || region}`;
    }
    return `${countryName} · ${region}`;
  }
  const country = WORLD_COUNTRY_BY_CODE.get(raw.toUpperCase());
  if (country) {
    return lang === 'en' ? (country.nameEn || country.name) : country.name;
  }
  return raw;
}

export function getDefaultCurrency() {
  return getLanguage() === 'tr' ? 'TRY' : 'USD';
}

export const EXPENSE_CATEGORIES = {
  transport: { id: 'transport', labelTr: 'Ulaşım', labelEn: 'Transport', icon: '✈️', color: '#0ea5e9' },
  stay: { id: 'stay', labelTr: 'Konaklama', labelEn: 'Accommodation', icon: '🏨', color: '#8b5cf6' },
  food: { id: 'food', labelTr: 'Yeme & İçme', labelEn: 'Dining & Cafes', icon: '🍕', color: '#f59e0b' },
  activity: { id: 'activity', labelTr: 'Gezi & Müze', labelEn: 'Attractions', icon: '🎟️', color: '#10b981' },
  shopping: { id: 'shopping', labelTr: 'Alışveriş', labelEn: 'Shopping', icon: '🛍️', color: '#ec4899' },
  other: { id: 'other', labelTr: 'Diğer', labelEn: 'Other', icon: '📦', color: '#64748b' }
};

export const SUPPORTED_CURRENCIES = {
  TRY: { code: 'TRY', symbol: '₺', name: 'Türk Lirası', nameTr: 'Türk Lirası', nameEn: 'Turkish Lira' },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', nameTr: 'ABD Doları', nameEn: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', nameTr: 'Euro', nameEn: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', nameTr: 'İngiliz Sterlini', nameEn: 'British Pound' },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', nameTr: 'Japon Yeni', nameEn: 'Japanese Yen' },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', nameTr: 'İsviçre Frangı', nameEn: 'Swiss Franc' },
  AED: { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', nameTr: 'BAE Dirhemi', nameEn: 'UAE Dirham' }
};

export function getCurrencyName(currencyCode) {
  const curr = SUPPORTED_CURRENCIES[String(currencyCode || '').toUpperCase()];
  if (!curr) return String(currencyCode || '');
  return getLanguage() === 'tr' ? (curr.nameTr || curr.name) : (curr.nameEn || curr.name);
}

export const CURRENCY_TO_EUR_RATE = {
  EUR: 1,
  USD: 0.92,
  GBP: 1.17,
  CHF: 1.04,
  AED: 0.25,
  JPY: 0.0061,
  TRY: 0.027
};

export function convertToEur(amount, currencyCode = getDefaultCurrency()) {
  const curr = String(currencyCode || getDefaultCurrency()).toUpperCase();
  const rate = CURRENCY_TO_EUR_RATE[curr] || 1;
  const num = typeof amount === 'number' && !Number.isNaN(amount)
    ? amount
    : (Number.parseFloat(amount) || 0);
  return num * rate;
}

/**
 * Para miktarını seçilen para birimi sembolü ile şık biçimde formatlar.
 * Gizlilik modu açıksa (bakiye gizle) sembolü koruyup tutarı maskeler.
 * 
 * @param {number|string} amount - Harcama tutarı
 * @param {string} [currencyCode] - Para birimi kodu (TRY, USD, EUR, GBP)
 * @param {boolean} [isHidden=false] - Bakiye gizleme bayrağı (👁️)
 * @returns {string} Formatlanmış metin (örn: '1.250 ₺' veya '$1,250')
 */
export function formatMoney(amount, currencyCode = getDefaultCurrency(), isHidden = false) {
  const rawCode = String(currencyCode || '').trim().toUpperCase();
  const resolvedCode = /^[A-Z]{2,5}$/.test(rawCode) ? rawCode : getDefaultCurrency();
  const fallbackSymbol = resolvedCode === 'USD' ? '$' : (resolvedCode === 'TRY' ? '₺' : resolvedCode);
  const curr = Object.hasOwn(SUPPORTED_CURRENCIES, resolvedCode)
    ? SUPPORTED_CURRENCIES[resolvedCode]
    : { symbol: fallbackSymbol };
  const symbol = curr.symbol || fallbackSymbol;

  if (isHidden) {
    return `•••• ${symbol}`;
  }

  const num = typeof amount === 'number' && !Number.isNaN(amount)
    ? amount
    : (Number.parseFloat(amount) || 0);

  const locale = getLanguage() === 'tr' ? 'tr-TR' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  }).format(num);

  return `${formatted} ${symbol}`;
}

/**
 * Birden fazla para birimini EUR karşılığına göre büyükten küçüğe sıralayıp formatlar.
 *
 * @param {Record<string, number>} totalsByCurrency
 * @param {boolean} [isHidden=false]
 * @returns {string}
 */
export function formatMultiCurrencyTotals(totalsByCurrency, isHidden = false) {
  if (!totalsByCurrency || typeof totalsByCurrency !== 'object') {
    return formatMoney(0, getDefaultCurrency(), isHidden);
  }

  const entries = Object.entries(totalsByCurrency)
    .map(([currCode, rawVal]) => {
      const cleaned = String(currCode || '').trim().toUpperCase();
      const code = /^[A-Z]{2,5}$/.test(cleaned) ? cleaned : '';
      const sum = typeof rawVal === 'number' ? rawVal : Number.parseFloat(rawVal);
      return {
        code,
        sum,
        eurValue: code && Number.isFinite(sum) && sum > 0 ? convertToEur(sum, code) : 0
      };
    })
    .filter((entry) => entry.code && Number.isFinite(entry.sum) && entry.sum > 0);

  if (entries.length === 0) {
    return formatMoney(0, getDefaultCurrency(), isHidden);
  }

  entries.sort((a, b) => b.eurValue - a.eurValue);

  if (entries.length === 1) {
    return formatMoney(entries[0].sum, entries[0].code, isHidden);
  }

  return entries
    .map((entry) => formatMoney(entry.sum, entry.code, isHidden))
    .join(' + ');
}

/**
 * Ziyaret kayıtlarındaki harcamaları (expenses) tarayarak detaylı bütçe istatistikleri üretir.
 * 
 * @param {Object} allVisits - { turkeyVisits, worldVisits, worldCities } veya tekil ziyaret haritası
 * @returns {Object} Bütçe istatistikleri nesnesi
 */
export function calculateBudgetStats(allVisits = {}) {
  const safeData = allVisits || {};

  let turkeyVisits = safeData.turkeyVisits;
  let worldVisits = safeData.worldVisits;
  let worldCities = safeData.worldCities;

  // Eğer doğrudan nesne olarak visits map'i verildiyse
  if (!turkeyVisits && !worldVisits && !worldCities) {
    turkeyVisits = safeData;
    worldVisits = {};
    worldCities = [];
  } else {
    turkeyVisits = turkeyVisits || {};
    worldVisits = worldVisits || {};
    worldCities = worldCities || [];
  }

  const totalByCurrency = {};
  const placeTotals = {};
  let totalRecords = 0;
  let totalItems = 0;

  // Başlangıç kategori yapıları
  const byCategory = {};
  Object.keys(EXPENSE_CATEGORIES).forEach((catId) => {
    byCategory[catId] = {
      id: catId,
      labelTr: EXPENSE_CATEGORIES[catId].labelTr,
      labelEn: EXPENSE_CATEGORIES[catId].labelEn,
      icon: EXPENSE_CATEGORIES[catId].icon,
      color: EXPENSE_CATEGORIES[catId].color,
      total: 0,
      totalsByCurrency: {},
      formattedTotal: formatMultiCurrencyTotals({}),
      count: 0,
      percentage: 0
    };
  });

  // Tüm kayıtları listeye dönüştür
  const records = [];

  if (turkeyVisits && typeof turkeyVisits === 'object') {
    Object.entries(turkeyVisits).forEach(([id, data]) => {
      if (data && typeof data === 'object') {
        records.push({
          id,
          name: data.name || data.provinceName || data.title || resolveTurkeyProvinceName(id),
          type: 'turkey',
          expenses: data.expenses
        });
      }
    });
  }

  if (worldVisits && typeof worldVisits === 'object') {
    Object.entries(worldVisits).forEach(([id, data]) => {
      if (data && typeof data === 'object') {
        records.push({
          id,
          name: data.name || data.countryName || data.title || resolveWorldPlaceName(id),
          type: 'world',
          expenses: data.expenses
        });
      }
    });
  }

  if (Array.isArray(worldCities)) {
    worldCities.forEach((city, idx) => {
      if (city && typeof city === 'object') {
        records.push({
          id: city.id || `city_${idx}`,
          name: city.name || city.cityName || (getLanguage() === 'tr' ? `Şehir ${idx + 1}` : `City ${idx + 1}`),
          type: 'city',
          expenses: city.expenses
        });
      }
    });
  } else if (worldCities && typeof worldCities === 'object') {
    Object.entries(worldCities).forEach(([id, data]) => {
      if (data && typeof data === 'object') {
        records.push({
          id,
          name: data.name || data.cityName || id,
          type: 'city',
          expenses: data.expenses
        });
      }
    });
  }

  // Harcamaları tara ve hesapla
  records.forEach((rec) => {
    if (!rec.expenses) return;

    let defaultCurrency = getDefaultCurrency();
    let rawItems = [];

    if (Array.isArray(rec.expenses)) {
      rawItems = rec.expenses;
    } else if (typeof rec.expenses === 'object' && rec.expenses !== null) {
      defaultCurrency = rec.expenses.currency || getDefaultCurrency();
      if (Array.isArray(rec.expenses.items)) {
        rawItems = rec.expenses.items;
      } else if (rec.expenses.amount !== undefined) {
        rawItems = [rec.expenses];
      }
    }

    let placeHasValidExpense = false;
    const placeKey = `${rec.type}_${rec.id}`;

    rawItems.forEach((item) => {
      if (!item) return;

      const rawAmount = typeof item.amount === 'number' ? item.amount : Number.parseFloat(item.amount);
      if (Number.isNaN(rawAmount) || rawAmount <= 0) return;

      const currCode = (item.currency || defaultCurrency || getDefaultCurrency()).toUpperCase();
      const rawCat = (item.category || 'other').toLowerCase();
      const catKey = Object.hasOwn(EXPENSE_CATEGORIES, rawCat) ? rawCat : 'other';

      const rate = Object.hasOwn(CURRENCY_TO_EUR_RATE, currCode) ? CURRENCY_TO_EUR_RATE[currCode] : 1;
      const normalizedAmount = rawAmount * rate;

      placeHasValidExpense = true;
      totalItems += 1;

      // Para birimi bazında toplam
      totalByCurrency[currCode] = (totalByCurrency[currCode] || 0) + rawAmount;

      // Kategori bazında toplam
      byCategory[catKey].total += rawAmount;
      byCategory[catKey].normalizedTotal = (byCategory[catKey].normalizedTotal || 0) + normalizedAmount;
      byCategory[catKey].count += 1;
      byCategory[catKey].totalsByCurrency[currCode] =
        (byCategory[catKey].totalsByCurrency[currCode] || 0) + rawAmount;

      // Yer bazında toplam (en çok harcanan yerler için)
      if (!placeTotals[placeKey]) {
        placeTotals[placeKey] = {
          id: rec.id,
          name: rec.name,
          type: rec.type,
          total: 0,
          normalizedTotal: 0,
          currency: currCode,
          totalsByCurrency: {},
          itemCount: 0
        };
      }
      placeTotals[placeKey].total += rawAmount;
      placeTotals[placeKey].normalizedTotal += normalizedAmount;
      placeTotals[placeKey].itemCount += 1;
      placeTotals[placeKey].totalsByCurrency[currCode] =
        (placeTotals[placeKey].totalsByCurrency[currCode] || 0) + rawAmount;
    });

    if (placeHasValidExpense) {
      totalRecords += 1;
    }
  });

  // Kategori yüzdelerini normalize edilmiş (EUR bazlı) değerler üzerinden hesapla
  const grandNormalizedTotal = Object.values(byCategory).reduce((sum, c) => sum + (c.normalizedTotal || 0), 0);
  Object.keys(byCategory).forEach((catId) => {
    byCategory[catId].percentage = grandNormalizedTotal > 0
      ? Math.round(((byCategory[catId].normalizedTotal || 0) / grandNormalizedTotal) * 100)
      : 0;
    byCategory[catId].formattedTotal = formatMultiCurrencyTotals(byCategory[catId].totalsByCurrency);
  });

  Object.values(placeTotals).forEach((place) => {
    place.formattedTotal = formatMultiCurrencyTotals(place.totalsByCurrency);
  });

  // En yüksek harcama yapılan ilk 3 yer (normalize edilmiş değere göre)
  const topPlaces = Object.values(placeTotals)
    .sort((a, b) => (b.normalizedTotal || b.total) - (a.normalizedTotal || a.total))
    .slice(0, 3);

  // Kategori listesi (normalize edilmiş harcamaya göre azalan)
  const categories = Object.values(byCategory)
    .sort((a, b) => (b.normalizedTotal || b.total) - (a.normalizedTotal || a.total));

  return {
    totalByCurrency,
    totalsByCurrency: totalByCurrency,
    byCategory,
    categories,
    topPlaces,
    totalRecords,
    totalItems,
    hasExpenses: totalItems > 0
  };
}

/**
 * Harcamaların kategori bazındaki dağılımını normalize edilmiş ağırlıklarla döner.
 */
export function getCategoryBreakdown(allVisits = {}) {
  const stats = calculateBudgetStats(allVisits);
  return stats.categories;
}

/**
 * Harcamaların ülke bazındaki dağılımını normalize edilmiş ağırlıklarla döner.
 */
export function getCountryBreakdown(allVisits = {}) {
  const safeData = allVisits || {};
  let worldVisits = safeData.worldVisits;
  if (!worldVisits && !safeData.turkeyVisits && !safeData.worldCities && typeof safeData === 'object') {
    worldVisits = safeData;
  }
  worldVisits = worldVisits || {};

  const countryTotals = {};

  Object.entries(worldVisits).forEach(([code, data]) => {
    if (!data || typeof data !== 'object' || !data.expenses) return;
    const rawItems = Array.isArray(data.expenses)
      ? data.expenses
      : (data.expenses.items || (data.expenses.amount !== undefined ? [data.expenses] : []));

    const defaultCurrency = (typeof data.expenses === 'object' && data.expenses.currency) || getDefaultCurrency();

    rawItems.forEach(item => {
      if (!item) return;
      const rawAmount = typeof item.amount === 'number' ? item.amount : Number.parseFloat(item.amount);
      if (Number.isNaN(rawAmount) || rawAmount <= 0) return;

      const curr = (item.currency || defaultCurrency || getDefaultCurrency()).toUpperCase();
      const rate = CURRENCY_TO_EUR_RATE[curr] || 1;
      const normalizedAmount = rawAmount * rate;

      if (!countryTotals[code]) {
        countryTotals[code] = {
          code,
          name: data.name || data.countryName || resolveWorldPlaceName(code),
          total: 0,
          normalizedTotal: 0,
          totalsByCurrency: {},
          percentage: 0
        };
      }

      countryTotals[code].total += rawAmount;
      countryTotals[code].normalizedTotal += normalizedAmount;
      countryTotals[code].totalsByCurrency[curr] = (countryTotals[code].totalsByCurrency[curr] || 0) + rawAmount;
    });
  });

  const grandNorm = Object.values(countryTotals).reduce((sum, c) => sum + c.normalizedTotal, 0);
  Object.values(countryTotals).forEach(c => {
    c.percentage = grandNorm > 0 ? Math.round((c.normalizedTotal / grandNorm) * 100) : 0;
    c.formattedTotal = formatMultiCurrencyTotals(c.totalsByCurrency);
  });

  return Object.values(countryTotals).sort((a, b) => b.normalizedTotal - a.normalizedTotal);
}
