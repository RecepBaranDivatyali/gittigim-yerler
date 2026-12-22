// theme.js - Artistic Map Styles, Classic Themes & Custom Status Colors
import { getLanguage } from './i18n.js';
import {
  syncAppIconWithTheme,
  isAppIconSyncEnabled,
  setAppIconSyncEnabled,
  resolveAppIconSpec
} from './appIconSync.js';

export { isAppIconSyncEnabled, setAppIconSyncEnabled, resolveAppIconSpec };

const STORAGE_KEY = 'gv_theme';
const COLOR_STORAGE_PREFIX = 'gv_color_';

export const THEMES = {
  // ── Artistic Map Drawing Styles (Texture + Geometry + Custom UI Chrome) ──
  sketch: {
    id: 'sketch',
    name: 'Kalem Eskiz',
    nameEn: 'Pencil Sketch',
    badge: 'El Çizimi',
    badgeEn: 'Hand-Drawn',
    category: 'artistic',
    artStyle: 'sketch',
    icon: '✏️',
    swatchColors: ['#f3ece0', '#fcf9f2', '#c2410c'],
    oceanBg: '#f3ece0',
    landFill: '#fcf9f2',
    provinceFill: '#f7f2e7',
    landBorder: '#3a2e23',
    landBorderZoomed: '#241c15',
    labelColor: '#292018',
    labelShadow: '0 0 4px rgba(252, 249, 242, 0.96), 0 1px 2px rgba(255, 255, 255, 0.92)',
    uiBg: 'rgba(251, 247, 238, 0.96)',
    uiBorder: 'rgba(92, 73, 56, 0.55)',
    textMain: '#261d15',
    textMuted: '#6b5744',
    accentColor: '#c2410c',
    accentRgb: '194, 65, 12',
    accentContrast: '#ffffff'
  },
  pixel: {
    id: 'pixel',
    name: '8-Bit Pixel',
    nameEn: '8-Bit Pixel',
    badge: 'Retro Atari',
    badgeEn: 'Retro Arcade',
    category: 'artistic',
    artStyle: 'pixel',
    icon: '👾',
    swatchColors: ['#1b2a6b', '#3d7a47', '#fde047'],
    oceanBg: '#1b2a6b',
    landFill: '#3d7a47',
    provinceFill: '#356b3e',
    landBorder: '#090d1e',
    landBorderZoomed: '#050712',
    labelColor: '#fef08a',
    labelShadow: '2px 2px 0 #090d1e, -1px -1px 0 #090d1e',
    uiBg: 'rgba(15, 23, 42, 0.96)',
    uiBorder: '#f8fafc',
    textMain: '#f8fafc',
    textMuted: '#fde047',
    accentColor: '#facc15',
    accentRgb: '250, 204, 21',
    accentContrast: '#0f172a'
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Neon Siber',
    nameEn: 'Neon Cyber',
    badge: 'Hologram',
    badgeEn: 'Hologram',
    category: 'artistic',
    artStyle: 'neon',
    icon: '⚡',
    swatchColors: ['#060414', '#00f0ff', '#ff2a9d'],
    oceanBg: '#060414',
    landFill: '#120a2a',
    provinceFill: '#0e0722',
    landBorder: '#00f0ff',
    landBorderZoomed: '#ff2a9d',
    labelColor: '#e0fbfc',
    labelShadow: '0 0 8px rgba(0, 240, 255, 0.85), 0 1px 3px rgba(0, 0, 0, 0.95)',
    uiBg: 'rgba(14, 8, 34, 0.94)',
    uiBorder: 'rgba(0, 240, 255, 0.52)',
    textMain: '#ecfeff',
    textMuted: '#8be9fd',
    accentColor: '#00f0ff',
    accentRgb: '0, 240, 255',
    accentContrast: '#060414'
  },
  vintage: {
    id: 'vintage',
    name: 'Antik Parşömen',
    nameEn: 'Vintage Parchment',
    badge: 'Seyyah Atlası',
    badgeEn: 'Old Atlas',
    category: 'artistic',
    artStyle: 'parchment',
    icon: '📜',
    swatchColors: ['#dfc398', '#f3e3c3', '#b45309'],
    oceanBg: '#dfc398',
    landFill: '#f3e3c3',
    provinceFill: '#ebd7b2',
    landBorder: '#5c3a21',
    landBorderZoomed: '#432814',
    labelColor: '#3b2110',
    labelShadow: '0 0 4px rgba(245, 230, 200, 0.95), 0 1px 2px rgba(255, 248, 235, 0.9)',
    uiBg: 'rgba(245, 230, 200, 0.95)',
    uiBorder: 'rgba(120, 53, 15, 0.45)',
    textMain: '#3b2110',
    textMuted: '#784b2a',
    accentColor: '#b45309',
    accentRgb: '180, 83, 9',
    accentContrast: '#ffffff'
  },
  blueprint: {
    id: 'blueprint',
    name: 'Blueprint',
    nameEn: 'Blueprint',
    badge: 'Teknik Çizim',
    badgeEn: 'CAD Grid',
    category: 'artistic',
    artStyle: 'blueprint',
    icon: '📐',
    swatchColors: ['#0b2545', '#11355e', '#7dd3fc'],
    oceanBg: '#0b2545',
    landFill: '#11355e',
    provinceFill: '#0e2d52',
    landBorder: '#e0f2fe',
    landBorderZoomed: '#ffffff',
    labelColor: '#e0f2fe',
    labelShadow: '0 1px 3px rgba(7, 22, 43, 0.95)',
    uiBg: 'rgba(11, 37, 69, 0.95)',
    uiBorder: 'rgba(125, 211, 252, 0.5)',
    textMain: '#f0f9ff',
    textMuted: '#7dd3fc',
    accentColor: '#38bdf8',
    accentRgb: '56, 189, 248',
    accentContrast: '#081c36'
  },
  cutout: {
    id: 'cutout',
    name: 'Kağıt Maket',
    nameEn: 'Paper Cutout',
    badge: '3B Katman',
    badgeEn: '3D Craft',
    category: 'artistic',
    artStyle: 'cutout',
    icon: '✂️',
    swatchColors: ['#bae6fd', '#fffbeb', '#fb7185'],
    oceanBg: '#bae6fd',
    landFill: '#fffbeb',
    provinceFill: '#fef3c7',
    landBorder: '#c4b7a0',
    landBorderZoomed: '#a69880',
    labelColor: '#1e293b',
    labelShadow: '0 1px 2px rgba(255, 255, 255, 0.96), 0 0 2px rgba(255, 255, 255, 0.9)',
    uiBg: 'rgba(255, 255, 255, 0.96)',
    uiBorder: 'rgba(15, 23, 42, 0.14)',
    textMain: '#0f172a',
    textMuted: '#475569',
    accentColor: '#f43f5e',
    accentRgb: '244, 63, 94',
    accentContrast: '#ffffff'
  },

  // ── Classic Clean Map Themes ──
  dark: {
    id: 'dark',
    name: 'Karanlık',
    nameEn: 'Dark',
    category: 'classic',
    icon: '🌙',
    swatchColors: ['#090d16', '#1e293b', '#38bdf8'],
    oceanBg: '#090d16',
    landFill: '#1e293b',
    provinceFill: '#131b2e',
    landBorder: '#94a3b8',
    landBorderZoomed: '#cbd5e1',
    labelColor: 'rgba(241, 245, 249, 0.65)',
    labelShadow: '0 0 4px rgba(0, 0, 0, 1), 0 1px 3px rgba(0, 0, 0, 0.95)',
    uiBg: 'rgba(30, 41, 59, 0.92)',
    uiBorder: 'rgba(255, 255, 255, 0.12)',
    textMain: '#f8fafc',
    textMuted: '#94a3b8',
    accentColor: '#38bdf8',
    accentRgb: '56, 189, 248',
    accentContrast: '#ffffff'
  },
  light: {
    id: 'light',
    name: 'Aydınlık',
    nameEn: 'Light',
    category: 'classic',
    icon: '☀️',
    swatchColors: ['#c5dff6', '#f8fafc', '#2563eb'],
    oceanBg: '#c5dff6',
    landFill: '#f8fafc',
    provinceFill: '#f1f5f9',
    landBorder: '#94a3b8',
    landBorderZoomed: '#64748b',
    labelColor: '#0f172a',
    labelShadow: '0 0 4px #ffffff, 0 0 6px #ffffff, 0 1px 2px rgba(255, 255, 255, 0.95)',
    uiBg: 'rgba(255, 255, 255, 0.96)',
    uiBorder: 'rgba(203, 213, 225, 0.9)',
    textMain: '#0f172a',
    textMuted: '#64748b',
    accentColor: '#2563eb',
    accentRgb: '37, 99, 235',
    accentContrast: '#ffffff'
  },
  ocean: {
    id: 'ocean',
    name: 'Okyanus',
    nameEn: 'Ocean',
    category: 'classic',
    icon: '🌊',
    swatchColors: ['#0c1929', '#1a3a5c', '#0ea5e9'],
    oceanBg: '#0c1929',
    landFill: '#1a3a5c',
    provinceFill: '#1e4470',
    landBorder: '#2a5a8c',
    landBorderZoomed: '#3a7ab0',
    labelColor: '#e0f0ff',
    labelShadow: '0 1px 3px rgba(0,20,60,0.7)',
    uiBg: 'rgba(12, 25, 41, 0.92)',
    uiBorder: 'rgba(42, 90, 140, 0.35)',
    textMain: '#e0f0ff',
    textMuted: '#7ab0d4',
    accentColor: '#0ea5e9',
    accentRgb: '14, 165, 233',
    accentContrast: '#ffffff'
  },
  pure_oled: {
    id: 'pure_oled',
    name: 'Saf OLED',
    nameEn: 'Pure OLED',
    category: 'classic',
    icon: '🖤',
    swatchColors: ['#000000', '#0a0a0a', '#ffffff'],
    oceanBg: '#000000',
    landFill: '#0a0a0a',
    provinceFill: '#050505',
    landBorder: '#333333',
    landBorderZoomed: '#555555',
    labelColor: '#ffffff',
    labelShadow: '0 0 4px rgba(0,0,0,1)',
    uiBg: 'rgba(10, 10, 10, 0.96)',
    uiBorder: 'rgba(255, 255, 255, 0.15)',
    textMain: '#ffffff',
    textMuted: '#888888',
    accentColor: '#ffffff',
    accentRgb: '255, 255, 255',
    accentContrast: '#000000'
  },
  midnight_gold: {
    id: 'midnight_gold',
    name: 'Gece & Altın',
    nameEn: 'Midnight Gold',
    category: 'classic',
    icon: '👑',
    swatchColors: ['#090a10', '#141724', '#f59e0b'],
    oceanBg: '#090a10',
    landFill: '#141724',
    provinceFill: '#10121c',
    landBorder: '#d4af37',
    landBorderZoomed: '#f59e0b',
    labelColor: '#fef3c7',
    labelShadow: '0 0 6px rgba(0,0,0,1)',
    uiBg: 'rgba(15, 17, 28, 0.94)',
    uiBorder: 'rgba(212, 175, 55, 0.35)',
    textMain: '#fef3c7',
    textMuted: '#d4af37',
    accentColor: '#f59e0b',
    accentRgb: '245, 158, 11',
    accentContrast: '#0f172a'
  },
  emerald: {
    id: 'emerald',
    name: 'Zümrüt',
    nameEn: 'Emerald',
    category: 'classic',
    icon: '🌲',
    swatchColors: ['#0a1f0a', '#1a3d1a', '#10b981'],
    oceanBg: '#0a1f0a',
    landFill: '#1a3d1a',
    provinceFill: '#1e4a1e',
    landBorder: '#2d6b2d',
    landBorderZoomed: '#3d8b3d',
    labelColor: '#d4f5d4',
    labelShadow: '0 1px 3px rgba(0,30,0,0.7)',
    uiBg: 'rgba(10, 31, 10, 0.92)',
    uiBorder: 'rgba(45, 107, 45, 0.35)',
    textMain: '#d4f5d4',
    textMuted: '#7abf7a',
    accentColor: '#10b981',
    accentRgb: '16, 185, 129',
    accentContrast: '#ffffff'
  },
  natgeo_atlas: {
    id: 'natgeo_atlas',
    name: 'NatGeo Atlas',
    nameEn: 'NatGeo Atlas',
    category: 'classic',
    icon: '🗺️',
    swatchColors: ['#cbe4ee', '#f7eee1', '#eab308'],
    oceanBg: '#cbe4ee',
    landFill: '#f7eee1',
    provinceFill: '#fcf6ed',
    landBorder: '#8c7052',
    landBorderZoomed: '#664d33',
    labelColor: '#2b2118',
    labelShadow: '0 0 3px rgba(255,255,255,0.9)',
    uiBg: 'rgba(247, 238, 225, 0.95)',
    uiBorder: 'rgba(140, 112, 82, 0.35)',
    textMain: '#2b2118',
    textMuted: '#664d33',
    accentColor: '#eab308',
    accentRgb: '234, 179, 8',
    accentContrast: '#1c1917'
  },
  nordic_frost: {
    id: 'nordic_frost',
    name: 'Kuzey Işıkları',
    nameEn: 'Nordic Frost',
    category: 'classic',
    icon: '❄️',
    swatchColors: ['#05131e', '#0e2438', '#00ffcc'],
    oceanBg: '#05131e',
    landFill: '#0e2438',
    provinceFill: '#0a1b2a',
    landBorder: '#38bdf8',
    landBorderZoomed: '#7dd3fc',
    labelColor: '#e0f2fe',
    labelShadow: '0 0 6px rgba(0,0,0,0.9)',
    uiBg: 'rgba(14, 36, 56, 0.94)',
    uiBorder: 'rgba(56, 189, 248, 0.35)',
    textMain: '#f0f9ff',
    textMuted: '#38bdf8',
    accentColor: '#00ffcc',
    accentRgb: '0, 255, 204',
    accentContrast: '#05131e'
  }
};

