import type { AccentTheme, AppFont } from '@/types';

export interface AppFontDefinition {
  id: AppFont;
  label: string;
  subtitle: string;
  sample: string;
  previewFontFamily: string;
}

export const DEFAULT_APP_FONT: AppFont = 'itim';

export const APP_FONTS: readonly AppFontDefinition[] = [
  {
    id: 'itim',
    label: 'Itim (Default)',
    subtitle: 'Friendly handwritten & rounded',
    sample: 'Aa Bb Cc · 27-Step DSA',
    previewFontFamily: 'var(--font-itim), ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'classic',
    label: 'Inter & Mono',
    subtitle: 'Original crisp sans + monospace',
    sample: 'Aa Bb Cc · 27-Step DSA',
    previewFontFamily: 'var(--font-inter), ui-sans-serif, system-ui, sans-serif',
  },
] as const;

export function isAppFont(value: unknown): value is AppFont {
  return value === 'itim' || value === 'classic';
}

export interface AccentThemeDefinition {
  id: AccentTheme;
  label: string;
  subtitle: string;
  swatches: {
    darkBg: string;
    darkCard: string;
    accentDark: string;
    lightBg: string;
    accentLight: string;
  };
}

export const DEFAULT_ACCENT_THEME: AccentTheme = 'amber';

export const ACCENT_THEMES: readonly AccentThemeDefinition[] = [
  {
    id: 'amber',
    label: 'Amber',
    subtitle: 'Yellow & carbon black',
    swatches: {
      darkBg: '#0e0e10',
      darkCard: '#161619',
      accentDark: '#ffa116',
      lightBg: '#f4f3ef',
      accentLight: '#d98200',
    },
  },
  {
    id: 'sage',
    label: 'Pine Sage',
    subtitle: 'Botanical green & obsidian',
    swatches: {
      darkBg: '#0c110f',
      darkCard: '#141a17',
      accentDark: '#52b788',
      lightBg: '#f1f4f1',
      accentLight: '#2b6f50',
    },
  },
  {
    id: 'cobalt',
    label: 'Blueprint',
    subtitle: 'Drafting ink & slate',
    swatches: {
      darkBg: '#0b0f16',
      darkCard: '#131924',
      accentDark: '#6b9df2',
      lightBg: '#f1f4f8',
      accentLight: '#2553a8',
    },
  },
  {
    id: 'terracotta',
    label: 'Terracotta',
    subtitle: 'Warm clay & espresso',
    swatches: {
      darkBg: '#120e0c',
      darkCard: '#1b1513',
      accentDark: '#d97757',
      lightBg: '#f6f1eb',
      accentLight: '#b34f30',
    },
  },
] as const;

export function isAccentTheme(value: unknown): value is AccentTheme {
  return value === 'amber' || value === 'sage' || value === 'cobalt' || value === 'terracotta';
}
