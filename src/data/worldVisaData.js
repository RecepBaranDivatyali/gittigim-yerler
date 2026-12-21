// worldVisaData.js - Kapsamlı Dünya Vize Rejimleri Veri Tabanı
// Türkiye Cumhuriyeti Dışişleri Bakanlığı Resmi Konsolosluk Verileri (Bordo ve Yeşil Pasaport)
// 4 Ana Kategori: vizesiz | vize | kapida_vize | e_vize
import { getLanguage } from '../utils/i18n.js';
import { getHomeCountry } from '../utils/storage.js';

export const TERRITORY_PARENT_MAP = {
  PR: 'US', GU: 'US', VI: 'US', AS: 'US', MP: 'US', UM: 'US',
  GI: 'GB', BM: 'GB', KY: 'GB', VG: 'GB', TC: 'GB', AI: 'GB', MS: 'GB', SH: 'GB', FK: 'GB', JE: 'GB', GG: 'GB', IM: 'GB', PN: 'GB', IO: 'GB', GS: 'GB',
  NC: 'FR', PF: 'FR', MF: 'FR', BL: 'FR', PM: 'FR', WF: 'FR', TF: 'FR',
  AW: 'NL', CW: 'NL', SX: 'NL',
  GL: 'DK', FO: 'DK',
  AX: 'FI',
  CK: 'NZ', NU: 'NZ',
  NF: 'AU', HM: 'AU',
  EH: 'MA',
  XN: 'CY',
  XS: 'SO'
};

let matrixCache = null;
let matrixPromise = null;
let destIndexMap = new Map();

export function setGlobalVisaMatrixForTest(matrix) {
  matrixCache = matrix || null;
  destIndexMap = new Map();
  if (matrixCache?.codes && Array.isArray(matrixCache.codes)) {
    matrixCache.codes.forEach((c, idx) => destIndexMap.set(c, idx));
  }
}

export function isGlobalVisaMatrixLoaded() {
  return Boolean(matrixCache);
}

export async function ensureGlobalVisaMatrixLoaded() {
  if (matrixCache) return matrixCache;
  if (!matrixPromise) {
    matrixPromise = import('./globalVisaMatrix.json')
      .then(mod => {
        const data = mod?.default || mod;
        setGlobalVisaMatrixForTest(data);
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(new CustomEvent('RoamoVisaMatrixLoaded'));
        }
        return matrixCache;
      })
      .catch(err => {
        matrixPromise = null;
        console.warn('Failed to lazy-load global visa matrix:', err);
        return null;
      });
  }
  return matrixPromise;
}

export function lookupGlobalVisaEntry(passportCode, destinationCode) {
  const rawP = String(passportCode || '').trim().toUpperCase();
  const rawD = String(destinationCode || '').trim().toUpperCase();
  if (!rawP || !rawD) return null;
  const p = TERRITORY_PARENT_MAP[rawP] || rawP;
  const d = TERRITORY_PARENT_MAP[rawD] || rawD;
  if (p === d) return { s: 'home' };
  const row = matrixCache?.m?.[p];
  const idx = destIndexMap.get(d);
  if (!row || idx === undefined) return null;
  const ch = row[idx];
  if (!ch || !matrixCache?.legend?.[ch]) return null;
  return matrixCache.legend[ch];
}

export const VISA_CATEGORIES = {
  vizesiz: {
    id: 'vizesiz',
    label: 'Vizesiz',
    labelEn: 'Visa-Free',
    desc: 'Pasaportunuzla önceden vize almadan giriş yapabilirsiniz.',
    descEn: 'Entry permitted without obtaining a visa in advance.',
    icon: '🟢',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.18)',
    border: '#10b981'
  },
  vize: {
    id: 'vize',
    label: 'Vize',
    labelEn: 'Visa Required',
    desc: 'Seyahat öncesinde konsolosluk veya başvuru merkezinden vize almanız gerekir.',
    descEn: 'A visa must be obtained from an embassy or consulate before travel.',
    icon: '🔴',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.18)',
    border: '#ef4444'
  },
  kapida_vize: {
    id: 'kapida_vize',
    label: 'Kapıda Vize',
    labelEn: 'Visa on Arrival',
    desc: 'Varışta sınır kapısında veya havalimanında vize alabilirsiniz.',
    descEn: 'Visa can be obtained at the border or airport upon arrival.',
    icon: '🟡',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.18)',
    border: '#f59e0b'
  },
  e_vize: {
    id: 'e_vize',
    label: 'e-Vize',
    labelEn: 'e-Visa',
    desc: 'Seyahat öncesinde resmi çevrim içi portal üzerinden elektronik vize alınabilir.',
    descEn: 'Electronic visa can be applied for online prior to travel.',
    icon: '🟣',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.18)',
    border: '#8b5cf6'
  }
};

