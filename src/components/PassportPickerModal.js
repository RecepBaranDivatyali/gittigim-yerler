import { WORLD_COUNTRIES } from '../data/worldData.js';
import { ensureGlobalVisaMatrixLoaded } from '../data/worldVisaData.js';
import { setHomeCountry } from '../utils/storage.js';
import { t, getLanguage, getCountryDisplayName } from '../utils/i18n.js';
import { escapeHtml } from '../utils/security.js';

const POPULAR_PASSPORT_CODES = ['US', 'GB', 'DE', 'FR', 'TR', 'JP', 'CA', 'AU'];
const UNSUPPORTED_PASSPORT_CODES = new Set(['AQ', 'XS']);

export function openPassportPickerModal({ onSelect, currentCode = '' } = {}) {
  const existing = document.getElementById('passport-picker-overlay');
  if (existing) existing.remove();

  const lang = getLanguage();
  const activeCode = String(currentCode || '').trim().toUpperCase();

  const supportedCountries = WORLD_COUNTRIES
    .filter(c => c?.code && !UNSUPPORTED_PASSPORT_CODES.has(c.code))
    .slice()
    .sort((a, b) => getCountryDisplayName(a).localeCompare(getCountryDisplayName(b), lang === 'tr' ? 'tr' : 'en'));

  const countryByCode = new Map(supportedCountries.map(c => [c.code, c]));

  const overlay = document.createElement('div');
  overlay.id = 'passport-picker-overlay';
  overlay.className = 'passport-picker-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', t('visa_select_passport_title'));

  const popularHtml = POPULAR_PASSPORT_CODES
    .map(code => countryByCode.get(code))
    .filter(Boolean)
    .map(c => {
      const isSelected = c.code === activeCode;
      const displayName = getCountryDisplayName(c);
      return `<button type="button" class="passport-popular-chip passport-picker-chip${isSelected ? ' active' : ''}" data-code="${escapeHtml(c.code)}">${escapeHtml(c.flag || '🌍')} <span>${escapeHtml(displayName)}</span></button>`;
    })
    .join('');

  const renderListItems = (query = '') => {
    const q = String(query || '').trim().toLowerCase();
    const filtered = supportedCountries.filter(c => {
      if (!q) return true;
      const trName = String(c.name || '').toLocaleLowerCase('tr');
      const enName = String(c.nameEn || '').toLowerCase();
      const code = String(c.code || '').toLowerCase();
      return trName.includes(q) || enName.includes(q) || code.includes(q);
    });

    return filtered
      .map(c => {
        const isSelected = c.code === activeCode;
        const displayName = getCountryDisplayName(c);
        return `
          <button type="button" class="passport-picker-item${isSelected ? ' active' : ''}" data-code="${escapeHtml(c.code)}">
            <span class="passport-picker-flag">${escapeHtml(c.flag || '🌍')}</span>
            <span class="passport-picker-name">${escapeHtml(displayName)}</span>
            <span class="passport-picker-code">${escapeHtml(c.code)}</span>
          </button>
        `;
      })
      .join('');
  };

  overlay.innerHTML = `
    <div class="passport-picker-modal">
      <div class="passport-picker-header">
        <div class="passport-picker-title-wrap">
          <h3 class="passport-picker-title">🛂 ${escapeHtml(t('visa_select_passport_title'))}</h3>
          <p class="passport-picker-desc">${escapeHtml(t('visa_select_passport_desc'))}</p>
        </div>
        <button type="button" id="btn-close-passport-picker" class="passport-picker-close" aria-label="${escapeHtml(lang === 'tr' ? 'Kapat' : 'Close')}">✕</button>
      </div>
      <div class="passport-picker-popular">
        ${popularHtml}
      </div>
      <div class="passport-picker-search-wrap">
        <input type="search" id="passport-picker-search" class="passport-picker-search" placeholder="${escapeHtml(t('visa_select_passport_search'))}" autocomplete="off" />
      </div>
      <div class="passport-picker-list" id="passport-picker-list">
        ${renderListItems('')}
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  let isSelecting = false;

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  };

  const closeModal = () => {
    document.removeEventListener('keydown', onKeyDown);
    if (overlay.isConnected) overlay.remove();
  };

  const handleSelect = async (code) => {
    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized || isSelecting) return;
    isSelecting = true;

    setHomeCountry(normalized);
    if (normalized !== 'TR') {
      await ensureGlobalVisaMatrixLoaded();
    }
    closeModal();
    if (typeof onSelect === 'function') {
      onSelect(normalized);
    }
    window.__refreshMapVisuals?.();
    if (window.__refreshMapStats) {
      window.__refreshMapStats();
    }
  };

  document.addEventListener('keydown', onKeyDown);

  overlay.querySelector('#btn-close-passport-picker')?.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  const searchInput = overlay.querySelector('#passport-picker-search');
  const listEl = overlay.querySelector('#passport-picker-list');

  searchInput?.addEventListener('input', (e) => {
    if (listEl) {
      listEl.innerHTML = renderListItems(e.target.value);
    }
  });

  overlay.querySelector('.passport-picker-popular')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.passport-picker-chip[data-code]');
    if (btn) handleSelect(btn.getAttribute('data-code'));
  });

  listEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.passport-picker-item[data-code]');
    if (btn) handleSelect(btn.getAttribute('data-code'));
  });

  setTimeout(() => searchInput?.focus?.(), 40);
  return overlay;
}
