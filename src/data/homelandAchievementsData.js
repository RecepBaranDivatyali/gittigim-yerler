// homelandAchievementsData.js - Dinamik Dünya Ülkeleri Memleket & Komşu Başarım Verisi
import { WORLD_COUNTRIES } from './worldData.js';

// 240 ülke/bölge için GeoJSON alt bölge sayıları (gerçekçi anakara ayarlamalarıyla)
export const COUNTRY_REGION_COUNTS = {
  AD: 7, AE: 8, AF: 32, AG: 8, AI: 14, AL: 12, AM: 11, AO: 18, AQ: 1, AR: 24,
  AS: 5, AT: 8, AU: 8, AW: 1, AX: 11, AZ: 10, BA: 18, BB: 11, BD: 7, BE: 11,
  BF: 45, BG: 28, BH: 5, BI: 17, BJ: 12, BL: 1, BM: 11, BN: 4, BO: 9, BR: 27,
  BS: 30, BT: 20, BW: 15, BY: 7, BZ: 6, CA: 13, CD: 11, CF: 17, CG: 12, CH: 26,
  CI: 19, CK: 11, CL: 16, CM: 10, CN: 31, CO: 33, CR: 7, CU: 16, CV: 22, CW: 1,
  CY: 5, CZ: 13, DE: 16, DJ: 6, DK: 5, DM: 10, DO: 32, DZ: 48, EC: 24, EE: 15,
  EG: 27, EH: 1, ER: 6, ES: 19, ET: 11, FI: 18, FJ: 5, FK: 1, FM: 4, FO: 1,
  FR: 13, GA: 9, GB: 16, GD: 7, GE: 12, GG: 1, GH: 10, GI: 1, GL: 6, GM: 6,
  GN: 34, GQ: 7, GR: 14, GS: 1, GT: 22, GU: 1, GW: 9, GY: 10, HK: 18, HM: 1,
  HN: 18, HR: 20, HT: 10, HU: 19, ID: 33, IE: 30, IL: 6, IM: 1, IN: 36, IO: 1,
  IQ: 18, IR: 31, IS: 9, IT: 20, JE: 1, JM: 14, JO: 12, JP: 47, KE: 8, KG: 8,
  KH: 24, KI: 1, KM: 3, KN: 14, KP: 11, KR: 17, KW: 6, KY: 1, KZ: 16, LA: 17,
  LB: 6, LC: 11, LI: 11, LK: 25, LR: 15, LS: 10, LT: 10, LU: 3, LV: 5, LY: 22,
  MA: 16, MC: 1, MD: 39, ME: 21, MF: 1, MG: 22, MH: 2, MK: 8, ML: 9, MM: 14,
  MN: 22, MO: 1, MP: 4, MR: 13, MS: 3, MT: 3, MU: 16, MV: 21, MW: 27, MX: 32,
  MY: 16, MZ: 10, NA: 13, NC: 3, NE: 8, NF: 1, NG: 37, NI: 17, NL: 15, NO: 21,
  NP: 14, NR: 14, NU: 1, NZ: 23, OM: 11, PA: 12, PE: 26, PF: 5, PG: 20, PH: 115,
  PK: 8, PL: 16, PM: 2, PN: 1, PR: 1, PS: 2, PT: 20, PW: 16, PY: 18, QA: 7,
  RO: 42, RS: 24, RU: 85, RW: 5, SA: 13, SB: 10, SC: 26, SD: 17, SE: 21, SG: 5,
  SH: 3, SI: 12, SK: 8, SL: 4, SM: 9, SN: 14, SO: 13, SR: 10, SS: 10, ST: 2,
  SV: 14, SX: 1, SY: 15, SZ: 4, TC: 6, TD: 22, TF: 4, TG: 5, TH: 77, TJ: 5,
  TK: 1, TL: 13, TM: 5, TN: 23, TO: 5, TR: 81, TT: 16, TV: 1, TW: 21, TZ: 30,
  UA: 25, UG: 4, UM: 8, US: 50, UY: 19, UZ: 13, VA: 1, VC: 6, VE: 25, VG: 1,
  VI: 3, VN: 63, VU: 6, WF: 3, WS: 11, XK: 7, YE: 21, ZA: 9, ZM: 10, ZW: 10
};

