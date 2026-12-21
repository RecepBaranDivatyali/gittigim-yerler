import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  dataUrlToBlob,
  exportPngDataUrl,
  exportJsonTextFile,
  hasNativeFileBridge
} from '../src/utils/nativeFileExport.js';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

test('Huawei: Add Remaining to Wishlist ve hızlı ülke seçici dinleyicileri Profil sekmesinde bağlanır, Ayarlar sekmesinde değil', () => {
  const src = read('../src/components/ProfileView.js');
  const profileStart = src.indexOf('function renderProfileTab(');
  const settingsStart = src.indexOf('function renderSettingsTab(');
  assert.ok(profileStart > -1 && settingsStart > profileStart);

  const profileBody = src.slice(profileStart, settingsStart);
  const settingsBody = src.slice(settingsStart, src.indexOf('function renderMedalsTab('));

  assert.match(profileBody, /btn-quick-country-wizard'\)\?\.addEventListener/);
  assert.match(profileBody, /\.bucket-action-btn\[data-list-id\]/);
  assert.match(profileBody, /applyBucketListToWishlist\(listId\)/);
  assert.doesNotMatch(settingsBody, /\.bucket-action-btn\[data-list-id\]/);
  assert.doesNotMatch(settingsBody, /btn-quick-country-wizard'\)\?\.addEventListener/);
});

test('Huawei: ham <a download> yalnızca nativeFileExport.js içinde kalır', () => {
  const profile = read('../src/components/ProfileView.js');
  const stats = read('../src/components/StatsView.js');
  const storage = read('../src/utils/storage.js');

  for (const src of [profile, stats, storage]) {
    assert.doesNotMatch(src, /\.download\s*=/);
    assert.doesNotMatch(src, /createObjectURL/);
  }
  assert.match(profile, /exportPngDataUrl/);
  assert.match(stats, /exportPngDataUrl/);
  assert.match(storage, /exportJsonTextFile/);
  assert.match(read('../src/utils/nativeFileExport.js'), /a\.download\s*=\s*fileName/);
});

test('dataUrlToBlob base64 PNG veriyi fetch kullanmadan çözer', async () => {
  const blob = dataUrlToBlob('data:image/png;base64,iVBORw0KGgo=');
  assert.equal(blob.type, 'image/png');
  assert.equal(blob.size, 8);
  assert.throws(() => dataUrlToBlob('not-a-data-url'));
});

test('exportPngDataUrl & exportJsonTextFile: Android köprüsü varken doğru yerli metotları çağırır', async () => {
  const calls = [];
  globalThis.window = {
    NativeFileBridge: {
      saveImageBase64: (...a) => { calls.push(['saveImageBase64', ...a]); return JSON.stringify({ ok: true, savedToGallery: true }); },
      shareFileBase64: (...a) => { calls.push(['shareFileBase64', ...a]); return JSON.stringify({ ok: true, openedChooser: true }); },
      saveTextFile: (...a) => { calls.push(['saveTextFile', ...a]); return JSON.stringify({ ok: true, savedToDownloads: true }); }
    }
  };
  try {
    assert.equal(hasNativeFileBridge(), true);

    const saved = await exportPngDataUrl('data:image/png;base64,AAAA', 'poster.png', { mode: 'download' });
    assert.equal(saved.method, 'android-native-save');
    assert.equal(saved.savedToGallery, true);
    assert.deepEqual(calls[0].slice(0, 4), ['saveImageBase64', 'data:image/png;base64,AAAA', 'poster.png', 'image/png']);

    const shared = await exportPngDataUrl('data:image/png;base64,AAAA', 'poster.png', { mode: 'share', shareTitle: 'T' });
    assert.equal(shared.method, 'android-native-share');
    assert.equal(calls[1][0], 'shareFileBase64');

    const json = await exportJsonTextFile('{"a":1}', 'roamo-backup.json');
    assert.equal(json.method, 'android-native-save');
    assert.equal(json.savedToDownloads, true);
    assert.deepEqual(calls[2].slice(0, 4), ['saveTextFile', '{"a":1}', 'roamo-backup.json', 'application/json']);
  } finally {
    delete globalThis.window;
  }
});

test('Android: NativeFileBridge MediaStore + FileProvider + güvenli dosya adı, izin eklemeden ve R8 korumalı', () => {
  const java = read('../android/app/src/main/java/com/gittigimyerler/app/MainActivity.java');
  const pro = read('../android/app/proguard-rules.pro');
  const manifest = read('../android/app/src/main/AndroidManifest.xml');
  const paths = read('../android/app/src/main/res/xml/file_paths.xml');

  for (const token of ['NativeFileBridge', 'saveImageBase64', 'saveTextFile', 'shareFileBase64', 'MediaStore', 'FileProvider', 'sanitizeFileName', 'IS_PENDING']) {
    assert.ok(java.includes(token), `${token} bulunmalı`);
  }
  assert.match(pro, /MainActivity\$NativeFileBridge/);
  assert.doesNotMatch(manifest, /WRITE_EXTERNAL_STORAGE/);
  assert.match(paths, /exports\//);
});
