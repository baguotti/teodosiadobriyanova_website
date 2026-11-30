import type { ThemeData } from '../types/content';

const LIST_GAPS: Record<ThemeData['listDensity'], string> = {
  compact: '0.25rem',
  normal: '0.55rem',
  relaxed: '0.9rem',
};

const FONT_SIZES: Record<ThemeData['fontScale'], { item: string; small: string; brand: string }> = {
  small: { item: '14px', small: '13px', brand: '17px' },
  normal: { item: '15px', small: '14px', brand: '18px' },
  large: { item: '16.5px', small: '15px', brand: '20px' },
};

export function applyTheme(theme: ThemeData) {
  const root = document.documentElement;
  root.style.setProperty('--color-canvas', theme.canvas);
  root.style.setProperty('--color-canvas-subtle', theme.canvasSubtle);
  root.style.setProperty('--color-border', theme.border);
  root.style.setProperty('--color-ink', theme.ink);
  root.style.setProperty('--color-ink-muted', theme.inkMuted);
  root.style.setProperty('--color-earth', theme.accent);
  root.style.setProperty('--grain-opacity', String(theme.grainOpacity));
  root.style.setProperty('--image-radius', `${theme.imageRadius}px`);
  root.style.setProperty('--list-gap', LIST_GAPS[theme.listDensity] ?? LIST_GAPS.compact);
  root.style.setProperty('--site-max-width', `${theme.maxWidth}px`);

  const sizes = FONT_SIZES[theme.fontScale] ?? FONT_SIZES.normal;
  root.style.setProperty('--font-size-item', sizes.item);
  root.style.setProperty('--font-size-small', sizes.small);
  root.style.setProperty('--font-size-brand', sizes.brand);
}
