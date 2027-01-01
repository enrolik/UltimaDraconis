import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, appId, auth } from '../firebase.js';
import { createUniqueId } from './dndHelpers.js';

export const MEDIA_LIMITS_MB = {
  map: 10,
  atlas: 10,
  world: 10,
  banner: 8,
  portrait: 5,
  avatar: 5,
  summon: 5,
  lore: 5,
  frame: 3
};

const DEFAULT_INLINE_SAFE_BYTES = 520_000;

export function formatMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

function renderToCanvas(img, maxDim) {
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > maxDim || h > maxDim) {
    if (w >= h) {
      h = Math.max(1, Math.round((h * maxDim) / w));
      w = maxDim;
    } else {
      w = Math.max(1, Math.round((w * maxDim) / h));
      h = maxDim;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function encodeImageWithCap(img, { maxDim, quality, preserveAlpha, maxBytes }) {
  const targetMime = preserveAlpha ? 'image/png' : 'image/webp';
  const fallbackMime = preserveAlpha ? 'image/png' : 'image/jpeg';

  let currentDim = maxDim;
  let currentQuality = quality;
  let blob = null;
  let mime = targetMime;

  for (let attempt = 0; attempt < 5; attempt++) {
    const canvas = renderToCanvas(img, currentDim);
    blob = await canvasToBlob(canvas, targetMime, currentQuality);
    if (!blob || (targetMime === 'image/webp' && blob.type !== 'image/webp')) {
      mime = fallbackMime;
      blob = await canvasToBlob(canvas, fallbackMime, currentQuality);
    } else {
      mime = blob.type || targetMime;
    }

    if (!maxBytes || !blob || blob.size <= maxBytes) break;
    if (!preserveAlpha && currentQuality > 0.52) {
      currentQuality = Math.max(0.5, currentQuality - 0.14);
    } else {
      currentDim = Math.max(256, Math.round(currentDim * 0.78));
    }
  }

  if (!blob) {
    throw new Error('Не удалось сжать изображение.');
  }

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  return { blob, mime, ext };
}

/**
 * Validates file type & MB size limit, compresses client-side (WebP/PNG),
 * uploads to Firebase Storage, and falls back to a Firestore-safe DataURL
 * (strictly capped under Firestore's 1 MB document limit) if Storage rules
 * reject the write or Storage isn't enabled in the Firebase project yet.
 */
export async function uploadMediaImage(file, options = {}) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Выберите файл изображения (PNG, JPG, WebP).');
  }

  const {
    folder = 'misc',
    ownerId = '',
    maxDim = 1024,
    quality = 0.82,
    preserveAlpha = false,
    maxMb = MEDIA_LIMITS_MB[folder] || 5,
    maxInlineBytes = DEFAULT_INLINE_SAFE_BYTES
  } = options;

  const maxBytesAllowed = maxMb * 1024 * 1024;
  if (file.size > maxBytesAllowed) {
    throw new Error(
      `Файл слишком большой (${formatMb(file.size)}). Максимум: ${maxMb} МБ.`
    );
  }

  const img = await loadImageFromFile(file);
  const { blob, mime, ext } = await encodeImageWithCap(img, {
    maxDim,
    quality,
    preserveAlpha,
    maxBytes: null
  });

  const safeUid = ownerId || auth.currentUser?.uid || 'shared';
  const fileId = createUniqueId('img');
  const storagePath = `artifacts/${appId}/media/${folder}/${safeUid}/${fileId}.${ext}`;

  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, {
      contentType: mime,
      cacheControl: 'public, max-age=31536000, immutable'
    });
    const url = await getDownloadURL(storageRef);
    return {
      url,
      storedIn: 'storage',
      sizeBytes: blob.size,
      ext
    };
  } catch (storageErr) {
    console.warn('Firebase Storage недоступен, используется сжатый inline-формат:', storageErr?.code || storageErr?.message);
    // Re-encode strictly capped under maxInlineBytes (data URL adds ~33% overhead)
    const rawCap = Math.floor(maxInlineBytes * 0.72);
    const compact =
      blob.size <= rawCap
        ? { blob, mime, ext }
        : await encodeImageWithCap(img, {
            maxDim: Math.min(maxDim, 1280),
            quality: Math.min(quality, 0.74),
            preserveAlpha,
            maxBytes: rawCap
          });
    const dataUrl = await blobToDataUrl(compact.blob);
    return {
      url: dataUrl,
      storedIn: 'inline',
      sizeBytes: dataUrl.length,
      ext: compact.ext,
      warning: 'storage_unavailable'
    };
  }
}
