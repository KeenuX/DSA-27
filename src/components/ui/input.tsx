'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

function triggerNativeStep(input: HTMLInputElement | null, direction: 'up' | 'down') {
  if (!input || input.disabled || input.readOnly) return;
  const previous = input.value;
  if (direction === 'up') {
    input.stepUp();
  } else {
    input.stepDown();
  }
  const next = input.value;
  if (next === previous) return;
  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set;
  nativeSetter?.call(input, next);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, disabled, readOnly, ...props }, ref) => {
  const innerRef = React.useRef<HTMLInputElement | null>(null);

  const setRefs = React.useCallback(
    (node: HTMLInputElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );

  if (type === 'number') {
    return (
      <div className="relative flex w-full items-center">
        <input
          ref={setRefs}
          type="number"
          disabled={disabled}
          readOnly={readOnly}
          className={cn(
            'flex h-9 w-full rounded-[7px] border border-zinc-900/22 bg-white/90 px-3 py-1 pr-7 text-sm text-zinc-950 transition-colors placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/18 dark:bg-white/5 dark:text-zinc-100 dark:placeholder:text-zinc-500',
            className
          )}
          {...props}
        />
        <div
          className="absolute inset-y-[1px] right-[1px] flex w-6 flex-col overflow-hidden rounded-r-[6px] border-l border-zinc-900/14 bg-zinc-900/[0.03] dark:border-white/12 dark:bg-white/[0.04]"
          aria-hidden="false"
        >
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || readOnly}
            aria-label="Increase value"
            onClick={() => triggerNativeStep(innerRef.current, 'up')}
            className="flex flex-1 items-center justify-center border-b border-zinc-900/12 text-zinc-500 transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] active:bg-[var(--accent)] active:text-[var(--accent-fg)] disabled:pointer-events-none disabled:opacity-40 dark:border-white/10 dark:text-zinc-400 cursor-pointer"
          >
            <span className="h-0 w-0 border-x-[3.5px] border-b-[4px] border-x-transparent border-b-current" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || readOnly}
            aria-label="Decrease value"
            onClick={() => triggerNativeStep(innerRef.current, 'down')}
            className="flex flex-1 items-center justify-center text-zinc-500 transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] active:bg-[var(--accent)] active:text-[var(--accent-fg)] disabled:pointer-events-none disabled:opacity-40 dark:text-zinc-400 cursor-pointer"
          >
            <span className="h-0 w-0 border-x-[3.5px] border-t-[4px] border-x-transparent border-t-current" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <input
      ref={setRefs}
      type={type}
      disabled={disabled}
      readOnly={readOnly}
      className={cn(
        'flex h-9 w-full rounded-[7px] border border-zinc-900/22 bg-white/90 px-3 py-1 text-sm text-zinc-950 transition-colors placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/18 dark:bg-white/5 dark:text-zinc-100 dark:placeholder:text-zinc-500',
        className
      )}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[90px] w-full rounded-[7px] border border-zinc-900/22 bg-white/90 px-3 py-2 text-sm text-zinc-950 transition-colors placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/18 dark:bg-white/5 dark:text-zinc-100 dark:placeholder:text-zinc-500',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
