export const SUPABASE_FREE_MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB hard cap on Supabase Free tier

export interface ValidationResult {
  ok: boolean;
  reason?: string;
}

/**
 * Validates media upload size against Supabase Free tier's 50 MB per-file cap.
 */
export function validateMediaFileSize(sizeBytes: number, mediaType: 'image' | 'video'): ValidationResult {
  if (sizeBytes <= 0) {
    return { ok: false, reason: 'File appears to be empty.' };
  }
  if (sizeBytes > SUPABASE_FREE_MAX_FILE_BYTES) {
    const mb = (sizeBytes / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      reason:
        mediaType === 'video'
          ? `This video is ${mb} MB (Supabase Free tier caps uploads at 50 MB). Try a shorter clip or connect Cloudflare R2.`
          : `This photo is ${mb} MB (exceeds 50 MB limit).`,
    };
  }
  return { ok: true };
}

/**
 * Client-side JPEG/WebP image compression using OffscreenCanvas/HTMLCanvasElement
 * to preserve Supabase Free tier's 1 GB total storage & 5 GB egress budget.
 */
export async function compressImageFile(file: File, maxDimension = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width <= maxDimension && height <= maxDimension && file.size < 900 * 1024) {
        resolve(file);
        return;
      }

      const ratio = Math.min(maxDimension / width, maxDimension / height, 1);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const compressed = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(compressed);
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}
