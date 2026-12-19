'use client';

import { Check } from 'lucide-react';
import { ACCENT_THEMES } from '@/data/themes';
import { cn } from '@/lib/utils';
import type { AccentTheme } from '@/types';

interface ThemePickerProps {
  value: AccentTheme;
  onChange: (theme: AccentTheme) => void;
  compact?: boolean;
}

export function ThemePicker({ value, onChange, compact = false }: ThemePickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className={cn('grid gap-2.5', compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4')}
    >
      {ACCENT_THEMES.map((theme) => {
        const selected = value === theme.id;
        return (
          <button
            key={theme.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(theme.id)}
            className={cn(
              'doherty-press group relative flex flex-col overflow-hidden rounded-[7px] border text-left transition-colors cursor-pointer',
              selected
                ? 'border-[var(--accent)] ring-2 ring-[var(--accent-border)] bg-[var(--accent-soft)]'
                : 'border-zinc-900/18 bg-white/70 hover:border-zinc-900/35 hover:bg-white dark:border-white/14 dark:bg-white/[0.03] dark:hover:border-white/30 dark:hover:bg-white/[0.06]'
            )}
          >
            {/* Miniature dual-mode architectural UI swatch */}
            <div className={cn('relative flex w-full overflow-hidden border-b border-zinc-900/12 dark:border-white/10', compact ? 'h-11' : 'h-14')}>
              {/* Dark half */}
              <div
                className="relative flex flex-1 flex-col justify-between p-1.5"
                style={{ backgroundColor: theme.swatches.darkBg }}
              >
                <div className="flex items-center gap-1">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: theme.swatches.accentDark }}
                  />
                  <span className="h-1 w-5 rounded-[1px] bg-white/25" />
                </div>
                <div
                  className="rounded-[2px] border border-white/10 p-1"
                  style={{ backgroundColor: theme.swatches.darkCard }}
                >
                  <div
                    className="h-1.5 w-full rounded-[1px]"
                    style={{ backgroundColor: theme.swatches.accentDark }}
                  />
                </div>
              </div>

              {/* Light half */}
              <div
                className="relative flex flex-1 flex-col justify-between p-1.5"
                style={{ backgroundColor: theme.swatches.lightBg }}
              >
                <div className="flex items-center justify-end">
                  <span
                    className="h-2 w-4 rounded-[2px]"
                    style={{ backgroundColor: theme.swatches.accentLight }}
                  />
                </div>
                <div className="rounded-[2px] border border-black/10 bg-white p-1">
                  <div className="h-1.5 w-3/4 rounded-[1px] bg-zinc-900/15" />
                </div>
              </div>

              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-black/15 shadow-sm"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
            </div>

            {/* Label */}
            <div className={cn('px-2.5', compact ? 'py-1.5' : 'py-2')}>
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full border border-black/15 dark:border-white/15"
                  style={{ backgroundColor: theme.swatches.accentDark }}
                />
                <span className="truncate font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-50">
                  {theme.label}
                </span>
              </div>
              {!compact && (
                <p className="mt-0.5 truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                  {theme.subtitle}
                </p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