// vb = Bordo Pasaport (Umuma Mahsus), vy = Yeşil Pasaport (Hususi), vd = Detay/Süre Notu
export const WORLD_VISA_DATA = {
  "TR": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Ana Vatan (Kimlikle)"
  },
  "AZ": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Kimlikle Vizesiz (90 Gün)"
  },
  "GE": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Kimlikle Vizesiz (1 Yıl)"
  },
  "CY": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Güney Kıbrıs (Atina Elçiliği Vizesi)"
  },
  "XN": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Kimlikle Vizesiz (KKTC)"
  },
  "GR": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (Ege Adalarında Kapıda Vize)"
  },
  "BG": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "RO": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "IR": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "IQ": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Kapıda/Vize"
  },
  "SY": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Harçsız Vizesiz, Bordo Sınırda Harç"
  },
  "AM": {
    "vb": "e_vize",
    "vy": "e_vize",
    "vd": "Online e-Vize (Yeşile Ücretsiz e-Vize, Ocak 2026+)"
  },
  "BA": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "RS": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Kimlikle / Vizesiz (90 Gün)"
  },
  "ME": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Bordo Vize Gerekli (Kasım 2026+), Yeşile Vizesiz (90 Gün)"
  },
  "AL": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "MK": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "XK": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "MD": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Kimlikle Vizesiz (90 Gün)"
  },
  "UA": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Kimlikle Vizesiz (90 Gün)"
  },
  "BY": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "RU": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (30 Gün), Bordo e-Vize"
  },
  "DE": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "FR": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "IT": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "ES": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "NL": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "BE": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "AT": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "CH": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "PT": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "SE": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "NO": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "DK": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "FI": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "PL": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "CZ": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "HU": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "SK": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "SI": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "HR": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "EE": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "LV": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "LT": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "IS": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "LU": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "MT": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "LI": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen (180 Günde 90 Gün)"
  },
  "MC": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Fransa / Schengen Giriş"
  },
  "AD": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Schengen Üzerinden Giriş"
  },
  "SM": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "İtalya / Schengen Giriş"
  },
  "VA": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "İtalya / Schengen Giriş"
  },
  "AX": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Finlandiya / Schengen (90 Gün)"
  },
  "FO": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Danimarka Vizesi / Muafiyet"
  },
  "GL": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Danimarka Vizesi / Muafiyet"
  },
  "GI": {
    "vb": "vize",
    "vy": "vize",
    "vd": "İngiltere / Cebelitarık Vizesi"
  },
  "GB": {
    "vb": "vize",
    "vy": "vize",
    "vd": "İngiltere Konsolosluk Vizesi Zorunlu"
  },
  "IE": {
    "vb": "vize",
    "vy": "vize",
    "vd": "İrlanda Konsolosluk Vizesi Zorunlu"
  },
  "IM": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Birleşik Krallık Vizesi"
  },
  "JE": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Birleşik Krallık Vizesi"
  },
  "GG": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Birleşik Krallık Vizesi"
  },
  "US": {
    "vb": "vize",
    "vy": "vize",
    "vd": "B1/B2 Konsolosluk Vizesi Zorunlu"
  },
  "CA": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Kanada Konsolosluk Vizesi Zorunlu"
  },
  "MX": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo Online SAE, Yeşile Konsolosluk Vizesi Zorunlu"
  },
  "CU": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Turist Kartı"
  },
  "DO": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (Online e-Ticket Giriş Formu, 30 Gün)"
  },
  "JM": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "BS": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (8 Ay)"
  },
  "BB": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "TT": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "HT": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "AG": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "DM": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (21 Gün)"
  },
  "GD": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "KN": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "LC": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (6 Hafta)"
  },
  "VC": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "BZ": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "CR": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "PA": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "GT": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "HN": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "NI": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "SV": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "PR": {
    "vb": "vize",
    "vy": "vize",
    "vd": "ABD Vizesi (B1/B2)"
  },
  "VI": {
    "vb": "vize",
    "vy": "vize",
    "vd": "ABD Virgin Adaları / ABD Vizesi"
  },
  "AW": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Hollanda Krallığı (Yeşil Vizesiz)"
  },
  "CW": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Hollanda Krallığı (Yeşil Vizesiz)"
  },
  "SX": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Sint Maarten (Yeşil Vizesiz)"
  },
  "MF": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Fransa / Schengen Rejimi"
  },
  "BL": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Fransa / Schengen Rejimi"
  },
  "PM": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Fransa / Schengen Rejimi"
  },
  "BM": {
    "vb": "vize",
    "vy": "vize",
    "vd": "İngiltere Vizesi / Kanada/ABD"
  },
  "KY": {
    "vb": "vize",
    "vy": "vize",
    "vd": "İngiltere Denizaşırı Toprağı"
  },
  "VG": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Britanya Virgin Adaları"
  },
  "AI": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Anguilla / İngiltere Vizesi"
  },
  "MS": {
    "vb": "e_vize",
    "vy": "e_vize",
    "vd": "Online e-Vize"
  },
  "TC": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Turks ve Caicos Adaları"
  },
  "BR": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "AR": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "CL": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "CO": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "PE": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "EC": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "UY": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "PY": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "BO": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "VE": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "SR": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Giriş Kartı"
  },
  "GY": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "FK": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Falkland Adaları Vizesi"
  },
  "GS": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Güney Georgia Vizesi"
  },
  "JP": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "KR": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "K-ETA Elektronik Kayıt (90 Gün)"
  },
  "SG": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "MY": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "TH": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (60 Gün)"
  },
  "PH": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "ID": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Kapıda Vize / e-VoA (30 Gün, 500.000 IDR)"
  },
  "VN": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo e-Vize"
  },
  "KH": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (30 Gün), Bordo Kapıda/e-Vize"
  },
  "LA": {
    "vb": "kapida_vize",
    "vy": "vize",
    "vd": "Bordo Kapıda Vize, Yeşile Vize Gerekli"
  },
  "MM": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Vize Gerekli"
  },
  "CN": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (30 Gün), Bordo Vize"
  },
  "HK": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "MO": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "TW": {
    "vb": "e_vize",
    "vy": "e_vize",
    "vd": "Online e-Vize (30 Gün, Ücretsiz)"
  },
  "MN": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "KZ": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "UZ": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "KG": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "TJ": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (60 Gün), Bordo e-Vize"
  },
  "TM": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (30 Gün / Davetle), Bordo Vize"
  },
  "IN": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Konsolosluk Vizesi Zorunlu"
  },
  "PK": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz, Bordo Online e-Vize"
  },
  "BD": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "LK": {
    "vb": "e_vize",
    "vy": "e_vize",
    "vd": "Online ETA / e-Vize (30 Gün)"
  },
  "MV": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Ücretsiz Kapıda Vize (30 Gün)"
  },
  "NP": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Kapıda Vize (15-90 Gün)"
  },
  "BT": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Tur Operatörü Vizesi Zorunlu"
  },
  "BN": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "TL": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Kapıda Vize (30 Gün)"
  },
  "KP": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Kuzey Kore Vizesi Zorunlu"
  },
  "QA": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "AE": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo e-Vize"
  },
  "SA": {
    "vb": "e_vize",
    "vy": "e_vize",
    "vd": "Online e-Vize / Kapıda Vize (90 Gün)"
  },
  "OM": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (Bordo 14 Gün, Yeşil 90 Gün)"
  },
  "KW": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Kapıda Vize"
  },
  "BH": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo e-Vize"
  },
  "JO": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "LB": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "IL": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "PS": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "İsrail Kontrolünde Giriş"
  },
  "YE": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "AF": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Vize Gerekli"
  },
  "MA": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "TN": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "DZ": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "EG": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Kapıda Vize"
  },
  "LY": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo e-Vize / Bölgesel Vize"
  },
  "SD": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Sınır Kapısında Vize"
  },
  "SS": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Güney Sudan Vizesi Gerekli"
  },
  "ET": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Konsolosluk Vizesi"
  },
  "SO": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz, Bordo Kapıda Vize"
  },
  "XS": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Somaliland Kapıda Vize"
  },
  "ER": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Eritre Vizesi Gerekli"
  },
  "DJ": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo e-Vize"
  },
  "KE": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün, eTA Muaf), Bordo eTA"
  },
  "TZ": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Kapıda/e-Vize"
  },
  "UG": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Uganda Vizesi / e-Vize Gerekli"
  },
  "RW": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Kapıda/e-Vize"
  },
  "BI": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Burundi Vizesi Gerekli"
  },
  "TD": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "NE": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "NG": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Nijerya Vizesi Gerekli"
  },
  "ML": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Mali Vizesi Gerekli"
  },
  "BF": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Burkina Faso Vizesi Gerekli"
  },
  "BJ": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Vize Gerekli"
  },
  "TG": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Vize Gerekli"
  },
  "GH": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Gana Vizesi Gerekli"
  },
  "CI": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo e-Vize"
  },
  "LR": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Liberya Vizesi Gerekli"
  },
  "SL": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo e-Vize"
  },
  "GN": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Vize Gerekli"
  },
  "GW": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Kapıda Vize"
  },
  "SN": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Senegal Vizesi Gerekli"
  },
  "GM": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "MR": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Kapıda/e-Vize"
  },
  "CM": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Kamerun Vizesi Gerekli"
  },
  "CF": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Orta Afrika Cumhuriyeti Vizesi Gerekli"
  },
  "GQ": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Vize"
  },
  "GA": {
    "vb": "e_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo e-Vize"
  },
  "CG": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Kongo Cumhuriyeti Vizesi Gerekli"
  },
  "CD": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Demokratik Kongo Cumhuriyeti Vizesi Gerekli"
  },
  "AO": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (Bordo 30 Gün, Yeşil 90 Gün)"
  },
  "ZM": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "ZW": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz, Bordo Kapıda/e-Vize"
  },
  "MW": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Vize Gerekli"
  },
  "MZ": {
    "vb": "kapida_vize",
    "vy": "vizesiz",
    "vd": "Yeşile Vizesiz (90 Gün), Bordo Kapıda/e-Vize"
  },
  "MG": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Sınır Kapısında Vize (30 Gün)"
  },
  "NA": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Sınırda / Elektronik Vize (90 Gün)"
  },
  "BW": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (90 Gün)"
  },
  "ZA": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "LS": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Vize Gerekli"
  },
  "SZ": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (Sınırda Kaşe, 30 Gün)"
  },
  "SC": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (Seyahat Yetkilendirme Belgesi)"
  },
  "MU": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "KM": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Kapıda Vize (45 Gün)"
  },
  "CV": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "EASE Online Ön Kayıt / Vize"
  },
  "ST": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (15 Gün)"
  },
  "EH": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Fas Kontrolünde Giriş (90 Gün)"
  },
  "AU": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Ziyaretçi Vizesi (Subclass 600 Online Başvuru)"
  },
  "NZ": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Ziyaretçi Vizesi Zorunlu"
  },
  "FJ": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (120 Gün)"
  },
  "VU": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "WS": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz Giriş İzni (60 Gün)"
  },
  "TO": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (31 Gün)"
  },
  "TV": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "PW": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "MH": {
    "vb": "kapida_vize",
    "vy": "kapida_vize",
    "vd": "Kapıda Vize (90 Gün)"
  },
  "FM": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Vizesiz (30 Gün)"
  },
  "KI": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Kiribati Vizesi Gerekli"
  },
  "NR": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Nauru Vizesi Gerekli"
  },
  "SB": {
    "vb": "vize",
    "vy": "vize",
    "vd": "Solomon Adaları Vizesi Gerekli"
  },
  "PG": {
    "vb": "e_vize",
    "vy": "vize",
    "vd": "Bordo e-Vize, Yeşile Vize Gerekli"
  },
  "NC": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Fransa / Denizaşırı Toprak"
  },
  "PF": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Fransa / Denizaşırı Toprak"
  },
  "WF": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Fransa / Denizaşırı Toprak"
  },
  "CK": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Yeni Zelanda ile Serbest (31 Gün)"
  },
  "NU": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Yeni Zelanda ile Serbest (30 Gün)"
  },
  "NF": {
    "vb": "e_vize",
    "vy": "e_vize",
    "vd": "Avustralya Vize Rejimi"
  },
  "AS": {
    "vb": "vize",
    "vy": "vize",
    "vd": "ABD Giriş İzni (B1/B2)"
  },
  "GU": {
    "vb": "vize",
    "vy": "vize",
    "vd": "ABD Vizesi (B1/B2)"
  },
  "MP": {
    "vb": "vize",
    "vy": "vize",
    "vd": "ABD Vizesi (B1/B2)"
  },
  "UM": {
    "vb": "vize",
    "vy": "vize",
    "vd": "ABD Özel İzni"
  },
  "IO": {
    "vb": "vize",
    "vy": "vize",
    "vd": "İngiltere Özel İzni"
  },
  "PN": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "14 Güne Kadar Vizesiz"
  },
  "SH": {
    "vb": "e_vize",
    "vy": "e_vize",
    "vd": "Giriş İzni / e-Vize"
  },
  "TF": {
    "vb": "vize",
    "vy": "vizesiz",
    "vd": "Fransa Özel İzin"
  },
  "HM": {
    "vb": "e_vize",
    "vy": "e_vize",
    "vd": "Avustralya Özel İzin"
  },
  "AQ": {
    "vb": "vizesiz",
    "vy": "vizesiz",
    "vd": "Antarktika Anlaşması (Özel İzin)"
  }
};

