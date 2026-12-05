/**
 * security.js - Güvenlik Yardımcıları & XSS Koruması
 * Gezgin Seyahat Uygulaması
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function sanitizeText(str, maxLength = 250) {
  if (!str) return '';
  return escapeHtml(String(str).trim().slice(0, maxLength));
}

export function sanitizePhotoUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  // Tırnak, açılı ayraçlar, boşluk veya kontrol karakterleri img src injection riski taşır
  if (/[\s"'<>]|[\x00-\x1f\x7f-\x9f]/.test(trimmed)) {
    return null;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/(jpeg|jpg|png|gif|webp);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function parseSecureShareCode(rawCode) {
  if (!rawCode || typeof rawCode !== 'string') return null;
  try {
    const trimmed = rawCode.trim();
    const jsonStr = decodeURIComponent(atob(trimmed));
    const parsed = JSON.parse(jsonStr);
    
    if (!parsed || typeof parsed !== 'object') return null;

    if (parsed.profile && typeof parsed.profile === 'object') {
      parsed.profile.username = sanitizeText(parsed.profile.username, 30) || 'Gezgin';
      parsed.profile.bio = sanitizeText(parsed.profile.bio, 100);
      parsed.profile.avatar = sanitizeText(parsed.profile.avatar, 10) || '🧭';
    }

    const sanitizeVisit = (v) => {
      if (!v || typeof v !== 'object') return { status: 'unvisited', rating: 0, notes: '' };
      const validStatuses = ['visited', 'planned', 'wishlist', 'unvisited'];
      const status = validStatuses.includes(v.status) ? v.status : 'unvisited';
      const rawRating = Number(v.rating);
      const rating = (!isNaN(rawRating) && rawRating >= 0 && rawRating <= 10) ? Math.round(rawRating) : 0;
      const notes = v.notes ? sanitizeText(v.notes, 300) : '';
      const date = typeof v.date === 'string' ? sanitizeText(v.date, 20) : '';
      return { status, rating, notes, date };
    };

    if (parsed.worldVisits && typeof parsed.worldVisits === 'object') {
      const sanitizedWorld = {};
      Object.keys(parsed.worldVisits).forEach(k => {
        const cleanKey = String(k).replace(/[^a-zA-Z0-9_:\-]/g, '').slice(0, 50);
        if (cleanKey) {
          sanitizedWorld[cleanKey] = sanitizeVisit(parsed.worldVisits[k]);
        }
      });
      parsed.worldVisits = sanitizedWorld;
    } else {
      parsed.worldVisits = {};
    }

    if (parsed.turkeyVisits && typeof parsed.turkeyVisits === 'object') {
      const sanitizedTurkey = {};
      Object.keys(parsed.turkeyVisits).forEach(k => {
        const cleanKey = String(k).replace(/[^0-9]/g, '').slice(0, 10);
        if (cleanKey) {
          sanitizedTurkey[cleanKey] = sanitizeVisit(parsed.turkeyVisits[k]);
        }
      });
      parsed.turkeyVisits = sanitizedTurkey;
    } else {
      parsed.turkeyVisits = {};
    }

    if (Array.isArray(parsed.worldCities)) {
      parsed.worldCities = parsed.worldCities.map(c => {
        if (!c || typeof c !== 'object') return null;
        return {
          countryCode: String(c.countryCode || '').replace(/[^a-zA-Z]/g, '').slice(0, 10),
          cityName: sanitizeText(c.cityName, 50),
          date: typeof c.date === 'string' ? sanitizeText(c.date, 20) : '',
          notes: sanitizeText(c.notes, 200)
        };
      }).filter(Boolean);
    } else {
      parsed.worldCities = [];
    }

    return parsed;
  } catch (e) {
    console.warn('Invalid share code format:', e);
    return null;
  }
}

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function utf8Encode(str) {
  const input = String(str ?? '');
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(input);
  }
  const utf8 = unescape(encodeURIComponent(input));
  const bytes = new Uint8Array(utf8.length);
  for (let i = 0; i < utf8.length; i++) {
    bytes[i] = utf8.charCodeAt(i);
  }
  return bytes;
}

/**
 * RFC 6234 pure-JS SHA-256 hex digest (WKWebView / non-HTTPS fallback).
 */
export function sha256HexSync(text) {
  const bytes = utf8Encode(text);
  const bitLen = bytes.length * 8;

  // Pad with 0x80, then 0x00 until (len % 64) === 56, then 64-bit big-endian length
  const paddedLen = (((bytes.length + 9 + 63) >> 6) << 6);
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Int32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getInt32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map(v => (v >>> 0).toString(16).padStart(8, '0'))
    .join('');
}

export async function sha256Hex(text) {
  const input = String(text ?? '');
  try {
    const subtle = globalThis?.crypto?.subtle;
    if (subtle && typeof subtle.digest === 'function') {
      const buf = await subtle.digest('SHA-256', utf8Encode(input));
      return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback to pure-JS implementation (e.g., iOS capacitor://localhost WKWebView)
  }
  return sha256HexSync(input);
}
