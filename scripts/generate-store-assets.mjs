/**
 * Gezgin — Otomatik Çok Dilli Mağaza Vitrin Görselleri ve Banner Üretici
 * (EN-US + TR-TR | App Store 1290x2796, 1206x2622, iPad 2064x2752 | Google Play 1080x2400, Tablet 1920x1200, Feature Graphic 1024x500)
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const PORT = 4173;
const DIST_DIR = path.resolve('dist');
const METADATA_PATH = path.resolve('store-metadata.json');
const ASSETS_ROOT = path.resolve('store-assets');
const RAW_ROOT = path.join(ASSETS_ROOT, '.temp-raw');

const LOCALES = ['en-US', 'tr-TR'];

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function loadMetadata() {
  if (!fs.existsSync(METADATA_PATH)) {
    throw new Error(`store-metadata.json bulunamadı: ${METADATA_PATH}`);
  }
  return JSON.parse(fs.readFileSync(METADATA_PATH, 'utf8'));
}

function startStaticServer() {
  const server = http.createServer((req, res) => {
    let reqPath = req.url.split('?')[0];
    if (reqPath === '/') reqPath = '/index.html';

    const filePath = path.join(DIST_DIR, reqPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      const indexFile = path.join(DIST_DIR, 'index.html');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(indexFile));
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(fs.readFileSync(filePath));
  });

  return new Promise((resolve) => {
    server.listen(PORT, '127.0.0.1', () => {
      console.log(`[HTTP] Statik sunucu hazır: http://127.0.0.1:${PORT}`);
      resolve(server);
    });
  });
}

// ---------------------------------------------------------------------------
// Mockup HTML Şablonları (iOS Phone, iPad, Android Phone, Android Tablet)
// ---------------------------------------------------------------------------
function renderMockupHtml({ scene, imageBase64, width, height, deviceType, locale }) {
  const langAttr = locale === 'tr-TR' ? 'tr' : 'en';
  const isTabletLandscape = deviceType === 'android-tablet';
  const isIpad = deviceType === 'ios-tablet';
  const isAndroidPhone = deviceType === 'android-phone';
  const isIosMedium = deviceType === 'ios-phone-medium';

  const cfg = (() => {
    if (isTabletLandscape) {
      return {
        badgeFont: '18px',
        badgePad: '7px 18px',
        titleFont: '44px',
        subFont: '20px',
        headTop: '34px',
        headBottom: '18px',
        frameWidth: '1240px',
        frameRadius: '34px',
        frameBorder: '10px',
        statusBarH: '34px',
        statusPadX: '24px',
        timeFont: '15px',
        screenH: '775px',
        homeBarH: '26px',
        indicatorW: '160px',
        indicatorH: '4px'
      };
    }
    if (isIpad) {
      return {
        badgeFont: '28px',
        badgePad: '12px 28px',
        titleFont: '72px',
        subFont: '32px',
        headTop: '95px',
        headBottom: '34px',
        frameWidth: '1520px',
        frameRadius: '52px',
        frameBorder: '14px',
        statusBarH: '46px',
        statusPadX: '34px',
        timeFont: '20px',
        screenH: '2020px',
        homeBarH: '42px',
        indicatorW: '260px',
        indicatorH: '6px'
      };
    }
    if (isAndroidPhone) {
      return {
        badgeFont: '20px',
        badgePad: '8px 20px',
        titleFont: '48px',
        subFont: '22px',
        headTop: '82px',
        headBottom: '22px',
        frameWidth: '790px',
        frameRadius: '44px',
        frameBorder: '9px',
        statusBarH: '42px',
        statusPadX: '28px',
        timeFont: '17px',
        screenH: '1705px',
        homeBarH: '32px',
        indicatorW: '130px',
        indicatorH: '4px'
      };
    }
    if (isIosMedium) {
      return {
        badgeFont: '22px',
        badgePad: '10px 24px',
        titleFont: '56px',
        subFont: '25px',
        headTop: '100px',
        headBottom: '24px',
        frameWidth: '870px',
        frameRadius: '52px',
        frameBorder: '12px',
        statusBarH: '52px',
        statusPadX: '34px',
        timeFont: '20px',
        islandW: '150px',
        islandH: '32px',
        lensSize: '12px',
        screenH: '1855px',
        homeBarH: '40px',
        indicatorW: '150px',
        indicatorH: '5px'
      };
    }
    // ios-phone-large (1290x2796)
    return {
      badgeFont: '24px',
      badgePad: '10px 24px',
      titleFont: '60px',
      subFont: '27px',
      headTop: '110px',
      headBottom: '26px',
      frameWidth: '930px',
      frameRadius: '56px',
      frameBorder: '12px',
      statusBarH: '56px',
      statusPadX: '36px',
      timeFont: '21px',
      islandW: '160px',
      islandH: '34px',
      lensSize: '12px',
      screenH: '1980px',
      homeBarH: '44px',
      indicatorW: '160px',
      indicatorH: '5px'
    };
  })();

  const hasDynamicIsland = deviceType === 'ios-phone-large' || deviceType === 'ios-phone-medium';

  const centerCameraHtml = hasDynamicIsland
    ? `<div class="dynamic-island"><div class="island-lens"></div></div>`
    : isAndroidPhone
      ? `<div class="android-punch-hole"></div>`
      : `<div class="tablet-cam-dot"></div>`;

  return `
<!DOCTYPE html>
<html lang="${langAttr}">
<head>
  <meta charset="UTF-8">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
    body {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #070b14;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      color: #ffffff;
    }
    .bg-canvas {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 15%, #1e293b 0%, #0f172a 50%, #060911 100%);
      z-index: 1;
    }
    .bg-glow-top {
      position: absolute;
      top: -150px;
      left: 50%;
      transform: translateX(-50%);
      width: 950px;
      height: 600px;
      background: radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, rgba(99, 102, 241, 0.12) 45%, transparent 72%);
      filter: blur(60px);
      z-index: 2;
      pointer-events: none;
    }
    .bg-grid-lines {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
      background-size: 80px 80px;
      z-index: 2;
      opacity: 0.7;
      mask-image: radial-gradient(circle at 50% 30%, black 40%, transparent 82%);
      -webkit-mask-image: radial-gradient(circle at 50% 30%, black 40%, transparent 82%);
    }

    .header-zone {
      position: relative;
      z-index: 10;
      width: 90%;
      text-align: center;
      padding-top: ${cfg.headTop};
      padding-bottom: ${cfg.headBottom};
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .badge-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: ${cfg.badgeFont};
      font-weight: 800;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      padding: ${cfg.badgePad};
      border-radius: 999px;
      background: rgba(56, 189, 248, 0.12);
      border: 1.5px solid rgba(56, 189, 248, 0.36);
      color: #38bdf8;
      box-shadow: 0 4px 20px rgba(56, 189, 248, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.2);
      margin-bottom: ${isTabletLandscape ? '10px' : '16px'};
    }
    .scene-title {
      font-size: ${cfg.titleFont};
      font-weight: 900;
      line-height: 1.14;
      letter-spacing: -1px;
      margin-bottom: ${isTabletLandscape ? '8px' : '14px'};
      background: linear-gradient(135deg, #ffffff 42%, #bae6fd 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .scene-sub {
      font-size: ${cfg.subFont};
      font-weight: 600;
      line-height: 1.35;
      color: #94a3b8;
      max-width: 88%;
      letter-spacing: -0.2px;
    }

    .mockup-wrapper {
      position: relative;
      z-index: 10;
      flex: 1;
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      margin-top: ${isTabletLandscape ? '10px' : '18px'};
    }
    .device-frame {
      width: ${cfg.frameWidth};
      background: #000000;
      border: ${cfg.frameBorder} solid #1e293b;
      border-radius: ${cfg.frameRadius};
      position: relative;
      box-shadow:
        0 40px 120px -10px rgba(0, 0, 0, 0.95),
        0 0 60px rgba(56, 189, 248, 0.18),
        inset 0 0 0 1.5px rgba(255, 255, 255, 0.12);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .device-status-bar {
      width: 100%;
      height: ${cfg.statusBarH};
      background: #060911;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 ${cfg.statusPadX};
      flex-shrink: 0;
      z-index: 20;
    }
    .status-time {
      font-size: ${cfg.timeFont};
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.3px;
      min-width: 72px;
      text-align: left;
    }
    .dynamic-island {
      width: ${cfg.islandW || '150px'};
      height: ${cfg.islandH || '32px'};
      background: #0c0f17;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 999px;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding-right: 12px;
      box-shadow: inset 0 0 4px rgba(0,0,0,0.8);
    }
    .island-lens {
      width: ${cfg.lensSize || '12px'};
      height: ${cfg.lensSize || '12px'};
      background: radial-gradient(circle at 35% 35%, #253347 0%, #030712 85%);
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
    .android-punch-hole {
      width: 15px;
      height: 15px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #1e293b 0%, #020617 80%);
      border: 1.5px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 0 4px rgba(0, 0, 0, 0.8);
    }
    .tablet-cam-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: rgba(148, 163, 184, 0.25);
    }
    .status-icons {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 72px;
      justify-content: flex-end;
    }
    .screen-viewport {
      width: 100%;
      height: ${cfg.screenH};
      overflow: hidden;
      background: #090d16;
      flex-shrink: 0;
    }
    .device-screen-img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
      object-position: top;
      background: #090d16;
    }
    .device-home-bar {
      width: 100%;
      height: ${cfg.homeBarH};
      background: #060911;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .home-indicator {
      width: ${cfg.indicatorW};
      height: ${cfg.indicatorH};
      background: rgba(255, 255, 255, 0.42);
      border-radius: 999px;
    }
  </style>
</head>
<body>
  <div class="bg-canvas"></div>
  <div class="bg-glow-top"></div>
  <div class="bg-grid-lines"></div>

  <div class="header-zone">
    <div class="badge-pill">${escapeHtml(scene.eyebrow)}</div>
    <h1 class="scene-title">${escapeHtml(scene.title)}</h1>
    <p class="scene-sub">${escapeHtml(scene.subtitle)}</p>
  </div>

  <div class="mockup-wrapper">
    <div class="device-frame">
      <div class="device-status-bar">
        <div class="status-time">09:41</div>
        ${centerCameraHtml}
        <div class="status-icons">
          <svg width="18" height="12" viewBox="0 0 19 13" fill="none">
            <rect x="0" y="9" width="3" height="4" rx="0.8" fill="#FFFFFF"/>
            <rect x="5" y="6" width="3" height="7" rx="0.8" fill="#FFFFFF"/>
            <rect x="10" y="3" width="3" height="10" rx="0.8" fill="#FFFFFF"/>
            <rect x="15" y="0" width="3" height="13" rx="0.8" fill="#FFFFFF"/>
          </svg>
          <svg width="17" height="12" viewBox="0 0 18 13" fill="none">
            <path d="M9 10.5C9.6 10.5 10.1 11 10.1 11.6C10.1 12.2 9.6 12.7 9 12.7C8.4 12.7 7.9 12.2 7.9 11.6C7.9 11 8.4 10.5 9 10.5Z" fill="#FFFFFF"/>
            <path d="M5.2 8C7.3 6.1 10.7 6.1 12.8 8" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
            <path d="M2 5C6 1.4 12 1.4 16 5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <svg width="24" height="11" viewBox="0 0 25 12" fill="none">
            <rect x="0.75" y="0.75" width="20.5" height="10.5" rx="3.25" stroke="#FFFFFF" stroke-width="1.5"/>
            <rect x="2.5" y="2.5" width="16" height="7" rx="1.8" fill="#FFFFFF"/>
            <path d="M23 4C23.6 4.4 24 5.1 24 6C24 6.9 23.6 7.6 23 8" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </div>
      </div>
      <div class="screen-viewport">
        <img src="${imageBase64}" class="device-screen-img" alt="${escapeHtml(scene.title)}" />
      </div>
      <div class="device-home-bar">
        <div class="home-indicator"></div>
      </div>
    </div>
  </div>
</body>
</html>
`;
}

// Temiz, kalabalıksız Feature Graphic (1024x500) HTML Şablonu
function renderFeatureGraphicHtml({ featureGraphic, iconBase64, phoneBase64, locale }) {
  const langAttr = locale === 'tr-TR' ? 'tr' : 'en';
  return `
<!DOCTYPE html>
<html lang="${langAttr}">
<head>
  <meta charset="UTF-8">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
    body {
      width: 1024px;
      height: 500px;
      overflow: hidden;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #070c18;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #ffffff;
      padding: 42px 62px;
    }
    .bg-layer {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 22% 45%, #1e293b 0%, #0f172a 55%, #060912 100%);
      z-index: 1;
    }
    .bg-glow {
      position: absolute;
      top: -120px;
      left: 60px;
      width: 640px;
      height: 520px;
      background: radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(99, 102, 241, 0.14) 48%, transparent 72%);
      filter: blur(55px);
      z-index: 2;
    }
    .bg-grid {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
      background-size: 52px 52px;
      z-index: 2;
      opacity: 0.6;
    }

    .left-side {
      position: relative;
      z-index: 10;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 18px;
      max-width: 590px;
    }
    .brand-top {
      display: flex;
      align-items: center;
      gap: 20px;
    }
    .brand-icon-box {
      width: 96px;
      height: 96px;
      border-radius: 26px;
      overflow: hidden;
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.65), 0 0 28px rgba(56, 189, 248, 0.32);
      border: 2px solid rgba(255, 255, 255, 0.2);
      flex-shrink: 0;
    }
    .brand-icon-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .fg-badge {
      display: inline-flex;
      align-items: center;
      padding: 7px 16px;
      border-radius: 999px;
      background: rgba(56, 189, 248, 0.15);
      border: 1px solid rgba(56, 189, 248, 0.42);
      color: #38bdf8;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 1.4px;
      text-transform: uppercase;
    }
    .main-title {
      font-size: 46px;
      font-weight: 900;
      line-height: 1.08;
      letter-spacing: -1.2px;
      background: linear-gradient(135deg, #ffffff 42%, #bae6fd 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .subtitle {
      font-size: 19px;
      font-weight: 600;
      line-height: 1.4;
      color: #cbd5e1;
      letter-spacing: -0.2px;
    }

    .right-side {
      position: relative;
      z-index: 10;
      width: 300px;
      height: 480px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 4px;
    }
    .angled-phone {
      width: 268px;
      background: #090d16;
      border: 6px solid #1e293b;
      border-radius: 32px;
      overflow: hidden;
      box-shadow:
        -22px 26px 64px rgba(0, 0, 0, 0.85),
        0 0 42px rgba(56, 189, 248, 0.22),
        inset 0 0 0 1px rgba(255, 255, 255, 0.15);
      transform: rotate(-6deg) translateY(24px);
    }
    .angled-phone img {
      width: 100%;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>
  <div class="bg-layer"></div>
  <div class="bg-glow"></div>
  <div class="bg-grid"></div>

  <div class="left-side">
    <div class="brand-top">
      <div class="brand-icon-box">
        <img src="${iconBase64}" alt="Gezgin Logo" />
      </div>
      <div class="fg-badge">${escapeHtml(featureGraphic.badge)}</div>
    </div>
    <h1 class="main-title">${escapeHtml(featureGraphic.title)}</h1>
    <p class="subtitle">${escapeHtml(featureGraphic.subtitle)}</p>
  </div>

  <div class="right-side">
    <div class="angled-phone">
      <img src="${phoneBase64}" alt="Gezgin App Preview" />
    </div>
  </div>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Demo Verisi (EN-US & TR-TR)
// ---------------------------------------------------------------------------
function buildDemoStorage(locale) {
  const isTr = locale === 'tr-TR';
  const lang = isTr ? 'tr' : 'en';

  const profile = isTr
    ? {
        username: 'Baran Gezgin',
        displayName: 'Baran Gezgin',
        avatar: '🧭',
        bio: 'Dünyayı geziyor, anılar biriktiriyorum ✈️',
        isGuest: true
      }
    : {
        username: 'Alex Rivera',
        displayName: 'Alex Rivera',
        avatar: '🧭',
        bio: 'Mapping every border and collecting memories ✈️',
        isGuest: true
      };

  const turkeyVisits = {
    '34': { status: 'visited', rating: 5, date: '2024-05-10', notes: isTr ? 'Boğaz manzarası ve Tarihi Yarımada.' : 'Bosphorus & Historic Peninsula.', expenses: [{ amount: 1450, currency: 'TRY', category: 'food', note: 'Dinner' }] },
    '06': { status: 'visited', rating: 5, date: '2023-10-29', notes: isTr ? 'Anıtkabir ziyareti.' : 'Anitkabir visit.' },
    '35': { status: 'visited', rating: 5, date: '2024-07-15', notes: isTr ? 'Kordon boyu ve Alsancak.' : 'Kordon promenade.' },
    '07': { status: 'visited', rating: 5, date: '2024-08-20', notes: isTr ? 'Kaleiçi ve Kaş plajları.' : 'Kaleici & Kas coast.' },
    '48': { status: 'visited', rating: 5, date: '2024-09-05', notes: isTr ? 'Ölüdeniz ve Fethiye koyları.' : 'Oludeniz lagoons.' },
    '16': { status: 'visited', rating: 4, date: '2023-12-12', notes: isTr ? 'Uludağ ve tarihi çarşı.' : 'Uludag mountain.' },
    '50': { status: 'visited', rating: 5, date: '2024-04-18', notes: isTr ? 'Kapadokya balon turu.' : 'Cappadocia hot air balloons.', expenses: [{ amount: 5500, currency: 'TRY', category: 'activity', note: 'Balloon Flight' }] },
    '61': { status: 'visited', rating: 4, date: '2024-06-22', notes: isTr ? 'Sümela ve Uzungöl.' : 'Sumela & Uzungol.' },
    '01': { status: 'visited', rating: 4, date: '2024-03-10', notes: isTr ? 'Taşköprü ve lezzet durakları.' : 'Taskopru.' },
    '09': { status: 'visited', rating: 5, date: '2024-07-22', notes: isTr ? 'Kuşadası ve Didim.' : 'Kusadasi.' },
    '26': { status: 'visited', rating: 5, date: '2024-04-02', notes: isTr ? 'Odunpazarı ve Porsuk.' : 'Odunpazari.' },
    '42': { status: 'visited', rating: 4, date: '2023-11-18', notes: isTr ? 'Mevlana Müzesi.' : 'Mevlana Museum.' },
    '55': { status: 'visited', rating: 4, date: '2024-06-14', notes: isTr ? 'Karadeniz sahili.' : 'Black Sea coast.' },
    '33': { status: 'visited', rating: 4, date: '2024-08-03', notes: isTr ? 'Kızkalesi.' : 'Kizkalesi.' },
    '21': { status: 'wishlist', notes: isTr ? 'Sonbahar rotası' : 'Autumn trip' },
    '65': { status: 'wishlist', notes: isTr ? 'Van Gölü ekspresi' : 'Lake Van trip' }
  };

  const worldVisits = {
    TR: { status: 'visited', rating: 5, date: '2024-05-10', notes: isTr ? 'Türkiye turu' : 'Istanbul & Cappadocia' },
    US: { status: 'visited', rating: 5, date: '2024-07-20', notes: 'New York & California', expenses: [{ amount: 680, currency: 'USD', category: 'stay', note: 'Manhattan Hotel' }, { amount: 210, currency: 'USD', category: 'activity', note: 'Broadway' }] },
    'US::New York': { status: 'visited', rating: 5, date: '2024-07-20', notes: 'Manhattan & Brooklyn' },
    'US::Pennsylvania': { status: 'visited', rating: 4, date: '2024-07-24', notes: 'Philadelphia' },
    'US::Massachusetts': { status: 'visited', rating: 5, date: '2024-07-27', notes: 'Boston Freedom Trail' },
    'US::Virginia': { status: 'visited', rating: 4, date: '2024-08-02', notes: 'Shenandoah' },
    'US::North Carolina': { status: 'visited', rating: 5, date: '2024-08-05', notes: 'Blue Ridge' },
    'US::Ohio': { status: 'visited', rating: 4, date: '2024-06-12', notes: 'Columbus' },
    'US::Michigan': { status: 'visited', rating: 4, date: '2024-06-15', notes: 'Great Lakes' },
    'US::California': { status: 'visited', rating: 5, date: '2023-09-10', notes: 'San Francisco & Big Sur' },
    'US::Florida': { status: 'visited', rating: 5, date: '2024-02-10', notes: 'Miami & Key West' },
    'US::Texas': { status: 'visited', rating: 4, date: '2023-11-18', notes: 'Austin' },
    'US::Illinois': { status: 'visited', rating: 5, date: '2024-05-03', notes: 'Chicago' },
    'US::Maine': { status: 'wishlist', notes: 'Acadia National Park' },
    'US::Vermont': { status: 'wishlist', notes: 'Autumn foliage' },
    IT: { status: 'visited', rating: 5, date: '2024-06-15', notes: 'Rome & Florence', expenses: [{ amount: 420, currency: 'EUR', category: 'stay', note: 'Rome Hotel' }, { amount: 180, currency: 'EUR', category: 'food', note: 'Trastevere' }] },
    FR: { status: 'visited', rating: 5, date: '2023-11-04', notes: 'Paris & Nice', expenses: [{ amount: 390, currency: 'EUR', category: 'stay', note: 'Montmartre' }] },
    ES: { status: 'visited', rating: 5, date: '2024-02-14', notes: 'Barcelona & Madrid', expenses: [{ amount: 310, currency: 'EUR', category: 'stay', note: 'Barcelona' }] },
    DE: { status: 'visited', rating: 4, date: '2023-09-18', notes: 'Berlin & Munich', expenses: [{ amount: 260, currency: 'EUR', category: 'transport', note: 'ICE Rail' }] },
    GB: { status: 'visited', rating: 5, date: '2024-04-06', notes: 'London & Edinburgh' },
    GR: { status: 'visited', rating: 5, date: '2024-08-10', notes: 'Athens & Santorini', expenses: [{ amount: 360, currency: 'EUR', category: 'stay', note: 'Santorini' }] },
    JP: { status: 'visited', rating: 5, date: '2024-03-25', notes: 'Tokyo & Kyoto', expenses: [{ amount: 55000, currency: 'JPY', category: 'transport', note: 'Shinkansen' }] },
    EG: { status: 'visited', rating: 5, date: '2024-01-12', notes: 'Giza & Cairo', expenses: [{ amount: 240, currency: 'USD', category: 'activity', note: 'Pyramids Tour' }] },
    NO: { status: 'visited', rating: 5, date: '2024-01-28', notes: 'Tromso Aurora', expenses: [{ amount: 520, currency: 'EUR', category: 'activity', note: 'Aurora Safari' }] },
    BR: { status: 'visited', rating: 4, date: '2023-05-02', notes: 'Rio de Janeiro', expenses: [{ amount: 340, currency: 'USD', category: 'stay', note: 'Copacabana' }] },
    NL: { status: 'visited', rating: 5, date: '2023-10-15', notes: 'Amsterdam canals' },
    CA: { status: 'visited', rating: 5, date: '2023-08-22', notes: 'Vancouver & Banff' },
    AU: { status: 'wishlist', notes: 'Sydney & Great Barrier Reef' },
    IS: { status: 'wishlist', notes: 'Ring Road' }
  };

  const userVisas = [
    {
      id: 'visa_schengen_demo',
      visaType: 'schengen',
      countryCode: 'FR',
      visaNo: 'FRA20249182',
      entries: 'mult',
      validFrom: '2024-01-15',
      validUntil: '2027-01-15',
      durationDays: '90',
      notes: isTr ? 'Çok girişli Schengen vizesi' : 'Multiple-entry Schengen visa'
    },
    {
      id: 'visa_japan_demo',
      visaType: 'japan',
      countryCode: 'JP',
      visaNo: 'JPN20244410',
      entries: 'mult',
      validFrom: '2024-03-01',
      validUntil: '2027-03-01',
      durationDays: '30',
      notes: isTr ? 'Çok girişli Japonya vizesi' : 'Multiple-entry Japan visa'
    }
  ];

  const savedFriends = [
    {
      id: 'friend_demo_1',
      username: isTr ? 'Merve Kaya' : 'Sam Taylor',
      avatar: '🧳',
      data: {
        worldVisits: {
          TR: { status: 'visited' },
          IT: { status: 'visited' },
          FR: { status: 'visited' },
          GB: { status: 'visited' },
          PT: { status: 'visited' },
          TH: { status: 'visited' },
          JP: { status: 'visited' },
          CA: { status: 'visited' },
          MA: { status: 'visited' }
        },
        turkeyVisits: {
          '34': { status: 'visited' },
          '35': { status: 'visited' },
          '07': { status: 'visited' },
          '50': { status: 'visited' }
        }
      }
    }
  ];

  return {
    lang,
    homeCountry: isTr ? 'TR' : 'US',
    profile,
    turkeyVisits,
    worldVisits,
    userVisas,
    savedFriends
  };
}

// ---------------------------------------------------------------------------
// Uygulama İçi Sahne Yakalama (5 Sahne)
// ---------------------------------------------------------------------------
async function captureRawScenes(browser, locale, viewport, suffix) {
  const demo = buildDemoStorage(locale);
  const rawLocaleDir = path.join(RAW_ROOT, locale, suffix);
  fs.mkdirSync(rawLocaleDir, { recursive: true });

  const page = await browser.newPage();
  await page.setViewport(viewport);

  await page.evaluateOnNewDocument((d) => {
    localStorage.clear();
    localStorage.setItem('gv_logged_in', '1');
    localStorage.setItem('gv_data_owner_key', '__guest__');
    localStorage.setItem('gv_privacy_agreed', '1');
    localStorage.setItem('gv_onboarded', '1');
    localStorage.setItem('gv_language', d.lang);
    localStorage.setItem('gv_home_country', d.homeCountry);
    localStorage.setItem('gv_passport_type', 'bordo');
    localStorage.setItem('gv_profile', JSON.stringify(d.profile));
    localStorage.setItem('gittigim_yerler_profile_v2', JSON.stringify({
      name: d.profile.username,
      bio: d.profile.bio
    }));
    localStorage.setItem('gittigim_yerler_turkey_v2', JSON.stringify(d.turkeyVisits));
    localStorage.setItem('gittigim_yerler_world_v2', JSON.stringify(d.worldVisits));
    localStorage.setItem('gv_user_visas_v1', JSON.stringify(d.userVisas));
    localStorage.setItem('gittigim_yerler_saved_friends_v1', JSON.stringify(d.savedFriends));
  }, demo);

  await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#leaflet-map', { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 2200));

  const files = {};

  // Sahne 1: 01-world-map
  console.log(`  [${locale}/${suffix}] Sahne 1: 01-world-map`);
  await page.evaluate((isWide) => {
    if (window.__leafletMapInstance) {
      window.__leafletMapInstance.setView([22, 10], isWide ? 2.5 : 2.3, { animate: false });
    }
  }, viewport.width > viewport.height);
  await new Promise((r) => setTimeout(r, 1200));
  files['01-world-map'] = path.join(rawLocaleDir, '01-world-map.png');
  await page.screenshot({ path: files['01-world-map'] });

  // Sahne 2: 02-regions-detail (Gerçek Katman 2: REGION_ZOOM >= 5.0)
  console.log(`  [${locale}/${suffix}] Sahne 2: 02-regions-detail (Katman 2)`);
  await page.evaluate((isTr, isWide) => {
    if (!window.__leafletMapInstance) return;
    if (isTr) {
      window.__leafletMapInstance.setView([39.0, 34.8], isWide ? 6.0 : 5.6, { animate: false });
    } else {
      window.__leafletMapInstance.setView([40.2, -77.5], isWide ? 5.6 : 5.3, { animate: false });
    }
  }, locale === 'tr-TR', viewport.width > viewport.height);
  await new Promise((r) => setTimeout(r, 2600));
  files['02-regions-detail'] = path.join(rawLocaleDir, '02-regions-detail.png');
  await page.screenshot({ path: files['02-regions-detail'] });

  // Sahne 3: 03-passport-visas (Profil -> Pasaport Modalı)
  console.log(`  [${locale}/${suffix}] Sahne 3: 03-passport-visas`);
  await page.evaluate(() => {
    const btn = document.querySelector('.floating-profile-btn') || document.getElementById('btn-open-profile');
    if (btn) btn.click();
  });
  await page.waitForSelector('#profile-content-area', { timeout: 8000 });
  await new Promise((r) => setTimeout(r, 700));
  await page.evaluate(() => {
    const pBtn = document.getElementById('btn-trigger-passport');
    if (pBtn) pBtn.click();
  });
  await page.waitForSelector('.passport-modal-overlay', { timeout: 6000 });
  await new Promise((r) => setTimeout(r, 600));
  await page.evaluate(() => {
    const openBook = document.getElementById('btn-open-passport-book');
    if (openBook) openBook.click();
  });
  await new Promise((r) => setTimeout(r, 900));
  files['03-passport-visas'] = path.join(rawLocaleDir, '03-passport-visas.png');
  await page.screenshot({ path: files['03-passport-visas'] });

  // Pasaport modalını kapat
  await page.evaluate(() => {
    const closeBtn = document.getElementById('passport-close-btn');
    if (closeBtn) closeBtn.click();
  });
  await new Promise((r) => setTimeout(r, 400));

  // Sahne 4: 04-medals-stats (Madalyalar Sekmesi)
  console.log(`  [${locale}/${suffix}] Sahne 4: 04-medals-stats`);
  await page.evaluate(() => {
    const medalsTab = document.querySelector('.ptab[data-tab="medals"]');
    if (medalsTab) medalsTab.click();
  });
  await new Promise((r) => setTimeout(r, 1000));
  files['04-medals-stats'] = path.join(rawLocaleDir, '04-medals-stats.png');
  await page.screenshot({ path: files['04-medals-stats'] });

  // Sahne 5: 05-compare-share (Kıyasla Sekmesi + Kayıtlı Arkadaş)
  console.log(`  [${locale}/${suffix}] Sahne 5: 05-compare-share`);
  await page.evaluate(() => {
    const compareTab = document.querySelector('.ptab[data-tab="compare"]');
    if (compareTab) compareTab.click();
  });
  await new Promise((r) => setTimeout(r, 700));
  await page.evaluate(() => {
    const chip = document.querySelector('.saved-friend-chip');
    if (chip) chip.click();
  });
  await new Promise((r) => setTimeout(r, 1000));
  files['05-compare-share'] = path.join(rawLocaleDir, '05-compare-share.png');
  await page.screenshot({ path: files['05-compare-share'] });

  await page.close();
  return files;
}

async function generateAssetsForLocale(browser, mockupPage, metadata, locale, iconBase64) {
  const locData = metadata.screenshots?.[locale];
  if (!locData || !Array.isArray(locData.scenes) || locData.scenes.length < 5) {
    throw new Error(`store-metadata.json içinde screenshots["${locale}"].scenes eksik.`);
  }

  console.log(`\n🌐 [${locale}] Ham uygulama görüntüleri yakalanıyor...`);
  const phoneRaws = await captureRawScenes(
    browser,
    locale,
    { width: 430, height: 932, deviceScaleFactor: 2.5 },
    'phone'
  );
  const ipadRaws = await captureRawScenes(
    browser,
    locale,
    { width: 820, height: 1094, deviceScaleFactor: 2 },
    'ipad'
  );
  const tabletLandRaws = await captureRawScenes(
    browser,
    locale,
    { width: 1200, height: 750, deviceScaleFactor: 1.6 },
    'tablet-land'
  );

  const localeOutRoot = path.join(ASSETS_ROOT, locale);
  const targets = [
    {
      folder: 'app-store-1290x2796',
      width: 1290,
      height: 2796,
      deviceType: 'ios-phone-large',
      rawMap: phoneRaws,
      scenes: locData.scenes
    },
    {
      folder: 'app-store-1206x2622',
      width: 1206,
      height: 2622,
      deviceType: 'ios-phone-medium',
      rawMap: phoneRaws,
      scenes: locData.scenes
    },
    {
      folder: 'app-store-ipad-2064x2752',
      width: 2064,
      height: 2752,
      deviceType: 'ios-tablet',
      rawMap: ipadRaws,
      scenes: locData.scenes
    },
    {
      folder: 'google-play-1080x2400',
      width: 1080,
      height: 2400,
      deviceType: 'android-phone',
      rawMap: phoneRaws,
      scenes: locData.scenes
    },
    {
      folder: 'google-play-tablet-1920x1200',
      width: 1920,
      height: 1200,
      deviceType: 'android-tablet',
      rawMap: tabletLandRaws,
      scenes: [locData.scenes[0], locData.scenes[1], locData.scenes[3]]
    }
  ];

  for (const target of targets) {
    const outDir = path.join(localeOutRoot, target.folder);
    fs.mkdirSync(outDir, { recursive: true });
    await mockupPage.setViewport({ width: target.width, height: target.height, deviceScaleFactor: 1 });
    console.log(`  🎨 [${locale}] ${target.folder} (${target.scenes.length} sahne)...`);

    for (const scene of target.scenes) {
      const rawFile = target.rawMap[scene.id];
      const base64Img = `data:image/png;base64,${fs.readFileSync(rawFile).toString('base64')}`;
      const html = renderMockupHtml({
        scene,
        imageBase64: base64Img,
        width: target.width,
        height: target.height,
        deviceType: target.deviceType,
        locale
      });

      await mockupPage.setContent(html, { waitUntil: 'load' });
      await new Promise((r) => setTimeout(r, 350));
      const outPath = path.join(outDir, `${scene.id}.png`);
      await mockupPage.screenshot({ path: outPath, type: 'png' });
    }
  }

  // Feature Graphic (1024x500)
  const fgDir = path.join(localeOutRoot, 'google-play-feature-graphic');
  fs.mkdirSync(fgDir, { recursive: true });
  await mockupPage.setViewport({ width: 1024, height: 500, deviceScaleFactor: 1 });
  const phoneBase64 = `data:image/png;base64,${fs.readFileSync(phoneRaws['01-world-map']).toString('base64')}`;
  const fgHtml = renderFeatureGraphicHtml({
    featureGraphic: locData.featureGraphic,
    iconBase64,
    phoneBase64,
    locale
  });
  await mockupPage.setContent(fgHtml, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 400));
  await mockupPage.screenshot({ path: path.join(fgDir, 'feature-graphic-1024x500.png'), type: 'png' });
  console.log(`  ✓ [${locale}] google-play-feature-graphic/feature-graphic-1024x500.png hazır`);
}

async function main() {
  console.log('=== GEZGİN ÇOK DİLLİ MAĞAZA GÖRSELLERİ ÜRETİMİ BAŞLADI (EN-US + TR-TR) ===');

  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ klasörü bulunamadı. Önce "npm run build" çalıştırın.');
  }

  const metadata = loadMetadata();
  const logoBuffer = fs.readFileSync(path.resolve('public/icon-512.png'));
  const iconBase64 = `data:image/png;base64,${logoBuffer.toString('base64')}`;

  fs.mkdirSync(ASSETS_ROOT, { recursive: true });
  fs.mkdirSync(RAW_ROOT, { recursive: true });

  const server = await startStaticServer();
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });

  try {
    const mockupPage = await browser.newPage();
    for (const locale of LOCALES) {
      await generateAssetsForLocale(browser, mockupPage, metadata, locale, iconBase64);
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log('\n=== TÜM EN-US & TR-TR MAĞAZA GÖRSELLERİ BAŞARIYLA ÜRETİLDİ! ===\n');
}

main().catch((err) => {
  console.error('Kritik Hata:', err);
  process.exit(1);
});