// Status normalizasyonu
export function normalizeVisaStatus(raw) {
  if (!raw) return 'vize';
  const s = String(raw).toLowerCase().trim();
  if (s === 'free' || s === 'vizesiz') return 'vizesiz';
  if (s === 'required' || s === 'vize') return 'vize';
  if (s === 'kapida_vize' || s === 'kapida' || s === 'voa') return 'kapida_vize';
  if (s === 'e_vize' || s === 'evisa' || s === 'e-vize') return 'e_vize';
  if (s === 'voa_evisa') return 'kapida_vize';
  return 'vize';
}

// Ülke ve pasaport tipine göre resmi vize verisini getirir
export function getOfficialVisaData(countryCode) {
  if (!countryCode) return null;
  const code = countryCode.toUpperCase();
  if (WORLD_VISA_DATA[code]) {
    return WORLD_VISA_DATA[code];
  }
  // Bilinmeyen / eksik ülkeler için güvenli varsayılan resmi kayıt: Vize Gerekli
  return {
    vb: 'vize',
    vy: 'vize',
    vd: 'Vize Gerekli'
  };
}

const VISA_TEXT_EXACT_EN = {
  'Ana Vatan (Kimlikle)': 'Home Country (National ID)',
  'Ana Vatan': 'Home Country',
  'Kimlikle Vizesiz (KKTC)': 'Visa-Free with National ID (TRNC)',
  'KKTC Kimlikle Vizesiz / Güney Kıbrıs AB Vizesi': 'TRNC Visa-Free with ID / Southern Cyprus EU Visa',
  'Güney Kıbrıs (Atina Elçiliği Vizesi)': 'Southern Cyprus (Athens Embassy Visa)',
  'Schengen (Ege Adalarında Kapıda Vize)': 'Schengen (Greek Islands Visa on Arrival)',
  'Schengen (Ege Adaları Kapıda Vize İmkanı)': 'Schengen (Greek Islands Visa on Arrival Available)',
  'Schengen (180 Günde 90 Gün)': 'Schengen (90 Days per 180 Days)',
  'Kimlikle Vizesiz (1 Yıl)': 'Visa-Free with National ID (1 Year)',
  'Kimlikle Vizesiz (90 Gün)': 'Visa-Free with National ID (90 Days)',
  'Kimlikle / Vizesiz (90 Gün)': 'National ID / Visa-Free (90 Days)',
  'Vizesiz (Bordo 30 Gün, Yeşil 90 Gün)': 'Visa-Free (Regular 30 Days, Special 90 Days)',
  'Vizesiz (Bordo 14 Gün, Yeşil 90 Gün)': 'Visa-Free (Regular 14 Days, Special 90 Days)',
  'Yeşile Harçsız Vizesiz, Bordo Sınırda Harç': 'Special Passport Fee-Free Visa-Free, Regular Fee at Border',
  'Bordo Online SAE, Yeşile Konsolosluk Vizesi Zorunlu': 'Regular Passport Online SAE, Special Consular Visa Required',
  'Yeşile Vizesiz (90 Gün, eTA Muaf), Bordo eTA': 'Special Passport Visa-Free (90 Days, eTA Exempt), Regular eTA',
  'Yeşile Vizesiz (30 Gün / Davetle), Bordo Vize': 'Special Passport Visa-Free (30 Days / Invitation), Regular Visa',
  'Yeşile Vizesiz (30 Gün), Bordo Vize / 144 Saat Transit': 'Special Passport Visa-Free (30 Days), Regular Visa / 144h Transit',
  'K-ETA Elektronik Kayıt (90 Gün)': 'K-ETA Electronic Registration (90 Days)',
  'K-ETA ile Vizesiz (90 Gün)': 'Visa-Free with K-ETA (90 Days)',
  'Kapıda Vize / e-VoA (30 Gün, 500.000 IDR)': 'Visa on Arrival / e-VoA (30 Days, 500,000 IDR)',
  'Online e-Vize (30 Gün, Ücretsiz)': 'Online e-Visa (30 Days, Free)',
  'İngiltere Vizesi Gerekli (Schengen Geçersiz!)': 'UK Visa Required (Schengen Not Valid)',
  'İrlanda Vizesi Gerekli (Schengen Alanı Dışındadır)': 'Ireland Visa Required (Outside Schengen Area)',
  'Ziyaretçi Vizesi (Subclass 600 Online Başvuru)': 'Visitor Visa (Subclass 600 Online Application)',
  'Online Ziyaretçi Vizesi (Subclass 600)': 'Online Visitor Visa (Subclass 600)',
  'Online Kolay e-Vize / Umre (90 Gün)': 'Easy Online e-Visa / Umrah (90 Days)',
  'Online Kolay SAE Vizesi (30 Gün)': 'Easy Online SAE Visa (30 Days)',
  'Antarktika Anlaşması (Özel İzin)': 'Antarctic Treaty (Special Permit)',
  '14 Güne Kadar Vizesiz': 'Visa-Free Up to 14 Days',
  'Vizesiz (Seyahat Yetkilendirme Belgesi)': 'Visa-Free (Travel Authorization)',
  'Vizesiz (Sınırda Kaşe, 30 Gün)': 'Visa-Free (Entry Stamp at Border, 30 Days)',
  'Havalimanında Turist Kartı (90 Gün)': 'Tourist Card at Airport (90 Days)',
  'Tur Operatörü Vizesi Zorunlu': 'Tour Operator Visa Required',
  'EASE Online Ön Kayıt / Vize': 'EASE Online Pre-Registration / Visa',
  'Vizesiz Giriş İzni (60 Gün)': 'Visa-Free Entry Permit (60 Days)',
  'Sınırda / Elektronik Vize (90 Gün)': 'Border / Electronic Visa (90 Days)',
  'Sınır Kapısında Vize': 'Visa at Border Crossing',
  'Sınır Kapısında Vize (30 Gün)': 'Visa at Border Crossing (30 Days)',
  'Yeni Zelanda ile Serbest (31 Gün)': 'Free Entry via New Zealand (31 Days)',
  'Yeni Zelanda ile Serbest (30 Gün)': 'Free Entry via New Zealand (30 Days)',
  'Fransa / Schengen Giriş': 'France / Schengen Entry',
  'Schengen Üzerinden Giriş': 'Entry via Schengen',
  'İtalya / Schengen Giriş': 'Italy / Schengen Entry',
  'İngiltere Vizesi / Kanada/ABD': 'UK Visa / Canada/US Visa',
  'İsrail Kontrolünde Giriş': 'Entry under Israeli Control',
  'Fas Kontrolünde Giriş (90 Gün)': 'Entry under Moroccan Control (90 Days)',
  'Kapıda Vize (25$) / Yeşil Vizesiz': 'Visa on Arrival ($25) / Special Passport Visa-Free',
  'e-Vize / Yeşil Pasaporta Vizesiz': 'e-Visa / Visa-Free for Special Passport',
  'Bordo Online e-Vize, Yeşil Konsolosluk Vizesi': 'Regular Passport Online e-Visa, Special Consular Visa',
  'Bordo Vize Gerekli (Kasım 2026+), Yeşile Vizesiz (90 Gün)': 'Regular Passport Visa Required (Nov 2026+), Special Passport Visa-Free (90 Days)',
  'Online e-Vize (Yeşile Ücretsiz e-Vize, Ocak 2026+)': 'Online e-Visa (Free e-Visa for Special Passport, Jan 2026+)',
  'Yeşile Vizesiz (90 Gün), Bordo e-Vize / Bölgesel Vize': 'Special Passport Visa-Free (90 Days), Regular e-Visa / Regional Visa',
  'Vizesiz (Online e-Ticket Giriş Formu, 30 Gün)': 'Visa-Free (Online e-Ticket Entry Form, 30 Days)'
};