// Kara sınırı olan ülkeler + ada ülkeleri (boş dizi -> Komşu Gezgin gizlenir)
export const COUNTRY_NEIGHBORS = {
  // Avrupa
  AD: ['ES', 'FR'],
  AL: ['ME', 'XK', 'MK', 'GR'],
  AT: ['DE', 'CZ', 'SK', 'HU', 'SI', 'IT', 'CH', 'LI'],
  BA: ['HR', 'RS', 'ME'],
  BE: ['FR', 'LU', 'DE', 'NL'],
  BG: ['RO', 'RS', 'MK', 'GR', 'TR'],
  BY: ['LV', 'LT', 'PL', 'UA', 'RU'],
  CH: ['DE', 'AT', 'LI', 'IT', 'FR'],
  CZ: ['DE', 'PL', 'SK', 'AT'],
  DE: ['DK', 'PL', 'CZ', 'AT', 'CH', 'FR', 'LU', 'BE', 'NL'],
  DK: ['DE'],
  EE: ['LV', 'RU'],
  ES: ['PT', 'FR', 'AD', 'MA'],
  FI: ['SE', 'NO', 'RU'],
  FR: ['BE', 'LU', 'DE', 'CH', 'IT', 'MC', 'AD', 'ES'],
  GB: ['IE'],
  GR: ['AL', 'MK', 'BG', 'TR'],
  HR: ['SI', 'HU', 'RS', 'BA', 'ME'],
  HU: ['AT', 'SK', 'UA', 'RO', 'RS', 'HR', 'SI'],
  IE: ['GB'],
  IT: ['FR', 'CH', 'AT', 'SI', 'SM', 'VA'],
  LI: ['CH', 'AT'],
  LT: ['LV', 'BY', 'PL', 'RU'],
  LU: ['BE', 'DE', 'FR'],
  LV: ['EE', 'RU', 'BY', 'LT'],
  MC: ['FR'],
  MD: ['RO', 'UA'],
  ME: ['HR', 'BA', 'RS', 'XK', 'AL'],
  MK: ['XK', 'RS', 'BG', 'GR', 'AL'],
  NL: ['BE', 'DE'],
  NO: ['SE', 'FI', 'RU'],
  PL: ['DE', 'CZ', 'SK', 'UA', 'BY', 'LT', 'RU'],
  PT: ['ES'],
  RO: ['UA', 'MD', 'BG', 'RS', 'HU'],
  RS: ['HU', 'RO', 'BG', 'MK', 'XK', 'ME', 'BA', 'HR'],
  RU: ['NO', 'FI', 'EE', 'LV', 'LT', 'PL', 'BY', 'UA', 'GE', 'AZ', 'KZ', 'CN', 'MN', 'KP'],
  SE: ['NO', 'FI'],
  SI: ['IT', 'AT', 'HU', 'HR'],
  SK: ['PL', 'UA', 'HU', 'AT', 'CZ'],
  SM: ['IT'],
  TR: ['GR', 'BG', 'GE', 'AM', 'AZ', 'IR', 'IQ', 'SY'],
  UA: ['PL', 'SK', 'HU', 'RO', 'MD', 'BY', 'RU'],
  VA: ['IT'],
  XK: ['RS', 'MK', 'AL', 'ME'],

  // Orta Doğu & Kafkasya
  AE: ['SA', 'OM'],
  AM: ['GE', 'AZ', 'IR', 'TR'],
  AZ: ['RU', 'GE', 'AM', 'IR', 'TR'],
  GE: ['RU', 'AZ', 'AM', 'TR'],
  IL: ['LB', 'SY', 'JO', 'EG', 'PS'],
  IQ: ['TR', 'IR', 'KW', 'SA', 'JO', 'SY'],
  IR: ['AM', 'AZ', 'TM', 'AF', 'PK', 'IQ', 'TR'],
  JO: ['SY', 'IQ', 'SA', 'IL', 'PS'],
  KW: ['IQ', 'SA'],
  LB: ['SY', 'IL'],
  OM: ['AE', 'SA', 'YE'],
  PS: ['IL', 'JO', 'EG'],
  QA: ['SA'],
  SA: ['JO', 'IQ', 'KW', 'QA', 'AE', 'OM', 'YE'],
  SY: ['TR', 'IQ', 'JO', 'IL', 'LB'],
  YE: ['SA', 'OM'],

  // Asya
  AF: ['TM', 'UZ', 'TJ', 'CN', 'PK', 'IR'],
  BD: ['IN', 'MM'],
  BN: ['MY'],
  BT: ['CN', 'IN'],
  CN: ['KP', 'RU', 'MN', 'KZ', 'KG', 'TJ', 'AF', 'PK', 'IN', 'NP', 'BT', 'MM', 'LA', 'VN'],
  ID: ['MY', 'PG', 'TL'],
  IN: ['PK', 'CN', 'NP', 'BT', 'MM', 'BD'],
  KG: ['KZ', 'CN', 'TJ', 'UZ'],
  KH: ['TH', 'LA', 'VN'],
  KP: ['CN', 'RU', 'KR'],
  KR: ['KP'],
  KZ: ['RU', 'CN', 'KG', 'UZ', 'TM'],
  LA: ['CN', 'VN', 'KH', 'TH', 'MM'],
  MM: ['BD', 'IN', 'CN', 'LA', 'TH'],
  MN: ['RU', 'CN'],
  MY: ['TH', 'ID', 'BN'],
  NP: ['CN', 'IN'],
  PK: ['IR', 'AF', 'CN', 'IN'],
  TH: ['MM', 'LA', 'KH', 'MY'],
  TJ: ['UZ', 'KG', 'CN', 'AF'],
  TL: ['ID'],
  TM: ['KZ', 'UZ', 'AF', 'IR'],
  UZ: ['KZ', 'KG', 'TJ', 'AF', 'TM'],
  VN: ['CN', 'LA', 'KH'],

  // Amerika
  AR: ['CL', 'BO', 'PY', 'BR', 'UY'],
  BO: ['PE', 'BR', 'PY', 'AR', 'CL'],
  BR: ['UY', 'AR', 'PY', 'BO', 'PE', 'CO', 'VE', 'GY', 'SR'],
  BZ: ['MX', 'GT'],
  CA: ['US'],
  CL: ['PE', 'BO', 'AR'],
  CO: ['PA', 'VE', 'BR', 'PE', 'EC'],
  CR: ['NI', 'PA'],
  DO: ['HT'],
  EC: ['CO', 'PE'],
  GT: ['MX', 'BZ', 'HN', 'SV'],
  GY: ['VE', 'BR', 'SR'],
  HN: ['GT', 'SV', 'NI'],
  HT: ['DO'],
  MX: ['US', 'GT', 'BZ'],
  NI: ['HN', 'CR'],
  PA: ['CR', 'CO'],
  PE: ['EC', 'CO', 'BR', 'BO', 'CL'],
  PY: ['BO', 'BR', 'AR'],
  SR: ['GY', 'BR'],
  SV: ['GT', 'HN'],
  US: ['CA', 'MX'],
  UY: ['BR', 'AR'],
  VE: ['CO', 'BR', 'GY'],

  // Afrika
  AO: ['CG', 'CD', 'ZM', 'NA'],
  BF: ['ML', 'NE', 'BJ', 'TG', 'GH', 'CI'],
  BI: ['RW', 'TZ', 'CD'],
  BJ: ['TG', 'BF', 'NE', 'NG'],
  BW: ['NA', 'ZM', 'ZW', 'ZA'],
  CD: ['CG', 'CF', 'SS', 'UG', 'RW', 'BI', 'TZ', 'ZM', 'AO'],
  CF: ['TD', 'SD', 'SS', 'CD', 'CG', 'CM'],
  CG: ['GA', 'CM', 'CF', 'CD', 'AO'],
  CI: ['LR', 'GN', 'ML', 'BF', 'GH'],
  CM: ['NG', 'TD', 'CF', 'CG', 'GA', 'GQ'],
  DJ: ['ER', 'ET', 'SO'],
  DZ: ['MA', 'EH', 'MR', 'ML', 'NE', 'LY', 'TN'],
  EG: ['LY', 'SD', 'IL', 'PS'],
  EH: ['MA', 'DZ', 'MR'],
  ER: ['SD', 'ET', 'DJ'],
  ET: ['ER', 'DJ', 'SO', 'KE', 'SS', 'SD'],
  GA: ['GQ', 'CM', 'CG'],
  GH: ['CI', 'BF', 'TG'],
  GM: ['SN'],
  GN: ['GW', 'SN', 'ML', 'CI', 'LR', 'SL'],
  GQ: ['CM', 'GA'],
  GW: ['SN', 'GN'],
  KE: ['ET', 'SO', 'TZ', 'UG', 'SS'],
  LR: ['SL', 'GN', 'CI'],
  LS: ['ZA'],
  LY: ['TN', 'DZ', 'NE', 'TD', 'SD', 'EG'],
  MA: ['ES', 'DZ', 'EH'],
  ML: ['DZ', 'NE', 'BF', 'CI', 'GN', 'SN', 'MR'],
  MR: ['EH', 'DZ', 'ML', 'SN'],
  MW: ['TZ', 'MZ', 'ZM'],
  MZ: ['TZ', 'MW', 'ZM', 'ZW', 'ZA', 'SZ'],
  NA: ['AO', 'ZM', 'BW', 'ZA'],
  NE: ['DZ', 'LY', 'TD', 'NG', 'BJ', 'BF', 'ML'],
  NG: ['BJ', 'NE', 'TD', 'CM'],
  RW: ['UG', 'TZ', 'BI', 'CD'],
  SD: ['EG', 'ER', 'ET', 'SS', 'CF', 'TD', 'LY'],
  SL: ['GN', 'LR'],
  SN: ['MR', 'ML', 'GN', 'GW', 'GM'],
  SO: ['DJ', 'ET', 'KE'],
  SS: ['SD', 'ET', 'KE', 'UG', 'CD', 'CF'],
  SZ: ['MZ', 'ZA'],
  TD: ['LY', 'SD', 'CF', 'CM', 'NG', 'NE'],
  TG: ['GH', 'BF', 'BJ'],
  TN: ['DZ', 'LY'],
  TZ: ['KE', 'UG', 'RW', 'BI', 'CD', 'ZM', 'MW', 'MZ'],
  UG: ['SS', 'KE', 'TZ', 'RW', 'CD'],
  ZA: ['NA', 'BW', 'ZW', 'MZ', 'SZ', 'LS'],
  ZM: ['CD', 'TZ', 'MW', 'MZ', 'ZW', 'BW', 'NA', 'AO'],
  ZW: ['ZM', 'MZ', 'ZA', 'BW'],

  // Okyanusya kara sınırı
  PG: ['ID'],

  // Ada ülkeleri / kara komşusu olmayanlar
  AG: [], AU: [], BB: [], BH: [], BS: [], CU: [], CV: [], CY: [], DM: [],
  FJ: [], FM: [], GD: [], GL: [], IS: [], JM: [], JP: [], KI: [], KM: [],
  KN: [], LC: [], LK: [], MG: [], MH: [], MT: [], MU: [], MV: [], NR: [],
  NZ: [], PH: [], PW: [], SB: [], SC: [], SG: [], ST: [], TO: [], TT: [],
  TV: [], TW: [], VC: [], VU: [], WS: []
};

