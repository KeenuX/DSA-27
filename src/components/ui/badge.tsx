import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[5px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors',
  {
    variants: {
      variant: {
        default: 'border-zinc-900 bg-zinc-900 text-zinc-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900',
        secondary:
          'border-zinc-900/18 bg-zinc-900/5 text-zinc-800 dark:border-white/16 dark:bg-white/6 dark:text-zinc-200',
        outline:
          'border-zinc-900/25 bg-transparent text-zinc-700 dark:border-white/20 dark:text-zinc-300',
        easy: 'border-[#00b8a3]/55 bg-[#00b8a3]/10 text-[#007a6c] dark:border-[#00b8a3]/50 dark:bg-[#00b8a3]/15 dark:text-[#00d1b9]',
        medium:
          'border-[#ffa116]/60 bg-[#ffa116]/12 text-[#a86400] dark:border-[#ffa116]/55 dark:bg-[#ffa116]/14 dark:text-[#ffc01e]',
        hard: 'border-[#ff375f]/55 bg-[#ff375f]/10 text-[#c2153a] dark:border-[#ff375f]/50 dark:bg-[#ff375f]/15 dark:text-[#ff5c7c]',
        mandatory:
          'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950',
        optional:
          'border-zinc-900/25 bg-transparent text-zinc-600 dark:border-white/20 dark:text-zinc-400',
        accent:
          'border-[#ffa116]/70 bg-[#ffa116]/15 text-[#9c5d00] dark:border-[#ffa116]/60 dark:bg-[#ffa116]/16 dark:text-[#ffa116]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