const VISA_TERM_REPLACEMENTS = [
  ['Demokratik Kongo Cumhuriyeti', 'DR Congo'],
  ['Orta Afrika Cumhuriyeti', 'Central African Republic'],
  ['Kongo Cumhuriyeti', 'Republic of the Congo'],
  ['Güney Sudan', 'South Sudan'],
  ['Güney Georgia', 'South Georgia'],
  ['Kuzey Kore', 'North Korea'],
  ['Falkland Adaları', 'Falkland Islands'],
  ['Britanya Virgin Adaları', 'British Virgin Islands'],
  ['ABD Virgin Adaları', 'US Virgin Islands'],
  ['Turks ve Caicos Adaları', 'Turks and Caicos Islands'],
  ['Solomon Adaları', 'Solomon Islands'],
  ['Birleşik Krallık', 'United Kingdom'],
  ['Hollanda Krallığı', 'Kingdom of the Netherlands'],
  ['Yeni Zelanda', 'New Zealand'],
  ['İngiltere', 'UK'],
  ['İrlanda', 'Ireland'],
  ['İtalya', 'Italy'],
  ['Fransa', 'France'],
  ['Finlandiya', 'Finland'],
  ['Danimarka', 'Denmark'],
  ['Kanada', 'Canada'],
  ['Avustralya', 'Australia'],
  ['Cebelitarık', 'Gibraltar'],
  ['Eritre', 'Eritrea'],
  ['Nijerya', 'Nigeria'],
  ['Gana', 'Ghana'],
  ['Liberya', 'Liberia'],
  ['Gambiya', 'Gambia'],
  ['Kamerun', 'Cameroon'],
  ['Mikronezya', 'Micronesia'],
  ['ABD', 'US'],
  ['Konsolosluk Vizesi Zorunlu', 'Consular Visa Required'],
  ['Konsolosluk Vizesi', 'Consular Visa'],
  ['Ziyaretçi Vizesi Zorunlu', 'Visitor Visa Required'],
  ['Ziyaretçi Vizesi', 'Visitor Visa'],
  ['Denizaşırı Toprağı', 'Overseas Territory'],
  ['Denizaşırı Toprak', 'Overseas Territory'],
  ['Schengen Vizesi', 'Schengen Visa'],
  ['Schengen Rejimi', 'Schengen Regime'],
  ['Vize Rejimi', 'Visa Regime'],
  ['Giriş İzni', 'Entry Permit'],
  ['Özel İzni', 'Special Permit'],
  ['Özel İzin', 'Special Permit'],
  ['Ücretsiz Kapıda Vize', 'Free Visa on Arrival'],
  ['Kapıda / Kolay e-Vize', 'Visa on Arrival / Easy e-Visa'],
  ['Kapıda/e-Vize', 'Visa on Arrival / e-Visa'],
  ['Kapıda/Vize', 'Visa on Arrival / Visa'],
  ['Kapıda Vize', 'Visa on Arrival'],
  ['Kolay e-Vize', 'Easy e-Visa'],
  ['Online e-Vize', 'Online e-Visa'],
  ['e-Vize', 'e-Visa'],
  ['Yeşile Vizesiz', 'Special Passport Visa-Free'],
  ['Yeşil Vizesiz', 'Special Passport Visa-Free'],
  ['Yeşile', 'Special Passport'],
  ['Yeşil', 'Special Passport'],
  ['Bordo', 'Regular Passport'],
  ['Vizesiz', 'Visa-Free'],
  ['Vizesi Gerekli', 'Visa Required'],
  ['Vizesi Zorunlu', 'Visa Required'],
  ['Vize Gerekli', 'Visa Required'],
  ['Vize Zorunlu', 'Visa Required'],
  ['Vizesi', 'Visa'],
  ['Vize', 'Visa'],
  ['Giriş Kartı', 'Entry Card'],
  ['Turist Kartı', 'Tourist Card'],
  ['Giriş Formu', 'Entry Form'],
  ['Giriş', 'Entry'],
  ['Muafiyet', 'Exemption'],
  ['Ücretsiz', 'Free'],
  ['Hafta', 'Weeks'],
  ['Gün', 'Days'],
  ['gün', 'days'],
  ['Yıl', 'Year'],
  ['Ay', 'Months'],
  ['Saat', 'Hours']
];

