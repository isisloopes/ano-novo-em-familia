// IndexedDB storage for player avatar media (photos, GIFs, MP4/WebM videos)
// Avoids the ~5MB localStorage limit while staying 100% offline!

const DB_NAME = 'anf_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'media';

interface MediaRecord {
  id: string;
  blob: Blob;
  mimeType: string;
}

let dbPromise: Promise<IDBDatabase> | null = null;
const objectUrlCache = new Map<string, { url: string; mimeType: string }>();

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export function isVideoMime(mime?: string): boolean {
  if (!mime) return false;
  const lower = mime.toLowerCase();
  return lower.startsWith('video/') || lower.includes('mp4') || lower.includes('webm');
}

export async function saveMediaBlob(id: string, blob: Blob, mimeType?: string): Promise<void> {
  const db = await openDB();
  const finalMime = mimeType || blob.type || 'application/octet-stream';
  const record: MediaRecord = { id, blob, mimeType: finalMime };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  // Update in-memory cache so UI updates immediately
  const prev = objectUrlCache.get(id);
  if (prev) {
    URL.revokeObjectURL(prev.url);
  }
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(id, { url, mimeType: finalMime });
}

export async function getMediaBlob(
  id: string
): Promise<{ blob: Blob; mimeType: string; url: string } | null> {
  try {
    const db = await openDB();
    const record = await new Promise<MediaRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as MediaRecord | undefined);
      req.onerror = () => reject(req.error);
    });

    if (!record || !record.blob) return null;
    const mimeType = record.mimeType || record.blob.type;
    const cached = objectUrlCache.get(id);
    if (cached) {
      return { blob: record.blob, mimeType, url: cached.url };
    }
    const url = URL.createObjectURL(record.blob);
    objectUrlCache.set(id, { url, mimeType });
    return { blob: record.blob, mimeType, url };
  } catch {
    return null;
  }
}

export async function getMediaUrl(
  id: string
): Promise<{ url: string; mimeType: string } | null> {
  const cached = objectUrlCache.get(id);
  if (cached) return cached;

  try {
    const db = await openDB();
    const record = await new Promise<MediaRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as MediaRecord | undefined);
      req.onerror = () => reject(req.error);
    });

    if (!record || !record.blob) return null;
    const url = URL.createObjectURL(record.blob);
    const entry = { url, mimeType: record.mimeType || record.blob.type };
    objectUrlCache.set(id, entry);
    return entry;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const prev = objectUrlCache.get(id);
  if (prev) {
    URL.revokeObjectURL(prev.url);
    objectUrlCache.delete(id);
  }
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cleanup errors
  }
}

// Preserves full vertical aspect ratio (no square cropping!) for large photos,
// while keeping GIFs and MP4/WebM videos untouched as original Blobs.
export async function prepareMediaBlob(file: File): Promise<{ blob: Blob; mimeType: string }> {
  const lowerName = file.name.toLowerCase();
  const isVideo =
    file.type.startsWith('video/') ||
    lowerName.endsWith('.mp4') ||
    lowerName.endsWith('.webm');
  const isGif = file.type === 'image/gif' || lowerName.endsWith('.gif');

  if (isVideo) {
    const mime =
      file.type || (lowerName.endsWith('.webm') ? 'video/webm' : 'video/mp4');
    return { blob: file, mimeType: mime };
  }

  if (isGif) {
    return { blob: file, mimeType: 'image/gif' };
  }

  // Static image: resize proportionally only if > 960px max side (never crop head or feet!)
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        let w = img.width;
        let h = img.height;
        if (w <= maxDim && h <= maxDim) {
          resolve({ blob: file, mimeType: file.type || 'image/png' });
          return;
        }
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ blob: file, mimeType: file.type || 'image/png' });
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/webp';
        canvas.toBlob(
          (b) => {
            if (b) resolve({ blob: b, mimeType: outType });
            else resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
          },
          outType,
          0.88
        );
      };
      img.onerror = () => resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
    reader.readAsDataURL(file);
  });
}
