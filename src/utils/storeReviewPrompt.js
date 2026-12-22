/**
 * Smart Happy-Moment Store Rating Prompt
 * Shows a non-intrusive in-app rating prompt after meaningful travel milestones
 * and routes users to the exact store they installed from.
 */

import { detectInstallEnvironment, trackEvent } from '../services/analyticsService.js';
import { getLanguage, t } from './i18n.js';
import { escapeHtml } from './security.js';

export const STORE_REVIEW_STORAGE_KEY = 'gv_store_review_prompt_v1';

const FOURTEEN_DAYS_MS = 14 * 86400 * 1000;

const STORE_REVIEW_URLS = {
  google_play: 'https://play.google.com/store/apps/details?id=com.gittigimyerler.app',
  huawei_appgallery: 'https://appgallery.huawei.com/app/C119214467',
  ios_app_store: 'https://apps.apple.com/app/id6819730129?action=write-review',
  apple_app_store: 'https://apps.apple.com/app/id6819730129?action=write-review',
  web: 'https://play.google.com/store/apps/details?id=com.gittigimyerler.app'
};

const BLOCKING_OVERLAY_SELECTOR = [
  '.login-overlay',
  '.passport-modal-overlay',
  '.poster-modal-overlay',
  '#privacy-consent-overlay',
  '.roamo-confirm-overlay'
].join(', ');

let shownInSession = false;

function trWithFallback(key, fallbackEn, fallbackTr) {
  const translated = t(key);
  if (translated && translated !== key) {
    return translated;
  }
  return getLanguage() === 'tr' ? fallbackTr : fallbackEn;
}

function readPromptState(storage) {
  try {
    return storage?.getItem?.(STORE_REVIEW_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function writePromptState(storage, value) {
  try {
    storage?.setItem?.(STORE_REVIEW_STORAGE_KEY, value);
  } catch {}
}

/**
 * Resolves the store review URL for the given install environment or source string.
 * @param {string | { install_source?: string, installSource?: string }} [env]
 * @returns {string}
 */
export function getStoreReviewUrl(env = detectInstallEnvironment()) {
  let source = '';
  if (typeof env === 'string') {
    source = env.trim();
  } else if (env && typeof env === 'object') {
    source = String(env.install_source || env.installSource || '').trim();
  }
  return Object.hasOwn(STORE_REVIEW_URLS, source) ? STORE_REVIEW_URLS[source] : STORE_REVIEW_URLS.web;
}

/**
 * Determines whether the user is eligible to see the store rating prompt.
 * @param {{ visitedCountries?: number, earnedMedals?: number, now?: number, storage?: Storage | null }} [options]
 * @returns {boolean}
 */
export function isEligibleForStoreReview({
  visitedCountries = 0,
  earnedMedals = 0,
  now = Date.now(),
  storage = typeof localStorage !== 'undefined' ? localStorage : null
} = {}) {
  const hasMilestone = Number(visitedCountries) >= 5 || Number(earnedMedals) >= 3;
  if (!hasMilestone) return false;

  const stored = readPromptState(storage);
  if (!stored) return true;
  if (stored === 'rated' || stored === 'dismissed') return false;
  if (stored.startsWith('later2:')) return false;

  if (stored.startsWith('later:')) {
    const rawTs = stored.slice('later:'.length);
    const ts = Number.parseInt(rawTs, 10);
    if (!Number.isFinite(ts)) return false;
    return (now - ts) >= FOURTEEN_DAYS_MS;
  }

  return true;
}

/**
 * Displays a non-intrusive bottom card asking happy travelers for a store review.
 * Safe no-op in Node/SSR and when modals or cooldowns apply.
 * @param {{ visitedCountries?: number, earnedMedals?: number }} [stats]
 * @returns {boolean}
 */
export function maybeShowStoreReviewPrompt({ visitedCountries = 0, earnedMedals = 0 } = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !document.body) {
    return false;
  }
  if (shownInSession || document.querySelector('.roamo-review-prompt-card')) {
    return false;
  }
  if (document.querySelector(BLOCKING_OVERLAY_SELECTOR)) {
    return false;
  }

  const storage = typeof localStorage !== 'undefined' ? localStorage : null;
  if (!isEligibleForStoreReview({ visitedCountries, earnedMedals, storage })) {
    return false;
  }

  shownInSession = true;

  const title = trWithFallback(
    'reviewPromptTitle',
    'Enjoying Roamo?',
    'Roamo hoşuna gidiyor mu?'
  );
  const desc = trWithFallback(
    'reviewPromptDesc',
    'A quick store rating helps more travelers discover the app.',
    'Kısa bir puanlama daha fazla gezginin uygulamayı keşfetmesine yardımcı olur.'
  );
  const rateLabel = trWithFallback('reviewPromptRate', 'Rate', 'Puan Ver');
  const laterLabel = trWithFallback('reviewPromptLater', 'Later', 'Daha Sonra');
  const closeLabel = getLanguage() === 'tr' ? 'Kapat' : 'Close';

  const card = document.createElement('div');
  card.className = 'roamo-review-prompt-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-live', 'polite');
  card.innerHTML = `
    <button type="button" class="roamo-review-prompt-close" aria-label="${escapeHtml(closeLabel)}">&times;</button>
    <div class="roamo-review-prompt-body">
      <div class="roamo-review-prompt-title">${escapeHtml(title)}</div>
      <div class="roamo-review-prompt-desc">${escapeHtml(desc)}</div>
    </div>
    <div class="roamo-review-prompt-actions">
      <button type="button" class="roamo-review-prompt-rate">${escapeHtml(rateLabel)}</button>
      <button type="button" class="roamo-review-prompt-later">${escapeHtml(laterLabel)}</button>
    </div>
  `;

  const removeCard = () => {
    if (card.parentNode) card.remove();
  };

  card.querySelector('.roamo-review-prompt-rate')?.addEventListener('click', () => {
    writePromptState(storage, 'rated');
    const url = getStoreReviewUrl();
    void trackEvent('store_review_prompt', { action: 'rate', url });
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {}
    removeCard();
  });

  card.querySelector('.roamo-review-prompt-later')?.addEventListener('click', () => {
    const prev = readPromptState(storage);
    const nextValue = prev && prev.startsWith('later:')
      ? `later2:${Date.now()}`
      : `later:${Date.now()}`;
    writePromptState(storage, nextValue);
    void trackEvent('store_review_prompt', { action: 'later' });
    removeCard();
  });

  card.querySelector('.roamo-review-prompt-close')?.addEventListener('click', () => {
    writePromptState(storage, 'dismissed');
    void trackEvent('store_review_prompt', { action: 'dismiss' });
    removeCard();
  });

  document.body.appendChild(card);
  return true;
}