export const ARTISTIC_THEME_IDS = ['sketch', 'pixel', 'cyberpunk', 'vintage', 'blueprint', 'cutout'];
export const CLASSIC_THEME_IDS = ['dark', 'light', 'ocean', 'pure_oled', 'midnight_gold', 'emerald', 'natgeo_atlas', 'nordic_frost'];

export const COLOR_PALETTES = [
  { id: 'orange', name: 'Turuncu', nameEn: 'Orange', color: '#ff5722' },
  { id: 'crimson', name: 'Kırmızı', nameEn: 'Crimson', color: '#ef4444' },
  { id: 'emerald', name: 'Zümrüt', nameEn: 'Emerald', color: '#10b981' },
  { id: 'blue', name: 'Mavi', nameEn: 'Sky Blue', color: '#3b82f6' },
  { id: 'purple', name: 'Mor', nameEn: 'Purple', color: '#8b5cf6' },
  { id: 'amber', name: 'Kehribar', nameEn: 'Amber', color: '#f59e0b' },
  { id: 'rose', name: 'Pembe', nameEn: 'Rose Pink', color: '#ec4899' },
  { id: 'teal', name: 'Turkuaz', nameEn: 'Teal', color: '#06b6d4' },
  { id: 'indigo', name: 'İndigo', nameEn: 'Indigo', color: '#6366f1' },
  { id: 'bronze', name: 'Bronz', nameEn: 'Bronze', color: '#d97706' }
];