const FEDERAL_STATE_COUNTRIES = new Set([
  'US', 'AU', 'BR', 'CA', 'DE', 'MX', 'IN', 'AT', 'CH', 'NG', 'MY', 'AR', 'VE'
]);

// 11 VIP Ülke — bölge isimleri public/data/regions/<CODE>.json properties.name ile birebir eşleşir
export const VIP_HOMELAND_CONFIGS = {
  CN: {
    unitTr: 'Eyalet',
    unitEn: 'Province',
    validRegions: [
      'Beijing', 'Tianjin', 'Hebei', 'Shanxi', 'Inner Mongol',
      'Liaoning', 'Jilin', 'Heilongjiang',
      'Shanghai', 'Jiangsu', 'Zhejiang', 'Anhui', 'Fujian', 'Jiangxi', 'Shandong',
      'Henan', 'Hubei', 'Hunan', 'Guangdong', 'Guangxi', 'Hainan',
      'Chongqing', 'Sichuan', 'Guizhou', 'Yunnan', 'Xizang',
      'Shaanxi', 'Gansu', 'Qinghai', 'Ningxia', 'Xinjiang'
    ],
    milestones: [
      { count: 1, id: 'home_cn_1', title: 'Ejderha Diyarına İlk Adım', titleEn: 'First Step in China', desc: "Çin'de ilk eyalet veya belediyeni işaretle", descEn: 'Visit your first province or municipality in China', icon: '🇨🇳' },
      { count: 5, id: 'home_cn_5', title: 'Orta Krallık Yolcusu', titleEn: 'Middle Kingdom Wayfarer', desc: "Çin'de 5 eyalet ziyaret et", descEn: 'Visit 5 provinces in China', icon: '🏮' },
      { count: 10, id: 'home_cn_10', title: 'Büyük Duvar Kâşifi', titleEn: 'Great Wall Explorer', desc: "Çin'de 10 eyalet ziyaret et", descEn: 'Visit 10 provinces in China', icon: '🐉' },
      { count: 20, id: 'home_cn_20', title: 'İmparatorluk Fatihi', titleEn: 'Imperial Master', desc: "Çin'de 20 eyalet ziyaret et", descEn: 'Visit 20 provinces in China', icon: '🏯' },
      { count: 31, id: 'home_cn_31', title: '31/31 Çin Ustası', titleEn: '31 in 31 China Grandmaster', desc: "Çin'in 31 anakara eyalet ve özerk bölgesini tamamla", descEn: 'Complete all 31 mainland provinces of China', icon: '🥇' }
    ],
    regions: [
      { id: 'cn_north', title: 'Kuzey Çin Efendisi', titleEn: 'Master of North China', desc: 'Kuzey Çin (Beijing, Tianjin, Hebei, Shanxi, İç Moğolistan) 5 bölgesini tamamla', descEn: 'Complete all 5 regions of North China', icon: '🏯', names: ['Beijing', 'Tianjin', 'Hebei', 'Shanxi', 'Inner Mongol'] },
      { id: 'cn_northeast', title: 'Kuzeydoğu Kâşifi', titleEn: 'Northeast China Explorer', desc: 'Kuzeydoğu Çin (Liaoning, Jilin, Heilongjiang) 3 eyaletini tamamla', descEn: 'Complete all 3 provinces of Northeast China', icon: '❄️', names: ['Liaoning', 'Jilin', 'Heilongjiang'] },
      { id: 'cn_east', title: 'Doğu Çin İncisi', titleEn: 'Pearl of East China', desc: 'Doğu Çin (Shanghai dahil) 7 eyaletini tamamla', descEn: 'Complete all 7 provinces & municipalities of East China', icon: '🌆', names: ['Shanghai', 'Jiangsu', 'Zhejiang', 'Anhui', 'Fujian', 'Jiangxi', 'Shandong'] },
      { id: 'cn_south_central', title: 'Güney & Orta Çin Ruhu', titleEn: 'South & Central China Soul', desc: 'Güney ve Orta Çin 6 eyaletini tamamla', descEn: 'Complete all 6 provinces of South & Central China', icon: '🌴', names: ['Henan', 'Hubei', 'Hunan', 'Guangdong', 'Guangxi', 'Hainan'] },
      { id: 'cn_southwest', title: 'Güneybatı Zirveleri', titleEn: 'Southwest Peaks', desc: 'Güneybatı Çin (Sichuan, Yunnan, Tibet dahil) 5 bölgesini tamamla', descEn: 'Complete all 5 regions of Southwest China', icon: '🐼', names: ['Chongqing', 'Sichuan', 'Guizhou', 'Yunnan', 'Xizang'] },
      { id: 'cn_northwest', title: 'İpek Yolu & Kuzeybatı', titleEn: 'Silk Road & Northwest', desc: 'Kuzeybatı Çin (Shaanxi, Gansu, Sincan dahil) 5 bölgesini tamamla', descEn: 'Complete all 5 regions of Northwest China', icon: '🐪', names: ['Shaanxi', 'Gansu', 'Qinghai', 'Ningxia', 'Xinjiang'] }
    ],
    allRegions: {
      id: 'cn_all_regions',
      title: '6 Çin Bölgesi Gezgini',
      titleEn: '6 Regions of China Explorer',
      desc: "Çin'in 6 coğrafi bölgesinden de en az 1'er eyalet gez",
      descEn: 'Visit at least 1 province in all 6 geographical regions of China',
      icon: '🌈'
    }
  },

  US: {
    unitTr: 'Eyalet',
    unitEn: 'State',
    validRegions: [
      'Connecticut', 'Maine', 'Massachusetts', 'New Hampshire', 'Rhode Island', 'Vermont', 'New Jersey', 'New York', 'Pennsylvania',
      'Illinois', 'Indiana', 'Michigan', 'Ohio', 'Wisconsin', 'Iowa', 'Kansas', 'Minnesota', 'Missouri', 'Nebraska', 'North Dakota', 'South Dakota',
      'Delaware', 'Florida', 'Georgia', 'Maryland', 'North Carolina', 'South Carolina', 'Virginia', 'West Virginia',
      'Alabama', 'Kentucky', 'Mississippi', 'Tennessee', 'Arkansas', 'Louisiana', 'Oklahoma', 'Texas',
      'Arizona', 'Colorado', 'Idaho', 'Montana', 'Nevada', 'New Mexico', 'Utah', 'Wyoming', 'Alaska', 'California', 'Hawaii', 'Oregon', 'Washington'
    ],
    milestones: [
      { count: 1, id: 'home_us_1', title: 'İlk Yıldız', titleEn: 'First Star', desc: "ABD'de ilk eyaletini işaretle", descEn: 'Visit your first US state', icon: '🇺🇸' },
      { count: 5, id: 'home_us_5', title: 'Eyalet Gezgini', titleEn: 'State Hopper', desc: "ABD'de 5 eyalet ziyaret et", descEn: 'Visit 5 US states', icon: '🗽' },
      { count: 15, id: 'home_us_15', title: 'Otoyol Efsanesi', titleEn: 'Route 66 Explorer', desc: "ABD'de 15 eyalet ziyaret et", descEn: 'Visit 15 US states', icon: '🛣️' },
      { count: 30, id: 'home_us_30', title: 'Kıta Fatihi', titleEn: 'Cross-Country Master', desc: "ABD'de 30 eyalet ziyaret et", descEn: 'Visit 30 US states', icon: '🦅' },
      { count: 50, id: 'home_us_50', title: '50/50 Amerika Ustası', titleEn: '50 States Grandmaster', desc: "ABD'nin tüm 50 eyaletini tamamla", descEn: 'Visit all 50 US states', icon: '🥇' }
    ],
    regions: [
      { id: 'us_northeast', title: 'Kuzeydoğu & New England', titleEn: 'Northeast Explorer', desc: 'Kuzeydoğu ABD 9 eyaletini tamamla', descEn: 'Complete all 9 states of the US Northeast', icon: '🏙️', names: ['Connecticut', 'Maine', 'Massachusetts', 'New Hampshire', 'Rhode Island', 'Vermont', 'New Jersey', 'New York', 'Pennsylvania'] },
      { id: 'us_midwest', title: 'Orta Batı Kalbi', titleEn: 'Heartland Midwest', desc: 'Orta Batı 12 eyaletini tamamla', descEn: 'Complete all 12 states of the US Midwest', icon: '🌾', names: ['Illinois', 'Indiana', 'Michigan', 'Ohio', 'Wisconsin', 'Iowa', 'Kansas', 'Minnesota', 'Missouri', 'Nebraska', 'North Dakota', 'South Dakota'] },
      { id: 'us_south', title: 'Güney Ruhu', titleEn: 'Southern Spirit', desc: 'Güney ABD 16 eyaletini tamamla', descEn: 'Complete all 16 states of the US South', icon: '🎸', names: ['Delaware', 'Florida', 'Georgia', 'Maryland', 'North Carolina', 'South Carolina', 'Virginia', 'West Virginia', 'Alabama', 'Kentucky', 'Mississippi', 'Tennessee', 'Arkansas', 'Louisiana', 'Oklahoma', 'Texas'] },
      { id: 'us_west', title: 'Vahşi Batı & Pasifik', titleEn: 'Wild West & Pacific', desc: 'Batı ABD 13 eyaletini tamamla', descEn: 'Complete all 13 states of the US West', icon: '🏜️', names: ['Arizona', 'Colorado', 'Idaho', 'Montana', 'Nevada', 'New Mexico', 'Utah', 'Wyoming', 'Alaska', 'California', 'Hawaii', 'Oregon', 'Washington'] }
    ],
    allRegions: {
      id: 'us_all_regions',
      title: 'Kıyıdan Kıyıya (Coast to Coast)',
      titleEn: 'Coast to Coast Explorer',
      desc: "ABD'nin 4 ana bölgesinden de en az 1'er eyalet gez",
      descEn: 'Visit at least 1 state in all 4 US Census regions',
      icon: '🌈'
    }
  },

  DE: {
    unitTr: 'Eyalet',
    unitEn: 'State',
    validRegions: [
      'Baden-Württemberg', 'Bayern', 'Berlin', 'Brandenburg', 'Bremen',
      'Hamburg', 'Hessen', 'Mecklenburg-Vorpommern', 'Niedersachsen',
      'Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Saarland', 'Sachsen',
      'Sachsen-Anhalt', 'Schleswig-Holstein', 'Thüringen'
    ],
    milestones: [
      { count: 1, id: 'home_de_1', title: 'İlk Federal Eyalet', titleEn: 'First German State', desc: "Almanya'da ilk eyaletini işaretle", descEn: 'Visit your first federal state in Germany', icon: '🇩🇪' },
      { count: 4, id: 'home_de_4', title: 'Autobahn Yolcusu', titleEn: 'Autobahn Traveler', desc: "Almanya'da 4 eyalet ziyaret et", descEn: 'Visit 4 federal states in Germany', icon: '🥨' },
      { count: 8, id: 'home_de_8', title: 'Yarım Almanya', titleEn: 'Half of Germany', desc: "Almanya'da 8 eyalet ziyaret et", descEn: 'Visit 8 federal states in Germany', icon: '🏰' },
      { count: 16, id: 'home_de_16', title: '16/16 Almanya Ustası', titleEn: '16 in 16 Germany Grandmaster', desc: "Almanya'nın tüm 16 eyaletini tamamla", descEn: 'Complete all 16 federal states of Germany', icon: '🥇' }
    ],
    regions: [
      { id: 'de_north', title: 'Kuzey Denizleri & Hansa', titleEn: 'North Germany & Hanseatic', desc: 'Kuzey Almanya 4 eyaletini tamamla', descEn: 'Complete all 4 states of North Germany', icon: '⚓', names: ['Schleswig-Holstein', 'Hamburg', 'Bremen', 'Niedersachsen'] },
      { id: 'de_west', title: 'Ren & Batı Havzası', titleEn: 'Rhine & West Germany', desc: 'Batı Almanya 4 eyaletini tamamla', descEn: 'Complete all 4 states of West Germany', icon: '🏭', names: ['Nordrhein-Westfalen', 'Hessen', 'Rheinland-Pfalz', 'Saarland'] },
      { id: 'de_south', title: 'Alpler & Bavyera', titleEn: 'Alps & South Germany', desc: 'Güney Almanya (Bayern, Baden-Württemberg) eyaletlerini tamamla', descEn: 'Complete Bavaria and Baden-Württemberg', icon: '🏔️', names: ['Bayern', 'Baden-Württemberg'] },
      { id: 'de_east', title: 'Doğu & Başkent Rotası', titleEn: 'East Germany & Berlin', desc: 'Doğu Almanya 6 eyaletini tamamla', descEn: 'Complete all 6 states of East Germany & Berlin', icon: '🐻', names: ['Berlin', 'Brandenburg', 'Mecklenburg-Vorpommern', 'Sachsen', 'Sachsen-Anhalt', 'Thüringen'] }
    ],
    allRegions: {
      id: 'de_all_regions',
      title: '4 Almanya Bölgesi Gezgini',
      titleEn: '4 Regions of Germany Explorer',
      desc: "Almanya'nın 4 bölgesinden de en az 1'er eyalet gez",
      descEn: 'Visit at least 1 state in all 4 regions of Germany',
      icon: '🌈'
    }
  },

  GB: {
    unitTr: 'Bölge',
    unitEn: 'Region',
    milestones: [
      { count: 1, id: 'home_gb_1', title: 'Ada Yolculuğu', titleEn: 'Island Footstep', desc: "Birleşik Krallık'ta ilk bölgende işaretleme yap", descEn: 'Visit your first region in the UK', icon: '🇬🇧' },
      { count: 4, id: 'home_gb_4', title: 'Kraliyet Kâşifi', titleEn: 'Royal Explorer', desc: "Birleşik Krallık'ta 4 bölge ziyaret et", descEn: 'Visit 4 regions in the UK', icon: '👑' },
      { count: 8, id: 'home_gb_8', title: 'Britanya Yolcusu', titleEn: 'Britain Wayfarer', desc: "Birleşik Krallık'ta 8 bölge ziyaret et", descEn: 'Visit 8 regions in the UK', icon: '🏰' },
      { count: 16, id: 'home_gb_16', title: '16/16 Britanya Ustası', titleEn: '16 in 16 UK Grandmaster', desc: "Birleşik Krallık'ın tüm 16 bölgesini tamamla", descEn: 'Complete all 16 UK regions', icon: '🥇' }
    ],
    regions: [
      { id: 'gb_england', title: 'İngiltere Fatihi', titleEn: 'England Explorer', desc: "İngiltere'nin tüm 9 bölgesini tamamla", descEn: 'Complete all 9 regions of England', icon: '🎡', names: ['Batı Midlands', 'Doğu Midlands', 'Güneybatı İngiltere', 'Güneydoğu İngiltere', 'Kuzeybatı İngiltere (Manchester)', 'Kuzeydoğu İngiltere (Newcastle)', 'Norfolk', 'Wandsworth', 'Yorkshire'] },
      { id: 'gb_scotland', title: 'İskoçya Yaylaları', titleEn: 'Scottish Highlands', desc: "İskoçya'nın tüm 4 bölgesini tamamla", descEn: 'Complete all 4 regions of Scotland', icon: '🦄', names: ['Aberdeenshire', 'Argyll and Bute', 'Dumfries and Galloway', 'İskoçya (Edinburgh, Glasgow)'] },
      { id: 'gb_wales', title: 'Galler Ejderhası', titleEn: 'Welsh Dragon', desc: "Galler'in tüm 2 bölgesini tamamla", descEn: 'Complete both regions of Wales', icon: '🐉', names: ['Bridgend', 'Flintshire'] },
      { id: 'gb_n_ireland', title: 'Kuzey İrlanda', titleEn: 'Northern Ireland', desc: 'Kuzey İrlanda bölgesini tamamla', descEn: 'Visit Northern Ireland', icon: '☘️', names: ['Kuzey İrlanda'] }
    ],
    allRegions: {
      id: 'gb_four_nations',
      title: 'Dört Ulus Gezgini',
      titleEn: 'Four Nations Explorer',
      desc: 'İngiltere, İskoçya, Galler ve Kuzey İrlanda’dan en az 1’er bölge gez',
      descEn: 'Visit at least 1 region in England, Scotland, Wales, and Northern Ireland',
      icon: '🌈'
    }
  },

  FR: {
    unitTr: 'Bölge',
    unitEn: 'Region',
    validRegions: [
      'Paris Bölgesi (Île-de-France)', 'Kuzey Fransa (Lille)', 'Normandiya',
      'Bretanya', 'Loire Vadisi', 'Orta Loire', 'Yeni Akvitanya (Bordeaux)',
      'Büyük Doğu (Strazburg)', 'Burgonya', 'Auvergne-Rhône-Alpler (Lyon)',
      'Oksitanya (Toulouse)', 'Alpes-Maritimes', 'Korsika'
    ],
    milestones: [
      { count: 1, id: 'home_fr_1', title: 'Fransa’ya İlk Adım', titleEn: 'First Step in France', desc: "Fransa'da ilk bölgende işaretleme yap", descEn: 'Visit your first region in France', icon: '🇫🇷' },
      { count: 4, id: 'home_fr_4', title: 'Şato Kâşifi', titleEn: 'Château Explorer', desc: "Fransa'da 4 anakara bölgesi ziyaret et", descEn: 'Visit 4 mainland regions in France', icon: '🥐' },
      { count: 7, id: 'home_fr_7', title: 'Altıgen Yolcusu', titleEn: 'Hexagon Wayfarer', desc: "Fransa'da 7 anakara bölgesi ziyaret et", descEn: 'Visit 7 mainland regions in France', icon: '🗼' },
      { count: 13, id: 'home_fr_13', title: '13/13 Fransa Ustası', titleEn: '13 in 13 France Grandmaster', desc: "Fransa'nın tüm 13 anakara bölgesini tamamla", descEn: 'Complete all 13 mainland regions of France', icon: '🥇' }
    ],
    regions: [
      { id: 'fr_north_paris', title: 'Paris & Kuzey Fransa', titleEn: 'Paris & North France', desc: 'Île-de-France, Lille ve Normandiya bölgelerini tamamla', descEn: 'Complete Paris Region, North France, and Normandy', icon: '🗼', names: ['Paris Bölgesi (Île-de-France)', 'Kuzey Fransa (Lille)', 'Normandiya'] },
      { id: 'fr_west', title: 'Atlantik & Loire', titleEn: 'Atlantic & Loire', desc: 'Batı Fransa 4 bölgesini tamamla', descEn: 'Complete all 4 regions of West France', icon: '⛵', names: ['Bretanya', 'Loire Vadisi', 'Orta Loire', 'Yeni Akvitanya (Bordeaux)'] },
      { id: 'fr_east_alps', title: 'Doğu & Fransız Alpleri', titleEn: 'East & French Alps', desc: 'Doğu & Alpler 3 bölgesini tamamla', descEn: 'Complete all 3 regions of East France & the Alps', icon: '🏔️', names: ['Büyük Doğu (Strazburg)', 'Burgonya', 'Auvergne-Rhône-Alpler (Lyon)'] },
      { id: 'fr_south_med', title: 'Güney & Akdeniz Rüyası', titleEn: 'South & Riviera', desc: 'Güney Fransa ve Korsika 3 bölgesini tamamla', descEn: 'Complete Occitanie, Côte d’Azur, and Corsica', icon: '☀️', names: ['Oksitanya (Toulouse)', 'Alpes-Maritimes', 'Korsika'] }
    ],
    allRegions: {
      id: 'fr_all_regions',
      title: '4 Fransa Bölgesi Gezgini',
      titleEn: '4 Regions of France Explorer',
      desc: "Anakara Fransa'nın 4 bölgesinden de en az 1'er bölge gez",
      descEn: 'Visit at least 1 region in all 4 corners of mainland France',
      icon: '🌈'
    }
  },

  IT: {
    unitTr: 'Bölge',
    unitEn: 'Region',
    milestones: [
      { count: 1, id: 'home_it_1', title: 'La Dolce Vita', titleEn: 'First Step in Italy', desc: "İtalya'da ilk bölgende işaretleme yap", descEn: 'Visit your first region in Italy', icon: '🇮🇹' },
      { count: 5, id: 'home_it_5', title: 'Rönesans Yolcusu', titleEn: 'Renaissance Wayfarer', desc: "İtalya'da 5 bölge ziyaret et", descEn: 'Visit 5 regions in Italy', icon: '🍕' },
      { count: 10, id: 'home_it_10', title: 'Çizme Kâşifi', titleEn: 'Italian Boot Explorer', desc: "İtalya'da 10 bölge ziyaret et", descEn: 'Visit 10 regions in Italy', icon: '🏛️' },
      { count: 20, id: 'home_it_20', title: '20/20 İtalya Ustası', titleEn: '20 in 20 Italy Grandmaster', desc: "İtalya'nın tüm 20 bölgesini tamamla", descEn: 'Complete all 20 regions of Italy', icon: '🥇' }
    ],
    regions: [
      { id: 'it_north', title: 'Kuzey İtalya & Alpler', titleEn: 'Northern Italy', desc: 'Kuzey İtalya 8 bölgesini tamamla', descEn: 'Complete all 8 regions of Northern Italy', icon: '🏔️', names: ['Aoste', 'Piemont (Torino)', 'Ligurya (Cenova)', 'Lombardiya (Milano)', 'Trentino-Güney Tirol', 'Veneto (Venedik)', 'Friuli-Venedik', 'Emilia-Romagna (Bologna)'] },
      { id: 'it_center', title: 'Orta İtalya & Toskana', titleEn: 'Central Italy', desc: 'Orta İtalya 4 bölgesini tamamla', descEn: 'Complete all 4 regions of Central Italy', icon: '🎨', names: ['Toskana (Floransa)', 'Umbria', 'Marke', 'Lazio (Roma)'] },
      { id: 'it_south_islands', title: 'Güney & İtalya Adaları', titleEn: 'South Italy & Islands', desc: 'Güney İtalya ve Adalar 8 bölgesini tamamla', descEn: 'Complete all 8 regions of Southern Italy & Islands', icon: '🍋', names: ['Abruzzo', 'Campobasso', 'Kampanya (Napoli)', 'Foggia', 'Matera', 'Kalabria', 'Trapani', 'Sardunya'] }
    ],
    allRegions: {
      id: 'it_all_regions',
      title: 'Kuzeyden Güneye İtalya',
      titleEn: 'North to South Italy',
      desc: "İtalya'nın 3 ana bölgesinden de en az 1'er bölge gez",
      descEn: 'Visit at least 1 region in North, Central, and South Italy',
      icon: '🌈'
    }
  },

  ES: {
    unitTr: 'Bölge',
    unitEn: 'Region',
    milestones: [
      { count: 1, id: 'home_es_1', title: 'İberya’ya İlk Adım', titleEn: 'First Step in Spain', desc: "İspanya'da ilk bölgende işaretleme yap", descEn: 'Visit your first region in Spain', icon: '🇪🇸' },
      { count: 5, id: 'home_es_5', title: 'Flamenko Yolcusu', titleEn: 'Iberian Wayfarer', desc: "İspanya'da 5 bölge ziyaret et", descEn: 'Visit 5 regions in Spain', icon: '💃' },
      { count: 10, id: 'home_es_10', title: 'İspanya Kâşifi', titleEn: 'Spain Explorer', desc: "İspanya'da 10 bölge ziyaret et", descEn: 'Visit 10 regions in Spain', icon: '🏰' },
      { count: 19, id: 'home_es_19', title: '19/19 İspanya Ustası', titleEn: '19 in 19 Spain Grandmaster', desc: "İspanya'nın tüm 19 özerk bölge ve şehrini tamamla", descEn: 'Complete all 19 autonomous communities & cities of Spain', icon: '🥇' }
    ],
    regions: [
      { id: 'es_north', title: 'Yeşil İspanya & Kuzey', titleEn: 'Green Spain & North', desc: 'Kuzey İspanya 6 bölgesini tamamla', descEn: 'Complete all 6 regions of Northern Spain', icon: '🌊', names: ['Galiçya', 'Asturias', 'Kantabriya', 'Bask Bölgesi (Bilbao)', 'Navarra', 'La Rioja'] },
      { id: 'es_center', title: 'İç Plato & Madrid', titleEn: 'Central Plateau & Madrid', desc: 'Orta İspanya 4 bölgesini tamamla', descEn: 'Complete all 4 regions of Central Spain', icon: '👑', names: ['Kastilya-León', 'Madrid Bölgesi', 'Kastilya-La Mancha', 'Extremadura'] },
      { id: 'es_med_east', title: 'Doğu & Akdeniz Kıyısı', titleEn: 'East & Mediterranean', desc: 'Doğu İspanya 4 bölgesini tamamla', descEn: 'Complete all 4 regions of Eastern Spain', icon: '🏖️', names: ['Aragon', 'Katalonya (Barselona)', 'Castellón', 'Murcia'] },
      { id: 'es_south_islands', title: 'Endülüs & Adalar', titleEn: 'Andalusia & Islands', desc: 'Güney İspanya, Balear ve Kanarya bölgelerini tamamla', descEn: 'Complete Andalusia, Islands, Ceuta, and Melilla', icon: '☀️', names: ['Endülüs (Sevilla)', 'Balear Adaları (Mayorka, İbiza)', 'Santa Cruz de Tenerife', 'Ceuta', 'Melilla'] }
    ],
    allRegions: {
      id: 'es_all_regions',
      title: '4 İspanya Bölgesi Gezgini',
      titleEn: '4 Regions of Spain Explorer',
      desc: "İspanya'nın 4 bölgesinden de en az 1'er bölge gez",
      descEn: 'Visit at least 1 region in all 4 regions of Spain',
      icon: '🌈'
    }
  },

  JP: {
    unitTr: 'Prefektörlük',
    unitEn: 'Prefecture',
    milestones: [
      { count: 1, id: 'home_jp_1', title: 'Güneşin Doğduğu Yer', titleEn: 'Land of the Rising Sun', desc: "Japonya'da ilk prefektörlüğünü işaretle", descEn: 'Visit your first prefecture in Japan', icon: '🇯🇵' },
      { count: 5, id: 'home_jp_5', title: 'Shinkansen Yolcusu', titleEn: 'Shinkansen Traveler', desc: "Japonya'da 5 prefektörlük ziyaret et", descEn: 'Visit 5 prefectures in Japan', icon: '🚄' },
      { count: 15, id: 'home_jp_15', title: 'Sakura Kâşifi', titleEn: 'Sakura Explorer', desc: "Japonya'da 15 prefektörlük ziyaret et", descEn: 'Visit 15 prefectures in Japan', icon: '🌸' },
      { count: 30, id: 'home_jp_30', title: 'Samuray Ustası', titleEn: 'Nippon Master', desc: "Japonya'da 30 prefektörlük ziyaret et", descEn: 'Visit 30 prefectures in Japan', icon: '⛩️' },
      { count: 47, id: 'home_jp_47', title: '47/47 Japonya Ustası', titleEn: '47 in 47 Japan Grandmaster', desc: "Japonya'nın tüm 47 prefektörlüğünü tamamla", descEn: 'Complete all 47 prefectures of Japan', icon: '🥇' }
    ],
    regions: [
      { id: 'jp_north', title: 'Hokkaidō & Tōhoku', titleEn: 'Hokkaidō & Tōhoku', desc: 'Kuzey Japonya 7 prefektörlüğünü tamamla', descEn: 'Complete all 7 prefectures of Hokkaidō & Tōhoku', icon: '❄️', names: ['Hokkaidō', 'Aomori', 'Iwate', 'Miyagi', 'Akita', 'Yamagata', 'Fukushima'] },
      { id: 'jp_kanto_chubu', title: 'Kantō & Chūbu Kalbi', titleEn: 'Kantō & Chūbu Heart', desc: 'Tokyo dahil 16 Kantō & Chūbu prefektörlüğünü tamamla', descEn: 'Complete all 16 prefectures of Kantō & Chūbu', icon: '🗻', names: ['Ibaraki', 'Tochigi', 'Gunma', 'Saitama', 'Chiba', 'Tokyo', 'Kanagawa', 'Niigata', 'Toyama', 'Ishikawa', 'Fukui', 'Yamanashi', 'Nagano', 'Gifu', 'Shizuoka', 'Aichi'] },
      { id: 'jp_kansai', title: 'Kansai İmparatorluğu', titleEn: 'Kansai Heritage', desc: 'Kyōto ve Ōsaka dahil 7 Kansai prefektörlüğünü tamamla', descEn: 'Complete all 7 prefectures of Kansai', icon: '⛩️', names: ['Mie', 'Shiga', 'Kyōto', 'Ōsaka', 'Hyōgo', 'Nara', 'Wakayama'] },
      { id: 'jp_west_south', title: 'Batı Japonya & Okinawa', titleEn: 'West Japan & Okinawa', desc: 'Chūgoku, Shikoku, Kyūshū ve Okinawa 17 prefektörlüğünü tamamla', descEn: 'Complete all 17 prefectures of West Japan & Okinawa', icon: '🌺', names: ['Tottori', 'Shimane', 'Okayama', 'Hiroshima', 'Yamaguchi', 'Tokushima', 'Kagawa', 'Ehime', 'Kōchi', 'Fukuoka', 'Saga', 'Nagasaki', 'Kumamoto', 'Ōita', 'Miyazaki', 'Kagoshima', 'Okinawa'] }
    ],
    allRegions: {
      id: 'jp_all_regions',
      title: '4 Japonya Bölgesi Gezgini',
      titleEn: '4 Regions of Japan Explorer',
      desc: "Japonya'nın 4 ana bölgesinden de en az 1'er prefektörlük gez",
      descEn: 'Visit at least 1 prefecture in all 4 regions of Japan',
      icon: '🌈'
    }
  },

  CA: {
    unitTr: 'Eyalet',
    unitEn: 'Province',
    milestones: [
      { count: 1, id: 'home_ca_1', title: 'Akçaağaç Adımı', titleEn: 'Maple Leaf Step', desc: "Kanada'da ilk eyalet veya bölgende işaretleme yap", descEn: 'Visit your first province or territory in Canada', icon: '🇨🇦' },
      { count: 3, id: 'home_ca_3', title: 'Kuzey Yıldızı', titleEn: 'True North Explorer', desc: "Kanada'da 3 eyalet/bölge ziyaret et", descEn: 'Visit 3 provinces or territories in Canada', icon: '🍁' },
      { count: 7, id: 'home_ca_7', title: 'Yarım Kanada', titleEn: 'Half of Canada', desc: "Kanada'da 7 eyalet/bölge ziyaret et", descEn: 'Visit 7 provinces or territories in Canada', icon: '🦌' },
      { count: 13, id: 'home_ca_13', title: '13/13 Kanada Ustası', titleEn: '13 in 13 Canada Grandmaster', desc: "Kanada'nın tüm 13 eyalet ve bölgesini tamamla", descEn: 'Complete all 13 provinces & territories of Canada', icon: '🥇' }
    ],
    regions: [
      { id: 'ca_west', title: 'Batı & Kayalık Dağlar', titleEn: 'Western Canada', desc: 'Batı Kanada 4 eyaletini tamamla', descEn: 'Complete all 4 provinces of Western Canada', icon: '🏔️', names: ['British Columbia', 'Alberta', 'Saskatchewan', 'Manitoba'] },
      { id: 'ca_central', title: 'Merkez Kanada', titleEn: 'Central Canada', desc: 'Ontario ve Québec eyaletlerini tamamla', descEn: 'Complete both Ontario and Québec', icon: '🏙️', names: ['Ontario', 'Québec'] },
      { id: 'ca_atlantic', title: 'Atlantik Kıyıları', titleEn: 'Atlantic Canada', desc: 'Atlantik Kanada 4 eyaletini tamamla', descEn: 'Complete all 4 provinces of Atlantic Canada', icon: '🦞', names: ['New Brunswick', 'Nova Scotia', 'Prince Edward Island', 'Newfoundland and Labrador'] },
      { id: 'ca_north', title: 'Arktik Kuzey', titleEn: 'Northern Territories', desc: 'Kanada’nın 3 kuzey bölgesini tamamla', descEn: 'Complete all 3 northern territories of Canada', icon: '🌌', names: ['Yukon', 'Northwest Territories', 'Nunavut'] }
    ],
    allRegions: {
      id: 'ca_all_regions',
      title: '4 Kanada Bölgesi Gezgini',
      titleEn: '4 Regions of Canada Explorer',
      desc: "Kanada'nın 4 bölgesinden de en az 1'er eyalet/bölge gez",
      descEn: 'Visit at least 1 province or territory in all 4 regions of Canada',
      icon: '🌈'
    }
  },

  AU: {
    unitTr: 'Eyalet',
    unitEn: 'State',
    validRegions: [
      'New South Wales', 'Victoria', 'Queensland', 'Australian Capital Territory',
      'Tasmania', 'Western Australia', 'South Australia', 'Northern Territory'
    ],
    milestones: [
      { count: 1, id: 'home_au_1', title: 'Güney Yarımküre', titleEn: 'Down Under Step', desc: "Avustralya'da ilk eyaletini işaretle", descEn: 'Visit your first state or territory in Australia', icon: '🇦🇺' },
      { count: 3, id: 'home_au_3', title: 'Kanguru İzleri', titleEn: 'Outback Traveler', desc: "Avustralya'da 3 eyalet/bölge ziyaret et", descEn: 'Visit 3 states or territories in Australia', icon: '🦘' },
      { count: 5, id: 'home_au_5', title: 'Mercan Kâşifi', titleEn: 'Reef & Bush Explorer', desc: "Avustralya'da 5 eyalet/bölge ziyaret et", descEn: 'Visit 5 states or territories in Australia', icon: '🐨' },
      { count: 8, id: 'home_au_8', title: '8/8 Avustralya Ustası', titleEn: '8 in 8 Australia Grandmaster', desc: "Avustralya'nın tüm 8 ana eyalet ve bölgesini tamamla", descEn: 'Complete all 8 main states & territories of Australia', icon: '🥇' }
    ],
    regions: [
      { id: 'au_east_coast', title: 'Doğu Kıyısı & Tazmanya', titleEn: 'East Coast & Tasmania', desc: 'Doğu Avustralya 5 eyalet ve bölgesini tamamla', descEn: 'Complete all 5 East Coast states & territories', icon: '🏄', names: ['New South Wales', 'Victoria', 'Queensland', 'Australian Capital Territory', 'Tasmania'] },
      { id: 'au_outback_west', title: 'Outback & Batı Avustralya', titleEn: 'Outback & West Australia', desc: 'Orta ve Batı Avustralya 3 eyalet/bölgesini tamamla', descEn: 'Complete Western Australia, South Australia, and Northern Territory', icon: '🏜️', names: ['Western Australia', 'South Australia', 'Northern Territory'] }
    ],
    allRegions: {
      id: 'au_all_regions',
      title: 'Kıtayı Aşan Avustralya',
      titleEn: 'Coast to Outback Australia',
      desc: 'Hem Doğu Kıyısı hem Outback/Batı bölgelerinden en az 1’er yer gez',
      descEn: 'Visit at least 1 state in both East Coast and Outback/West Australia',
      icon: '🌈'
    }
  },

  BR: {
    unitTr: 'Eyalet',
    unitEn: 'State',
    milestones: [
      { count: 1, id: 'home_br_1', title: 'Samba Adımı', titleEn: 'First Step in Brazil', desc: "Brezilya'da ilk eyaletini işaretle", descEn: 'Visit your first state in Brazil', icon: '🇧🇷' },
      { count: 5, id: 'home_br_5', title: 'Karnaval Yolcusu', titleEn: 'Carnival Wayfarer', desc: "Brezilya'da 5 eyalet ziyaret et", descEn: 'Visit 5 states in Brazil', icon: '🎭' },
      { count: 14, id: 'home_br_14', title: 'Yarım Brezilya', titleEn: 'Half of Brazil', desc: "Brezilya'da 14 eyalet ziyaret et", descEn: 'Visit 14 states in Brazil', icon: '🌴' },
      { count: 27, id: 'home_br_27', title: '27/27 Brezilya Ustası', titleEn: '27 in 27 Brazil Grandmaster', desc: "Brezilya'nın tüm 27 federal birimini tamamla", descEn: 'Complete all 27 federal units of Brazil', icon: '🥇' }
    ],
    regions: [
      { id: 'br_north', title: 'Amazon & Kuzey', titleEn: 'Amazon & North Brazil', desc: 'Kuzey Brezilya 7 eyaletini tamamla', descEn: 'Complete all 7 states of North Brazil', icon: '🦜', names: ['Acre', 'Amapá', 'Amazonas', 'Pará', 'Rondônia', 'Roraima', 'Tocantins'] },
      { id: 'br_northeast', title: 'Kuzeydoğu Kıyıları', titleEn: 'Northeast Coast', desc: 'Kuzeydoğu Brezilya 9 eyaletini tamamla', descEn: 'Complete all 9 states of Northeast Brazil', icon: '🏖️', names: ['Alagoas', 'Bahia', 'Ceará', 'Maranhão', 'Paraíba', 'Pernambuco', 'Piauí', 'Rio Grande do Norte', 'Sergipe'] },
      { id: 'br_center_west', title: 'Pantanal & Merkez Batı', titleEn: 'Center-West & Brasília', desc: 'Merkez Batı 4 birimini tamamla', descEn: 'Complete all 4 units of Center-West Brazil', icon: '🐆', names: ['Distrito Federal', 'Goiás', 'Mato Grosso', 'Mato Grosso do Sul'] },
      { id: 'br_southeast', title: 'Güneydoğu Metropolleri', titleEn: 'Southeast Brazil', desc: 'Rio ve São Paulo dahil 4 eyaleti tamamla', descEn: 'Complete all 4 states of Southeast Brazil', icon: '🌇', names: ['Espírito Santo', 'Minas Gerais', 'Rio de Janeiro', 'São Paulo'] },
      { id: 'br_south', title: 'Güney Brezilya', titleEn: 'South Brazil', desc: 'Güney Brezilya 3 eyaletini tamamla', descEn: 'Complete all 3 states of South Brazil', icon: '🧉', names: ['Paraná', 'Rio Grande do Sul', 'Santa Catarina'] }
    ],
    allRegions: {
      id: 'br_all_regions',
      title: '5 Brezilya Bölgesi Gezgini',
      titleEn: '5 Regions of Brazil Explorer',
      desc: "Brezilya'nın 5 resmi IBGE bölgesinden de en az 1'er eyalet gez",
      descEn: 'Visit at least 1 state in all 5 IBGE regions of Brazil',
      icon: '🌈'
    }
  }
};

