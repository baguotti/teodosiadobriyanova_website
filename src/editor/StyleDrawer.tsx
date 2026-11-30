import React, { useEffect, useState } from 'react';
import type { FontScale, ListDensity, ThemeData } from '../types/content';
import { defaultSiteContent } from '../context/siteData';

interface StyleDrawerProps {
  theme: ThemeData;
  onChange: (next: ThemeData) => void;
  onClose: () => void;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function shadeHex(hex: string, delta: number): string {
  if (!HEX_COLOR_RE.test(hex)) return hex;
  const num = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 255) + delta);
  const g = clamp(((num >> 8) & 255) + delta);
  const b = clamp((num & 255) + delta);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

const PRESETS: {
  name: string;
  colors: Pick<ThemeData, 'canvas' | 'canvasSubtle' | 'border' | 'ink' | 'inkMuted' | 'accent'>;
}[] = [
  {
    name: 'Cobalt Paper',
    colors: {
      canvas: '#FEFEFD',
      canvasSubtle: '#F4F3F1',
      border: '#E5E4E1',
      ink: '#1E1F22',
      inkMuted: '#66686E',
      accent: '#2F4B8A',
    },
  },
  {
    name: 'Oxblood',
    colors: {
      canvas: '#FCFBF9',
      canvasSubtle: '#F3F0EC',
      border: '#E5E0DA',
      ink: '#23201E',
      inkMuted: '#6D6762',
      accent: '#8E3B33',
    },
  },
  {
    name: 'Moss',
    colors: {
      canvas: '#FBFAF7',
      canvasSubtle: '#F1EFEA',
      border: '#E2E0D9',
      ink: '#222420',
      inkMuted: '#676B62',
      accent: '#4F6347',
    },
  },
  {
    name: 'Warm Ochre',
    colors: {
      canvas: '#F9F7F2',
      canvasSubtle: '#F0ECE1',
      border: '#E6E0D4',
      ink: '#2B2927',
      inkMuted: '#6E6A63',
      accent: '#856846',
    },
  },
  {
    name: 'Graphite',
    colors: {
      canvas: '#FCFCFA',
      canvasSubtle: '#F2F2EF',
      border: '#E4E4DF',
      ink: '#1C1C1B',
      inkMuted: '#6B6B68',
      accent: '#555552',
    },
  },
];

type ColorKey = 'canvas' | 'ink' | 'inkMuted' | 'accent';

