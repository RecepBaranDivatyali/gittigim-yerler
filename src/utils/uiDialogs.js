// uiDialogs.js - Non-blocking in-app toast notifications and accessible confirmation dialogs
import { getLanguage } from './i18n.js';

let activeToastTimer = null;

function escapeText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Shows a subtle floating toast banner without blocking the UI thread.
 * Safe no-op in Node.js / headless test environments without a DOM.
 */
export function showAppToast(message, { type = 'info', duration = 3400 } = {}) {
  if (typeof document === 'undefined' || !document.body) return;
  const text = String(message ?? '').trim();
  if (!text) return;

  const existing = document.getElementById('roamo-app-toast');
  if (existing) existing.remove();
  if (activeToastTimer) {
    clearTimeout(activeToastTimer);
    activeToastTimer = null;
  }

  const toast = document.createElement('div');
  toast.id = 'roamo-app-toast';
  toast.className = 'roamo-app-toast';
  toast.setAttribute('data-toast-type', type);
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = text;
  document.body.appendChild(toast);

  // Trigger transition on next frame
  requestAnimationFrame(() => {
    toast.classList.add('is-visible');
  });

  activeToastTimer = setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 240);
    activeToastTimer = null;
  }, Math.max(1200, Number(duration) || 3400));
}

/**
 * Displays an accessible in-app confirmation dialog returning Promise<boolean>.
 * Replaces blocking browser confirm() dialogs across mobile WebViews and Web.
 */
export function showConfirmDialog({
  title = '',
  message = '',
  confirmText = '',
  cancelText = '',
  danger = false
} = {}) {
  if (typeof document === 'undefined' || !document.body) {
    return Promise.resolve(false);
  }

  const lang = getLanguage();
  const isTr = lang === 'tr';
  const resolvedTitle = title || (danger
    ? (isTr ? 'Onay Gerekli' : 'Confirmation Required')
    : (isTr ? 'Emin misiniz?' : 'Are you sure?'));
  const resolvedConfirm = confirmText || (isTr ? 'Onayla' : 'Confirm');
  const resolvedCancel = cancelText || (isTr ? 'Vazgeç' : 'Cancel');

  const existing = document.querySelector('.roamo-confirm-overlay');
  if (existing) existing.remove();

  return new Promise((resolve) => {
    let settled = false;
    const overlay = document.createElement('div');
    overlay.className = 'roamo-confirm-overlay';
    overlay.setAttribute('role', 'alertdialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'roamo-confirm-title');
    overlay.setAttribute('aria-describedby', 'roamo-confirm-message');

    overlay.innerHTML = `
      <div class="roamo-confirm-dialog ${danger ? 'is-danger' : ''}">
        <h3 id="roamo-confirm-title" class="roamo-confirm-title">${escapeText(resolvedTitle)}</h3>
        <p id="roamo-confirm-message" class="roamo-confirm-message">${escapeText(message)}</p>
        <div class="roamo-confirm-actions">
          <button type="button" id="roamo-confirm-cancel-btn" class="roamo-confirm-btn is-cancel close-btn">${escapeText(resolvedCancel)}</button>
          <button type="button" id="roamo-confirm-ok-btn" class="roamo-confirm-btn ${danger ? 'is-danger' : 'is-primary'}">${escapeText(resolvedConfirm)}</button>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKeyDown, true);
      overlay.classList.remove('is-visible');
      setTimeout(() => {
        if (overlay.parentNode) overlay.remove();
      }, 150);
      resolve(Boolean(result));
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cleanup(false);
      }
    };

    overlay.querySelector('#roamo-confirm-cancel-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      cleanup(false);
    });
    overlay.querySelector('#roamo-confirm-ok-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      cleanup(true);
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cleanup(false);
    });
    document.addEventListener('keydown', onKeyDown, true);

    document.body.appendChild(overlay);
    requestAnimationFrame(() => {
      overlay.classList.add('is-visible');
      overlay.querySelector('#roamo-confirm-cancel-btn')?.focus?.();
    });
  });
}
