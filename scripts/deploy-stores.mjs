#!/usr/bin/env node

/**
 * Gezgin — Çoklu Mağaza (Apple App Store, Google Play, Huawei AppGallery)
 * Durum Sorgulama, Android Derleme ve Otomatik Yayınlama Sistemi
 *
 * Kullanım:
 *   node scripts/deploy-stores.mjs [status]
 *   node scripts/deploy-stores.mjs build-android [--bump]
 *   node scripts/deploy-stores.mjs deploy-google [--name="..."] [--notes="..."]
 *   node scripts/deploy-stores.mjs deploy-huawei [--notes="..."]
 *   node scripts/deploy-stores.mjs deploy-android [--bump] [--name="..."] [--notes="..."]
 *   node scripts/deploy-stores.mjs sync-listings [--dry-run] [--store=google|apple|huawei|all] [--skip-images]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import https from 'node:https';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Sabit Tanımlar
const GOOGLE_PACKAGE_NAME = 'com.gittigimyerler.app';
const GOOGLE_SA_PATH = path.join(ROOT_DIR, 'store-secrets', 'google-play-service-account.json');

const HUAWEI_APP_ID = '119214467';
const HUAWEI_SA_PATH = path.join(ROOT_DIR, 'store-secrets', 'huawei-service-account.json');

const APPLE_APP_ID = '6819730129';
const IOS_CERTS_DIR = path.join(ROOT_DIR, 'ios-certs');

const ANDROID_DIR = path.join(ROOT_DIR, 'android');
const RELEASE_AAB_PATH = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab');
const RELEASE_APK_PATH = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const RELEASE_MAPPING_PATH = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'mapping', 'release', 'mapping.txt');

const STORE_METADATA_PATH = path.join(ROOT_DIR, 'store-metadata.json');
const STORE_ASSETS_DIR = path.join(ROOT_DIR, 'store-assets');

function loadStoreMetadata() {
  if (!fs.existsSync(STORE_METADATA_PATH)) {
    throw new Error('store-metadata.json bulunamadı.');
  }
  return JSON.parse(fs.readFileSync(STORE_METADATA_PATH, 'utf8'));
}

function validateStoreMetadata(metadata) {
  const errors = [];
  const summary = [];

  const checkLen = (store, locale, field, val, max) => {
    const str = String(val ?? '');
    if (!str.trim()) {
      errors.push(`${store}[${locale}].${field} boş olamaz`);
    } else if (str.length > max) {
      errors.push(`${store}[${locale}].${field} (${str.length}/${max}) karakter sınırını aşıyor`);
    }
    summary.push({ store, locale, field, len: str.length, max });
  };

  for (const loc of ['en-US', 'tr']) {
    const a = metadata.apple?.[loc] || {};
    checkLen('apple', loc, 'name', a.name, 30);
    checkLen('apple', loc, 'subtitle', a.subtitle, 30);
    checkLen('apple', loc, 'keywords', a.keywords, 100);
    checkLen('apple', loc, 'promotionalText', a.promotionalText, 170);
  }

  for (const loc of ['en-US', 'tr-TR']) {
    const g = metadata.googlePlay?.[loc] || {};
    checkLen('googlePlay', loc, 'title', g.title, 30);
    checkLen('googlePlay', loc, 'shortDescription', g.shortDescription, 80);

    const h = metadata.huawei?.[loc] || {};
    checkLen('huawei', loc, 'appName', h.appName, 30);
    checkLen('huawei', loc, 'briefInfo', h.briefInfo, 80);
  }

  if (errors.length > 0) {
    throw new Error(`Mağaza metin doğrulaması başarısız:\n  - ${errors.join('\n  - ')}`);
  }

  return summary;
}

// CLI Argümanlarını Ayıkla
function parseCliArgs() {
  const args = process.argv.slice(2);
  const command = (args[0] && !args[0].startsWith('--')) ? args[0] : 'status';
  const options = {
    command,
    name: null,
    notes: null,
    bump: false,
    dryRun: false,
    skipImages: false,
    store: 'all'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--bump') {
      options.bump = true;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--skip-images') {
      options.skipImages = true;
    } else if (arg.startsWith('--store=')) {
      options.store = arg.slice(8).toLowerCase();
    } else if (arg === '--store' && args[i + 1]) {
      options.store = args[++i].toLowerCase();
    } else if (arg.startsWith('--name=')) {
      options.name = arg.slice(7);
    } else if (arg === '--name' && args[i + 1]) {
      options.name = args[++i];
    } else if (arg.startsWith('--notes=')) {
      options.notes = arg.slice(8);
    } else if (arg === '--notes' && args[i + 1]) {
      options.notes = args[++i];
    }
  }

  return options;
}

// ---------------------------------------------------------------------------
// HTTP İstek Yardımcısı (fetch / https)
// ---------------------------------------------------------------------------
function httpRequest(urlStr, options = {}, bodyBuffer = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const timeoutMs = options.timeoutMs || 120000;
    const reqOptions = {
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port || 443,
      path: `${url.pathname}${url.search}`,
      method: options.method || 'GET',
      family: 4,
      headers: {
        'User-Agent': 'Gezgin-Deploy-Bot/1.0',
        ...options.headers
      }
    };

    const isBuffer = Buffer.isBuffer(bodyBuffer);
    const totalBytes = bodyBuffer
      ? (isBuffer ? bodyBuffer.length : Buffer.byteLength(bodyBuffer))
      : 0;

    if (bodyBuffer) {
      reqOptions.headers = {
        ...reqOptions.headers,
        'Content-Length': totalBytes
      };
    }

    let settled = false;
    const finishResolve = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const finishReject = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const req = https.request(reqOptions, (res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        const raw = Buffer.concat(chunks);
        const str = raw.toString('utf8');
        let parsed = null;
        try {
          parsed = JSON.parse(str);
        } catch {
          parsed = null;
        }
        finishResolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: parsed,
          rawString: str,
          rawBuffer: raw
        });
      });
    });

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('HTTP isteği zaman aşımına uğradı'));
    });

    req.on('error', finishReject);

    if (bodyBuffer && isBuffer && bodyBuffer.length > 5 * 1024 * 1024) {
      const WRITE_CHUNK = 65536;
      let offset = 0;

      const writeNext = () => {
        if (settled || req.destroyed) return;
        while (offset < bodyBuffer.length) {
          const end = Math.min(offset + WRITE_CHUNK, bodyBuffer.length);
          const slice = bodyBuffer.subarray(offset, end);
          offset = end;
          if (typeof options.onProgress === 'function') {
            options.onProgress(offset, totalBytes);
          }
          const ok = req.write(slice);
          if (!ok) {
            req.once('drain', writeNext);
            return;
          }
        }
        req.end();
      };

      writeNext();
    } else {
      if (bodyBuffer) {
        req.write(bodyBuffer);
      }
      req.end();
    }
  });
}

// ---------------------------------------------------------------------------
// 1. GOOGLE PLAY STORE SERVİSİ
// ---------------------------------------------------------------------------
async function getGoogleAccessToken() {
  if (!fs.existsSync(GOOGLE_SA_PATH)) {
    throw new Error(`Google Play Service Account JSON bulunamadı: ${GOOGLE_SA_PATH}`);
  }
  const sa = JSON.parse(fs.readFileSync(GOOGLE_SA_PATH, 'utf8'));
  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: sa.token_uri,
    iat: now,
    exp: now + 3600
  })).toString('base64url');

  const unsigned = `${header}.${payload}`;
  const sig = crypto.sign('sha256', Buffer.from(unsigned), sa.private_key).toString('base64url');
  const assertion = `${unsigned}.${sig}`;

  const postData = `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${assertion}`;
  const res = await httpRequest(sa.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  }, postData);

  if (res.statusCode !== 200 || !res.data?.access_token) {
    throw new Error(`Google OAuth token alınamadı (${res.statusCode}): ${res.rawString}`);
  }

  return res.data.access_token;
}

async function getGooglePlayStatus() {
  try {
    const token = await getGoogleAccessToken();
    const baseUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${GOOGLE_PACKAGE_NAME}`;

    // Geçici bir edit aç
    const editRes = await httpRequest(`${baseUrl}/edits`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (editRes.statusCode !== 200 || !editRes.data?.id) {
      return {
        success: false,
        error: `Google Play edit oluşturulamadı (${editRes.statusCode}): ${editRes.rawString}`
      };
    }

    const editId = editRes.data.id;

    // Production track bilgisini oku
    const trackRes = await httpRequest(`${baseUrl}/edits/${editId}/tracks/production`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    // Geçici edit'i temizle
    await httpRequest(`${baseUrl}/edits/${editId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    }).catch(() => {});

    if (trackRes.statusCode === 200 && trackRes.data?.releases?.length) {
      const rel = trackRes.data.releases[0];
      return {
        success: true,
        store: 'Google Play Store',
        packageName: GOOGLE_PACKAGE_NAME,
        track: 'production',
        releaseName: rel.name || 'İsimsiz',
        versionCodes: rel.versionCodes || [],
        status: rel.status || 'Bilinmiyor',
        statusTr: rel.status === 'completed' ? 'Yayında / Tamamlandı' : rel.status === 'inProgress' ? 'Aşamalı Yayında' : rel.status
      };
    }

    return {
      success: true,
      store: 'Google Play Store',
      packageName: GOOGLE_PACKAGE_NAME,
      track: 'production',
      releaseName: 'Aktif sürüm bulunamadı',
      versionCodes: [],
      status: 'Boş',
      statusTr: 'Yayında sürüm yok'
    };
  } catch (err) {
    return { success: false, store: 'Google Play Store', error: err.message };
  }
}

async function deployGooglePlay({ name, notes }) {
  console.log('\n🚀 [1/3] Google Play Store Yükleme Başlıyor...');
  if (!fs.existsSync(RELEASE_AAB_PATH)) {
    throw new Error(`Google Play için AAB paketi bulunamadı: ${RELEASE_AAB_PATH}\nÖnce "npm run stores:build:android" çalıştırın.`);
  }

  const token = await getGoogleAccessToken();
  const baseUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${GOOGLE_PACKAGE_NAME}`;
  const uploadBaseUrl = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${GOOGLE_PACKAGE_NAME}`;

  console.log('  1. Yeni bir yayın düzenleme (edit) oturumu açılıyor...');
  const editRes = await httpRequest(`${baseUrl}/edits`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  if (editRes.statusCode !== 200 || !editRes.data?.id) {
    throw new Error(`Google Play edit açılamadı (${editRes.statusCode}): ${editRes.rawString}`);
  }

  const editId = editRes.data.id;
  console.log(`  ✓ Edit ID: ${editId}`);

  try {
    console.log('  2. AAB paketi Google Play sunucularına yükleniyor (resumable)...');
    const aabBuffer = fs.readFileSync(RELEASE_AAB_PATH);
    const aabSizeMb = (aabBuffer.length / (1024 * 1024)).toFixed(2);
    console.log(`     Dosya: app-release.aab (${aabSizeMb} MB)`);

    const initRes = await httpRequest(
      `${uploadBaseUrl}/edits/${editId}/bundles?uploadType=resumable`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-Upload-Content-Type': 'application/octet-stream',
          'X-Upload-Content-Length': String(aabBuffer.length),
          'Content-Length': '0'
        }
      }
    );

    const sessionUri = initRes.headers?.location;
    if (initRes.statusCode !== 200 || !sessionUri) {
      throw new Error(`Resumable upload oturumu başlatılamadı (${initRes.statusCode}): ${initRes.rawString}`);
    }

    const CHUNK_SIZE = 2 * 1024 * 1024;
    let uploadRes = null;
    for (let offset = 0; offset < aabBuffer.length; offset += CHUNK_SIZE) {
      const end = Math.min(offset + CHUNK_SIZE, aabBuffer.length) - 1;
      const chunk = aabBuffer.subarray(offset, end + 1);
      let lastErr = null;
      let chunkRes = null;

      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          chunkRes = await httpRequest(
            sessionUri,
            {
              method: 'PUT',
              timeoutMs: 90000,
              headers: {
                'Content-Type': 'application/octet-stream',
                'Content-Range': `bytes ${offset}-${end}/${aabBuffer.length}`
              }
            },
            chunk
          );
          if (chunkRes.statusCode >= 500 && attempt < 3) {
            lastErr = new Error(`Sunucu hatası (${chunkRes.statusCode})`);
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
          break;
        } catch (err) {
          lastErr = err;
          if (attempt < 3) {
            await new Promise((r) => setTimeout(r, 2000));
          } else {
            throw lastErr;
          }
        }
      }

      const isFinalChunk = end + 1 >= aabBuffer.length;
      if (!isFinalChunk && chunkRes?.statusCode === 308) {
        console.log(`     Yükleniyor: ${((end + 1) / (1024 * 1024)).toFixed(2)} / ${aabSizeMb} MB (%${Math.round(((end + 1) / aabBuffer.length) * 100)})`);
        continue;
      }
      if (isFinalChunk && (chunkRes?.statusCode === 200 || chunkRes?.statusCode === 201)) {
        console.log(`     Yükleniyor: ${((end + 1) / (1024 * 1024)).toFixed(2)} / ${aabSizeMb} MB (%100)`);
        uploadRes = chunkRes;
        break;
      }
      throw new Error(`AAB parça yükleme başarısız (${chunkRes?.statusCode}): ${chunkRes?.rawString || lastErr?.message}`);
    }

    if (!uploadRes || (uploadRes.statusCode !== 200 && uploadRes.statusCode !== 201) || !uploadRes.data?.versionCode) {
      throw new Error(`AAB yükleme başarısız (${uploadRes?.statusCode}): ${uploadRes?.rawString || 'Yanıt yok'}`);
    }

    const uploadedVersionCode = uploadRes.data.versionCode;
    console.log(`  ✓ Paket başarıyla yüklendi. VersionCode: ${uploadedVersionCode}`);

    // Opsiyonel: R8 mapping.txt (deobfuscation) dosyası yükle (non-fatal)
    if (fs.existsSync(RELEASE_MAPPING_PATH)) {
      try {
        const mappingBuffer = fs.readFileSync(RELEASE_MAPPING_PATH);
        const mappingSizeMb = (mappingBuffer.length / (1024 * 1024)).toFixed(2);
        console.log(`  2b. R8 mapping.txt yükleniyor (resumable, ${mappingSizeMb} MB)...`);
        const mapInitRes = await httpRequest(
          `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${GOOGLE_PACKAGE_NAME}/edits/${editId}/apks/${uploadedVersionCode}/deobfuscationFiles/proguard?uploadType=resumable`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json; charset=UTF-8',
              'X-Upload-Content-Type': 'application/octet-stream',
              'X-Upload-Content-Length': String(mappingBuffer.length)
            },
            timeoutMs: 60000
          },
          Buffer.from('{}')
        );
        const mapSessionUrl = mapInitRes.headers?.location;
        if (mapInitRes.statusCode !== 200 || !mapSessionUrl) {
          throw new Error(`Resumable oturumu başlatılamadı (${mapInitRes.statusCode}): ${mapInitRes.rawString}`);
        }
        const MAP_CHUNK_SIZE = 2 * 1024 * 1024;
        let mapFinalRes = null;
        for (let start = 0; start < mappingBuffer.length; start += MAP_CHUNK_SIZE) {
          const end = Math.min(start + MAP_CHUNK_SIZE, mappingBuffer.length) - 1;
          const chunk = mappingBuffer.subarray(start, end + 1);
          let chunkRes = null;
          let lastErr = null;
          for (let attempt = 1; attempt <= 3; attempt++) {
            try {
              chunkRes = await httpRequest(
                mapSessionUrl,
                {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/octet-stream',
                    'Content-Range': `bytes ${start}-${end}/${mappingBuffer.length}`
                  },
                  timeoutMs: 120000
                },
                chunk
              );
              if (chunkRes.statusCode >= 500 && attempt < 3) {
                lastErr = new Error(`Sunucu hatası (${chunkRes.statusCode})`);
                await new Promise((r) => setTimeout(r, 2000));
                continue;
              }
              break;
            } catch (err) {
              lastErr = err;
              if (attempt < 3) {
                await new Promise((r) => setTimeout(r, 2000));
              } else {
                throw lastErr;
              }
            }
          }
          const isFinalChunk = end + 1 >= mappingBuffer.length;
          if (!isFinalChunk && chunkRes?.statusCode === 308) {
            continue;
          }
          if (isFinalChunk && (chunkRes?.statusCode === 200 || chunkRes?.statusCode === 201)) {
            mapFinalRes = chunkRes;
            break;
          }
          throw new Error(`mapping.txt parça yükleme başarısız (${chunkRes?.statusCode}): ${chunkRes?.rawString || lastErr?.message}`);
        }
        if (!mapFinalRes || (mapFinalRes.statusCode !== 200 && mapFinalRes.statusCode !== 201)) {
          throw new Error(`mapping.txt yükleme başarısız (${mapFinalRes?.statusCode}): ${mapFinalRes?.rawString || 'Yanıt yok'}`);
        }
        console.log(`  ✓ R8 mapping.txt (deobfuscation) yüklendi (${mappingSizeMb} MB).`);
      } catch (mapErr) {
        console.warn(`  ⚠️ R8 mapping.txt yüklenemedi: ${mapErr?.message || mapErr}`);
      }
    }

    console.log('  3. Production yayın hattı (track) güncelleniyor...');
    const metadata = loadStoreMetadata();
    const releaseName = name || `Roamo ${metadata.version}`;
    const notesEn = notes || metadata.googlePlay?.['en-US']?.releaseNotes || '';
    const notesTr = notes || metadata.googlePlay?.['tr-TR']?.releaseNotes || '';
    const releaseNotes = [];
    if (notesEn) releaseNotes.push({ language: 'en-US', text: notesEn });
    if (notesTr) releaseNotes.push({ language: 'tr-TR', text: notesTr });

    const trackPayload = JSON.stringify({
      track: 'production',
      releases: [{
        name: releaseName,
        versionCodes: [String(uploadedVersionCode)],
        status: 'completed',
        releaseNotes
      }]
    });

    const trackRes = await httpRequest(
      `${baseUrl}/edits/${editId}/tracks/production`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      },
      Buffer.from(trackPayload)
    );

    if (trackRes.statusCode !== 200) {
      throw new Error(`Track güncellenemedi (${trackRes.statusCode}): ${trackRes.data?.error?.message || 'API hatası'}`);
    }
    console.log(`  ✓ Production sürüm bilgileri ve çift dilli notlar eklendi (${releaseNotes.map(r => r.language).join(', ')}).`);

    console.log('  4. Düzenleme kaydediliyor ve onaylanıyor (commit)...');
    const commitRes = await httpRequest(`${baseUrl}/edits/${editId}:commit`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (commitRes.statusCode !== 200) {
      throw new Error(`Commit işlemi başarısız (${commitRes.statusCode}): ${commitRes.rawString}`);
    }

    console.log(`🎉 Google Play Store yayını başarıyla tamamlandı! (VersionCode: ${uploadedVersionCode})`);
    return { success: true, versionCode: uploadedVersionCode };
  } catch (err) {
    // Hata durumunda edit oturumunu sil
    await httpRequest(`${baseUrl}/edits/${editId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    }).catch(() => {});
    throw err;
  }
}

// ---------------------------------------------------------------------------
// 2. HUAWEI APPGALLERY SERVİSİ
// ---------------------------------------------------------------------------
function getHuaweiJwt() {
  if (!fs.existsSync(HUAWEI_SA_PATH)) {
    throw new Error(`Huawei Service Account JSON bulunamadı: ${HUAWEI_SA_PATH}`);
  }
  const j = JSON.parse(fs.readFileSync(HUAWEI_SA_PATH, 'utf8'));
  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(JSON.stringify({ alg: 'PS256', kid: j.key_id, typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    iss: j.sub_account,
    aud: j.token_uri,
    iat: now,
    exp: now + 3600
  })).toString('base64url');

  const unsigned = `${header}.${payload}`;
  const sig = crypto.sign('sha256', Buffer.from(unsigned), {
    key: j.private_key,
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST
  }).toString('base64url');

  return {
    jwt: `${unsigned}.${sig}`,
    subAccount: j.sub_account
  };
}

const HUAWEI_STATE_MAP = {
  0: 'Yayında',
  1: 'Yayınlanıyor',
  2: 'Yayın İptal Edildi',
  3: 'Yayından Kaldırıldı',
  4: 'Reddedildi',
  5: 'İncelemede',
  6: 'Güncelleniyor / İnceleme Bekliyor',
  7: 'Taslak',
  8: 'Güncelleme Reddedildi'
};

async function getHuaweiStatus() {
  try {
    const { jwt, subAccount } = getHuaweiJwt();
    const url = `https://connect-api.cloud.huawei.com/api/publish/v2/app-info?appId=${HUAWEI_APP_ID}`;

    const res = await httpRequest(url, {
      headers: {
        'Authorization': `Bearer ${jwt}`,
        'client_id': subAccount
      }
    });

    if (res.statusCode !== 200 || !res.data?.appInfo) {
      return {
        success: false,
        store: 'Huawei AppGallery',
        error: `Huawei API yanıtı geçersiz (${res.statusCode}): ${res.rawString}`
      };
    }

    const info = res.data.appInfo;
    const releaseState = info.releaseState;
    return {
      success: true,
      store: 'Huawei AppGallery',
      appId: HUAWEI_APP_ID,
      versionNumber: info.versionNumber || '—',
      versionCode: info.versionCode || '—',
      onShelfVersionNumber: info.onShelfVersionNumber || '—',
      releaseState,
      statusTr: HUAWEI_STATE_MAP[releaseState] || `Durum Kodu: ${releaseState}`,
      auditOpinion: res.data.auditInfo?.auditOpinion || null
    };
  } catch (err) {
    return { success: false, store: 'Huawei AppGallery', error: err.message };
  }
}

async function deployHuaweiAppGallery({ notes }) {
  console.log('\n🚀 [2/3] Huawei AppGallery Yükleme Başlıyor...');
  if (!fs.existsSync(RELEASE_APK_PATH)) {
    throw new Error(`Huawei AppGallery için APK paketi bulunamadı: ${RELEASE_APK_PATH}\nÖnce "npm run stores:build:android" çalıştırın.`);
  }

  const { jwt, subAccount } = getHuaweiJwt();
  const apkBuffer = fs.readFileSync(RELEASE_APK_PATH);
  const apkSizeMb = (apkBuffer.length / (1024 * 1024)).toFixed(2);
  const sha256 = crypto.createHash('sha256').update(apkBuffer).digest('hex');
  const contentLength = apkBuffer.length;

  console.log(`  1. Dosya bilgileri hazırlandı: app-release.apk (${apkSizeMb} MB, sha256: ${sha256.slice(0, 12)}...)`);
  console.log('  2. Huawei OBS güvenli yükleme adresi alınıyor...');

  const getUrl = `https://connect-api.cloud.huawei.com/api/publish/v2/upload-url/for-obs?appId=${HUAWEI_APP_ID}&fileName=app-release.apk&suffix=apk&contentLength=${contentLength}&sha256=${sha256}`;
  const urlRes = await httpRequest(getUrl, {
    headers: {
      'Authorization': `Bearer ${jwt}`,
      'client_id': subAccount
    }
  });

  if (urlRes.statusCode !== 200 || !urlRes.data?.urlInfo?.url) {
    throw new Error(`Huawei OBS upload adresi alınamadı (${urlRes.statusCode}): ${urlRes.rawString}`);
  }

  const { url: uploadUrl, headers: uploadHeaders = {}, objectId } = urlRes.data.urlInfo;
  console.log(`  ✓ OBS yükleme adresi ve objectId alındı (${objectId.slice(0, 20)}...)`);

  console.log('  3. APK paketi Huawei OBS bulut deposuna yükleniyor...');
  const obsHeaders = {
    ...uploadHeaders,
    'Content-Length': contentLength
  };

  let lastHuaweiMilestone = 0;
  const obsRes = await httpRequest(uploadUrl, {
    method: 'PUT',
    timeoutMs: 300000,
    headers: obsHeaders,
    onProgress: (sent, total) => {
      const pct = Math.floor((sent / total) * 100);
      const milestone = Math.floor(pct / 20) * 20;
      if (milestone > lastHuaweiMilestone && milestone <= 100) {
        lastHuaweiMilestone = milestone;
        console.log(`     OBS Yükleniyor: ${(sent / (1024 * 1024)).toFixed(2)} / ${apkSizeMb} MB (%${milestone})`);
      }
    }
  }, apkBuffer);

  if (obsRes.statusCode < 200 || obsRes.statusCode >= 300) {
    throw new Error(`Huawei OBS yüklemesi başarısız (${obsRes.statusCode}): ${obsRes.rawString}`);
  }
  console.log('  ✓ APK dosyası Huawei OBS sunucusuna başarıyla yüklendi.');

  console.log('  4. Yüklenen APK paketi AppGallery uygulamasına bağlanıyor...');
  const fileInfoPayload = JSON.stringify({
    fileType: 5, // APK
    files: [{
      fileName: 'app-release.apk',
      fileDestUrl: objectId
    }]
  });

  const fileInfoRes = await httpRequest(
    `https://connect-api.cloud.huawei.com/api/publish/v2/app-file-info?appId=${HUAWEI_APP_ID}`,
    {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${jwt}`,
        'client_id': subAccount,
        'Content-Type': 'application/json'
      }
    },
    Buffer.from(fileInfoPayload)
  );

  if (fileInfoRes.statusCode !== 200 || (fileInfoRes.data?.ret?.code !== 0 && fileInfoRes.data?.ret?.code !== undefined)) {
    throw new Error(`Paket AppGallery'ye bağlanamadı (${fileInfoRes.statusCode}): ${fileInfoRes.rawString}`);
  }
  console.log('  ✓ Paket AppGallery uygulamasına bağlandı.');

  const metadata = loadStoreMetadata();
  const huaweiReleaseNotes = [
    { lang: 'en-US', newFeatures: notes || metadata.huawei?.['en-US']?.newFeatures || '' },
    { lang: 'tr-TR', newFeatures: notes || metadata.huawei?.['tr-TR']?.newFeatures || '' }
  ].filter(item => item.newFeatures);

  if (huaweiReleaseNotes.length > 0) {
    console.log('  5. Sürüm notları (en-US & tr-TR) güncelleniyor...');
    for (const item of huaweiReleaseNotes) {
      const langPayload = JSON.stringify({
        lang: item.lang,
        newFeatures: item.newFeatures
      });

      const langRes = await httpRequest(
        `https://connect-api.cloud.huawei.com/api/publish/v2/app-language-info?appId=${HUAWEI_APP_ID}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${jwt}`,
            'client_id': subAccount,
            'Content-Type': 'application/json'
          }
        },
        Buffer.from(langPayload)
      );

      if (langRes.statusCode === 200 && (!langRes.data?.ret?.code || langRes.data?.ret?.code === 0)) {
        console.log(`  ✓ ${item.lang} sürüm notları güncellendi.`);
      } else {
        console.warn(`  ⚠️ ${item.lang} sürüm notu güncellenirken uyarı (${langRes.statusCode}): ${langRes.data?.ret?.msg || 'API uyarısı'}`);
      }
    }
  }

  console.log('  6. Uygulama Huawei AppGallery incelemesine gönderiliyor...');
  const submitRes = await httpRequest(
    `https://connect-api.cloud.huawei.com/api/publish/v2/app-submit?appId=${HUAWEI_APP_ID}`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwt}`,
        'client_id': subAccount,
        'Content-Type': 'application/json'
      }
    }
  );

  if (submitRes.statusCode !== 200 || (submitRes.data?.ret?.code !== 0 && submitRes.data?.ret?.code !== undefined)) {
    throw new Error(`İncelemeye gönderme başarısız (${submitRes.statusCode}): ${submitRes.rawString}`);
  }

  console.log('🎉 Huawei AppGallery incelemeye gönderme işlemi tamamlandı!');
  return { success: true };
}

// ---------------------------------------------------------------------------
// 3. APPLE APP STORE CONNECT SERVİSİ
// ---------------------------------------------------------------------------
function resolveAppleCredentials() {
  if (!fs.existsSync(IOS_CERTS_DIR)) {
    throw new Error(`iOS sertifika klasörü bulunamadı: ${IOS_CERTS_DIR}`);
  }

  // Öncelik 1: AuthKey_794W42S97A.p8
  const p8_794 = path.join(IOS_CERTS_DIR, 'AuthKey_794W42S97A.p8');
  if (fs.existsSync(p8_794)) {
    return {
      keyId: '794W42S97A',
      issuerId: process.env.APP_STORE_CONNECT_ISSUER_ID || '8f0ee78a-746b-4aaa-9157-3288d2c6a92f',
      privateKey: fs.readFileSync(p8_794, 'utf8')
    };
  }

  // Öncelik 2: AuthKey_*.p8 eşleşmesi (örn: AuthKey_H39VJD32P3.p8)
  const files = fs.readdirSync(IOS_CERTS_DIR);
  for (const f of files) {
    const match = f.match(/^AuthKey_([A-Z0-9]+)\.p8$/);
    if (match) {
      const kid = match[1];
      const p8Path = path.join(IOS_CERTS_DIR, f);
      let issuerId = process.env.APP_STORE_CONNECT_ISSUER_ID;
      if (!issuerId) {
        if (kid === 'H39VJD32P3') {
          issuerId = 'ba7d6997-0c6f-4d5b-854d-d24e39b522a2';
        } else if (kid === '794W42S97A') {
          issuerId = '8f0ee78a-746b-4aaa-9157-3288d2c6a92f';
        }
      }
      if (!issuerId) {
        throw new Error(`App Store Connect Key ID ${kid} için ISSUER_ID bulunamadı.`);
      }
      return {
        keyId: kid,
        issuerId,
        privateKey: fs.readFileSync(p8Path, 'utf8')
      };
    }
  }

  throw new Error(`ios-certs/ dizininde geçerli bir AuthKey_*.p8 dosyası bulunamadı.`);
}

function getAppleJwt() {
  const { keyId, issuerId, privateKey } = resolveAppleCredentials();
  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(JSON.stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    iss: issuerId,
    iat: now,
    exp: now + 1200,
    aud: 'appstoreconnect-v1'
  })).toString('base64url');

  const unsigned = `${header}.${payload}`;
  const sig = crypto.sign('sha256', Buffer.from(unsigned), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363'
  }).toString('base64url');

  return `${unsigned}.${sig}`;
}

const APPLE_STATE_MAP = {
  PREPARE_FOR_SUBMISSION: 'Hazırlanıyor (Taslak)',
  WAITING_FOR_REVIEW: 'İnceleme Bekliyor (Waiting for Review)',
  IN_REVIEW: 'İncelemede (In Review)',
  PENDING_DEVELOPER_RELEASE: 'Geliştirici Yayını Bekliyor',
  PENDING_APPLE_RELEASE: 'Apple Yayını Bekliyor',
  READY_FOR_SALE: 'Yayında (Ready for Sale)',
  REJECTED: 'Reddedildi (Rejected)',
  METADATA_REJECTED: 'Meta Veri Reddedildi',
  REMOVED_FROM_SALE: 'Satıştan Çekildi',
  DEVELOPER_REMOVED_FROM_SALE: 'Geliştirici Tarafından Çekildi'
};

async function getAppleStatus() {
  try {
    const jwt = getAppleJwt();
    const url = `https://api.appstoreconnect.apple.com/v1/apps/${APPLE_APP_ID}/appStoreVersions?limit=1&include=build`;

    const res = await httpRequest(url, {
      headers: {
        'Authorization': `Bearer ${jwt}`
      }
    });

    if (res.statusCode !== 200 || !res.data?.data) {
      return {
        success: false,
        store: 'Apple App Store',
        error: `App Store Connect API hatası (${res.statusCode}): ${res.rawString}`
      };
    }

    const versionObj = res.data.data[0];
    if (!versionObj) {
      return {
        success: true,
        store: 'Apple App Store',
        appId: APPLE_APP_ID,
        statusTr: 'Sürüm kaydı bulunamadı'
      };
    }

    const versionString = versionObj.attributes?.versionString || '—';
    const appStoreState = versionObj.attributes?.appStoreState || 'UNKNOWN';

    // İlişkili build bilgisi
    let buildVersion = '—';
    let buildUploadedDate = null;
    const includedBuilds = res.data.included?.filter(item => item.type === 'builds') || [];
    if (includedBuilds.length > 0) {
      buildVersion = includedBuilds[0].attributes?.version || '—';
      buildUploadedDate = includedBuilds[0].attributes?.uploadedDate || null;
    }

    return {
      success: true,
      store: 'Apple App Store',
      appId: APPLE_APP_ID,
      versionString,
      buildVersion,
      buildUploadedDate,
      appStoreState,
      statusTr: APPLE_STATE_MAP[appStoreState] || appStoreState
    };
  } catch (err) {
    return { success: false, store: 'Apple App Store', error: err.message };
  }
}

function sanitizeAppleText(str) {
  return String(str ?? '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/^[ \t]+/gm, '')
    .replace(/ {2,}/g, ' ')
    .trim();
}

function extractSafeApiError(res) {
  if (!res) return 'Yanıt yok';
  if (res.data?.error?.message) return res.data.error.message;
  if (Array.isArray(res.data?.errors) && res.data.errors.length > 0) {
    return res.data.errors.map(e => e.detail || e.title || e.code).filter(Boolean).join('; ');
  }
  if (res.data?.ret?.msg) return `${res.data.ret.msg} (code: ${res.data.ret.code})`;
  if (typeof res.rawString === 'string' && res.rawString.trim()) {
    return res.rawString.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]').slice(0, 300);
  }
  return 'API hatası';
}

// ---------------------------------------------------------------------------
// 3B. MAĞAZA VİTRİNİ SENKRONİZASYONU (sync-listings: EN-US + TR-TR)
// ---------------------------------------------------------------------------
function collectStoreImageFiles(locale) {
  const base = path.join(STORE_ASSETS_DIR, locale);
  const listPngs = (subDir) => {
    const dir = path.join(base, subDir);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
      .filter(f => f.toLowerCase().endsWith('.png'))
      .sort()
      .map(f => path.join(dir, f));
  };

  const fgPath = path.join(base, 'google-play-feature-graphic', 'feature-graphic-1024x500.png');
  const iconPath = path.join(ROOT_DIR, 'public', 'icon-512.png');
  return {
    icon: fs.existsSync(iconPath) ? [iconPath] : [],
    phoneScreenshots: listPngs('google-play-1080x2400'),
    tenInchScreenshots: listPngs('google-play-tablet-1920x1200'),
    featureGraphic: fs.existsSync(fgPath) ? [fgPath] : [],
    appStoreLarge: listPngs('app-store-1290x2796'),
    appStoreMedium: listPngs('app-store-1206x2622'),
    appStoreIpad: listPngs('app-store-ipad-2064x2752')
  };
}

async function syncGooglePlayListing({ metadata, skipImages }) {
  console.log('\n🤖 [Google Play] Vitrin senkronizasyonu başlıyor (en-US & tr-TR)...');
  const token = await getGoogleAccessToken();
  const baseUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${GOOGLE_PACKAGE_NAME}`;
  const uploadBaseUrl = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${GOOGLE_PACKAGE_NAME}`;

  const editRes = await httpRequest(`${baseUrl}/edits`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  });
  if (editRes.statusCode !== 200 || !editRes.data?.id) {
    throw new Error(`Google Play edit açılamadı (${editRes.statusCode}): ${extractSafeApiError(editRes)}`);
  }
  const editId = editRes.data.id;

  try {
    const detailsRes = await httpRequest(`${baseUrl}/edits/${editId}/details`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (detailsRes.statusCode === 200 && detailsRes.data) {
      const prevLang = detailsRes.data.defaultLanguage || 'bilinmiyor';
      console.log(`  • Mevcut defaultLanguage: ${prevLang}`);
      if (prevLang !== 'en-US') {
        const updatedDetails = { ...detailsRes.data, defaultLanguage: 'en-US' };
        const putDetRes = await httpRequest(
          `${baseUrl}/edits/${editId}/details`,
          {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
          },
          Buffer.from(JSON.stringify(updatedDetails))
        );
        if (putDetRes.statusCode === 200) {
          console.log('  ✓ defaultLanguage "en-US" olarak güncellendi.');
        } else {
          console.warn(`  ⚠️ defaultLanguage güncellenemedi (${putDetRes.statusCode}): ${extractSafeApiError(putDetRes)}`);
        }
      }
    }

    for (const locale of ['en-US', 'tr-TR']) {
      const entry = metadata.googlePlay[locale];
      const payload = JSON.stringify({
        language: locale,
        title: entry.title,
        shortDescription: entry.shortDescription,
        fullDescription: entry.fullDescription
      });

      const putRes = await httpRequest(
        `${baseUrl}/edits/${editId}/listings/${locale}`,
        {
          method: 'PUT',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        },
        Buffer.from(payload)
      );
      if (putRes.statusCode !== 200) {
        throw new Error(`Google Play listing (${locale}) güncellenemedi (${putRes.statusCode}): ${extractSafeApiError(putRes)}`);
      }
      console.log(`  ✓ [${locale}] Metinler güncellendi ("${entry.title}")`);

      if (!skipImages) {
        const imgs = collectStoreImageFiles(locale);
        const imageGroups = [
          { type: 'icon', files: imgs.icon },
          { type: 'phoneScreenshots', files: imgs.phoneScreenshots },
          { type: 'tenInchScreenshots', files: imgs.tenInchScreenshots },
          { type: 'featureGraphic', files: imgs.featureGraphic }
        ];

        for (const group of imageGroups) {
          if (group.files.length === 0) {
            console.log(`  ℹ️ [${locale}] ${group.type}: dosya bulunamadı, atlandı.`);
            continue;
          }
          const delRes = await httpRequest(
            `${baseUrl}/edits/${editId}/listings/${locale}/${group.type}`,
            { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } }
          );
          if (delRes.statusCode >= 400 && delRes.statusCode !== 404) {
            console.warn(`  ⚠️ [${locale}] ${group.type} temizleme uyarısı (${delRes.statusCode}): ${extractSafeApiError(delRes)}`);
          }
          for (const filePath of group.files) {
            const buf = fs.readFileSync(filePath);
            const upRes = await httpRequest(
              `${uploadBaseUrl}/edits/${editId}/listings/${locale}/${group.type}?uploadType=media`,
              {
                method: 'POST',
                timeoutMs: 120000,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'image/png' }
              },
              buf
            );
            if (upRes.statusCode !== 200) {
              throw new Error(`Google Play görsel yükleme (${locale}/${group.type} - ${path.basename(filePath)}) başarısız (${upRes.statusCode}): ${extractSafeApiError(upRes)}`);
            }
          }
          console.log(`  ✓ [${locale}] ${group.type}: ${group.files.length} görsel yüklendi.`);
        }
      }
    }

    const valRes = await httpRequest(`${baseUrl}/edits/${editId}:validate`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    if (valRes.statusCode !== 200) {
      throw new Error(`Google Play edit doğrulaması başarısız (${valRes.statusCode}): ${extractSafeApiError(valRes)}`);
    }

    const commitRes = await httpRequest(`${baseUrl}/edits/${editId}:commit`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    if (commitRes.statusCode !== 200) {
      throw new Error(`Google Play commit başarısız (${commitRes.statusCode}): ${extractSafeApiError(commitRes)}`);
    }
    console.log('  🎉 Google Play Store vitrini kaydedildi (commit tamamlandı).');
  } catch (err) {
    await httpRequest(`${baseUrl}/edits/${editId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    }).catch(() => {});
    throw err;
  }
}

async function uploadAppleScreenshotSet(jwt, verLocId, displayType, files) {
  if (!files || files.length === 0) return { uploaded: 0, skipped: true };
  const headers = { 'Authorization': `Bearer ${jwt}`, 'Content-Type': 'application/json' };

  const setsRes = await httpRequest(
    `https://api.appstoreconnect.apple.com/v1/appStoreVersionLocalizations/${verLocId}/appScreenshotSets?limit=50`,
    { headers: { 'Authorization': `Bearer ${jwt}` } }
  );
  if (setsRes.statusCode !== 200) {
    throw new Error(`appScreenshotSets okunamadı (${setsRes.statusCode}): ${extractSafeApiError(setsRes)}`);
  }

  let existingSet = (setsRes.data?.data || []).find(s => s.attributes?.screenshotDisplayType === displayType);
  if (existingSet) {
    const delSetRes = await httpRequest(
      `https://api.appstoreconnect.apple.com/v1/appScreenshotSets/${existingSet.id}`,
      { method: 'DELETE', headers: { 'Authorization': `Bearer ${jwt}` } }
    );
    if (delSetRes.statusCode >= 400 && delSetRes.statusCode !== 404) {
      throw new Error(`Eski screenshot set silinemedi (${delSetRes.statusCode}): ${extractSafeApiError(delSetRes)}`);
    }
  }

  const createSetRes = await httpRequest(
    'https://api.appstoreconnect.apple.com/v1/appScreenshotSets',
    { method: 'POST', headers },
    Buffer.from(JSON.stringify({
      data: {
        type: 'appScreenshotSets',
        attributes: { screenshotDisplayType: displayType },
        relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: verLocId } } }
      }
    }))
  );
  if (createSetRes.statusCode < 200 || createSetRes.statusCode >= 300 || !createSetRes.data?.data?.id) {
    throw new Error(`Set oluşturulamadı (${createSetRes.statusCode}): ${extractSafeApiError(createSetRes)}`);
  }
  const setId = createSetRes.data.data.id;

  let uploadedCount = 0;
  for (const filePath of files) {
    const buf = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const md5 = crypto.createHash('md5').update(buf).digest('hex');

    const reserveRes = await httpRequest(
      'https://api.appstoreconnect.apple.com/v1/appScreenshots',
      { method: 'POST', headers },
      Buffer.from(JSON.stringify({
        data: {
          type: 'appScreenshots',
          attributes: { fileSize: buf.length, fileName },
          relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: setId } } }
        }
      }))
    );
    if (reserveRes.statusCode < 200 || reserveRes.statusCode >= 300 || !reserveRes.data?.data?.id) {
      throw new Error(`Screenshot reserve (${fileName}) başarısız (${reserveRes.statusCode}): ${extractSafeApiError(reserveRes)}`);
    }
    const shotId = reserveRes.data.data.id;
    const ops = reserveRes.data.data.attributes?.uploadOperations || [];

    for (const op of ops) {
      const opHeaders = {};
      for (const h of (op.requestHeaders || [])) {
        opHeaders[h.name] = h.value;
      }
      const chunk = buf.subarray(op.offset, op.offset + op.length);
      const upRes = await httpRequest(
        op.url,
        { method: op.method || 'PUT', timeoutMs: 120000, headers: opHeaders },
        chunk
      );
      if (upRes.statusCode < 200 || upRes.statusCode >= 300) {
        throw new Error(`Screenshot chunk upload (${fileName}) başarısız (${upRes.statusCode})`);
      }
    }

    const commitRes = await httpRequest(
      `https://api.appstoreconnect.apple.com/v1/appScreenshots/${shotId}`,
      { method: 'PATCH', headers },
      Buffer.from(JSON.stringify({
        data: {
          type: 'appScreenshots',
          id: shotId,
          attributes: { sourceFileChecksum: md5, uploaded: true }
        }
      }))
    );
    if (commitRes.statusCode < 200 || commitRes.statusCode >= 300) {
      throw new Error(`Screenshot commit (${fileName}) başarısız (${commitRes.statusCode}): ${extractSafeApiError(commitRes)}`);
    }
    uploadedCount++;
  }

  return { uploaded: uploadedCount, skipped: false };
}

async function syncAppleListing({ metadata, skipImages = false }) {
  console.log('\n🍎 [Apple App Store] Vitrin senkronizasyonu başlıyor (en-US & tr)...');
  const jwt = getAppleJwt();
  const headers = { 'Authorization': `Bearer ${jwt}`, 'Content-Type': 'application/json' };

  // 1. Sürümleri kontrol et; düzenlenebilir taslak yoksa metadata.version (3.3) taslağı oluştur (incelemeye gönderme!)
  const verRes = await httpRequest(
    `https://api.appstoreconnect.apple.com/v1/apps/${APPLE_APP_ID}/appStoreVersions?limit=10`,
    { headers: { 'Authorization': `Bearer ${jwt}` } }
  );
  if (verRes.statusCode !== 200 || !verRes.data?.data?.length) {
    throw new Error(`Apple appStoreVersions alınamadı (${verRes.statusCode}): ${extractSafeApiError(verRes)}`);
  }

  const editableStates = new Set([
    'PREPARE_FOR_SUBMISSION',
    'DEVELOPER_REJECTED',
    'REJECTED',
    'METADATA_REJECTED',
    'WAITING_FOR_REVIEW'
  ]);
  let versions = verRes.data.data;
  let editableVersion = versions.find(v => editableStates.has(v.attributes?.appStoreState));
  const liveVersion = versions.find(v => v.attributes?.appStoreState === 'READY_FOR_SALE');

  if (!editableVersion && !versions.some(v => v.attributes?.versionString === String(metadata.version))) {
    console.log(`  • Düzenlenebilir taslak yok; v${metadata.version} taslak sürümü oluşturuluyor (incelemeye gönderilmeyecek)...`);
    const createVerRes = await httpRequest(
      'https://api.appstoreconnect.apple.com/v1/appStoreVersions',
      { method: 'POST', headers },
      Buffer.from(JSON.stringify({
        data: {
          type: 'appStoreVersions',
          attributes: {
            platform: 'IOS',
            versionString: String(metadata.version)
          },
          relationships: {
            app: { data: { type: 'apps', id: APPLE_APP_ID } }
          }
        }
      }))
    );
    if (createVerRes.statusCode >= 200 && createVerRes.statusCode < 300 && createVerRes.data?.data?.id) {
      editableVersion = createVerRes.data.data;
      console.log(`  ✓ v${metadata.version} taslak sürümü oluşturuldu (State: ${editableVersion.attributes?.appStoreState}).`);
    } else {
      console.warn(`  ⚠️ v${metadata.version} taslak sürümü oluşturulamadı (${createVerRes.statusCode}): ${extractSafeApiError(createVerRes)}`);
    }
  }

  // 2. Canlı sürümde (örn. 3.2) promotionalText güncellenebiliyorsa güncelle
  if (liveVersion) {
    const liveLocsRes = await httpRequest(
      `https://api.appstoreconnect.apple.com/v1/appStoreVersions/${liveVersion.id}/appStoreVersionLocalizations`,
      { headers: { 'Authorization': `Bearer ${jwt}` } }
    );
    if (liveLocsRes.statusCode === 200) {
      for (const locObj of (liveLocsRes.data?.data || [])) {
        const loc = locObj.attributes?.locale;
        const entry = metadata.apple?.[loc];
        if (!entry?.promotionalText) continue;
        const pRes = await httpRequest(
          `https://api.appstoreconnect.apple.com/v1/appStoreVersionLocalizations/${locObj.id}`,
          { method: 'PATCH', headers },
          Buffer.from(JSON.stringify({
            data: { type: 'appStoreVersionLocalizations', id: locObj.id, attributes: { promotionalText: entry.promotionalText } }
          }))
        );
        if (pRes.statusCode >= 200 && pRes.statusCode < 300) {
          console.log(`  ✓ [${loc}] Canlı v${liveVersion.attributes?.versionString} promotionalText güncellendi.`);
        }
      }
    }
  }

  // 3. appInfos -> appInfoLocalizations (name, subtitle)
  const appInfoRes = await httpRequest(
    `https://api.appstoreconnect.apple.com/v1/apps/${APPLE_APP_ID}/appInfos?include=appInfoLocalizations`,
    { headers: { 'Authorization': `Bearer ${jwt}` } }
  );
  if (appInfoRes.statusCode !== 200 || !appInfoRes.data?.data?.length) {
    throw new Error(`Apple appInfos alınamadı (${appInfoRes.statusCode}): ${extractSafeApiError(appInfoRes)}`);
  }

  const appInfos = appInfoRes.data.data;
  const targetAppInfo = appInfos.find(i => i.attributes?.appStoreState !== 'READY_FOR_SALE') || appInfos[0];
  const existingInfoLocs = (appInfoRes.data.included || []).filter(item =>
    item.type === 'appInfoLocalizations' &&
    targetAppInfo.relationships?.appInfoLocalizations?.data?.some(ref => ref.id === item.id)
  );

  const fallbackPrivacyPolicyUrl = existingInfoLocs.find(l => l.attributes?.privacyPolicyUrl)?.attributes?.privacyPolicyUrl || null;
  const fallbackPrivacyChoicesUrl = existingInfoLocs.find(l => l.attributes?.privacyChoicesUrl)?.attributes?.privacyChoicesUrl || null;

  let appInfoLocked = false;
  for (const locale of ['en-US', 'tr']) {
    const entry = metadata.apple[locale];
    const existing = existingInfoLocs.find(l => l.attributes?.locale === locale);
    const infoAttrs = { name: entry.name, subtitle: entry.subtitle };
    if (!existing?.attributes?.privacyPolicyUrl && fallbackPrivacyPolicyUrl) {
      infoAttrs.privacyPolicyUrl = fallbackPrivacyPolicyUrl;
    }
    if (!existing?.attributes?.privacyChoicesUrl && fallbackPrivacyChoicesUrl) {
      infoAttrs.privacyChoicesUrl = fallbackPrivacyChoicesUrl;
    }

    if (existing) {
      const res = await httpRequest(
        `https://api.appstoreconnect.apple.com/v1/appInfoLocalizations/${existing.id}`,
        { method: 'PATCH', headers },
        Buffer.from(JSON.stringify({
          data: { type: 'appInfoLocalizations', id: existing.id, attributes: infoAttrs }
        }))
      );
      if (res.statusCode >= 200 && res.statusCode < 300) {
        console.log(`  ✓ [${locale}] appInfoLocalizations güncellendi ("${entry.name}" / "${entry.subtitle}")`);
      } else if (res.statusCode === 403 || res.statusCode === 409) {
        appInfoLocked = true;
      } else {
        throw new Error(`appInfoLocalizations PATCH (${locale}) hatası (${res.statusCode}): ${extractSafeApiError(res)}`);
      }
    } else {
      const res = await httpRequest(
        'https://api.appstoreconnect.apple.com/v1/appInfoLocalizations',
        { method: 'POST', headers },
        Buffer.from(JSON.stringify({
          data: {
            type: 'appInfoLocalizations',
            attributes: { locale, ...infoAttrs },
            relationships: { appInfo: { data: { type: 'appInfos', id: targetAppInfo.id } } }
          }
        }))
      );
      if (res.statusCode >= 200 && res.statusCode < 300) {
        console.log(`  ✓ [${locale}] appInfoLocalizations oluşturuldu ("${entry.name}" / "${entry.subtitle}")`);
      } else if (res.statusCode === 403 || res.statusCode === 409) {
        appInfoLocked = true;
      } else {
        throw new Error(`appInfoLocalizations POST (${locale}) hatası (${res.statusCode}): ${extractSafeApiError(res)}`);
      }
    }
  }
  if (appInfoLocked) {
    console.log(`  ℹ️ appInfo canlı sürümde kilitli; name & subtitle yeni sürüm açıldığında otomatik uygulanacak.`);
  }

  // 4. Düzenlenebilir sürüm yerelleştirmeleri (description, keywords, promotionalText, whatsNew) + görseller
  const targetVersion = editableVersion || liveVersion || versions[0];
  const isEditable = Boolean(editableVersion);

  const locsRes = await httpRequest(
    `https://api.appstoreconnect.apple.com/v1/appStoreVersions/${targetVersion.id}/appStoreVersionLocalizations`,
    { headers: { 'Authorization': `Bearer ${jwt}` } }
  );
  if (locsRes.statusCode !== 200) {
    throw new Error(`Apple sürüm yerelleştirmeleri alınamadı (${locsRes.statusCode}): ${extractSafeApiError(locsRes)}`);
  }
  const existingVerLocs = locsRes.data?.data || [];
  const verLocIdsByLocale = {};
  const fallbackSupportUrl = existingVerLocs.find(l => l.attributes?.supportUrl)?.attributes?.supportUrl || null;
  const fallbackMarketingUrl = existingVerLocs.find(l => l.attributes?.marketingUrl)?.attributes?.marketingUrl || null;

  // Düzenlenebilir sürümde bağlı build yoksa en son VALID derlemeyi bağla
  if (isEditable) {
    const linkedBuildRes = await httpRequest(
      `https://api.appstoreconnect.apple.com/v1/appStoreVersions/${targetVersion.id}/build`,
      { headers: { 'Authorization': `Bearer ${jwt}` } }
    );
    if (!linkedBuildRes.data?.data?.id) {
      const buildsRes = await httpRequest(
        `https://api.appstoreconnect.apple.com/v1/builds?filter[app]=${APPLE_APP_ID}&sort=-uploadedDate&limit=3`,
        { headers: { 'Authorization': `Bearer ${jwt}` } }
      );
      const validBuild = (buildsRes.data?.data || []).find(b => b.attributes?.processingState === 'VALID');
      if (validBuild) {
        const linkRes = await httpRequest(
          `https://api.appstoreconnect.apple.com/v1/appStoreVersions/${targetVersion.id}/relationships/build`,
          { method: 'PATCH', headers },
          Buffer.from(JSON.stringify({ data: { type: 'builds', id: validBuild.id } }))
        );
        if (linkRes.statusCode >= 200 && linkRes.statusCode < 300) {
          console.log(`  ✓ v${targetVersion.attributes?.versionString} taslağına Build ${validBuild.attributes?.version} bağlandı.`);
        }
      }
    }
  }

  for (const locale of ['en-US', 'tr']) {
    const entry = metadata.apple[locale];
    const existing = existingVerLocs.find(l => l.attributes?.locale === locale);

    if (isEditable) {
      const attrs = {
        description: sanitizeAppleText(entry.description),
        keywords: entry.keywords,
        promotionalText: sanitizeAppleText(entry.promotionalText),
        whatsNew: sanitizeAppleText(entry.whatsNew)
      };
      if (!existing?.attributes?.supportUrl && fallbackSupportUrl) {
        attrs.supportUrl = fallbackSupportUrl;
      }
      if (!existing?.attributes?.marketingUrl && fallbackMarketingUrl) {
        attrs.marketingUrl = fallbackMarketingUrl;
      }
      if (existing) {
        const res = await httpRequest(
          `https://api.appstoreconnect.apple.com/v1/appStoreVersionLocalizations/${existing.id}`,
          { method: 'PATCH', headers },
          Buffer.from(JSON.stringify({
            data: { type: 'appStoreVersionLocalizations', id: existing.id, attributes: attrs }
          }))
        );
        if (res.statusCode < 200 || res.statusCode >= 300) {
          throw new Error(`Apple sürüm yerelleştirme PATCH (${locale}) hatası (${res.statusCode}): ${extractSafeApiError(res)}`);
        }
        verLocIdsByLocale[locale] = existing.id;
        console.log(`  ✓ [${locale}] Sürüm v${targetVersion.attributes?.versionString} metinleri güncellendi.`);
      } else {
        const res = await httpRequest(
          'https://api.appstoreconnect.apple.com/v1/appStoreVersionLocalizations',
          { method: 'POST', headers },
          Buffer.from(JSON.stringify({
            data: {
              type: 'appStoreVersionLocalizations',
              attributes: { locale, ...attrs },
              relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: targetVersion.id } } }
            }
          }))
        );
        if (res.statusCode < 200 || res.statusCode >= 300 || !res.data?.data?.id) {
          throw new Error(`Apple sürüm yerelleştirme POST (${locale}) hatası (${res.statusCode}): ${extractSafeApiError(res)}`);
        }
        verLocIdsByLocale[locale] = res.data.data.id;
        console.log(`  ✓ [${locale}] Sürüm v${targetVersion.attributes?.versionString} yerelleştirmesi oluşturuldu.`);
      }
    }
  }

  // 5. Düzenlenebilir sürümde görselleri yükle
  if (isEditable && !skipImages) {
    for (const locale of ['en-US', 'tr']) {
      const verLocId = verLocIdsByLocale[locale];
      if (!verLocId) continue;
      const imgLocale = locale === 'tr' ? 'tr-TR' : 'en-US';
      const imgs = collectStoreImageFiles(imgLocale);

      const displayTargets = [
        { displayType: 'APP_IPHONE_67', files: imgs.appStoreLarge },
        { displayType: 'APP_IPHONE_61', files: imgs.appStoreMedium },
        { displayType: 'APP_IPAD_PRO_3GEN_129', files: imgs.appStoreIpad }
      ];

      for (const dt of displayTargets) {
        if (!dt.files.length) continue;
        try {
          const r = await uploadAppleScreenshotSet(jwt, verLocId, dt.displayType, dt.files);
          console.log(`  ✓ [${locale}] ${dt.displayType}: ${r.uploaded} görsel yüklendi.`);
        } catch (err) {
          console.warn(`  ⚠️ [${locale}] ${dt.displayType} yüklenemedi: ${err.message}`);
        }
      }
    }
  } else if (!isEditable) {
    console.log(`  ℹ️ Düzenlenebilir taslak sürüm yok; görseller v${metadata.version} taslağı açıldığında yüklenecektir.`);
  }

  // 6. primaryLocale: "en-US" ayarlamayı dene (en-US yerelleştirmesi ve görselleri yüklendikten sonra)
  const primaryRes = await httpRequest(
    `https://api.appstoreconnect.apple.com/v1/apps/${APPLE_APP_ID}`,
    { method: 'PATCH', headers },
    Buffer.from(JSON.stringify({
      data: {
        type: 'apps',
        id: APPLE_APP_ID,
        attributes: { primaryLocale: 'en-US' }
      }
    }))
  );
  if (primaryRes.statusCode >= 200 && primaryRes.statusCode < 300) {
    console.log('  ✓ Apple primaryLocale "en-US" olarak güncellendi.');
  } else {
    const errCode = primaryRes.data?.errors?.[0]?.code;
    if (errCode === 'ENTITY_ERROR.ATTRIBUTE.INVALID.INVALID_STATE.MISSING_SCREENSHOTS_PRIMARY_LOCALE') {
      console.warn('  ℹ️ Apple primaryLocale şu an "tr" (409: yayındaki v3.2 sürümünde sadece "tr" ekran görüntüsü olduğu için Apple yeni sürüm yayına alınana kadar geçişi kilitliyor; v3.3 tüm en-US görselleri ve URL\'leriyle hazır, v3.3 yayınlandığında en-US birincil yapılabilir).');
    } else {
      console.warn(`  ⚠️ Apple primaryLocale "en-US" ayarlanamadı (${primaryRes.statusCode}): ${extractSafeApiError(primaryRes)}`);
    }
  }
}

async function syncHuaweiListing({ metadata }) {
  console.log('\n🌸 [Huawei AppGallery] Vitrin senkronizasyonu başlıyor (en-US & tr-TR)...');
  const { jwt, subAccount } = getHuaweiJwt();

  const infoRes = await httpRequest(
    `https://connect-api.cloud.huawei.com/api/publish/v2/app-info?appId=${HUAWEI_APP_ID}`,
    {
      headers: {
        'Authorization': `Bearer ${jwt}`,
        'client_id': subAccount
      }
    }
  );
  if (infoRes.statusCode === 200 && infoRes.data?.appInfo) {
    const info = infoRes.data.appInfo;
    console.log(`  • Mevcut Huawei Durum: ${HUAWEI_STATE_MAP[info.releaseState] || info.releaseState} (State: ${info.releaseState}) | defaultLang: ${info.defaultLang || 'bilinmiyor'}`);
    if (info.defaultLang && info.defaultLang !== 'en-US') {
      const defRes = await httpRequest(
        `https://connect-api.cloud.huawei.com/api/publish/v2/app-info?appId=${HUAWEI_APP_ID}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${jwt}`,
            'client_id': subAccount,
            'Content-Type': 'application/json'
          }
        },
        Buffer.from(JSON.stringify({ defaultLang: 'en-US' }))
      );
      if (defRes.statusCode === 200 && (!defRes.data?.ret?.code || defRes.data?.ret?.code === 0)) {
        console.log('  ✓ Huawei defaultLang "en-US" olarak güncellendi.');
      } else {
        console.warn(`  ⚠️ Huawei defaultLang "en-US" güncellenemedi (${defRes.statusCode}): ${extractSafeApiError(defRes)}`);
      }
    }
  }

  for (const locale of ['en-US', 'tr-TR']) {
    const entry = metadata.huawei[locale];
    const payload = JSON.stringify({
      lang: locale,
      appName: entry.appName,
      briefInfo: entry.briefInfo,
      appDesc: entry.appDesc,
      newFeatures: entry.newFeatures
    });

    const res = await httpRequest(
      `https://connect-api.cloud.huawei.com/api/publish/v2/app-language-info?appId=${HUAWEI_APP_ID}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${jwt}`,
          'client_id': subAccount,
          'Content-Type': 'application/json'
        }
      },
      Buffer.from(payload)
    );

    if (res.statusCode !== 200 || (res.data?.ret?.code !== 0 && res.data?.ret?.code !== undefined)) {
      console.warn(`  ⚠️ Huawei [${locale}] güncellenemedi (${res.statusCode}): ${extractSafeApiError(res)}`);
    } else {
      console.log(`  ✓ [${locale}] appName, briefInfo, appDesc ve newFeatures güncellendi ("${entry.appName}")`);
    }
  }
}

async function syncListings({ dryRun = false, store = 'all', skipImages = false }) {
  const validStores = new Set(['all', 'google', 'apple', 'huawei']);
  if (!validStores.has(store)) {
    throw new Error(`Geçersiz --store değeri: "${store}". Geçerliler: google, apple, huawei, all`);
  }

  const metadata = loadStoreMetadata();
  const charSummary = validateStoreMetadata(metadata);

  const selectedStores = store === 'all' ? ['google', 'apple', 'huawei'] : [store];

  console.log('==============================================================');
  console.log(`🏪 GEZGİN MAĞAZA VİTRİNİ SENKRONİZASYONU ${dryRun ? '(DRY-RUN)' : '(CANLI)'}`);
  console.log(`   Hedef Sürüm : v${metadata.version} | Ana Dil: ${metadata.primaryLocale}`);
  console.log(`   Mağazalar   : ${selectedStores.join(', ')} | Görseller: ${skipImages ? 'Atlanacak' : 'Dahil'}`);
  console.log('==============================================================');

  console.log('\n✅ Karakter Sınırı Doğrulaması (PASS):');
  for (const item of charSummary) {
    console.log(`  • ${item.store.padEnd(10)} [${item.locale.padEnd(5)}] ${item.field.padEnd(16)}: ${item.len}/${item.max}`);
  }

  if (dryRun) {
    console.log('\n📋 DRY-RUN ÖZET PLANI (Hiçbir yazma isteği gönderilmedi):');
    if (selectedStores.includes('google')) {
      console.log('\n  🤖 Google Play (en-US + tr-TR):');
      for (const loc of ['en-US', 'tr-TR']) {
        const g = metadata.googlePlay[loc];
        const imgs = collectStoreImageFiles(loc);
        console.log(`    - [${loc}] "${g.title}" | "${g.shortDescription}"`);
        console.log(`      Görseller (${skipImages ? 'SKIP' : 'YÜKLENECEK'}): phone=${imgs.phoneScreenshots.length}, tablet10=${imgs.tenInchScreenshots.length}, featureGraphic=${imgs.featureGraphic.length}`);
      }
    }
    if (selectedStores.includes('apple')) {
      console.log('\n  🍎 Apple App Store (en-US + tr):');
      for (const loc of ['en-US', 'tr']) {
        const a = metadata.apple[loc];
        const imgLoc = loc === 'tr' ? 'tr-TR' : 'en-US';
        const imgs = collectStoreImageFiles(imgLoc);
        console.log(`    - [${loc}] "${a.name}" / "${a.subtitle}"`);
        console.log(`      Hazır Görseller: 6.7/6.9"=${imgs.appStoreLarge.length}, 6.1"=${imgs.appStoreMedium.length}, iPad=${imgs.appStoreIpad.length}`);
      }
    }
    if (selectedStores.includes('huawei')) {
      console.log('\n  🌸 Huawei AppGallery (en-US + tr-TR):');
      for (const loc of ['en-US', 'tr-TR']) {
        const h = metadata.huawei[loc];
        console.log(`    - [${loc}] "${h.appName}" | "${h.briefInfo}"`);
      }
    }
    console.log('\n✨ Dry-run tamamlandı.');
    return;
  }

  if (selectedStores.includes('google')) {
    await syncGooglePlayListing({ metadata, skipImages });
  }
  if (selectedStores.includes('apple')) {
    await syncAppleListing({ metadata, skipImages });
  }
  if (selectedStores.includes('huawei')) {
    await syncHuaweiListing({ metadata });
  }

  console.log('\n🎉 Seçili mağazaların vitrin senkronizasyonu başarıyla tamamlandı!');
}

// ---------------------------------------------------------------------------
// 4. ANDROID BUILD İŞLEMİ (Vite + Capacitor + Gradle)
// ---------------------------------------------------------------------------
function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    console.log(`\n💻 ÇALIŞTIRILIYOR: ${command} ${args.join(' ')}`);
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
      ...options
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Komut başarısız oldu (çıkış kodu ${code}): ${command} ${args.join(' ')}`));
      }
    });

    child.on('error', reject);
  });
}

function resolveJavaHome() {
  if (process.env.JAVA_HOME && fs.existsSync(process.env.JAVA_HOME)) {
    return process.env.JAVA_HOME;
  }
  const defaultJbr = 'C:\\Program Files\\Android\\Android Studio\\jbr';
  if (fs.existsSync(defaultJbr)) {
    return defaultJbr;
  }
  return null;
}

function bumpAndroidVersion() {
  const gradlePath = path.join(ANDROID_DIR, 'app', 'build.gradle');
  if (!fs.existsSync(gradlePath)) {
    throw new Error(`build.gradle bulunamadı: ${gradlePath}`);
  }
  let content = fs.readFileSync(gradlePath, 'utf8');
  let oldCode = null;
  let newCode = null;
  let oldName = null;
  let newName = null;

  content = content.replace(/versionCode\s+(\d+)/, (match, codeStr) => {
    oldCode = parseInt(codeStr, 10);
    newCode = oldCode + 1;
    return `versionCode ${newCode}`;
  });

  content = content.replace(/versionName\s+"([0-9.]+)"/, (match, nameStr) => {
    oldName = nameStr;
    const num = parseFloat(nameStr);
    newName = Number.isNaN(num) ? nameStr : (Math.round((num + 0.1) * 10) / 10).toFixed(1);
    return `versionName "${newName}"`;
  });

  fs.writeFileSync(gradlePath, content, 'utf8');
  console.log(`\n🔼 Android sürümü otomatik artırıldı: versionCode ${oldCode} -> ${newCode}, versionName "${oldName}" -> "${newName}"`);
}

async function buildAndroid({ bump = false } = {}) {
  console.log('==============================================================');
  console.log('📱 GEZGİN: ANDROID DERLEME SÜRECİ BAŞLATILIYOR');
  console.log('==============================================================');

  if (bump) {
    bumpAndroidVersion();
  }

  console.log('\n[Adım 1/3] Web varlıkları derleniyor (npm run build)...');
  await runCommand('npm', ['run', 'build'], { cwd: ROOT_DIR });

  console.log('\n[Adım 2/3] Capacitor Android senkronizasyonu yapılıyor (npx cap sync android)...');
  await runCommand('npx', ['cap', 'sync', 'android'], { cwd: ROOT_DIR });

  console.log('\n[Adım 3/3] Android AAB ve APK paketleri derleniyor (Gradle Release)...');
  const javaHome = resolveJavaHome();
  const env = { ...process.env };
  if (javaHome) {
    env.JAVA_HOME = javaHome;
    env.PATH = `${path.join(javaHome, 'bin')}${path.delimiter}${env.PATH}`;
    console.log(`  ✓ JAVA_HOME ayarlandı: ${javaHome}`);
  } else {
    console.warn('  ⚠️ Uyarı: JAVA_HOME ortam değişkeni bulunamadı. Sistem varsayılanı kullanılacak.');
  }

  const isWindows = process.platform === 'win32';
  const gradlewCmd = isWindows ? 'gradlew.bat' : './gradlew';

  await runCommand(gradlewCmd, ['bundleRelease', 'assembleRelease'], {
    cwd: ANDROID_DIR,
    env
  });

  console.log('\n==============================================================');
  console.log('✅ DERLEME TAMAMLANDI - ÇIKTI KONTROLÜ:');
  console.log('==============================================================');

  if (fs.existsSync(RELEASE_AAB_PATH)) {
    const statAab = fs.statSync(RELEASE_AAB_PATH);
    const sizeMb = (statAab.size / (1024 * 1024)).toFixed(2);
    console.log(`  ✓ Google Play Paketi (AAB): ${RELEASE_AAB_PATH}`);
    console.log(`    Boyut: ${sizeMb} MB (${statAab.size} bayt)`);
  } else {
    throw new Error(`AAB dosyası bulunamadı: ${RELEASE_AAB_PATH}`);
  }

  if (fs.existsSync(RELEASE_APK_PATH)) {
    const statApk = fs.statSync(RELEASE_APK_PATH);
    const sizeMb = (statApk.size / (1024 * 1024)).toFixed(2);
    console.log(`  ✓ Huawei AppGallery Paketi (APK): ${RELEASE_APK_PATH}`);
    console.log(`    Boyut: ${sizeMb} MB (${statApk.size} bayt)`);
  } else {
    throw new Error(`APK dosyası bulunamadı: ${RELEASE_APK_PATH}`);
  }

  console.log('\nPaketler başarıyla imzalandı ve mağazalara yüklenmeye hazır!');
}

// ---------------------------------------------------------------------------
// 5. ANA DURUM RAPORU (STATUS)
// ---------------------------------------------------------------------------
async function printAllStatuses() {
  console.log('==============================================================');
  console.log('🌍 GEZGİN: 3 MAĞAZA CANLI DURUM KONTROLÜ');
  console.log(`   Tarih: ${new Date().toLocaleString('tr-TR')}`);
  console.log('==============================================================');

  console.log('Canlı mağaza sunucularından durumlar sorgulanıyor...\n');
  const [google, huawei, apple] = await Promise.all([
    getGooglePlayStatus(),
    getHuaweiStatus(),
    getAppleStatus()
  ]);

  // 1. Google Play Store
  console.log('──────────────────────────────────────────────────────────────');
  console.log('🤖 1. GOOGLE PLAY STORE (Android)');
  console.log('──────────────────────────────────────────────────────────────');
  if (google.success) {
    console.log(`  • Paket Adı       : ${google.packageName}`);
    console.log(`  • Dağıtım Kanalı   : ${google.track.toUpperCase()}`);
    console.log(`  • Sürüm Adı        : ${google.releaseName}`);
    console.log(`  • VersionCode      : ${google.versionCodes.join(', ') || 'Yok'}`);
    console.log(`  • Canlı Durum      : 🟢 ${google.statusTr} (${google.status})`);
  } else {
    console.log(`  • Hata             : ❌ ${google.error}`);
  }

  // 2. Huawei AppGallery
  console.log('\n──────────────────────────────────────────────────────────────');
  console.log('🌸 2. HUAWEI APPGALLERY (Android / HarmonyOS)');
  console.log('──────────────────────────────────────────────────────────────');
  if (huawei.success) {
    console.log(`  • App ID           : ${huawei.appId}`);
    console.log(`  • En Son Sürüm     : ${huawei.versionNumber} (Kod: ${huawei.versionCode})`);
    console.log(`  • Yayındaki Sürüm  : ${huawei.onShelfVersionNumber}`);
    const icon = huawei.releaseState === 0 ? '🟢' : huawei.releaseState === 5 ? '🟡' : (huawei.releaseState === 4 || huawei.releaseState === 8) ? '🔴' : 'ℹ️';
    console.log(`  • Canlı Durum      : ${icon} ${huawei.statusTr} (State: ${huawei.releaseState})`);
    if (huawei.auditOpinion && (huawei.releaseState === 4 || huawei.releaseState === 8)) {
      console.log(`  • İnceleme Notu    : ${huawei.auditOpinion.trim()}`);
    }
  } else {
    console.log(`  • Hata             : ❌ ${huawei.error}`);
  }

  // 3. Apple App Store
  console.log('\n──────────────────────────────────────────────────────────────');
  console.log('🍎 3. APPLE APP STORE (iOS)');
  console.log('──────────────────────────────────────────────────────────────');
  if (apple.success) {
    console.log(`  • App ID           : ${apple.appId}`);
    console.log(`  • Sürüm Numarası   : ${apple.versionString}`);
    console.log(`  • Derleme (Build)  : ${apple.buildVersion}`);
    if (apple.buildUploadedDate) {
      console.log(`  • Yükleme Tarihi   : ${new Date(apple.buildUploadedDate).toLocaleString('tr-TR')}`);
    }
    const icon = apple.appStoreState === 'READY_FOR_SALE' ? '🟢' : (apple.appStoreState === 'WAITING_FOR_REVIEW' || apple.appStoreState === 'IN_REVIEW') ? '🟡' : 'ℹ️';
    console.log(`  • Canlı Durum      : ${icon} ${apple.statusTr} (${apple.appStoreState})`);
  } else {
    console.log(`  • Hata             : ❌ ${apple.error}`);
  }

  console.log('\n==============================================================');
  console.log('✨ Durum kontrolü tamamlandı.');
  console.log('==============================================================');
}

// ---------------------------------------------------------------------------
// ANA GİRİŞ NOKTASI
// ---------------------------------------------------------------------------
async function main() {
  const cli = parseCliArgs();

  try {
    switch (cli.command) {
      case 'status':
        await printAllStatuses();
        break;

      case 'build-android':
        await buildAndroid({ bump: cli.bump });
        break;

      case 'deploy-google':
        await deployGooglePlay({ name: cli.name, notes: cli.notes });
        break;

      case 'deploy-huawei':
        await deployHuaweiAppGallery({ notes: cli.notes });
        break;

      case 'deploy-android':
        console.log('🎯 Tek komutla Android derleme ve 2 mağazaya (Google + Huawei) yükleme başlatılıyor...\n');
        await buildAndroid({ bump: cli.bump });
        await deployGooglePlay({ name: cli.name, notes: cli.notes });
        await deployHuaweiAppGallery({ notes: cli.notes });
        console.log('\n🎉 TEBRİKLER! Android derlemesi tamamlandı ve Google Play ile Huawei AppGallery\'ye yüklendi.');
        break;

      case 'sync-listings':
        await syncListings({ dryRun: cli.dryRun, store: cli.store, skipImages: cli.skipImages });
        break;

      default:
        console.error(`Bilinmeyen komut: ${cli.command}`);
        console.error('Kullanılabilir komutlar: status, build-android, deploy-google, deploy-huawei, deploy-android, sync-listings');
        process.exit(1);
    }
  } catch (err) {
    console.error('\n❌ İŞLEM SIRASINDA BİR HATA OLUŞTU:');
    console.error(err.message || err);
    process.exit(1);
  }
}

main();