const DEFAULT_STATUS_COLORS = {
  visited: '#ff5722',
  planned: '#f59e0b',
  wishlist: '#8b5cf6'
};

export function getStatusColor(statusKey) {
  try {
    const saved = localStorage.getItem(COLOR_STORAGE_PREFIX + statusKey);
    if (saved) return saved;
  } catch {}
  return DEFAULT_STATUS_COLORS[statusKey] || DEFAULT_STATUS_COLORS.visited;
}

let currentTheme = 'dark';
const themeListeners = [];

export function getTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && THEMES[saved]) {
      currentTheme = saved;
    }
  } catch {}
  return currentTheme;
}

export function getThemeConfig(themeId) {
  const id = themeId || getTheme();
  return THEMES[id] || THEMES.dark;
}

export function getThemeDisplayName(themeOrId) {
  const cfg = typeof themeOrId === 'string' ? getThemeConfig(themeOrId) : (themeOrId || getThemeConfig());
  return getLanguage() === 'tr' ? (cfg.name || cfg.nameEn) : (cfg.nameEn || cfg.name);
}

export function getPaletteColorName(paletteOrId) {
  const item = typeof paletteOrId === 'string'
    ? COLOR_PALETTES.find(p => p.id === paletteOrId || p.color.toLowerCase() === paletteOrId.toLowerCase())
    : paletteOrId;
  if (!item) return '';
  return getLanguage() === 'tr' ? (item.name || item.nameEn) : (item.nameEn || item.name);
}

