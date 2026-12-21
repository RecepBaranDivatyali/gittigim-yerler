// PrivacyConsentModal.js - İlk Açılış Gizlilik ve Veri Güvenliği Onayı (Huawei Rule 7.5 & App Store Compliance)
import { getLanguage } from '../utils/i18n.js';

const pendingConsentCallbacks = [];
const strictConsentListeners = [];

const isNative = () => typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

export function hasPrivacyConsent() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('gv_privacy_agreed') === '1';
  } catch {
    return false;
  }
}

/**
 * Fires immediately if user already accepted privacy consent; otherwise waits strictly
 * until the user explicitly taps the accept button (both Web and Native).
 */
export function onPrivacyConsentAccepted(callback) {
  if (typeof callback !== 'function') return;
  if (hasPrivacyConsent()) {
    try { callback(); } catch {}
    return;
  }
  strictConsentListeners.push(callback);
}

function bindPrivacyBarActions(overlay) {
  const btnRead = overlay.querySelector('#btn-read-privacy-doc');
  if (btnRead) {
    btnRead.addEventListener('click', () => {
      window.open('https://gittigim-yerler.vercel.app/privacy.html', '_blank', 'noopener,noreferrer');
    });
  }

  const btnAccept = overlay.querySelector('#btn-accept-privacy-consent');
  if (btnAccept) {
    btnAccept.addEventListener('click', () => {
      try {
        localStorage.setItem('gv_privacy_agreed', '1');
      } catch {}
      while (strictConsentListeners.length > 0) {
        const listener = strictConsentListeners.shift();
        try { listener(); } catch {}
      }
      overlay.style.opacity = '0';
      overlay.style.transition = 'opacity 0.2s ease';
      setTimeout(() => {
        overlay.remove();
        while (pendingConsentCallbacks.length > 0) {
          const cb = pendingConsentCallbacks.shift();
          try { cb(); } catch {}
        }
      }, 200);
    });
  }
}

