// PhoneSimulator.js - Clean Interactive Mobile Simulator for Gezgin Web
import { getTheme } from '../utils/theme.js';
import { getLanguage } from '../utils/i18n.js';

export function isDesktopWeb() {
  // If running inside the simulator iframe, it is not desktop host
  if (window.self !== window.top || window.location.search.includes('simulated=1')) {
    return false;
  }
  // Native Capacitor / mobile app detection
  if (window.Capacitor?.isNativePlatform?.() || window.Capacitor?.getPlatform?.() === 'android' || window.Capacitor?.getPlatform?.() === 'ios') {
    return false;
  }
  if (window.location.protocol === 'capacitor:' || window.location.protocol === 'ionic:') {
    return false;
  }
  // Screen width boundary: <= 520px is actual mobile screen
  if (window.innerWidth <= 520) {
    return false;
  }
  // User agent check for mobile phones and tablets (including iPadOS desktop UA & Android tablets)
  const ua = navigator.userAgent || '';
  const isMobileUA = /Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isIPad = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);
  if (isMobileUA || isIPad || isAndroidTablet) {
    return false;
  }
  return true;
}

export function isSimulatorAllowed() {
  if (!isDesktopWeb()) return false;
  const host = window.location.hostname || '';
  const isLocalHost =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.');
  const isDevEnv = Boolean(import.meta?.env?.DEV);
  const hasExplicitSimFlag = window.location.search.includes('devsim=1');
  return isDevEnv || isLocalHost || hasExplicitSimFlag;
}

export function getSimulatorMode() {
  return localStorage.getItem('gv_simulator_mode') || 'fullscreen';
}

export function setSimulatorMode(mode) {
  localStorage.setItem('gv_simulator_mode', mode);
}

export function getSimulatorScaleMode() {
  return localStorage.getItem('gv_simulator_scale') || 'fit';
}

export function setSimulatorScaleMode(scaleMode) {
  localStorage.setItem('gv_simulator_scale', scaleMode);
}

// Floating button displayed on desktop when in fullscreen mode
export function renderSimulatorSwitcherButton() {
  if (!isSimulatorAllowed()) return;
  if (window.location.search.includes('simulated=1')) return;

  let btn = document.getElementById('floating-sim-switch-pill');
  if (!btn) {
    const isTr = getLanguage() === 'tr';
    btn = document.createElement('button');
    btn.id = 'floating-sim-switch-pill';
    btn.className = 'floating-sim-switch-pill';
    btn.type = 'button';
    btn.innerHTML = `
      <span class="sim-pill-icon">📱</span>
      <span class="sim-pill-label">${isTr ? 'Mobil Görünüm' : 'Mobile View'}</span>
    `;
    btn.title = isTr ? 'Mobil Telefon Çerçevesine Geç (390×844)' : 'Switch to Mobile Frame (390×844)';
    btn.addEventListener('click', () => {
      setSimulatorMode('phone');
      window.location.reload();
    });
  }

  const topGroup = document.querySelector('.floating-top-right-group');
  if (topGroup) {
    if (btn.parentNode !== topGroup) {
      topGroup.insertBefore(btn, topGroup.firstChild);
    }
  } else if (!btn.parentNode) {
    document.body.appendChild(btn);
  }
}

/**
 * Initializes the Phone Simulator if conditions are met.
 * If user selected 'phone' mode on desktop, runs the Phone Simulator studio.
 * Otherwise runs standard fullscreen map with a switcher button available.
 */
export function initPhoneSimulator() {
  // If running inside simulated iframe or on mobile phone, do NOT run simulator
  if (window.location.search.includes('simulated=1')) {
    document.body.classList.add('is-simulated-screen');
    return false;
  }

  if (!isSimulatorAllowed()) {
    return false;
  }

  const mode = getSimulatorMode();
  if (mode === 'phone') {
    renderPhoneSimulatorStudio();
    return true;
  }

  // Running in desktop fullscreen: mount switcher button
  renderSimulatorSwitcherButton();
  return false;
}