export function setStatusColor(statusKey, hexColor) {
  try {
    localStorage.setItem(COLOR_STORAGE_PREFIX + statusKey, hexColor);
  } catch {}
  applyTheme(getTheme(), { skipIconSync: true });
  themeListeners.forEach(fn => {
    try { fn(currentTheme); } catch {}
  });
}

export function setTheme(themeId) {
  if (!THEMES[themeId]) return;
  currentTheme = themeId;
  try {
    localStorage.setItem(STORAGE_KEY, themeId);
  } catch {}
  applyTheme(themeId, { skipIconSync: true });
  syncAppIconWithTheme(themeId, { userInitiated: true });
  themeListeners.forEach(fn => {
    try { fn(currentTheme); } catch {}
  });
}

export function onThemeChange(fn) {
  themeListeners.push(fn);
  return () => {
    const idx = themeListeners.indexOf(fn);
    if (idx !== -1) themeListeners.splice(idx, 1);
  };
}

const LIGHT_THEME_IDS = new Set(['light', 'natgeo_atlas', 'sketch', 'vintage', 'cutout']);

export function isLightTheme(themeId) {
  const id = themeId || getTheme();
  return LIGHT_THEME_IDS.has(id);
}

export function blendColors(hexBase, hexTint, ratio = 0.25) {
  if (!hexBase || !hexTint) return hexBase || '#1e293b';
  if (!hexBase.startsWith('#') || !hexTint.startsWith('#')) return hexBase;
  let b = hexBase.slice(1);
  if (b.length === 3) b = b.split('').map(c => c + c).join('');
  let t = hexTint.slice(1);
  if (t.length === 3) t = t.split('').map(c => c + c).join('');

  const r1 = parseInt(b.slice(0, 2), 16) || 0;
  const g1 = parseInt(b.slice(2, 4), 16) || 0;
  const b1 = parseInt(b.slice(4, 6), 16) || 0;

  const r2 = parseInt(t.slice(0, 2), 16) || 0;
  const g2 = parseInt(t.slice(2, 4), 16) || 0;
  const b2 = parseInt(t.slice(4, 6), 16) || 0;

  const r = Math.round(r1 * (1 - ratio) + r2 * ratio);
  const g = Math.round(g1 * (1 - ratio) + g2 * ratio);
  const bl = Math.round(b1 * (1 - ratio) + b2 * ratio);

  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}

const ARTISTIC_LAND_FILLS = {
  sketch: '#fcf9f2',
  pixel: '#3d7a47',
  neon: '#120a2a',
  parchment: '#f3e3c3',
  blueprint: '#11355e',
  cutout: '#fffbeb'
};