export function checkPrivacyConsent(onAccepted) {
  try {
    if (localStorage.getItem('gv_privacy_agreed') === '1') {
      if (typeof onAccepted === 'function') onAccepted();
      return;
    }
  } catch {
    if (typeof onAccepted === 'function') onAccepted();
    return;
  }

  const nativeMode = isNative();

  if (nativeMode) {
    if (typeof onAccepted === 'function') {
      pendingConsentCallbacks.push(onAccepted);
    }
  } else if (typeof onAccepted === 'function') {
    // Web'de engellemesiz şerit gösterildiği için onboarding ipucu beklemeden çalışabilir
    try { onAccepted(); } catch {}
  }

  if (document.getElementById('privacy-consent-overlay')) {
    return;
  }

  const lang = getLanguage();
  const isTr = lang === 'tr';

  const overlay = document.createElement('div');
  overlay.id = 'privacy-consent-overlay';

  if (!nativeMode) {
    overlay.className = 'web-privacy-bar';
    overlay.setAttribute('data-variant', 'web-bar');
    overlay.setAttribute('role', 'region');
    overlay.setAttribute('aria-label', isTr ? 'Gizlilik ve Analitik Bildirimi' : 'Privacy & Analytics Notice');
    overlay.innerHTML = `
      <p class="web-privacy-bar-text">
        ${isTr
          ? '🛡️ Reklamsız & gizli: Roamo yalnızca anonim Firebase Analytics (reklamsız/IDFA\'sız) kullanır; haritan giriş yapana kadar cihazında kalır.'
          : '🛡️ Ad-free & private: Roamo uses anonymous Firebase Analytics (no IDFA or ads) and saves your map locally until you sign in.'}
      </p>
      <div class="web-privacy-bar-actions">
        <button type="button" id="btn-read-privacy-doc" class="web-privacy-link-btn">
          ${isTr ? 'Gizlilik Politikası ↗' : 'Privacy Policy ↗'}
        </button>
        <button type="button" id="btn-accept-privacy-consent" class="web-privacy-accept-btn">
          ${isTr ? 'Tamam' : 'Got it'}
        </button>
      </div>
    `;

    document.body.appendChild(overlay);
    bindPrivacyBarActions(overlay);
    return;
  }

  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(11, 17, 32, 0.92);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    z-index: 20000;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: max(16px, env(safe-area-inset-top, 16px)) 16px max(16px, env(safe-area-inset-bottom, 16px)) 16px;
    animation: fadeIn 0.3s ease;
  `;

  overlay.innerHTML = `
    <div style="
      background: #1e293b;
      border: 1px solid rgba(59, 130, 246, 0.3);
      border-radius: 24px;
      width: min(460px, 94vw);
      margin: auto;
      padding: 28px 24px;
      text-align: center;
      box-shadow: 0 25px 70px -15px rgba(0, 0, 0, 0.85);
      position: relative;
      color: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    ">
      <div style="font-size: 3rem; margin-bottom: 12px; line-height: 1;">🛡️</div>
      <h2 style="font-size: 1.3rem; font-weight: 800; color: #60a5fa; margin-bottom: 10px; letter-spacing: -0.01em;">
        ${isTr ? 'Gizlilik ve Veri Güvenliği' : 'Privacy & Data Protection'}
      </h2>
      <p style="font-size: 0.88rem; color: #94a3b8; line-height: 1.55; margin-bottom: 18px; text-align: left;">
        ${isTr
          ? 'Roamo: Seyahat Haritası\'na hoş geldiniz! Uygulamamızı kullanırken kişisel gizliliğiniz ve verilerinizin güvenliği en temel önceliğimizdir.'
          : 'Welcome to Roamo: Travel Map! Protecting your personal data and privacy is our highest priority.'}
      </p>

      <div style="
        background: rgba(15, 23, 42, 0.8);
        border: 1px solid rgba(51, 65, 85, 0.7);
        border-radius: 14px;
        padding: 14px 16px;
        text-align: left;
        margin-bottom: 20px;
        font-size: 0.82rem;
        line-height: 1.5;
        color: #cbd5e1;
      ">
        <div style="margin-bottom: 8px; display: flex; align-items: flex-start; gap: 8px;">
          <span style="font-size: 1rem;">☁️</span>
          <span><strong>${isTr ? 'Bulut Senkronizasyonu:' : 'Cloud Sync:'}</strong> ${isTr ? 'Giriş bilgileriniz haritanızı senkronize etmek için Firebase altyapısında şifreli saklanır.' : 'Account data is securely stored with Firebase to sync your travel map.'}</span>
        </div>
        <div style="margin-bottom: 8px; display: flex; align-items: flex-start; gap: 8px;">
          <span style="font-size: 1rem;">🗺️</span>
          <span><strong>${isTr ? 'Harita & Seyahat Verileri:' : 'Map & Travel Data:'}</strong> ${isTr ? 'İşaretlediğiniz ülkeler, şehirler ve notlar yalnızca sizin kontrolünüzde saklanır.' : 'Countries, cities, and notes you mark are stored strictly under your control.'}</span>
        </div>
        <div style="margin-bottom: 8px; display: flex; align-items: flex-start; gap: 8px;">
          <span style="font-size: 1rem;">🔒</span>
          <span><strong>${isTr ? 'Sıfır Reklam & Satış:' : 'No Ads / No Sale:'}</strong> ${isTr ? 'Verileriniz reklam şirketlerine satılmaz ve üçüncü şahıslarla paylaşılmaz.' : 'Your data is never sold to advertisers or shared with third parties.'}</span>
        </div>
        <div style="display: flex; align-items: flex-start; gap: 8px;">
          <span style="font-size: 1rem;">📊</span>
          <span><strong>${isTr ? 'Anonim & Reklamsız Analitik:' : 'Anonymous, Ad-Free Analytics:'}</strong> ${isTr ? 'Roamo yalnızca reklamsız, IDFA/reklam kimliği içermeyen ve uygulamalar arası takip yapmayan anonim Firebase Analytics kullanır; kişisel seyahat notları, fotoğraflar ve e-postalar asla gönderilmez.' : 'Roamo uses only anonymous, ad-free Firebase Analytics with no IDFA or cross-app tracking; personal travel notes, photos, and emails are never sent.'}</span>
        </div>
      </div>

      <div style="margin-bottom: 20px;">
        <button type="button" id="btn-read-privacy-doc" style="
          background: rgba(59, 130, 246, 0.12);
          border: 1px solid rgba(59, 130, 246, 0.35);
          color: #93c5fd;
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        ">
          📄 ${isTr ? 'Gizlilik Politikasını Oku' : 'Read Full Privacy Policy'} ↗
        </button>
      </div>

      <button type="button" id="btn-accept-privacy-consent" style="
        width: 100%;
        padding: 14px 20px;
        border-radius: 14px;
        border: none;
        background: linear-gradient(135deg, #2563eb, #1d4ed8);
        color: #ffffff;
        font-weight: 700;
        font-size: 0.95rem;
        cursor: pointer;
        box-shadow: 0 4px 16px rgba(37, 99, 235, 0.4);
        transition: transform 0.15s, background 0.15s;
      ">
        ✓ ${isTr ? 'Kabul Ediyorum ve Başla' : 'Accept and Continue'}
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
  bindPrivacyBarActions(overlay);
}