function getCountryMeta(code) {
  const upper = String(code || '').trim().toUpperCase();
  const found = WORLD_COUNTRIES.find(c => c.code === upper);
  return {
    code: upper,
    nameTr: found?.name || upper,
    nameEn: found?.nameEn || found?.name || upper,
    flag: found?.flag || '🏳️'
  };
}

export function buildHomelandAchievements(homeCountry) {
  const code = String(homeCountry || '').trim().toUpperCase();
  if (!code || code === 'TR') return [];

  const total = COUNTRY_REGION_COUNTS[code];
  if (!total || total < 4) return [];

  const vip = VIP_HOMELAND_CONFIGS[code];
  if (vip) {
    const milestoneItems = vip.milestones.map(m => ({
      id: m.id,
      title: m.title,
      titleEn: m.titleEn,
      desc: m.desc,
      descEn: m.descEn,
      icon: m.icon,
      category: 'homeland',
      homeCountry: code,
      check: s => (s.homeRegionCount || 0) >= m.count
    }));

    const allRegionsItem = {
      id: vip.allRegions.id,
      title: vip.allRegions.title,
      titleEn: vip.allRegions.titleEn,
      desc: vip.allRegions.desc,
      descEn: vip.allRegions.descEn,
      icon: vip.allRegions.icon,
      category: 'homeland',
      homeCountry: code,
      check: s => vip.regions.every(reg => reg.names.some(n => Boolean(s.homeVisitedRegionSet?.has(n))))
    };

    const regionItems = vip.regions.map(reg => ({
      id: reg.id,
      title: reg.title,
      titleEn: reg.titleEn,
      desc: reg.desc,
      descEn: reg.descEn,
      icon: reg.icon,
      category: 'homeland',
      homeCountry: code,
      check: s => reg.names.every(n => Boolean(s.homeVisitedRegionSet?.has(n)))
    }));

    return [...milestoneItems, allRegionsItem, ...regionItems];
  }

  // Otomatik 187+ ülke dinamik 4 kademeli Memleket serisi
  const meta = getCountryMeta(code);
  const isStateCountry = FEDERAL_STATE_COUNTRIES.has(code);
  const unitTr = isStateCountry ? 'eyalet' : 'bölge';
  const unitAccTr = isStateCountry ? 'eyaleti' : 'bölgeyi';
  const unitEn = isStateCountry ? 'state' : 'region';
  const unitEnPlural = isStateCountry ? 'states' : 'regions';

  const q1 = Math.max(2, Math.ceil(total * 0.25));
  const half = Math.max(3, Math.ceil(total * 0.5));
  const lower = code.toLowerCase();
  const flagIcon = meta.flag || '🏳️';

  return [
    {
      id: `home_${lower}_first`,
      title: `${meta.nameTr}: İlk Adım`,
      titleEn: `${meta.nameEn}: First Step`,
      desc: `${meta.nameTr} içinde ilk ${unitAccTr} işaretle`,
      descEn: `Visit your first ${unitEn} in ${meta.nameEn}`,
      icon: flagIcon,
      category: 'homeland',
      homeCountry: code,
      check: s => (s.homeRegionCount || 0) >= 1
    },
    {
      id: `home_${lower}_q1`,
      title: `${meta.nameTr} Yolcusu`,
      titleEn: `${meta.nameEn} Wayfarer`,
      desc: `${meta.nameTr} içinde ${q1} ${unitTr} ziyaret et`,
      descEn: `Visit ${q1} ${unitEnPlural} in ${meta.nameEn}`,
      icon: '🧭',
      category: 'homeland',
      homeCountry: code,
      check: s => (s.homeRegionCount || 0) >= q1
    },
    {
      id: `home_${lower}_half`,
      title: `Yarım ${meta.nameTr}`,
      titleEn: `Half of ${meta.nameEn}`,
      desc: `${meta.nameTr} içinde ${half} ${unitTr} ziyaret et`,
      descEn: `Visit ${half} ${unitEnPlural} in ${meta.nameEn}`,
      icon: '🗺️',
      category: 'homeland',
      homeCountry: code,
      check: s => (s.homeRegionCount || 0) >= half
    },
    {
      id: `home_${lower}_all`,
      title: `${total}/${total} ${meta.nameTr} Ustası`,
      titleEn: `${total} in ${total} ${meta.nameEn} Master`,
      desc: `${meta.nameTr} için tüm ${total} ${unitAccTr} tamamla`,
      descEn: `Complete all ${total} ${unitEnPlural} of ${meta.nameEn}`,
      icon: '🥇',
      category: 'homeland',
      homeCountry: code,
      check: s => (s.homeRegionCount || 0) >= total
    }
  ];
}

export function buildNeighborAchievement(homeCountry) {
  const code = String(homeCountry || '').trim().toUpperCase();
  if (!code || code === 'TR') return null;

  const neighbors = COUNTRY_NEIGHBORS[code];
  if (!Array.isArray(neighbors) || neighbors.length === 0) return null;

  const meta = getCountryMeta(code);
  const requiredCount = neighbors.length <= 5 ? neighbors.length : Math.min(neighbors.length, 5);
  const descTr = neighbors.length <= 5
    ? `${meta.nameTr} kara komşularının tamamını (${requiredCount} ülke) ziyaret et`
    : `${meta.nameTr} kara komşularından en az ${requiredCount} ülkeyi ziyaret et`;
  const descEn = neighbors.length <= 5
    ? `Visit all ${requiredCount} land neighbors of ${meta.nameEn}`
    : `Visit at least ${requiredCount} land neighbors of ${meta.nameEn}`;

  return {
    id: 'neighbor',
    title: 'Komşu Gezgin',
    titleEn: 'Neighboring Nomad',
    desc: descTr,
    descEn,
    icon: '🤝',
    category: 'special',
    homeCountry: code,
    check: s => neighbors.filter(c => (s.visitedCodes || []).includes(c)).length >= requiredCount
  };
}
