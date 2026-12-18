import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-[7px] border border-zinc-900/22 bg-white/90 px-3 py-1 text-sm text-zinc-950 transition-colors placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffa116] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/18 dark:bg-white/5 dark:text-zinc-100 dark:placeholder:text-zinc-500',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[90px] w-full rounded-[7px] border border-zinc-900/22 bg-white/90 px-3 py-2 text-sm text-zinc-950 transition-colors placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffa116] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/18 dark:bg-white/5 dark:text-zinc-100 dark:placeholder:text-zinc-500',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