export const StyleDrawer: React.FC<StyleDrawerProps> = ({ theme, onChange, onClose }) => {
  const [hexDrafts, setHexDrafts] = useState<Partial<Record<ColorKey, string>>>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const update = <K extends keyof ThemeData>(key: K, value: ThemeData[K]) => {
    if (key === 'canvas' && typeof value === 'string' && HEX_COLOR_RE.test(value)) {
      onChange({
        ...theme,
        canvas: value,
        canvasSubtle: shadeHex(value, -11),
        border: shadeHex(value, -25),
      });
      return;
    }
    onChange({ ...theme, [key]: value });
  };

  const handleHexInput = (key: ColorKey, raw: string) => {
    const formatted = raw.startsWith('#') ? raw : `#${raw}`;
    setHexDrafts((prev) => ({ ...prev, [key]: formatted }));
    if (HEX_COLOR_RE.test(formatted)) {
      update(key, formatted.toUpperCase());
    }
  };

  const handleHexBlur = (key: ColorKey) => {
    setHexDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const colorFields: { key: ColorKey; label: string }[] = [
    { key: 'canvas', label: 'Background paper' },
    { key: 'ink', label: 'Primary text' },
    { key: 'inkMuted', label: 'Secondary text' },
    { key: 'accent', label: 'Accent & underlines' },
  ];

  const densities: { value: ListDensity; label: string }[] = [
    { value: 'compact', label: 'tight' },
    { value: 'normal', label: 'medium' },
    { value: 'relaxed', label: 'airy' },
  ];

  const fontScales: { value: FontScale; label: string }[] = [
    { value: 'small', label: 'small' },
    { value: 'normal', label: 'default' },
    { value: 'large', label: 'large' },
  ];

  const widths: { value: number; label: string }[] = [
    { value: 960, label: 'narrow' },
    { value: 1200, label: 'wide' },
    { value: 1440, label: 'full' },
  ];

  return (
    <aside
      aria-label="Style settings"
      className="fixed top-12 right-0 bottom-0 z-40 w-80 max-w-[92vw] bg-white border-l border-[#E5E4E1] shadow-lg overflow-y-auto p-5 text-[#1E1F22]"
    >
      <div className="flex items-center justify-between pb-4 border-b border-[#E5E4E1]">
        <h2 className="text-sm font-medium lowercase">style & appearance</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-[#66686E] hover:text-[#1E1F22] px-2 py-1 rounded border border-[#E5E4E1] cursor-pointer"
        >
          close
        </button>
      </div>

      <div className="space-y-6 py-5 text-sm">
        {/* Presets */}
        <div className="space-y-2">
          <div className="text-xs text-[#66686E] lowercase">palette presets</div>
          <div className="grid grid-cols-1 gap-1.5">
            {PRESETS.map((preset) => {
              const isSelected =
                theme.canvas.toLowerCase() === preset.colors.canvas.toLowerCase() &&
                theme.accent.toLowerCase() === preset.colors.accent.toLowerCase();
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setHexDrafts({});
                    onChange({ ...theme, ...preset.colors });
                  }}
                  className={`flex items-center justify-between px-2.5 py-2 rounded border text-left cursor-pointer ${
                    isSelected
                      ? 'border-[#1E1F22] bg-[#F4F3F1]/70'
                      : 'border-[#E5E4E1] hover:border-[#66686E]'
                  }`}
                >
                  <span className="text-xs">{preset.name}</span>
                  <span className="flex items-center gap-1">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.colors.canvas }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.colors.ink }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.colors.accent }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Colors */}
        <div className="space-y-2.5 pt-4 border-t border-[#E5E4E1]">
          <div className="text-xs text-[#66686E] lowercase">custom colors</div>
          {colorFields.map(({ key, label }) => {
            const safeColor = HEX_COLOR_RE.test(theme[key]) ? theme[key] : '#1E1F22';
            const displayHex = hexDrafts[key] ?? theme[key];
            return (
              <label key={key} className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#1E1F22]">{label}</span>
                <span className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={safeColor}
                    onChange={(e) => {
                      handleHexBlur(key);
                      update(key, e.target.value.toUpperCase());
                    }}
                    className="w-6 h-6 rounded border border-[#E5E4E1] cursor-pointer bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={displayHex}
                    maxLength={7}
                    onChange={(e) => handleHexInput(key, e.target.value)}
                    onBlur={() => handleHexBlur(key)}
                    className="w-20 text-xs font-mono px-1.5 py-1 rounded border border-[#E5E4E1] bg-[#FEFEFD]"
                  />
                </span>
              </label>
            );
          })}
        </div>

        {/* Paper Grain */}
        <div className="space-y-2 pt-4 border-t border-[#E5E4E1]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#1E1F22]">paper texture grain</span>
            <span className="text-[#66686E] tabular-nums">
              {Math.round(theme.grainOpacity * 1000) / 10}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={0.07}
            step={0.004}
            value={theme.grainOpacity}
            onChange={(e) => update('grainOpacity', Number(e.target.value))}
            className="w-full accent-[#2F4B8A] cursor-pointer"
          />
        </div>

        {/* Photo Rounding */}
        <div className="space-y-2 pt-4 border-t border-[#E5E4E1]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#1E1F22]">photo corner rounding</span>
            <span className="text-[#66686E] tabular-nums">{theme.imageRadius}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={14}
            step={1}
            value={theme.imageRadius}
            onChange={(e) => update('imageRadius', Number(e.target.value))}
            className="w-full accent-[#2F4B8A] cursor-pointer"
          />
        </div>

        {/* Text Size */}
        <div className="space-y-2 pt-4 border-t border-[#E5E4E1]">
          <div className="text-xs text-[#1E1F22]">text size</div>
          <div className="grid grid-cols-3 gap-1.5">
            {fontScales.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => update('fontScale', opt.value)}
                className={`text-xs py-1.5 rounded border cursor-pointer ${
                  theme.fontScale === opt.value
                    ? 'border-[#1E1F22] bg-[#1E1F22] text-white'
                    : 'border-[#E5E4E1] text-[#66686E] hover:text-[#1E1F22]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* List Spacing */}
        <div className="space-y-2 pt-4 border-t border-[#E5E4E1]">
          <div className="text-xs text-[#1E1F22]">list spacing</div>
          <div className="grid grid-cols-3 gap-1.5">
            {densities.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => update('listDensity', opt.value)}
                className={`text-xs py-1.5 rounded border cursor-pointer ${
                  theme.listDensity === opt.value
                    ? 'border-[#1E1F22] bg-[#1E1F22] text-white'
                    : 'border-[#E5E4E1] text-[#66686E] hover:text-[#1E1F22]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Page Width */}
        <div className="space-y-2 pt-4 border-t border-[#E5E4E1]">
          <div className="text-xs text-[#1E1F22]">page width</div>
          <div className="grid grid-cols-3 gap-1.5">
            {widths.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => update('maxWidth', opt.value)}
                className={`text-xs py-1.5 rounded border cursor-pointer ${
                  theme.maxWidth === opt.value
                    ? 'border-[#1E1F22] bg-[#1E1F22] text-white'
                    : 'border-[#E5E4E1] text-[#66686E] hover:text-[#1E1F22]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reset */}
        <div className="pt-4 border-t border-[#E5E4E1]">
          <button
            type="button"
            onClick={() => {
              setHexDrafts({});
              onChange({ ...defaultSiteContent.theme });
            }}
            className="w-full text-xs py-2 rounded border border-[#E5E4E1] text-[#66686E] hover:text-[#1E1F22] hover:border-[#66686E] cursor-pointer"
          >
            reset to default style
          </button>
        </div>
      </div>
    </aside>
  );
};