function sanitizeHexForId(hexColor) {
  const cleaned = String(hexColor || '').trim().replace(/^#/, '').toLowerCase().replace(/[^0-9a-f]/g, '');
  return cleaned || 'default';
}

export function getArtisticPatternId(artStyle, slot, hexColor = '') {
  const safeStyle = String(artStyle || 'classic').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const safeSlot = String(slot || 'land').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return `roamo-pat-${safeStyle}-${safeSlot}-${sanitizeHexForId(hexColor)}`;
}

/**
 * Builds SVG <defs> markup for the active artistic map style, dynamically inked
 * with the user's chosen Visited / Planned / Wishlist colors.
 */
export function buildArtisticSvgDefsMarkup(artStyle, colors = {}) {
  const visited = colors.visited || getStatusColor('visited');
  const planned = colors.planned || getStatusColor('planned');
  const wishlist = colors.wishlist || getStatusColor('wishlist');
  const land = colors.land || ARTISTIC_LAND_FILLS[artStyle] || '#1e293b';

  const landId = getArtisticPatternId(artStyle, 'land', land);
  const visitedId = getArtisticPatternId(artStyle, 'visited', visited);
  const plannedId = getArtisticPatternId(artStyle, 'planned', planned);
  const wishlistId = getArtisticPatternId(artStyle, 'wishlist', wishlist);

  if (artStyle === 'sketch') {
    const vDark = blendColors(visited, '#1c1917', 0.22);
    const pDark = blendColors(planned, '#1c1917', 0.2);
    const wDark = blendColors(wishlist, '#1c1917', 0.2);
    return `
      <filter id="roamo-fx-sketch" x="-3%" y="-3%" width="106%" height="106%">
        <feTurbulence type="fractalNoise" baseFrequency="0.042" numOctaves="2" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.7" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <pattern id="${landId}" width="18" height="18" patternUnits="userSpaceOnUse">
        <rect width="18" height="18" fill="${land}" />
        <circle cx="4" cy="5" r="0.55" fill="#c7b79e" fill-opacity="0.4" />
        <circle cx="13" cy="12" r="0.5" fill="#b8a68c" fill-opacity="0.32" />
        <line x1="0" y1="17.5" x2="18" y2="17.5" stroke="#e5dccb" stroke-width="0.45" stroke-opacity="0.55" />
      </pattern>
      <pattern id="${visitedId}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
        <rect width="8" height="8" fill="#fdfaf2" />
        <path d="M0,1.6 Q4,1.1 8,1.8 M0,5.4 Q4,5.9 8,5.1" fill="none" stroke="${visited}" stroke-width="2.1" stroke-linecap="round" stroke-opacity="0.86" />
        <line x1="2.4" y1="0" x2="3.1" y2="8" stroke="${vDark}" stroke-width="0.8" stroke-opacity="0.32" />
      </pattern>
      <pattern id="${plannedId}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
        <rect width="9" height="9" fill="#fdfaf2" />
        <line x1="0" y1="3.2" x2="9" y2="3.2" stroke="${planned}" stroke-width="1.8" stroke-dasharray="4,2.5" stroke-linecap="round" stroke-opacity="0.86" />
        <line x1="0" y1="7.4" x2="9" y2="7.4" stroke="${pDark}" stroke-width="0.9" stroke-dasharray="2,3" stroke-opacity="0.5" />
      </pattern>
      <pattern id="${wishlistId}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
        <rect width="8" height="8" fill="#fdfaf2" />
        <line x1="0" y1="4" x2="8" y2="4" stroke="${wishlist}" stroke-width="1.6" stroke-opacity="0.78" />
        <circle cx="4" cy="1.5" r="0.9" fill="${wDark}" fill-opacity="0.55" />
      </pattern>
    `;
  }

  if (artStyle === 'pixel') {
    const makePixelPat = (id, base, sparkle = false) => {
      const hi = blendColors(base, '#ffffff', 0.34);
      const sh = blendColors(base, '#050712', 0.3);
      return `
        <pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="${base}" />
          <rect x="0" y="0" width="4" height="4" fill="${hi}" />
          <rect x="4" y="4" width="4" height="4" fill="${base}" />
          ${sparkle ? '<rect x="5" y="1" width="2" height="2" fill="#fef08a" fill-opacity="0.8" />' : ''}
          <path d="M 8 0 L 0 0 0 8" fill="none" stroke="${sh}" stroke-width="1" stroke-opacity="0.55" />
        </pattern>
      `;
    };
    return `
      <pattern id="${landId}" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="${land}" />
        <rect x="0" y="0" width="4" height="4" fill="#468a51" />
        <rect x="5" y="5" width="2" height="2" fill="#2e6037" />
      </pattern>
      ${makePixelPat(visitedId, visited, true)}
      ${makePixelPat(plannedId, planned, false)}
      ${makePixelPat(wishlistId, wishlist, false)}
    `;
  }

  if (artStyle === 'neon') {
    const makeNeonPat = (id, base, rot = 0) => {
      const core = blendColors('#120a2a', base, 0.44);
      const hi = blendColors(base, '#ffffff', 0.38);
      return `
        <pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" ${rot ? `patternTransform="rotate(${rot})"` : ''}>
          <rect width="8" height="8" fill="${core}" />
          <line x1="0" y1="2" x2="8" y2="2" stroke="${hi}" stroke-width="1.35" stroke-opacity="0.92" />
          <line x1="0" y1="6" x2="8" y2="6" stroke="#00f0ff" stroke-width="0.9" stroke-opacity="0.52" />
        </pattern>
      `;
    };
    return `
      <pattern id="${landId}" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="${land}" />
        <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#00f0ff" stroke-opacity="0.09" stroke-width="0.7" />
      </pattern>
      ${makeNeonPat(visitedId, visited, 0)}
      ${makeNeonPat(plannedId, planned, 35)}
      ${makeNeonPat(wishlistId, wishlist, -35)}
    `;
  }

  if (artStyle === 'parchment') {
    const makeParchmentPat = (id, base, rot = 35) => {
      const wash = blendColors('#f3e3c3', base, 0.48);
      const ink = blendColors(base, '#432814', 0.35);
      return `
        <pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})">
          <rect width="7" height="7" fill="${wash}" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="${ink}" stroke-width="1.25" stroke-opacity="0.58" />
        </pattern>
      `;
    };
    return `
      <pattern id="${landId}" width="20" height="20" patternUnits="userSpaceOnUse">
        <rect width="20" height="20" fill="${land}" />
        <circle cx="5" cy="6" r="0.6" fill="#b89768" fill-opacity="0.32" />
        <circle cx="15" cy="14" r="0.55" fill="#a68456" fill-opacity="0.28" />
        <line x1="0" y1="10" x2="20" y2="10" stroke="#e2cca3" stroke-width="0.5" stroke-opacity="0.5" />
      </pattern>
      ${makeParchmentPat(visitedId, visited, 35)}
      ${makeParchmentPat(plannedId, planned, -35)}
      ${makeParchmentPat(wishlistId, wishlist, 0)}
    `;
  }

  if (artStyle === 'blueprint') {
    const makeBlueprintPat = (id, base, mode = 'hatch') => {
      const wash = blendColors('#0e2d52', base, 0.38);
      const line = blendColors(base, '#ffffff', 0.58);
      if (mode === 'dots') {
        return `
          <pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="${wash}" />
            <circle cx="4" cy="4" r="1.35" fill="${line}" fill-opacity="0.9" />
          </pattern>
        `;
      }
      return `
        <pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(${mode === 'cross' ? -45 : 45})">
          <rect width="7" height="7" fill="${wash}" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="${line}" stroke-width="1.55" stroke-opacity="0.9" />
        </pattern>
      `;
    };
    return `
      <pattern id="${landId}" width="20" height="20" patternUnits="userSpaceOnUse">
        <rect width="20" height="20" fill="${land}" />
        <path d="M 10 0 L 10 20 M 0 10 L 20 10" stroke="#7dd3fc" stroke-opacity="0.09" stroke-width="0.6" />
      </pattern>
      ${makeBlueprintPat(visitedId, visited, 'hatch')}
      ${makeBlueprintPat(plannedId, planned, 'dots')}
      ${makeBlueprintPat(wishlistId, wishlist, 'cross')}
    `;
  }

  if (artStyle === 'cutout') {
    const makeCutoutPat = (id, base) => `
      <pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="${base}" />
        <circle cx="3" cy="4" r="0.65" fill="#ffffff" fill-opacity="0.2" />
        <circle cx="10" cy="10" r="0.6" fill="#0f172a" fill-opacity="0.08" />
      </pattern>
    `;
    return `
      <pattern id="${landId}" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="${land}" />
        <circle cx="5" cy="5" r="0.6" fill="#d97706" fill-opacity="0.1" />
      </pattern>
      ${makeCutoutPat(visitedId, visited)}
      ${makeCutoutPat(plannedId, planned)}
      ${makeCutoutPat(wishlistId, wishlist)}
    `;
  }

  return '';
}

/**
 * Ensures the hidden global <svg id="roamo-art-svg-defs"> element in document.body
 * stays synchronized with the current theme's artistic patterns and custom status colors.
 * Uses a 2x2 off-screen viewport box (never 0x0 or display:none) so iOS Safari / WKWebView
 * renders SVG paint-server <pattern> and <filter> elements reliably.
 */
export function syncMapArtisticSvgDefs(themeCfg = getThemeConfig()) {
  if (typeof document === 'undefined' || !document.body) return;
  let svgEl = document.getElementById('roamo-art-svg-defs');
  if (!themeCfg?.artStyle) {
    if (svgEl) {
      const defs = svgEl.querySelector('defs');
      if (defs) defs.innerHTML = '';
    }
    return;
  }

  if (!svgEl) {
    svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgEl.setAttribute('id', 'roamo-art-svg-defs');
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    svgEl.appendChild(defs);
    document.body.appendChild(svgEl);
  }

  svgEl.setAttribute('aria-hidden', 'true');
  svgEl.setAttribute('width', '2');
  svgEl.setAttribute('height', '2');
  svgEl.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:2px;height:2px;overflow:hidden;pointer-events:none;opacity:0.001;';

  let defsEl = svgEl.querySelector('defs');
  if (!defsEl) {
    defsEl = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    svgEl.appendChild(defsEl);
  }
  defsEl.innerHTML = buildArtisticSvgDefsMarkup(themeCfg.artStyle);
}

/**
 * Resolves the SVG fill value (solid hex for classic themes, dynamic cache-busted <pattern> url for artistic themes).
 */
export function resolveThemeFill(status, fallbackHex, themeCfg = getThemeConfig(), { subtle = false } = {}) {
  if (subtle || !themeCfg?.artStyle) return fallbackHex;
  const slot = (status === 'visited' || status === 'planned' || status === 'wishlist') ? status : 'land';
  const targetHex = slot === 'land'
    ? (fallbackHex || themeCfg.landFill || ARTISTIC_LAND_FILLS[themeCfg.artStyle])
    : (fallbackHex || getStatusColor(slot));
  return `url(#${getArtisticPatternId(themeCfg.artStyle, slot, targetHex)})`;
}

/**
 * Returns theme-specific stroke characteristics for country and subdivision borders.
 */
export function getThemeBorderTraits(themeCfg = getThemeConfig(), { zoomed = false, deepZoom = false, subdivision = false, status = 'unvisited' } = {}) {
  const art = themeCfg?.artStyle;
  if (art === 'sketch') {
    return subdivision
      ? { color: 'rgba(58, 46, 35, 0.58)', weight: 1.05, opacity: 0.9, dashArray: '5, 3', lineJoin: 'round', lineCap: 'round' }
      : { color: '#2e231a', weight: zoomed ? (deepZoom ? 2.0 : 1.75) : 1.4, opacity: 0.94, dashArray: null, lineJoin: 'round', lineCap: 'round' };
  }
  if (art === 'pixel') {
    return subdivision
      ? { color: 'rgba(9, 13, 30, 0.78)', weight: 1.25, opacity: 0.95, dashArray: null, lineJoin: 'miter', lineCap: 'square' }
      : { color: '#070b19', weight: zoomed ? (deepZoom ? 2.3 : 2.0) : 1.65, opacity: 1, dashArray: null, lineJoin: 'miter', lineCap: 'square' };
  }
  if (art === 'neon') {
    return subdivision
      ? { color: 'rgba(255, 42, 157, 0.58)', weight: 1.05, opacity: 0.92, dashArray: '4, 3', lineJoin: 'round', lineCap: 'round' }
      : { color: '#00f0ff', weight: zoomed ? (deepZoom ? 2.0 : 1.7) : 1.35, opacity: 0.96, dashArray: null, lineJoin: 'round', lineCap: 'round' };
  }
  if (art === 'parchment') {
    return subdivision
      ? { color: 'rgba(92, 58, 33, 0.55)', weight: 1.0, opacity: 0.88, dashArray: '3, 3', lineJoin: 'round', lineCap: 'round' }
      : { color: '#54331b', weight: zoomed ? (deepZoom ? 1.9 : 1.65) : 1.3, opacity: 0.92, dashArray: null, lineJoin: 'round', lineCap: 'round' };
  }
  if (art === 'blueprint') {
    return subdivision
      ? { color: 'rgba(125, 211, 252, 0.62)', weight: 0.95, opacity: 0.9, dashArray: '6, 3', lineJoin: 'miter', lineCap: 'butt' }
      : { color: '#e0f2fe', weight: zoomed ? (deepZoom ? 1.85 : 1.6) : 1.25, opacity: 0.95, dashArray: null, lineJoin: 'miter', lineCap: 'square' };
  }
  if (art === 'cutout') {
    const baseWeight = subdivision ? 1.15 : (zoomed ? (deepZoom ? 2.2 : 1.8) : 1.15);
    if (status && status !== 'unvisited') {
      return {
        color: '#ffffff',
        weight: Math.max(baseWeight, 2.0),
        opacity: 0.98,
        dashArray: null,
        lineJoin: 'round',
        lineCap: 'round'
      };
    }
    return {
      color: zoomed ? (themeCfg.landBorderZoomed || '#a69880') : (themeCfg.landBorder || '#c4b7a0'),
      weight: Math.max(baseWeight, 1.15),
      opacity: 0.88,
      dashArray: null,
      lineJoin: 'round',
      lineCap: 'round'
    };
  }

  const light = isLightTheme(themeCfg?.id);
  if (subdivision) {
    return {
      color: !light ? 'rgba(226, 232, 240, 0.50)' : 'rgba(30, 41, 59, 0.45)',
      weight: 1.1,
      opacity: 0.9,
      dashArray: null,
      lineJoin: 'round',
      lineCap: 'round'
    };
  }
  return {
    color: !light ? 'rgba(255, 255, 255, 0.85)' : 'rgba(15, 23, 42, 0.80)',
    weight: zoomed ? (deepZoom ? 2.0 : 1.7) : 1.3,
    opacity: 1,
    dashArray: null,
    lineJoin: 'round',
    lineCap: 'round'
  };
}

export function applyTheme(themeId, { skipIconSync = false } = {}) {
  const cfg = getThemeConfig(themeId);
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (!root) return;

  root.style.setProperty('--ocean-bg', cfg.oceanBg);
  root.style.setProperty('--land-fill', cfg.landFill);
  root.style.setProperty('--province-fill', cfg.provinceFill);
  root.style.setProperty('--land-border', cfg.landBorder);
  root.style.setProperty('--land-border-zoomed', cfg.landBorderZoomed);
  root.style.setProperty('--label-color', cfg.labelColor);
  root.style.setProperty('--label-shadow', cfg.labelShadow);
  root.style.setProperty('--theme-ui-bg', cfg.uiBg);
  root.style.setProperty('--theme-ui-border', cfg.uiBorder);
  root.style.setProperty('--theme-text-main', cfg.textMain);
  root.style.setProperty('--theme-text-muted', cfg.textMuted);
  root.style.setProperty('--text-main', cfg.textMain);
  root.style.setProperty('--text-muted', cfg.textMuted);
  root.style.setProperty('--theme-accent', cfg.accentColor || '#38bdf8');
  root.style.setProperty('--theme-accent-rgb', cfg.accentRgb || '56, 189, 248');
  root.style.setProperty('--theme-accent-contrast', cfg.accentContrast || '#ffffff');

  let bgDark = '#0f172a';
  let bgCard = 'rgba(30, 41, 59, 0.7)';
  let themeCardBg = 'rgba(15, 23, 42, 0.65)';
  let borderGlass = 'rgba(255, 255, 255, 0.1)';
  let themeCardBorder = 'rgba(148, 163, 184, 0.12)';

  if (cfg.id === 'light') {
    bgDark = '#f1f5f9';
    bgCard = 'rgba(255, 255, 255, 0.96)';
    themeCardBg = 'rgba(255, 255, 255, 0.96)';
    borderGlass = 'rgba(203, 213, 225, 0.85)';
    themeCardBorder = 'rgba(203, 213, 225, 0.85)';
  } else if (cfg.id === 'sketch') {
    bgDark = '#efe7d6';
    bgCard = 'rgba(252, 249, 242, 0.96)';
    themeCardBg = 'rgba(251, 247, 238, 0.96)';
    borderGlass = 'rgba(92, 73, 56, 0.45)';
    themeCardBorder = 'rgba(92, 73, 56, 0.45)';
  } else if (cfg.id === 'vintage') {
    bgDark = '#e3c89e';
    bgCard = 'rgba(247, 235, 210, 0.95)';
    themeCardBg = 'rgba(245, 230, 200, 0.95)';
    borderGlass = 'rgba(120, 53, 15, 0.4)';
    themeCardBorder = 'rgba(120, 53, 15, 0.38)';
  } else if (cfg.id === 'cutout') {
    bgDark = '#e0f2fe';
    bgCard = 'rgba(255, 255, 255, 0.97)';
    themeCardBg = 'rgba(255, 255, 255, 0.97)';
    borderGlass = 'rgba(15, 23, 42, 0.14)';
    themeCardBorder = 'rgba(15, 23, 42, 0.14)';
  } else if (cfg.id === 'pixel') {
    bgDark = '#0b1026';
    bgCard = 'rgba(15, 23, 42, 0.96)';
    themeCardBg = 'rgba(15, 23, 42, 0.96)';
    borderGlass = '#f8fafc';
    themeCardBorder = '#f8fafc';
  } else if (cfg.id === 'blueprint') {
    bgDark = '#081c36';
    bgCard = 'rgba(11, 37, 69, 0.95)';
    themeCardBg = 'rgba(11, 37, 69, 0.94)';
    borderGlass = 'rgba(125, 211, 252, 0.45)';
    themeCardBorder = 'rgba(125, 211, 252, 0.45)';
  } else if (cfg.id === 'natgeo_atlas') {
    bgDark = '#ede1cf';
    bgCard = 'rgba(253, 248, 242, 0.96)';
    themeCardBg = 'rgba(250, 243, 233, 0.95)';
    borderGlass = 'rgba(140, 112, 82, 0.35)';
    themeCardBorder = 'rgba(140, 112, 82, 0.35)';
  } else if (cfg.id === 'pure_oled') {
    bgDark = '#000000';
    bgCard = '#0a0a0a';
    themeCardBg = '#050505';
    borderGlass = 'rgba(255, 255, 255, 0.18)';
    themeCardBorder = 'rgba(255, 255, 255, 0.16)';
  } else if (cfg.id === 'nordic_frost') {
    bgDark = '#05131e';
    bgCard = 'rgba(14, 36, 56, 0.85)';
    themeCardBg = 'rgba(10, 27, 42, 0.8)';
    borderGlass = 'rgba(56, 189, 248, 0.2)';
    themeCardBorder = 'rgba(56, 189, 248, 0.25)';
  } else if (cfg.id === 'cyberpunk') {
    bgDark = '#060414';
    bgCard = 'rgba(18, 10, 42, 0.92)';
    themeCardBg = 'rgba(14, 8, 34, 0.92)';
    borderGlass = 'rgba(0, 240, 255, 0.45)';
    themeCardBorder = 'rgba(0, 240, 255, 0.45)';
  } else if (cfg.id === 'ocean') {
    bgDark = '#08121e';
    bgCard = 'rgba(12, 25, 41, 0.9)';
    themeCardBg = 'rgba(10, 20, 35, 0.88)';
    borderGlass = 'rgba(42, 90, 140, 0.35)';
    themeCardBorder = 'rgba(42, 90, 140, 0.4)';
  } else if (cfg.id === 'emerald') {
    bgDark = '#061706';
    bgCard = 'rgba(10, 31, 10, 0.9)';
    themeCardBg = 'rgba(8, 24, 8, 0.88)';
    borderGlass = 'rgba(45, 107, 45, 0.35)';
    themeCardBorder = 'rgba(45, 107, 45, 0.4)';
  } else if (cfg.id === 'midnight_gold') {
    bgDark = '#090a10';
    bgCard = 'rgba(15, 17, 28, 0.94)';
    themeCardBg = 'rgba(12, 14, 23, 0.9)';
    borderGlass = 'rgba(212, 175, 55, 0.3)';
    themeCardBorder = 'rgba(212, 175, 55, 0.35)';
  }

  root.style.setProperty('--bg-dark', bgDark);
  root.style.setProperty('--bg-card', bgCard);
  root.style.setProperty('--border-glass', borderGlass);
  root.style.setProperty('--theme-card-bg', themeCardBg);
  root.style.setProperty('--theme-card-border', themeCardBorder);

  const uiSize = getUiSize();
  const uiScale = UI_SCALES[uiSize] || '1.0';
  root.style.setProperty('--ui-font-scale', uiScale);
  root.setAttribute('data-ui-size', uiSize);

  if (document.body) {
    document.body.setAttribute('data-ui-size', uiSize);
    document.body.setAttribute('data-theme', cfg.id);
    document.body.setAttribute('data-art-style', cfg.artStyle || 'classic');
    const light = isLightTheme(cfg.id);
    document.body.classList.toggle('light-theme', light);
    document.body.classList.toggle('is-art-light', Boolean(cfg.artStyle && light));
  }

  syncMapArtisticSvgDefs(cfg);
  if (!skipIconSync) {
    syncAppIconWithTheme(cfg.id);
  }
}

const UI_SIZE_STORAGE_KEY = 'gv_ui_size';
export const UI_SCALES = {
  small: '0.88',
  medium: '1.0',
  large: '1.20'
};

export function getUiSize() {
  try {
    const saved = localStorage.getItem(UI_SIZE_STORAGE_KEY);
    if (saved && UI_SCALES[saved]) return saved;
  } catch {}
  return 'medium';
}

export function setUiSize(sizeKey) {
  if (!UI_SCALES[sizeKey]) return;
  try {
    localStorage.setItem(UI_SIZE_STORAGE_KEY, sizeKey);
  } catch {}
  applyTheme(getTheme());
  themeListeners.forEach(fn => {
    try { fn(currentTheme); } catch {}
  });
}
