'use client';

import * as React from 'react';
import type { HeatmapCell } from '@/lib/stats/streak';
import { cn } from '@/lib/utils';

interface ActivityHeatmapProps {
  weeks: HeatmapCell[][];
  variant?: 'dsa' | 'lc';
}

const HOVER_DELAY_MS = 320; // 0.3–0.4s hover reveal delay

export const ActivityHeatmap = React.memo(function ActivityHeatmap({
  weeks,
  variant = 'dsa',
}: ActivityHeatmapProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hovered, setHovered] = React.useState<{
    cell: HeatmapCell;
    x: number;
    y: number;
  } | null>(null);

  const clearTimer = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  React.useEffect(() => () => clearTimer(), [clearTimer]);

  const handleEnter = (cell: HeatmapCell, e: React.MouseEvent<HTMLDivElement>) => {
    clearTimer();
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left - cRect.left + rect.width / 2;
    const y = rect.top - cRect.top;

    timerRef.current = setTimeout(() => {
      setHovered({ cell, x, y });
    }, HOVER_DELAY_MS);
  };

  const handleLeave = () => {
    clearTimer();
    setHovered(null);
  };

  const cellColor = (level: 0 | 1 | 2 | 3 | 4) => {
    if (level === 0) return 'bg-zinc-200/70 dark:bg-white/8';
    if (variant === 'lc') {
      if (level === 1) return 'bg-[#00b8a3]/30';
      if (level === 2) return 'bg-[#00b8a3]/55';
      if (level === 3) return 'bg-[#00b8a3]/80';
      return 'bg-[#00b8a3]';
    }
    if (level === 1) return 'bg-[#ffa116]/30';
    if (level === 2) return 'bg-[#ffa116]/55';
    if (level === 3) return 'bg-[#ffa116]/80';
    return 'bg-[#ffa116]';
  };

  return (
    <div ref={containerRef} className="relative inline-block" onMouseLeave={handleLeave}>
      <div className="inline-flex gap-1">
        {weeks.map((wk, wIdx) => (
          <div key={wIdx} className="flex flex-col gap-1">
            {wk.map((cell) => (
              <div
                key={cell.date}
                onMouseEnter={(e) => handleEnter(cell, e)}
                onMouseLeave={handleLeave}
                className={cn(
                  'h-3 w-3 rounded-[5px] transition-transform duration-100 hover:scale-125',
                  cellColor(cell.level)
                )}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Custom hover tooltip (appears after ~320ms) */}
      {hovered && (
        <div
          role="tooltip"
          style={{
            left: hovered.x,
            top: hovered.y,
          }}
          className={cn(
            'apple-glass-overlay pointer-events-none absolute z-30 -translate-x-1/2 whitespace-nowrap rounded-[7px] border px-2.5 py-1 font-mono text-[10px] font-medium text-zinc-900 dark:text-zinc-100',
            hovered.y < 42 ? 'translate-y-4' : '-translate-y-[calc(100%+8px)]'
          )}
        >
          <div className="font-bold">{hovered.cell.date}</div>
          <div className="text-zinc-600 dark:text-zinc-300">
            {variant === 'lc'
              ? `${hovered.cell.count} submission${hovered.cell.count === 1 ? '' : 's'}`
              : `${hovered.cell.minutes}m spent · ${hovered.cell.count} action${hovered.cell.count === 1 ? '' : 's'}`}
          </div>
        </div>
      )}

      {/* Compact Less → More legend */}
      <div className="mt-2.5 flex items-center justify-end gap-1 font-mono text-[9px] uppercase tracking-wider text-zinc-500">
        <span>Less</span>
        {([0, 1, 2, 3, 4] as const).map((lvl) => (
          <span key={lvl} className={cn('inline-block h-2.5 w-2.5 rounded-[5px]', cellColor(lvl))} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
});
