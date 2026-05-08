'use client';

import { CompressionOptions, Preset, presets } from '@/lib/image-compressor';

interface SettingsProps {
  options: Partial<CompressionOptions>;
  onChange: (options: Partial<CompressionOptions>) => void;
  preset: Preset;
  onPresetChange: (preset: Preset) => void;
}

const dimensionPresets = [
  { label: 'Full HD (1920px)', value: 1920 },
  { label: '2K (2560px)', value: 2560 },
  { label: '4K (3840px)', value: 3840 },
  { label: 'HD (1280px)', value: 1280 },
  { label: 'Medium (800px)', value: 800 },
  { label: 'Thumbnail (400px)', value: 400 },
];

export default function Settings({ options, onChange, preset, onPresetChange }: SettingsProps) {
  const quality = Math.round((options.quality || 0.8) * 100);
  const maxDim = options.maxWidthOrHeight || 0;

  const handlePresetChange = (newPreset: Preset) => {
    onPresetChange(newPreset);
    if (newPreset !== 'custom') {
      onChange({ ...options, ...presets[newPreset] });
    }
  };

  return (
    <div className="space-y-5">
      {/* Presets */}
      <div>
        <label className="text-[11px] font-medium text-[var(--muted)] uppercase tracking-wider">Preset</label>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {(['web', 'email', 'print', 'custom'] as Preset[]).map((p) => (
            <button
              key={p}
              onClick={() => handlePresetChange(p)}
              className={`
                py-1.5 text-xs rounded capitalize transition-colors
                ${preset === p 
                  ? 'bg-[var(--fg)] text-[var(--bg)]' 
                  : 'bg-[var(--border)] hover:bg-[var(--muted)]/20'
                }
              `}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Quality */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-[11px] font-medium text-[var(--muted)] uppercase tracking-wider">Quality</label>
          <span className="text-xs font-mono">{quality}%</span>
        </div>
        <input
          type="range"
          min="10"
          max="100"
          value={quality}
          onChange={(e) => {
            onChange({ ...options, quality: parseInt(e.target.value) / 100 });
            onPresetChange('custom');
          }}
          className="w-full"
        />
        <div className="flex justify-between text-[10px] text-[var(--muted)] mt-1">
          <span>Smaller</span>
          <span>Better</span>
        </div>
      </div>

      {/* Format */}
      <div>
        <label className="text-[11px] font-medium text-[var(--muted)] uppercase tracking-wider">Format</label>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {[
            { value: undefined, label: 'Auto' },
            { value: 'image/webp' as const, label: 'WebP' },
            { value: 'image/avif' as const, label: 'AVIF' },
            { value: 'image/jpeg' as const, label: 'JPEG' },
          ].map((format) => (
            <button
              key={format.label}
              onClick={() => {
                onChange({ ...options, fileType: format.value });
                onPresetChange('custom');
              }}
              className={`
                py-1.5 text-xs rounded transition-colors
                ${options.fileType === format.value
                  ? 'bg-[var(--fg)] text-[var(--bg)]'
                  : 'bg-[var(--border)] hover:bg-[var(--muted)]/20'
                }
              `}
            >
              {format.label}
            </button>
          ))}
        </div>
      </div>

      {/* Max Dimensions */}
      <div>
        <label className="text-[11px] font-medium text-[var(--muted)] uppercase tracking-wider">Max Size</label>
        <select
          value={maxDim}
          onChange={(e) => {
            const val = parseInt(e.target.value);
            onChange({ ...options, maxWidthOrHeight: val || 99999 });
            onPresetChange('custom');
          }}
          className="mt-2 w-full h-9 px-3 text-sm border border-[var(--border)] rounded bg-[var(--bg)] focus:outline-none focus:border-[var(--fg)] appearance-none cursor-pointer"
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23737373' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
        >
          {dimensionPresets.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      {/* Resize by Percentage */}
      <div>
        <label className="text-[11px] font-medium text-[var(--muted)] uppercase tracking-wider">Scale</label>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {[100, 75, 50, 25].map((pct) => (
            <button
              key={pct}
              onClick={() => {
                // Store percentage as negative maxSizeMB (hack to differentiate)
                onChange({ ...options, maxSizeMB: pct / 100 * 10 });
                onPresetChange('custom');
              }}
              className={`
                py-1.5 text-xs rounded transition-colors
                bg-[var(--border)] hover:bg-[var(--muted)]/20
              `}
            >
              {pct}%
            </button>
          ))}
        </div>
      </div>

      {/* Keyboard Shortcuts */}
      <div className="pt-3 border-t border-[var(--border)]">
        <p className="text-[11px] font-medium text-[var(--muted)] uppercase tracking-wider mb-2">Shortcuts</p>
        <div className="space-y-1 text-xs text-[var(--muted)]">
          <div className="flex justify-between">
            <span>Paste images</span>
            <kbd className="px-1.5 py-0.5 bg-[var(--border)] rounded text-[10px]">Ctrl+V</kbd>
          </div>
          <div className="flex justify-between">
            <span>Zoom image</span>
            <kbd className="px-1.5 py-0.5 bg-[var(--border)] rounded text-[10px]">Double-click</kbd>
          </div>
          <div className="flex justify-between">
            <span>Close zoom</span>
            <kbd className="px-1.5 py-0.5 bg-[var(--border)] rounded text-[10px]">Esc</kbd>
          </div>
        </div>
      </div>
    </div>
  );
}
