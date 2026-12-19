import * as React from 'react';
import { cn } from '@/lib/utils';

export function ProgressBar({
  value,
  className,
  barClassName,
  label,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
      className={cn(
        'h-2 w-full overflow-hidden rounded-none border border-zinc-900/18 bg-zinc-900/8 dark:border-white/16 dark:bg-white/8',
        className
      )}
    >
      <div
        className={cn(
          'h-full bg-[var(--accent)] transition-[width] duration-200',
          clamped === 100 && 'bg-[#00b8a3]',
          barClassName
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function ProgressRing({
  value,
  size = 64,
  strokeWidth = 6,
  label,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-900/12 dark:text-white/12"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={clamped === 100 ? '#00b8a3' : 'var(--accent)'}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="butt"
          className="transition-[stroke-dashoffset] duration-200"
        />
      </svg>
      <span className="font-mono absolute text-xs font-bold tabular-nums">
        {label ?? `${clamped}%`}
      </span>
    </div>
  );
}
