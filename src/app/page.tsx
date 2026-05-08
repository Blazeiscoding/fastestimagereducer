'use client';

import { useState, useCallback, useEffect } from 'react';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import DropZone from '@/components/DropZone';
import ImageCard from '@/components/ImageCard';
import Settings from '@/components/Settings';
import { 
  CompressionOptions, 
  CompressionResult, 
  compressParallel, 
  formatFileSize,
  formatTime,
  revokePreviewUrls,
  Preset,
  presets,
} from '@/lib/image-compressor';

export default function Home() {
  const [results, setResults] = useState<CompressionResult[]>([]);
  const [lastBatch, setLastBatch] = useState<CompressionResult[]>([]);
  const [preset, setPreset] = useState<Preset>('web');
  const [options, setOptions] = useState<Partial<CompressionOptions>>(presets.web);
  const [isCompressing, setIsCompressing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [isDark, setIsDark] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Apply dark mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);



  const handleFilesSelected = useCallback(async (files: File[]) => {
    setIsCompressing(true);
    setProgress({ current: 0, total: files.length });

    try {
      const newResults = await compressParallel(
        files,
        options,
        (completed, total) => setProgress({ current: completed, total }),
        4
      );
      setLastBatch(newResults);
      setResults((prev) => [...newResults, ...prev]);
    } catch (error) {
      console.error('Compression failed:', error);
    }

    setIsCompressing(false);
  }, [options]);

  const handleDownload = useCallback((result: CompressionResult) => {
    const extension = result.compressedFile.type.split('/')[1] || 'jpg';
    const baseName = result.originalFile.name.replace(/\.[^/.]+$/, '');
    saveAs(result.compressedFile, `${baseName}.${extension}`);
  }, []);

  const handleCopyToClipboard = useCallback(async (result: CompressionResult) => {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ [result.compressedFile.type]: result.compressedFile })
      ]);
      setCopiedId(result.originalFile.name);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback: copy as data URL
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          await navigator.clipboard.writeText(reader.result as string);
          setCopiedId(result.originalFile.name);
          setTimeout(() => setCopiedId(null), 2000);
        } catch (e) {
          console.error('Failed to copy:', e);
        }
      };
      reader.readAsDataURL(result.compressedFile);
    }
  }, []);

  const handleRemove = useCallback((resultToRemove: CompressionResult) => {
    URL.revokeObjectURL(resultToRemove.previewUrl);
    URL.revokeObjectURL(resultToRemove.originalPreviewUrl);
    setResults((prev) => prev.filter((r) => r !== resultToRemove));
  }, []);

  const handleDownloadAll = useCallback(async () => {
    if (results.length === 0) return;

    if (results.length === 1) {
      handleDownload(results[0]);
      return;
    }

    const zip = new JSZip();
    for (const result of results) {
      const extension = result.compressedFile.type.split('/')[1] || 'jpg';
      const baseName = result.originalFile.name.replace(/\.[^/.]+$/, '');
      zip.file(`${baseName}.${extension}`, result.compressedFile);
    }

    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, 'images.zip');
  }, [results, handleDownload]);

  const handleClearAll = useCallback(() => {
    revokePreviewUrls(results);
    setResults([]);
  }, [results]);

  // Stats for last batch only
  const batchOriginalSize = lastBatch.reduce((acc, r) => acc + r.originalSize, 0);
  const batchCompressedSize = lastBatch.reduce((acc, r) => acc + r.compressedSize, 0);
  const batchSaved = batchOriginalSize - batchCompressedSize;
  const batchSavedPercent = batchOriginalSize > 0 ? Math.round((batchSaved / batchOriginalSize) * 100) : 0;
  const batchTime = lastBatch.reduce((acc, r) => acc + r.processingTime, 0);
  const batchSpeed = lastBatch.length > 0 ? batchOriginalSize / (batchTime / 1000) : 0;

  return (
    <div className="min-h-screen">
      {/* Toast */}
      {copiedId && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[var(--fg)] text-[var(--bg)] text-sm rounded-lg shadow-lg">
          Copied to clipboard
        </div>
      )}

      {/* Header */}
      <header className="border-b border-[var(--border)] sticky top-0 bg-[var(--bg)] z-40">
        <div className="max-w-5xl mx-auto px-6 h-12 flex items-center justify-between">
          <h1 className="font-semibold tracking-tight">compress</h1>
          
          <div className="flex items-center gap-3">
            {results.length > 0 && (
              <>
                <button
                  onClick={handleClearAll}
                  className="text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                >
                  Clear
                </button>
                <button
                  onClick={handleDownloadAll}
                  className="text-xs font-medium px-3 py-1.5 bg-[var(--fg)] text-[var(--bg)] rounded hover:opacity-80 transition-opacity"
                >
                  Download{results.length > 1 ? ` ${results.length}` : ''}
                </button>
              </>
            )}
            
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-1.5 hover:bg-[var(--border)] rounded transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="5"/>
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-[1fr_240px] gap-8">
          {/* Main Area */}
          <div className="space-y-6">
            <DropZone onFilesSelected={handleFilesSelected} disabled={isCompressing} />

            {/* Progress */}
            {isCompressing && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-[var(--muted)]">
                  <span>Processing {progress.current} of {progress.total}...</span>
                  <span>{Math.round((progress.current / progress.total) * 100)}%</span>
                </div>
                <div className="h-1 bg-[var(--border)] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[var(--fg)] transition-all duration-200"
                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Stats */}
            {lastBatch.length > 0 && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs border-b border-[var(--border)] pb-4">
                <div>
                  <span className="text-[var(--muted)]">In: </span>
                  <span className="font-medium">{formatFileSize(batchOriginalSize)}</span>
                </div>
                <div>
                  <span className="text-[var(--muted)]">Out: </span>
                  <span className="font-medium">{formatFileSize(batchCompressedSize)}</span>
                </div>
                <div>
                  <span className="text-[var(--muted)]">Saved: </span>
                  <span className={`font-medium ${batchSavedPercent > 0 ? 'text-green-600 dark:text-green-400' : ''}`}>
                    {batchSavedPercent}%
                  </span>
                </div>
                <div>
                  <span className="text-[var(--muted)]">Time: </span>
                  <span className="font-medium">{formatTime(batchTime)}</span>
                </div>
                <div>
                  <span className="text-[var(--muted)]">Speed: </span>
                  <span className="font-medium">{formatFileSize(batchSpeed)}/s</span>
                </div>
              </div>
            )}

            {/* Image Grid */}
            {results.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-4">
                {results.map((result, index) => (
                  <ImageCard
                    key={`${result.originalFile.name}-${index}`}
                    result={result}
                    onDownload={handleDownload}
                    onRemove={handleRemove}
                    onCopyToClipboard={handleCopyToClipboard}
                  />
                ))}
              </div>
            )}

            {/* Empty State */}
            {results.length === 0 && !isCompressing && (
              <p className="text-center text-xs text-[var(--muted)] py-6">
                100% browser-based · nothing uploaded · your images stay private
              </p>
            )}
          </div>

          {/* Sidebar */}
          <aside className="lg:sticky lg:top-16 lg:self-start">
            <Settings 
              options={options} 
              onChange={setOptions} 
              preset={preset}
              onPresetChange={setPreset}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