export function translateVisaTextToEn(text) {
  if (!text) return '';
  const raw = String(text).trim();
  if (VISA_TEXT_EXACT_EN[raw]) return VISA_TEXT_EXACT_EN[raw];
  let out = raw;
  for (const [tr, en] of VISA_TERM_REPLACEMENTS) {
    if (out.includes(tr)) {
      out = out.split(tr).join(en);
    }
  }
  return out;
}

export function getLocalizedVisaInfo(entry, lang = getLanguage()) {
  if (!entry) return null;
  if (typeof entry === 'string') {
    return getCountryVisaInfo(entry, 'bordo', null, lang, getHomeCountry() || '');
  }
  if (entry.passportCountry && entry.passportCountry !== 'TR') {
    return {
      ...entry,
      passportNote: entry.passportNote !== undefined ? entry.passportNote : ''
    };
  }
  const isEn = lang === 'en';
  const status = entry.status || normalizeVisaStatus(entry.vb || entry.vy || 'vize');
  const cfg = VISA_CATEGORIES[status] || VISA_CATEGORIES.vize;
  const rawDays = entry.days ?? entry.vd ?? (isEn ? cfg.labelEn : cfg.label);
  const localizedDays = isEn ? translateVisaTextToEn(rawDays) : rawDays;
  const passportNote = entry.passportNote !== undefined
    ? entry.passportNote
    : (isEn ? 'Reference: Turkish Passport' : 'Referans: Türk Pasaportu');

  const result = {
    ...entry,
    status,
    label: isEn ? cfg.labelEn : cfg.label,
    desc: isEn ? cfg.descEn : cfg.desc,
    icon: entry.icon || cfg.icon,
    color: entry.color || cfg.color,
    bg: entry.bg || cfg.bg,
    border: entry.border || cfg.border,
    days: localizedDays,
    passportNote
  };
  if ('vd' in entry) {
    result.vd = localizedDays;
  }
  return result;
}

