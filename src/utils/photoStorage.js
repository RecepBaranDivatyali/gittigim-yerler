// photoStorage.js - Offline IndexedDB Photo Storage with Canvas Compression
const DB_NAME = 'GezginPhotosDB';
const DB_VERSION = 1;
const STORE_NAME = 'photos';

let dbPromise = null;

function getDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      console.warn('IndexedDB is not supported in this environment.');
      resolve(null);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('targetId', 'targetId', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = (e) => {
      resolve(e.target.result);
    };

    request.onerror = (e) => {
      console.error('IndexedDB open error:', e);
      resolve(null);
    };
  });

  return dbPromise;
}

/**
 * Resizes and compresses an image file or dataURL using HTML5 canvas.
 * Max dimension 1200px, quality 0.82 JPEG to keep storage fast and lightweight.
 */
export async function compressImage(fileOrDataUrl, maxWidth = 1200, maxHeight = 1200, quality = 0.82) {
  // Method A: Fast hardware-accelerated off-thread decoding via createImageBitmap
  if (typeof createImageBitmap !== 'undefined' && (fileOrDataUrl instanceof Blob || fileOrDataUrl instanceof File)) {
    try {
      const bitmap = await createImageBitmap(fileOrDataUrl);
      let width = bitmap.width;
      let height = bitmap.height;

      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0, width, height);
        bitmap.close();
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        return { dataUrl, width, height };
      }
      bitmap.close();
    } catch (bitmapErr) {
      console.warn('createImageBitmap fallback to URL object:', bitmapErr);
    }
  }

  // Method B: High-performance URL.createObjectURL (avoids huge base64 memory spikes of FileReader)
  return new Promise((resolve, reject) => {
    const img = new Image();
    let objectUrl = null;

    const process = () => {
      try {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { alpha: false });

        if (!ctx) {
          resolve({ dataUrl: img.src, width: img.width, height: img.height });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ dataUrl, width, height });
      } catch (err) {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        console.warn('Canvas compression fallback:', err);
        resolve(typeof fileOrDataUrl === 'string' ? { dataUrl: fileOrDataUrl, width: 800, height: 600 } : null);
      }
    };

    img.onload = process;
    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image for compression'));
    };

    if (typeof fileOrDataUrl === 'string') {
      img.src = fileOrDataUrl;
    } else if (fileOrDataUrl instanceof Blob || fileOrDataUrl instanceof File) {
      objectUrl = URL.createObjectURL(fileOrDataUrl);
      img.src = objectUrl;
    } else {
      reject(new Error('Invalid image input'));
    }
  });
}

/**
 * Saves a photo for a given destination (e.g. 'TR', 'FR', 'TR::34', 'IT::Roma').
 */
export async function savePhoto(targetId, fileOrDataUrl, caption = '') {
  try {
    const db = await getDB();
    if (!db) return null;

    const compressed = await compressImage(fileOrDataUrl);
    if (!compressed || !compressed.dataUrl) return null;

    const record = {
      id: 'photo_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8),
      targetId: String(targetId),
      dataUrl: compressed.dataUrl,
      width: compressed.width,
      height: compressed.height,
      caption: String(caption || '').trim(),
      createdAt: new Date().toISOString()
    };

    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.add(record);

      req.onsuccess = () => resolve(record);
      req.onerror = (e) => {
        console.error('Save photo error:', e);
        resolve(null);
      };
    });
  } catch (err) {
    console.error('Error saving photo:', err);
    return null;
  }
}

/**
 * Retrieves all photos for a specific destination.
 */
export async function getPhotosByTarget(targetId) {
  try {
    const db = await getDB();
    if (!db) return [];

    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('targetId');
      const req = index.getAll(String(targetId));

      req.onsuccess = (e) => {
        const results = e.target.result || [];
        const visible = results.filter(p => !p.stashUid);
        visible.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        resolve(visible);
      };

      req.onerror = () => resolve([]);
    });
  } catch (err) {
    console.error('Error fetching photos by target:', err);
    return [];
  }
}