function renderPhoneSimulatorStudio() {
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
  document.body.classList.add('sim-studio-active');

  const appRoot = document.getElementById('app');
  if (appRoot) {
    appRoot.style.display = 'none';
  }

  // Studio Container
  const studio = document.createElement('div');
  studio.id = 'phone-simulator-studio';
  studio.className = 'phone-simulator-studio';

  // Build iframe URL with ?simulated=1
  const simUrl = new URL(window.location.href);
  simUrl.searchParams.set('simulated', '1');
  const iframeSrc = simUrl.toString();

  // Current scale mode
  let currentScaleMode = getSimulatorScaleMode();
  const isTr = getLanguage() === 'tr';

  // HTML Structure
  studio.innerHTML = `
    <!-- Top Floating Studio Control Bar -->
    <header class="sim-control-bar">
      <div class="sim-bar-left">
        <img src="./favicon.png" alt="Gezgin Logo" class="sim-brand-icon-img" onerror="this.outerHTML='<span class=\'sim-brand-icon\'>🧭</span>'" />
        <div class="sim-brand-text">
          <span class="sim-brand-title">Gezgin</span>
          <span class="sim-badge-screen">${isTr ? 'Mobil Önizleme' : 'Mobile Preview'} • 390 × 844 px</span>
        </div>
      </div>

      <div class="sim-bar-center">
        <div class="sim-segmented-control">
          <button id="sim-mode-phone-btn" class="sim-segment-btn active" title="${isTr ? 'Mobil telefon çerçevesi' : 'Mobile phone frame'}">
            <span class="sim-btn-icon">📱</span> ${isTr ? 'Mobil Çerçeve' : 'Mobile Frame'}
          </button>
          <button id="sim-mode-fullscreen-btn" class="sim-segment-btn" title="${isTr ? 'Masaüstü tam ekran harita görünümü' : 'Desktop fullscreen map view'}">
            <span class="sim-btn-icon">🖥️</span> ${isTr ? 'Masaüstü Tam Ekran' : 'Desktop Fullscreen'}
          </button>
        </div>
      </div>

      <div class="sim-bar-right">
        <div class="sim-segmented-control sim-scale-control">
          <button id="sim-scale-fit-btn" class="sim-segment-btn ${currentScaleMode === 'fit' ? 'active' : ''}" title="${isTr ? 'Ekrana göre otomatik sığdır' : 'Auto-fit to screen'}">
            <span class="sim-btn-icon">📐</span> ${isTr ? 'Sığdır' : 'Fit'} <span id="sim-scale-percent-badge" class="sim-scale-badge">--%</span>
          </button>
          <button id="sim-scale-100-btn" class="sim-segment-btn ${currentScaleMode === '100' ? 'active' : ''}" title="${isTr ? 'Gerçek 1:1 piksel boyutu' : 'Actual 1:1 pixel size'}">
            <span class="sim-btn-icon">🔍</span> ${isTr ? '%100' : '100%'}
          </button>
        </div>

        <button id="sim-reload-btn" class="sim-icon-btn" title="${isTr ? 'Uygulamayı Yeniden Yükle' : 'Reload App'}">
          <span class="sim-btn-icon">🔄</span>
        </button>
      </div>
    </header>

    <!-- Center Stage / Phone Viewport -->
    <main class="sim-viewport-stage">
      <div id="sim-phone-wrapper" class="sim-phone-wrapper">
        <!-- Clean Smartphone Frame -->
        <div class="sim-clean-phone-frame">
          <!-- Subtle top speaker slit in bezel -->
          <div class="sim-top-speaker-notch"></div>
          
          <!-- Screen container: exact 390x844 mobile resolution -->
          <div class="sim-screen-container">
            <iframe id="sim-app-iframe" class="sim-app-iframe" src="${iframeSrc}" title="${isTr ? 'Gezgin Mobil Uygulama' : 'Gezgin Mobile App'}"></iframe>
          </div>

          <!-- Subtle bottom home bar -->
          <div class="sim-bottom-home-pill"></div>
        </div>
      </div>
    </main>
  `;

  document.body.appendChild(studio);

  // Setup DOM references & Event Listeners
  const phoneWrapper = document.getElementById('sim-phone-wrapper');
  const scalePercentBadge = document.getElementById('sim-scale-percent-badge');
  const fitBtn = document.getElementById('sim-scale-fit-btn');
  const scale100Btn = document.getElementById('sim-scale-100-btn');
  const reloadBtn = document.getElementById('sim-reload-btn');
  const fullscreenBtn = document.getElementById('sim-mode-fullscreen-btn');
  const iframe = document.getElementById('sim-app-iframe');

  // Dynamic Scaling calculation: calculates fitScale so the entire 398x852 frame is visible
  function applyScaling() {
    if (!phoneWrapper) return;

    const FRAME_WIDTH = 406;
    const FRAME_HEIGHT = 860;
    const TOP_BAR_HEIGHT = 56;
    const PADDING_V = 32;
    const PADDING_H = 32;

    const availH = window.innerHeight - TOP_BAR_HEIGHT - PADDING_V;
    const availW = window.innerWidth - PADDING_H;

    const scaleH = availH / FRAME_HEIGHT;
    const scaleW = availW / FRAME_WIDTH;
    const fitScale = Math.min(1, Math.min(scaleH, scaleW));

    if (currentScaleMode === 'fit') {
      const activeScale = Math.max(0.35, fitScale);
      phoneWrapper.style.transform = `scale(${activeScale})`;
      phoneWrapper.style.transformOrigin = 'center center';
      if (scalePercentBadge) {
        scalePercentBadge.textContent = `${Math.round(activeScale * 100)}%`;
      }
    } else {
      phoneWrapper.style.transform = 'scale(1)';
      phoneWrapper.style.transformOrigin = 'center top';
      if (scalePercentBadge) {
        scalePercentBadge.textContent = '100%';
      }
    }
  }

  applyScaling();
  window.addEventListener('resize', applyScaling);

  // Controls Handlers
  fitBtn?.addEventListener('click', () => {
    currentScaleMode = 'fit';
    setSimulatorScaleMode('fit');
    fitBtn.classList.add('active');
    scale100Btn?.classList.remove('active');
    applyScaling();
  });

  scale100Btn?.addEventListener('click', () => {
    currentScaleMode = '100';
    setSimulatorScaleMode('100');
    scale100Btn.classList.add('active');
    fitBtn?.classList.remove('active');
    applyScaling();
  });

  reloadBtn?.addEventListener('click', () => {
    if (iframe) {
      reloadBtn.style.transform = 'rotate(360deg)';
      reloadBtn.style.transition = 'transform 0.4s ease';
      setTimeout(() => {
        reloadBtn.style.transform = '';
        reloadBtn.style.transition = '';
      }, 400);
      iframe.src = iframeSrc;
    }
  });

  fullscreenBtn?.addEventListener('click', () => {
    setSimulatorMode('fullscreen');
    window.location.reload();
  });

  // Sync theme
  const theme = getTheme();
  studio.setAttribute('data-sim-theme', theme || 'dark');
}