// Kullanıcı özel tercihi dahil nihai vize rozet/durum nesnesini döndürür
export function getCountryVisaInfo(countryCode, passportType = 'bordo', customOverride = null, lang = getLanguage(), passportCountry = undefined) {
  if (!countryCode) return null;
  const code = String(countryCode || '').trim().toUpperCase();
  const effectivePassport = passportCountry === undefined
    ? String(getHomeCountry() || '').trim().toUpperCase()
    : String(passportCountry || '').trim().toUpperCase();
  const isTr = lang === 'tr';

  // Kullanıcı bu ülke için vize durumunu elle seçmişse:
  if (customOverride) {
    if (effectivePassport === 'TR') {
      const official = getOfficialVisaData(code);
      const isBordo = passportType === 'bordo';
      const officialStatus = normalizeVisaStatus(isBordo ? official.vb : official.vy);
      const activeStatus = normalizeVisaStatus(customOverride);
      const isCustom = Boolean(customOverride !== officialStatus);
      const cfg = VISA_CATEGORIES[activeStatus] || VISA_CATEGORIES.vize;
      return getLocalizedVisaInfo({
        status: activeStatus,
        officialStatus,
        isCustom,
        label: cfg.label,
        desc: cfg.desc,
        icon: cfg.icon,
        color: cfg.color,
        bg: cfg.bg,
        border: cfg.border,
        days: official.vd || cfg.label,
        passportType,
        passportCountry: 'TR'
      }, lang);
    }
    const activeStatus = normalizeVisaStatus(customOverride);
    const cfg = VISA_CATEGORIES[activeStatus] || VISA_CATEGORIES.vize;
    return {
      status: activeStatus,
      officialStatus: activeStatus,
      isCustom: true,
      label: isTr ? cfg.label : cfg.labelEn,
      desc: isTr ? cfg.desc : cfg.descEn,
      icon: cfg.icon,
      color: cfg.color,
      bg: cfg.bg,
      border: cfg.border,
      days: null,
      passportType: 'standard',
      passportCountry: effectivePassport,
      passportNote: ''
    };
  }

  // Pasaport ülkesi seçilmemişse asla Türk pasaportu kuralını varsayılan basma!
  if (!effectivePassport) return null;

  const buildHomeObj = () => ({
    status: 'home',
    officialStatus: 'home',
    isCustom: false,
    label: isTr ? 'Ana Ülkeniz' : 'Home Country',
    desc: isTr ? 'Pasaport ülkeniz' : 'Your passport country',
    icon: '🏠',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.16)',
    border: 'rgba(56, 189, 248, 0.4)',
    days: null,
    passportType: 'standard',
    passportCountry: effectivePassport,
    passportNote: ''
  });

  if (code === effectivePassport) {
    return buildHomeObj();
  }

  if (effectivePassport === 'TR') {
    const official = getOfficialVisaData(code);
    const isBordo = passportType === 'bordo';
    const officialStatus = normalizeVisaStatus(isBordo ? official.vb : official.vy);
    const cfg = VISA_CATEGORIES[officialStatus] || VISA_CATEGORIES.vize;

    return getLocalizedVisaInfo({
      status: officialStatus,
      officialStatus,
      isCustom: false,
      label: cfg.label,
      desc: cfg.desc,
      icon: cfg.icon,
      color: cfg.color,
      bg: cfg.bg,
      border: cfg.border,
      days: official.vd || cfg.label,
      passportType,
      passportCountry: 'TR'
    }, lang);
  }

  if (!matrixCache) {
    ensureGlobalVisaMatrixLoaded();
    return null;
  }

  const entry = lookupGlobalVisaEntry(effectivePassport, code);
  if (!entry) {
    if (code === 'AQ') {
      const cfg = VISA_CATEGORIES.vizesiz;
      return {
        status: 'vizesiz',
        officialStatus: 'vizesiz',
        isCustom: false,
        label: isTr ? 'Vizesiz' : 'Visa-Free',
        desc: isTr ? 'Vizesiz Giriş' : 'Visa-Free Entry',
        icon: cfg.icon,
        color: cfg.color,
        bg: cfg.bg,
        border: cfg.border,
        days: null,
        passportType: 'standard',
        passportCountry: effectivePassport,
        passportNote: ''
      };
    }
    return null;
  }

  if (entry.s === 'home') {
    return buildHomeObj();
  }

  if (entry.s === 'vizesiz') {
    const cfg = VISA_CATEGORIES.vizesiz;
    const days = entry.d || null;
    return {
      status: 'vizesiz',
      officialStatus: 'vizesiz',
      isCustom: false,
      label: isTr ? 'Vizesiz' : 'Visa-Free',
      desc: days
        ? (isTr ? `Vizesiz (${days} güne kadar)` : `Visa-Free (up to ${days} days)`)
        : (isTr ? 'Vizesiz Giriş' : 'Visa-Free Entry'),
      icon: cfg.icon,
      color: cfg.color,
      bg: cfg.bg,
      border: cfg.border,
      days,
      passportType: 'standard',
      passportCountry: effectivePassport,
      passportNote: ''
    };
  }

  if (entry.s === 'kapida_vize') {
    const cfg = VISA_CATEGORIES.kapida_vize;
    return {
      status: 'kapida_vize',
      officialStatus: 'kapida_vize',
      isCustom: false,
      label: isTr ? 'Kapıda Vize' : 'Visa on Arrival',
      desc: isTr ? cfg.desc : cfg.descEn,
      icon: cfg.icon,
      color: cfg.color,
      bg: cfg.bg,
      border: cfg.border,
      days: entry.d || null,
      passportType: 'standard',
      passportCountry: effectivePassport,
      passportNote: ''
    };
  }

  if (entry.s === 'e_vize') {
    const cfg = VISA_CATEGORIES.e_vize;
    const isEta = entry.k === 'eta';
    return {
      status: 'e_vize',
      officialStatus: 'e_vize',
      isCustom: false,
      label: isEta ? (isTr ? 'eTA / e-Vize' : 'eTA / e-Visa') : (isTr ? 'e-Vize' : 'e-Visa'),
      desc: isEta
        ? (isTr ? 'Elektronik Seyahat İzni (eTA / ESTA)' : 'Electronic Travel Authorization (eTA / ESTA)')
        : (isTr ? cfg.desc : cfg.descEn),
      icon: cfg.icon,
      color: cfg.color,
      bg: cfg.bg,
      border: cfg.border,
      days: entry.d || null,
      passportType: 'standard',
      passportCountry: effectivePassport,
      passportNote: ''
    };
  }

  const cfg = VISA_CATEGORIES.vize;
  const isRestricted = entry.k === 'restricted';
  return {
    status: 'vize',
    officialStatus: 'vize',
    isCustom: false,
    label: isRestricted ? (isTr ? 'Giriş Kısıtlı' : 'Entry Restricted') : (isTr ? 'Vize Gerekli' : 'Visa Required'),
    desc: isRestricted
      ? (isTr ? 'Özel izin veya giriş kısıtlaması geçerli' : 'Special permit or entry restriction applies')
      : (isTr ? cfg.desc : cfg.descEn),
    icon: cfg.icon,
    color: cfg.color,
    bg: cfg.bg,
    border: cfg.border,
    days: null,
    passportType: 'standard',
    passportCountry: effectivePassport,
    passportNote: ''
  };
}