/**
 * Deletes a single photo by its ID.
 */
export async function deletePhoto(photoId) {
  try {
    const db = await getDB();
    if (!db) return false;

    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(photoId);

      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  } catch (err) {
    console.error('Error deleting photo:', err);
    return false;
  }
}

/**
 * Deletes all photos associated with a specific target destination.
 */
export async function deletePhotosByTarget(targetId) {
  try {
    const db = await getDB();
    if (!db) return false;

    const photos = await getPhotosByTarget(targetId);
    if (!photos || photos.length === 0) return true;

    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      photos.forEach(p => {
        if (p && p.id) store.delete(p.id);
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = (e) => {
        console.error('Error in batch photo delete tx:', e);
        resolve(false);
      };
    });
  } catch (err) {
    console.error('Error deleting photos by target:', err);
    return false;
  }
}

/** Gizli (çıkış yapmış hesaplara ait) olanlar dahil tüm kayıtlar; okunamazsa null. */
async function readAllRecords() {
  const db = await getDB();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = (e) => resolve(e.target.result || []);
    req.onerror = () => resolve(null);
  });
}

/** Tek işlemde yazar/siler; yalnızca işlem tamamlanınca true döner. */
async function writeRecords(puts = [], deleteIds = []) {
  const db = await getDB();
  if (!db) return false;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
    tx.onabort = () => resolve(false);
    puts.forEach(p => store.put(p));
    deleteIds.forEach(id => store.delete(id));
  });
}

async function changeRecords(build) {
  try {
    const all = await readAllRecords();
    if (!all) return false;
    const { puts = [], deleteIds = [] } = build(all);
    return await writeRecords(puts, deleteIds);
  } catch (err) {
    console.error('Photo storage update error:', err);
    return false;
  }
}

/**
 * Retrieves all photos stored in the database.
 */
export async function getAllPhotos(limit = 100) {
  try {
    const results = (await readAllRecords() || []).filter(p => !p.stashUid);
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return results.slice(0, limit);
  } catch (err) {
    console.error('Error fetching all photos:', err);
    return [];
  }
}

/**
 * Gets total count of photos stored in IndexedDB.
 */
export async function getTotalPhotoCount() {
  return (await getAllPhotos(Infinity)).length;
}

export async function hasPhotosMatching(matchesTarget) {
  return (await getAllPhotos(Infinity)).some(p => matchesTarget(String(p.targetId)));
}

/** Çıkışta: görünen fotoğrafları bu hesabın gizli alanına taşır. */
export async function stashPhotos(uid) {
  if (!uid) return false;
  return changeRecords(all => ({ puts: all.filter(p => !p.stashUid).map(p => ({ ...p, stashUid: String(uid) })) }));
}

// Kesin uid bilinmediğinde fotoğraflar küçük harfli sahip anahtarıyla saklanabilir (gv_data_owner_key).
const isStashOf = (p, uid) => Boolean(p.stashUid) && (p.stashUid === String(uid) || p.stashUid === String(uid).toLowerCase());

/** Girişte: yalnızca bu hesabın gizli fotoğraflarını geri getirir. Tekrar çağrılması güvenlidir. */
export async function restorePhotos(uid) {
  if (!uid) return false;
  return changeRecords(all => ({
    puts: all.filter(p => isStashOf(p, uid)).map(p => {
      const visible = { ...p };
      delete visible.stashUid;
      return visible;
    })
  }));
}

/** Hesap silmede: bu hesabın gizli fotoğraflarını kalıcı olarak siler. */
export async function deleteStashedPhotos(uid) {
  if (!uid) return false;
  return changeRecords(all => ({ deleteIds: all.filter(p => isStashOf(p, uid)).map(p => p.id) }));
}

/**
 * Deletes all visible photos. Other accounts' stashed photos are kept.
 */
export async function deleteAllPhotos() {
  return changeRecords(all => ({ deleteIds: all.filter(p => !p.stashUid).map(p => p.id) }));
}
