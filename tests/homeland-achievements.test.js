import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  COUNTRY_REGION_COUNTS,
  COUNTRY_NEIGHBORS,
  VIP_HOMELAND_CONFIGS,
  buildHomelandAchievements,
  buildNeighborAchievement
} from '../src/data/homelandAchievementsData.js';
import {
  ACHIEVEMENTS,
  TR_ONLY_ACHIEVEMENT_IDS,
  getAchievementCategories,
  getVisibleAchievements,
  getEarnedAchievements,
  getAchievementProgress
} from '../src/data/achievements.js';
import { renderMedalTokenHtml } from '../src/utils/medalDesigns.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) { return store.has(key) ? store.get(key) : null; },
    setItem(key, value) { store.set(key, String(value)); },
    removeItem(key) { store.delete(key); },
    clear() { store.clear(); }
  };
}

function withMockStorage(initial = {}, fn) {
  const prevLocal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const mem = createMemoryStorage();
  for (const [k, v] of Object.entries(initial)) {
    mem.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }
  Object.defineProperty(globalThis, 'localStorage', { value: mem, configurable: true, writable: true });
  try {
    return fn(mem);
  } finally {
    if (prevLocal) Object.defineProperty(globalThis, 'localStorage', prevLocal);
    else delete globalThis.localStorage;
  }
}

function loadRegionNames(code) {
  const raw = fs.readFileSync(new URL(`../public/data/regions/${code}.json`, import.meta.url), 'utf8');
  const geo = JSON.parse(raw);
  return new Set((geo.features || []).map(f => f?.properties?.name).filter(Boolean));
}

test('1. 11 VIP ülkenin TÜM bölge adları public/data/regions/<CODE>.json properties.name ile %100 birebir eşleşir', () => {
  const expectedVip = ['AU', 'BR', 'CA', 'CN', 'DE', 'ES', 'FR', 'GB', 'IT', 'JP', 'US'];
  assert.deepStrictEqual(Object.keys(VIP_HOMELAND_CONFIGS).sort(), expectedVip);

  for (const code of expectedVip) {
    const cfg = VIP_HOMELAND_CONFIGS[code];
    const geoNames = loadRegionNames(code);
    assert.ok(geoNames.size > 0, `${code}.json boş olmamalı`);

    if (Array.isArray(cfg.validRegions)) {
      assert.strictEqual(
        cfg.validRegions.length,
        COUNTRY_REGION_COUNTS[code],
        `${code} validRegions uzunluğu COUNTRY_REGION_COUNTS[${code}] ile eşleşmeli`
      );
      for (const name of cfg.validRegions) {
        assert.ok(geoNames.has(name), `${code} validRegions içinde GeoJSON'da olmayan isim: "${name}"`);
      }
    }

    const seenInRegions = new Set();
    for (const reg of cfg.regions) {
      assert.ok(reg.names.length > 0, `${code}/${reg.id} boş olmamalı`);
      for (const name of reg.names) {
        assert.ok(geoNames.has(name), `${code}/${reg.id} içinde GeoJSON'da olmayan isim: "${name}"`);
        assert.strictEqual(seenInRegions.has(name), false, `${code} içinde tekrarlanan bölge adı: "${name}"`);
        seenInRegions.add(name);
      }
    }
    assert.strictEqual(
      seenInRegions.size,
      COUNTRY_REGION_COUNTS[code],
      `${code} toplam bölge kapsamı COUNTRY_REGION_COUNTS[${code}] ile eşleşmeli`
    );
  }
});

test('1b. COUNTRY_REGION_COUNTS tüm 240 GeoJSON dosyasını içerir ve COUNTRY_NEIGHBORS >= 150 kara komşulu ülke kapsar', () => {
  const files = fs.readdirSync(new URL('../public/data/regions', import.meta.url))
    .filter(f => f.endsWith('.json') && f !== '_index.json')
    .map(f => f.replace('.json', ''));
  assert.strictEqual(files.length, 240);
  for (const code of files) {
    assert.ok(typeof COUNTRY_REGION_COUNTS[code] === 'number' && COUNTRY_REGION_COUNTS[code] >= 1, `Eksik sayaç: ${code}`);
  }
  const landCountries = Object.entries(COUNTRY_NEIGHBORS).filter(([, list]) => Array.isArray(list) && list.length > 0);
  assert.ok(landCountries.length >= 150, `Kara komşulu ülke sayısı >= 150 olmalı (gerçek: ${landCountries.length})`);
});