const BLACK_PASSPORTS = new Set([
  'NZ', 'HR', 'PS', 'TT', 'AO', 'MW', 'CD', 'CG', 'TJ', 'BW', 'GA', 'ZM', 'BI', 'TD'
]);

const GREEN_PASSPORTS = new Set([
  'SA', 'PK', 'MA', 'NG', 'MX', 'TW', 'AZ', 'DZ', 'LY', 'SD', 'TM', 'SN', 'CI', 'BF',
  'ML', 'NE', 'MR', 'ZA', 'ZW', 'NA', 'GH', 'CM', 'BJ', 'TG', 'GN', 'SL', 'LR', 'GM',
  'GW', 'CV', 'KM', 'DJ', 'ER', 'ET', 'KE', 'RW', 'SO', 'TZ', 'UG', 'MZ', 'MG', 'MU',
  'SY', 'IQ', 'IR', 'AF', 'BD', 'UZ'
]);

const NAVY_PASSPORTS = new Set([
  'US', 'GB', 'CA', 'AU', 'BR', 'AR', 'UY', 'PY', 'CO', 'VE', 'EC', 'PE', 'BO', 'CR',
  'SV', 'GT', 'HN', 'NI', 'PA', 'DO', 'JM', 'BS', 'BB', 'AG', 'DM', 'GD', 'KN', 'LC',
  'VC', 'BZ', 'GY', 'SR', 'HT', 'CU', 'IN', 'KR', 'HK', 'IL', 'IS', 'UA', 'KZ', 'EG',
  'TN', 'JO', 'LB', 'AE', 'KW', 'FJ', 'WS', 'TO', 'VU', 'PG', 'SB', 'FM', 'MH', 'PW',
  'KI', 'NR', 'TV', 'PH'
]);

