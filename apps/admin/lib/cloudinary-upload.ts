import type { MediaFolder } from '@hungphu/shared';
import { apiFetch } from '@/lib/api-client';

export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_FINAL_IMAGE_BYTES = 5 * 1024 * 1024;
const SKIP_PASSTHROUGH_BYTES = 300 * 1024;
const UPLOAD_TIMEOUT_MS = 45_000;
const DEFAULT_BATCH_CONCURRENCY = 4;

interface FolderOptimizePreset {
  maxDimension: number;
  quality: number;
}

const FOLDER_OPTIMIZE_PRESETS: Record<MediaFolder, FolderOptimizePreset> = {
  'hungphu/banners': { maxDimension: 1920, quality: 0.88 },
  'hungphu/about': { maxDimension: 1920, quality: 0.85 },
  'hungphu/ecosystems': { maxDimension: 1600, quality: 0.82 },
  'hungphu/posts': { maxDimension: 1600, quality: 0.82 },
  'hungphu/careers': { maxDimension: 1600, quality: 0.82 },
  'hungphu/avatars': { maxDimension: 800, quality: 0.82 },
};

export interface UploadSignatureResponse {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: MediaFolder;
}

export interface OptimizeImageOptions {
  folder?: MediaFolder;
  maxDimension?: number;
  quality?: number;
}

export interface BatchUploadFailure {
  fileName: string;
  reason: string;
}

export interface BatchUploadProgress {
  completed: number;
  total: number;
  succeeded: number;
  failed: number;
  latestUrl?: string;
  orderedUrls: string[];
}

export interface BatchUploadOptions extends OptimizeImageOptions {
  concurrency?: number;
  onProgress?: (progress: BatchUploadProgress) => void;
}

export interface BatchUploadResult {
  urls: string[];
  failed: BatchUploadFailure[];
}

interface DecodedImage {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, targetWidth: number, targetHeight: number) => void;
  cleanup: () => void;
}

export function validateRawImageFile(file: File): void {
  if (!file.type.startsWith('image/')) {
    throw new Error(`Tệp "${file.name}" không phải hình ảnh hợp lệ (JPG, PNG, WebP).`);
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error(`Ảnh "${file.name}" vượt quá dung lượng gốc tối đa 15MB.`);
  }
}

function replaceFileExtension(fileName: string, nextExtension: '.webp' | '.jpg'): string {
  const trimmed = fileName.trim() || 'image';
  const dotIndex = trimmed.lastIndexOf('.');
  const baseName = dotIndex > 0 ? trimmed.slice(0, dotIndex) : trimmed;
  return `${baseName}${nextExtension}`;
}