test('2. TR: 80 standart başarım (15 turkey, turkish_fleet_master, 8 komşu neighbor) %100 korunur', () => {
  const visible = getVisibleAchievements([], 'TR');
  assert.strictEqual(visible.length, 80);
  assert.strictEqual(visible.filter(a => a.category === 'turkey').length, 15);
  assert.ok(visible.some(a => a.id === 'turkish_fleet_master'));
  assert.strictEqual(visible.some(a => a.category === 'homeland'), false);

  const neighbor = visible.find(a => a.id === 'neighbor');
  assert.ok(neighbor);
  assert.strictEqual(
    neighbor.check({ visitedCodes: ['GR', 'BG', 'GE', 'AM', 'AZ', 'IR', 'IQ', 'SY'] }),
    true
  );
  assert.strictEqual(
    neighbor.check({ visitedCodes: ['GR', 'BG', 'GE'] }),
    false
  );
});

test('3. CN (Çin): turkey_* gizli, 6 bölge + 31 eyalet açık, cn_north, cn_all_regions ve 5 komşu neighbor açılır', () => {
  const visible = getVisibleAchievements([], 'CN');
  for (const id of TR_ONLY_ACHIEVEMENT_IDS) {
    assert.strictEqual(visible.some(a => a.id === id), false, `CN modunda ${id} gizli olmalı`);
  }
  const cnHomeland = visible.filter(a => a.category === 'homeland');
  assert.strictEqual(cnHomeland.length, 5 + 1 + 6); // 5 milestone + cn_all_regions + 6 region

  // cn_north (Beijing, Tianjin, Hebei, Shanxi, Inner Mongol) + 6 bölgeden 1'er eyalet + 5 Çin komşusu
  const storageData = {
    worldVisits: {
      'CN::Beijing': { status: 'visited' },
      'CN::Tianjin': { status: 'visited' },
      'CN::Hebei': { status: 'visited' },
      'CN::Shanxi': { status: 'visited' },
      'CN::Inner Mongol': { status: 'visited' },
      'CN::Paracel Islands': { status: 'visited' }, // 31 anakara sayacını aşmamalı
      'CN::Liaoning': { status: 'visited' },
      'CN::Shanghai': { status: 'visited' },
      'CN::Guangdong': { status: 'visited' },
      'CN::Sichuan': { status: 'visited' },
      'CN::Shaanxi': { status: 'visited' },
      KP: { status: 'visited' },
      RU: { status: 'visited' },
      MN: { status: 'visited' },
      KZ: { status: 'visited' },
      VN: { status: 'visited' }
    },
    turkeyVisits: {},
    worldCities: []
  };

  const earned = withMockStorage({}, () => getEarnedAchievements(storageData, {}, 'CN'));
  const earnedIds = new Set(earned.map(a => a.id));
  assert.ok(earnedIds.has('home_cn_1'));
  assert.ok(earnedIds.has('home_cn_5'));
  assert.ok(earnedIds.has('home_cn_10')); // 10 anakara eyaleti (Paracel Islands sayılmaz)
  assert.strictEqual(earnedIds.has('home_cn_20'), false);
  assert.ok(earnedIds.has('cn_north'));
  assert.ok(earnedIds.has('cn_all_regions'));
  assert.ok(earnedIds.has('neighbor'));

  const cats = getAchievementCategories('CN');
  assert.match(cats.homeland.label, /Çin/);
  assert.match(cats.homeland.labelEn, /China/);
});

test('4. US (ABD): turkey_* gizli, 50 eyalet + 4 bölge + CA & MX neighbor çalışır', () => {
  const visible = getVisibleAchievements([], 'US');
  for (const id of TR_ONLY_ACHIEVEMENT_IDS) {
    assert.strictEqual(visible.some(a => a.id === id), false);
  }
  assert.strictEqual(visible.filter(a => a.category === 'homeland').length, 5 + 1 + 4);

  const storageData = {
    worldVisits: {
      'US::California': { status: 'visited' },
      'US::District of Columbia': { status: 'visited' }, // 50 eyalet sayacına dahil değil
      CA: { status: 'visited' },
      MX: { status: 'visited' }
    },
    turkeyVisits: {},
    worldCities: []
  };
  const earned = withMockStorage({}, () => getEarnedAchievements(storageData, {}, 'US'));
  const ids = new Set(earned.map(a => a.id));
  assert.ok(ids.has('home_us_1'));
  assert.ok(ids.has('neighbor'));
  assert.strictEqual(ids.has('home_us_5'), false);
});

