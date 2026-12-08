/**
 * Normalizes and downscales phone camera or uploaded card images into a compact,
 * properly oriented JPEG before sending to the OCR backend.
 *
 * - Keeps text crisp (max dimension 1600px) while reducing 12MP-50MP phone photos
 *   from 4-15 MB down to ~200-400 KB for fast, reliable mobile uploads.
 * - Falls back to the original File if the browser cannot decode the format
 *   (e.g., raw HEIC on non-Safari browsers, which the backend decodes via pillow-heif).
 */
export async function normalizeCardImage(file, { maxDim = 1600, quality = 0.9 } = {}) {
  if (!file) return file;

  const baseName = (file.name || `card_${Date.now()}`).replace(/\.[^/.]+$/, '');
  const normalizedName = `${baseName}.jpg`;

  try {
    let source = null;
    let width = 0;
    let height = 0;
    let cleanup = () => {};

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        source = bitmap;
        width = bitmap.width;
        height = bitmap.height;
        cleanup = () => bitmap.close();
      } catch {
        source = null;
      }
    }

    if (!source) {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = objectUrl;
        });
        source = img;
        width = img.naturalWidth || img.width;
        height = img.naturalHeight || img.height;
        cleanup = () => URL.revokeObjectURL(objectUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        throw err;
      }
    }

    if (!width || !height) {
      cleanup();
      return file;
    }

    const scale = Math.max(width, height) > maxDim ? maxDim / Math.max(width, height) : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      cleanup();
      return file;
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(source, 0, 0, targetW, targetH);
    cleanup();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob || blob.size === 0) {
      return file;
    }

    return new File([blob], normalizedName, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn('Client-side image normalization skipped; sending original file:', err);
    return file;
  }
}