const ICAO_ISO3_MAP = {
  US: 'USA', GB: 'GBR', DE: 'DEU', FR: 'FRA', IT: 'ITA', ES: 'ESP', NL: 'NLD', BE: 'BEL',
  AT: 'AUT', CH: 'CHE', SE: 'SWE', NO: 'NOR', DK: 'DNK', FI: 'FIN', PL: 'POL', PT: 'PRT',
  GR: 'GRC', CZ: 'CZE', HU: 'HUN', RO: 'ROU', BG: 'BGR', HR: 'HRV', SK: 'SVK', SI: 'SVN',
  IE: 'IRL', IS: 'ISL', TR: 'TUR', RU: 'RUS', UA: 'UKR', JP: 'JPN', KR: 'KOR', CN: 'CHN',
  TW: 'TWN', HK: 'HKG', SG: 'SGP', MY: 'MYS', TH: 'THA', ID: 'IDN', VN: 'VNM', PH: 'PHL',
  IN: 'IND', PK: 'PAK', BD: 'BGD', CA: 'CAN', MX: 'MEX', BR: 'BRA', AR: 'ARG', CL: 'CHL',
  CO: 'COL', PE: 'PER', UY: 'URY', AU: 'AUS', NZ: 'NZL', AE: 'ARE', SA: 'SAU', QA: 'QAT',
  KW: 'KWT', OM: 'OMN', BH: 'BHR', JO: 'JOR', LB: 'LBN', IL: 'ISR', PS: 'PSE', EG: 'EGY',
  MA: 'MAR', TN: 'TUN', DZ: 'DZA', ZA: 'ZAF', NG: 'NGA', KE: 'KEN', ET: 'ETH', GH: 'GHA',
  AZ: 'AZE', GE: 'GEO', AM: 'ARM', KZ: 'KAZ', UZ: 'UZB', RS: 'SRB', BA: 'BIH', ME: 'MNE',
  AL: 'ALB', MK: 'MKD', XK: 'XXK', CY: 'CYP', MT: 'MLT', LU: 'LUX', EE: 'EST', LV: 'LVA',
  LT: 'LTU', IR: 'IRN', IQ: 'IRQ', SY: 'SYR'
};

export function getPassportVisualMeta(countryCode, passportType = 'bordo') {
  const code = String(countryCode || '').trim().toUpperCase();

  let coverTheme = 'bordo';
  if (!code) {
    coverTheme = 'navy';
  } else if (code === 'TR') {
    coverTheme = passportType === 'yesil' ? 'yesil' : 'bordo';
  } else if (BLACK_PASSPORTS.has(code)) {
    coverTheme = 'black';
  } else if (GREEN_PASSPORTS.has(code)) {
    coverTheme = 'yesil';
  } else if (NAVY_PASSPORTS.has(code)) {
    coverTheme = 'navy';
  }

  const iso3 = !code ? 'GLB' : (ICAO_ISO3_MAP[code] || `${code}<`);
  return { coverTheme, iso3 };
}