test('5. DE (Almanya) ve GB (İngiltere 4 Ulus) gerçek GeoJSON adlarıyla açılır', () => {
  const deData = {
    worldVisits: {
      'DE::Bayern': { status: 'visited' },
      'DE::Baden-Württemberg': { status: 'visited' }
    },
    turkeyVisits: {},
    worldCities: []
  };
  const deEarned = withMockStorage({}, () => getEarnedAchievements(deData, {}, 'DE'));
  assert.ok(deEarned.some(a => a.id === 'de_south'));
  assert.ok(deEarned.some(a => a.id === 'home_de_1'));

  const gbData = {
    worldVisits: {
      'GB::Norfolk': { status: 'visited' },
      'GB::İskoçya (Edinburgh, Glasgow)': { status: 'visited' },
      'GB::Bridgend': { status: 'visited' },
      'GB::Kuzey İrlanda': { status: 'visited' }
    },
    turkeyVisits: {},
    worldCities: []
  };
  const gbEarned = withMockStorage({}, () => getEarnedAchievements(gbData, {}, 'GB'));
  const gbIds = new Set(gbEarned.map(a => a.id));
  assert.ok(gbIds.has('gb_four_nations'));
  assert.ok(gbIds.has('gb_n_ireland'));
  assert.ok(gbIds.has('home_gb_4'));
});

test('6. JP ve AU: özel bölge başarımları görünür; ada ülkesi oldukları için neighbor gizlenir', () => {
  for (const code of ['JP', 'AU']) {
    const visible = getVisibleAchievements([], code);
    assert.ok(visible.some(a => a.category === 'homeland'), `${code} homeland başarımları olmalı`);
    assert.strictEqual(visible.some(a => a.id === 'neighbor'), false, `${code} ada ülkesi olduğu için neighbor gizli olmalı`);
    assert.strictEqual(buildNeighborAchievement(code), null);
  }
  const jpProgress = withMockStorage({}, () => getAchievementProgress({
    worldVisits: { 'JP::Kyōto': { status: 'visited' }, 'JP::Ōsaka': { status: 'visited' }, 'JP::Hokkaidō': { status: 'visited' } },
    turkeyVisits: {},
    worldCities: []
  }, {}, 'JP'));
  assert.ok(jpProgress.earned.some(a => a.id === 'home_jp_1'));
});

test('7. Otomatik 187+ ülke (NL, PL): 4 kademeli dinamik Memleket serisi oluşur, turkey_* gizlidir', () => {
  for (const code of ['NL', 'PL']) {
    const list = buildHomelandAchievements(code);
    assert.strictEqual(list.length, 4);
    assert.ok(list.every(a => a.category === 'homeland' && a.homeCountry === code));

    const visible = getVisibleAchievements([], code);
    for (const id of TR_ONLY_ACHIEVEMENT_IDS) {
      assert.strictEqual(visible.some(a => a.id === id), false);
    }
    assert.ok(visible.some(a => a.id === `home_${code.toLowerCase()}_first`));
    assert.ok(visible.some(a => a.id === `home_${code.toLowerCase()}_all`));
  }
});

test('8. Mikro-devlet (MC) ve Global (""): turkey_*, homeland ve turkish_fleet_master gizlenir; Globalde neighbor da gizlenir', () => {
  const mcVisible = getVisibleAchievements([], 'MC');
  assert.strictEqual(mcVisible.some(a => a.category === 'homeland'), false);
  assert.strictEqual(mcVisible.some(a => TR_ONLY_ACHIEVEMENT_IDS.has(a.id)), false);
  assert.ok(mcVisible.some(a => a.id === 'neighbor')); // MC kara komşusu FR var

  const globalVisible = getVisibleAchievements([], '');
  assert.strictEqual(globalVisible.some(a => a.category === 'homeland'), false);
  assert.strictEqual(globalVisible.some(a => TR_ONLY_ACHIEVEMENT_IDS.has(a.id)), false);
  assert.strictEqual(globalVisible.some(a => a.id === 'neighbor'), false);
  assert.strictEqual(ACHIEVEMENTS.length, 84);
});

test('9. Veri koruma ve madalya stili: TR kazanılmış başarım US’ye geçince korunur, diğer 14 TR başarımı gizlenir', () => {
  const emptyStorage = { worldVisits: {}, turkeyVisits: {}, worldCities: [] };
  withMockStorage({ gv_unlocked_achievements: ['turkey_first'] }, () => {
    const visibleUs = getVisibleAchievements(['turkey_first'], 'US');
    assert.strictEqual(visibleUs.some(a => a.id === 'turkey_first'), true);
    assert.strictEqual(visibleUs.filter(a => a.category === 'turkey').length, 1);
    assert.strictEqual(visibleUs.some(a => a.id === 'turkish_fleet_master'), false);

    const earnedUs = getEarnedAchievements(emptyStorage, {}, 'US');
    assert.ok(earnedUs.some(a => a.id === 'turkey_first'));
    const progressUs = getAchievementProgress(emptyStorage, {}, 'US');
    assert.ok(progressUs.earnedCount >= 1);
    assert.ok(progressUs.percent <= 100);
  });

  const usFirst = buildHomelandAchievements('US')[0];
  const tokenHtml = renderMedalTokenHtml(usFirst, { size: 'lg', lang: 'en' });
  assert.match(tokenHtml, /medal-tier-turkey/);
});
