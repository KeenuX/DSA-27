'use client';

import { Check } from 'lucide-react';
import { APP_FONTS } from '@/data/themes';
import { cn } from '@/lib/utils';
import type { AppFont } from '@/types';

interface FontPickerProps {
  value: AppFont;
  onChange: (font: AppFont) => void;
}

export function FontPicker({ value, onChange }: FontPickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Application font"
      className="grid gap-2.5 sm:grid-cols-2"
    >
      {APP_FONTS.map((font) => {
        const selected = value === font.id;
        return (
          <button
            key={font.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(font.id)}
            className={cn(
              'doherty-press relative flex items-center justify-between gap-3 rounded-[7px] border px-3.5 py-3 text-left transition-colors cursor-pointer',
              selected
                ? 'border-[var(--accent)] ring-2 ring-[var(--accent-border)] bg-[var(--accent-soft)]'
                : 'border-zinc-900/18 bg-white/70 hover:border-zinc-900/35 hover:bg-white dark:border-white/14 dark:bg-white/[0.03] dark:hover:border-white/30 dark:hover:bg-white/[0.06]'
            )}
          >
            <div className="min-w-0">
              <div
                className="truncate text-base font-medium text-zinc-950 dark:text-zinc-50"
                style={{
                  fontFamily: font.previewFontFamily,
                  fontSizeAdjust: font.id === 'itim' ? 0.592 : 'none',
                }}
              >
                {font.sample}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                {font.label}
              </div>
              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {font.subtitle}
              </p>
            </div>
            {selected && (
              <span
                aria-hidden="true"
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-black/15 shadow-sm"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
