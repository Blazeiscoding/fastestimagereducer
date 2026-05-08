import imageCompression from 'browser-image-compression';

export interface CompressionOptions {
  maxSizeMB: number;
  maxWidthOrHeight: number;
  quality: number;
  fileType?: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';
  useWebWorker: boolean;
  preserveExif?: boolean;
}

export interface CompressionResult {
  originalFile: File;
  compressedFile: File;
  originalSize: number;
  compressedSize: number;
  savings: number;
  savingsPercent: number;
  previewUrl: string;
  originalPreviewUrl: string;
  processingTime: number;
}

export type Preset = 'web' | 'email' | 'print' | 'custom';

export const presets: Record<Preset, Partial<CompressionOptions>> = {
  web: { quality: 0.8, maxWidthOrHeight: 1920, maxSizeMB: 1 },
  email: { quality: 0.7, maxWidthOrHeight: 1280, maxSizeMB: 0.5 },
  print: { quality: 0.95, maxWidthOrHeight: 2560, maxSizeMB: 10 },
  custom: { quality: 0.8, maxWidthOrHeight: 1920, maxSizeMB: 10 },
};

export const defaultOptions: CompressionOptions = {
  maxSizeMB: 10,
  maxWidthOrHeight: 1920,
  quality: 0.8,
  useWebWorker: true,
  preserveExif: false,
};

export async function compressImage(
  file: File,
  options: Partial<CompressionOptions> = {}
): Promise<CompressionResult> {
  const opts = { ...defaultOptions, ...options };
  const startTime = performance.now();

  const compressionOptions: Parameters<typeof imageCompression>[1] = {
    maxSizeMB: opts.maxSizeMB,
    maxWidthOrHeight: opts.maxWidthOrHeight,
    useWebWorker: opts.useWebWorker,
    initialQuality: opts.quality,
    fileType: opts.fileType,
    preserveExif: opts.preserveExif,
  };

  const compressedFile = await imageCompression(file, compressionOptions);
  const processingTime = performance.now() - startTime;
  
  const originalSize = file.size;
  const compressedSize = compressedFile.size;
  const savings = originalSize - compressedSize;
  const savingsPercent = Math.round((savings / originalSize) * 100);

  return {
    originalFile: file,
    compressedFile,
    originalSize,
    compressedSize,
    savings,
    savingsPercent,
    previewUrl: URL.createObjectURL(compressedFile),
    originalPreviewUrl: URL.createObjectURL(file),
    processingTime,
  };
}

// Parallel processing with concurrency limit
export async function compressParallel(
  files: File[],
  options: Partial<CompressionOptions> = {},
  onProgress?: (completed: number, total: number) => void,
  concurrency: number = 4
): Promise<CompressionResult[]> {
  const results: CompressionResult[] = new Array(files.length);
  let completed = 0;

  const processFile = async (index: number) => {
    const result = await compressImage(files[index], options);
    results[index] = result;
    completed++;
    onProgress?.(completed, files.length);
  };

  // Process in batches
  for (let i = 0; i < files.length; i += concurrency) {
    const batch = files.slice(i, i + concurrency).map((_, idx) => processFile(i + idx));
    await Promise.all(batch);
  }

  return results;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatTime(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function revokePreviewUrls(results: CompressionResult[]): void {
  results.forEach((result) => {
    URL.revokeObjectURL(result.previewUrl);
    URL.revokeObjectURL(result.originalPreviewUrl);
  });
}
