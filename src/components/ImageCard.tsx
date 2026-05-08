'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { CompressionResult, formatFileSize, formatTime } from '@/lib/image-compressor';

interface ImageCardProps {
  result: CompressionResult;
  onDownload: (result: CompressionResult) => void;
  onRemove: (result: CompressionResult) => void;
  onCopyToClipboard: (result: CompressionResult) => void;
}

export default function ImageCard({ result, onDownload, onRemove, onCopyToClipboard }: ImageCardProps) {
  const [sliderPos, setSliderPos] = useState(50);
  const [isZoomed, setIsZoomed] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Get image dimensions
  useEffect(() => {
    const img = new Image();
    img.onload = () => setDimensions({ width: img.width, height: img.height });
    img.src = result.previewUrl;
  }, [result.previewUrl]);

  // Keyboard escape to close zoom
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isZoomed) {
        setIsZoomed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZoomed]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(0, Math.min(100, x)));
  }, []);

  const isReduced = result.savingsPercent > 0;
  const compressionRatio = (result.originalSize / result.compressedSize).toFixed(1);

  return (
    <>
      {/* Zoom Modal */}
      {isZoomed && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center cursor-zoom-out p-8"
          onClick={() => setIsZoomed(false)}
        >
          <img
            src={result.previewUrl}
            alt="Zoomed"
            className="max-w-full max-h-full object-contain"
          />
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/60 text-xs">
            Press Esc to close
          </div>
        </div>
      )}

      <div className="group border border-[var(--border)] rounded-lg overflow-hidden bg-[var(--bg)]">
        {/* Comparison Slider */}
        <div 
          ref={containerRef}
          className="relative aspect-[4/3] bg-neutral-100 dark:bg-neutral-900 overflow-hidden cursor-col-resize"
          onMouseMove={handleMouseMove}
          onDoubleClick={() => setIsZoomed(true)}
        >
          {/* Original (Background) */}
          <img
            src={result.originalPreviewUrl}
            alt="Original"
            className="absolute inset-0 w-full h-full object-contain"
            draggable={false}
          />
          
          {/* Compressed (Clipped) */}
          <div 
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
          >
            <img
              src={result.previewUrl}
              alt="Compressed"
              className="absolute inset-0 w-full h-full object-contain"
              draggable={false}
            />
          </div>

          {/* Slider Line */}
          <div 
            className="absolute top-0 bottom-0 w-px bg-white/80"
            style={{ left: `${sliderPos}%` }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white shadow flex items-center justify-center">
              <svg className="w-2.5 h-2.5 text-neutral-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 5l-5 7 5 7M16 5l5 7-5 7"/>
              </svg>
            </div>
          </div>

          {/* Labels */}
          <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-black/60 text-white text-[10px] rounded">
            Before
          </span>
          <span className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/60 text-white text-[10px] rounded">
            After
          </span>

          {/* Action Buttons */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => { e.stopPropagation(); setShowInfo(!showInfo); }}
              className="p-1.5 bg-black/60 text-white rounded hover:bg-black/80"
              title="Image info"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onCopyToClipboard(result); }}
              className="p-1.5 bg-black/60 text-white rounded hover:bg-black/80"
              title="Copy to clipboard"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onRemove(result); }}
              className="p-1.5 bg-black/60 text-white rounded hover:bg-red-600"
              title="Remove"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Info Overlay */}
          {showInfo && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center text-white text-xs">
              <div className="space-y-1 text-center">
                <p>{dimensions.width} × {dimensions.height}px</p>
                <p>{result.compressedFile.type.split('/')[1].toUpperCase()}</p>
                <p>{compressionRatio}× compression</p>
              </div>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-3 space-y-2">
          <p className="text-sm truncate font-medium" title={result.originalFile.name}>
            {result.originalFile.name}
          </p>
          
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{formatFileSize(result.originalSize)} → {formatFileSize(result.compressedSize)}</span>
            <span className={isReduced ? 'text-green-600 dark:text-green-400 font-medium' : 'text-amber-600'}>
              {isReduced ? '−' : '+'}{Math.abs(result.savingsPercent)}%
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] text-[var(--muted)]">{formatTime(result.processingTime)}</span>
            <button
              onClick={() => onDownload(result)}
              className="text-xs font-medium px-2 py-1 bg-[var(--fg)] text-[var(--bg)] rounded hover:opacity-80"
            >
              Download
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
