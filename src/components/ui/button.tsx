import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[7px] border text-xs font-semibold uppercase tracking-wider transition-[transform,background-color,border-color,color] duration-[80ms] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'border-zinc-950 bg-[var(--accent)] text-[var(--accent-fg)] shadow-[2px_2px_0_0_#0e0e10] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0_0_#0e0e10] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-[var(--accent)] dark:shadow-[2px_2px_0_0_rgba(255,255,255,0.22)]',
        secondary:
          'border-zinc-900/20 bg-zinc-900/6 text-zinc-900 hover:bg-zinc-900/12 dark:border-white/20 dark:bg-white/8 dark:text-zinc-100 dark:hover:bg-white/14',
        outline:
          'border-zinc-900/25 bg-white/85 text-zinc-900 shadow-[2px_2px_0_0_rgba(14,14,16,0.12)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:bg-white dark:border-white/22 dark:bg-white/6 dark:text-zinc-100 dark:shadow-[2px_2px_0_0_rgba(0,0,0,0.5)] dark:hover:bg-white/12',
        ghost:
          'border-transparent text-zinc-700 hover:border-zinc-900/15 hover:bg-zinc-900/5 dark:text-zinc-300 dark:hover:border-white/15 dark:hover:bg-white/8',
        destructive:
          'border-zinc-950 bg-[#ff375f] text-white shadow-[2px_2px_0_0_#0e0e10] hover:-translate-x-[1px] hover:-translate-y-[1px] dark:border-[#ff375f]',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-[11px]',
        lg: 'h-11 px-6 text-xs',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';
