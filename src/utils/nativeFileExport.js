// nativeFileExport.js - Android/Huawei (EMUI) WebView, iOS ve Web için birleşik dosya kaydet/paylaş yardımcısı.
// Android WebView `<a download>` ve `blob:` indirmelerini sessizce yutar; bu yüzden yerli köprü (NativeFileBridge) kullanılır.

export function hasNativeFileBridge() {
  return typeof window !== 'undefined' && Boolean(window.NativeFileBridge);
}

function parseBridgeResult(raw) {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === 'object' ? parsed : { ok: false };
  } catch {
    return { ok: false };
  }
}

/** data: URL -> Blob (fetch kullanmadan; bazı EMUI WebView'larında fetch('data:') engelleniyor) */
export function dataUrlToBlob(dataUrl) {
  const str = String(dataUrl || '');
  const commaIdx = str.indexOf(',');
  if (commaIdx < 0) throw new Error('INVALID_DATA_URL');
  const header = str.slice(0, commaIdx);
  const mimeMatch = /^data:([^;,]+)/i.exec(header);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const payload = str.slice(commaIdx + 1);
  if (/;base64/i.test(header)) {
    const bin = atob(payload);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  return new Blob([decodeURIComponent(payload)], { type: mime });
}

function isMobileUserAgent() {
  try {
    return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
  } catch {
    return false;
  }
}

function browserDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 15000);
}

async function tryWebShare(blob, fileName, mime, shareTitle) {
  if (typeof navigator === 'undefined' || !navigator.share || typeof File === 'undefined') return null;
  try {
    const file = new File([blob], fileName, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: shareTitle });
      return { ok: true, method: 'web-share' };
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return { ok: false, cancelled: true };
  }
  return null;
}

export async function exportPngDataUrl(dataUrl, fileName, { shareTitle = 'Roamo', mode = 'download' } = {}) {
  if (hasNativeFileBridge()) {
    try {
      const bridge = window.NativeFileBridge;
      if (mode === 'share' && typeof bridge.shareFileBase64 === 'function') {
        const res = parseBridgeResult(bridge.shareFileBase64(dataUrl, fileName, 'image/png', shareTitle));
        if (res.ok) return { method: 'android-native-share', ...res };
      } else if (typeof bridge.saveImageBase64 === 'function') {
        const res = parseBridgeResult(bridge.saveImageBase64(dataUrl, fileName, 'image/png', true));
        if (res.ok) return { method: 'android-native-save', ...res };
      }
    } catch {}
  }

  const blob = dataUrlToBlob(dataUrl);
  if (mode === 'share' || isMobileUserAgent()) {
    const shared = await tryWebShare(blob, fileName, 'image/png', shareTitle);
    if (shared) return shared;
  }
  browserDownload(blob, fileName);
  return { ok: true, method: 'browser-download' };
}

export async function exportJsonTextFile(jsonString, fileName, { shareTitle = 'Roamo Backup' } = {}) {
  if (hasNativeFileBridge() && typeof window.NativeFileBridge.saveTextFile === 'function') {
    try {
      const res = parseBridgeResult(window.NativeFileBridge.saveTextFile(jsonString, fileName, 'application/json', true));
      if (res.ok) return { method: 'android-native-save', ...res };
    } catch {}
  }

  const blob = new Blob([jsonString], { type: 'application/json' });
  if (isMobileUserAgent()) {
    const shared = await tryWebShare(blob, fileName, 'application/json', shareTitle);
    if (shared) return shared;
  }
  browserDownload(blob, fileName);
  return { ok: true, method: 'browser-download' };
}

/** Görünür geri bildirim: indirme/paylaşım butonları artık asla "tepkisiz" görünmez. */
export function showExportToast(message) {
  try {
    if (typeof document === 'undefined') return;
    const old = document.getElementById('roamo-export-toast');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'roamo-export-toast';
    el.setAttribute('role', 'status');
    el.textContent = String(message || '');
    el.style.cssText = [
      'position:fixed', 'left:50%', 'transform:translateX(-50%)',
      'bottom:calc(env(safe-area-inset-bottom, 0px) + 96px)',
      'max-width:min(92vw,420px)', 'padding:12px 18px', 'border-radius:14px',
      'background:rgba(15,23,42,0.96)', 'color:#f8fafc', 'font-size:0.9rem', 'font-weight:600',
      'box-shadow:0 10px 30px rgba(0,0,0,0.45)', 'border:1px solid rgba(148,163,184,0.35)',
      'z-index:30000', 'text-align:center'
    ].join(';');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  } catch {}
}