async function decodeImageSource(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, targetWidth, targetHeight) => {
          ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
        },
        cleanup: () => {
          bitmap.close();
        },
      };
    } catch {
      // Fallback sang HTMLImageElement nếu createImageBitmap không giải mã được định dạng này
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Không thể đọc kích thước ảnh "${file.name}".`));
      img.src = objectUrl;
    });

    return {
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
      draw: (ctx, targetWidth, targetHeight) => {
        ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
      },
      cleanup: () => {
        URL.revokeObjectURL(objectUrl);
      },
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function assertFinalImageSize(file: File): File {
  if (file.size > MAX_FINAL_IMAGE_BYTES) {
    throw new Error(
      `Ảnh "${file.name}" sau tối ưu vẫn vượt quá 5MB. Vui lòng chọn ảnh có độ phân giải nhỏ hơn.`
    );
  }
  return file;
}

/**
 * Thu gọn kích thước & nén ảnh sang WebP/JPEG trên trình duyệt trước khi gửi lên Cloudinary.
 */
export async function optimizeImageForUpload(
  file: File,
  options: OptimizeImageOptions = {}
): Promise<File> {
  validateRawImageFile(file);

  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return assertFinalImageSize(file);
  }

  const folder = options.folder ?? 'hungphu/ecosystems';
  const preset = FOLDER_OPTIMIZE_PRESETS[folder];
  const maxDimension = options.maxDimension ?? preset.maxDimension;
  const quality = options.quality ?? preset.quality;

  const decoded = await decodeImageSource(file);
  try {
    const { width, height } = decoded;
    if (width <= 0 || height <= 0) {
      return assertFinalImageSize(file);
    }

    const longestSide = Math.max(width, height);
    if (
      longestSide <= maxDimension &&
      file.size <= SKIP_PASSTHROUGH_BYTES &&
      (file.type === 'image/webp' || file.type === 'image/jpeg')
    ) {
      return assertFinalImageSize(file);
    }

    const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const wasResized = targetWidth < width || targetHeight < height;

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const context = canvas.getContext('2d');
    if (!context) {
      return assertFinalImageSize(file);
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    decoded.draw(context, targetWidth, targetHeight);

    let encodedBlob = await canvasToBlob(canvas, 'image/webp', quality);
    if (!encodedBlob) {
      encodedBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
    }

    if (!encodedBlob) {
      return assertFinalImageSize(file);
    }

    if (!wasResized && encodedBlob.size >= file.size) {
      return assertFinalImageSize(file);
    }

    const outputMime = encodedBlob.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
    const nextExt = outputMime === 'image/jpeg' ? '.jpg' : '.webp';
    const optimizedFile = new File([encodedBlob], replaceFileExtension(file.name, nextExt), {
      type: outputMime,
      lastModified: file.lastModified,
    });

    return assertFinalImageSize(optimizedFile);
  } finally {
    decoded.cleanup();
  }
}

export async function requestUploadSignature(
  folder: MediaFolder = 'hungphu/avatars'
): Promise<UploadSignatureResponse> {
  return apiFetch<UploadSignatureResponse>('/media/upload-signature', {
    method: 'POST',
    body: JSON.stringify({ folder }),
  });
}

async function uploadToCloudinary(file: File, sig: UploadSignatureResponse): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sig.apiKey);
  formData.append('timestamp', String(sig.timestamp));
  formData.append('signature', sig.signature);
  formData.append('folder', sig.folder);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  try {
    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      }
    );

    if (!uploadResponse.ok) {
      throw new Error(`Không thể tải ảnh "${file.name}" lên Cloudinary.`);
    }

    const uploaded = (await uploadResponse.json()) as { secure_url?: string };
    if (!uploaded.secure_url) {
      throw new Error(`Phản hồi tải ảnh "${file.name}" không hợp lệ.`);
    }

    return uploaded.secure_url;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Quá thời gian tải ảnh "${file.name}" lên Cloudinary (45 giây).`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function uploadSingleImage(
  file: File,
  options: OptimizeImageOptions = {}
): Promise<string> {
  validateRawImageFile(file);
  const folder = options.folder ?? 'hungphu/avatars';
  const [sig, optimizedFile] = await Promise.all([
    requestUploadSignature(folder),
    optimizeImageForUpload(file, { ...options, folder }),
  ]);

  return uploadToCloudinary(optimizedFile, sig);
}

/**
 * Tải nhiều ảnh song song theo worker pool (mặc định 4 luồng), giữ nguyên thứ tự và chịu lỗi từng phần.
 */
export async function uploadBatchImages(
  files: File[],
  options: BatchUploadOptions = {}
): Promise<BatchUploadResult> {
  if (files.length === 0) {
    return { urls: [], failed: [] };
  }

  const folder = options.folder ?? 'hungphu/ecosystems';
  const sig = await requestUploadSignature(folder);

  const orderedUrls: Array<string | null> = new Array(files.length).fill(null);
  const failed: BatchUploadFailure[] = [];
  let nextIndex = 0;
  let completed = 0;
  let succeeded = 0;

  const concurrency = Math.max(
    1,
    Math.min(options.concurrency ?? DEFAULT_BATCH_CONCURRENCY, files.length)
  );

  async function runWorker(): Promise<void> {
    while (true) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      if (currentIndex >= files.length) {
        return;
      }

      const file = files[currentIndex];
      if (!file) {
        continue;
      }

      let latestUrl: string | undefined;
      try {
        const optimizedFile = await optimizeImageForUpload(file, {
          folder,
          maxDimension: options.maxDimension,
          quality: options.quality,
        });
        const secureUrl = await uploadToCloudinary(optimizedFile, sig);
        orderedUrls[currentIndex] = secureUrl;
        succeeded += 1;
        latestUrl = secureUrl;
      } catch (error) {
        failed.push({
          fileName: file.name,
          reason: error instanceof Error ? error.message : 'Tải ảnh thất bại.',
        });
      } finally {
        completed += 1;
        options.onProgress?.({
          completed,
          total: files.length,
          succeeded,
          failed: failed.length,
          latestUrl,
          orderedUrls: orderedUrls.filter((url): url is string => url !== null),
        });
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => runWorker()));

  return {
    urls: orderedUrls.filter((url): url is string => url !== null),
    failed,
  };
}
