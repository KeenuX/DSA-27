'use client';

import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

export interface AppSelectProps<T extends string = string> {
  id?: string;
  value: T;
  onValueChange: (value: T) => void;
  options: SelectOption<T>[];
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  contentClassName?: string;
  compactChevron?: boolean;
}

export function AppSelect<T extends string = string>({
  id,
  value,
  onValueChange,
  options,
  ariaLabel,
  placeholder = 'Select…',
  className,
  contentClassName,
  compactChevron = false,
}: AppSelectProps<T>) {
  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={(val) => onValueChange(val as T)}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          compactChevron
            ? 'inline-flex h-6 w-5 items-center justify-center rounded-[5px] text-zinc-400 transition-colors hover:bg-zinc-900/10 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] dark:hover:bg-white/10 dark:hover:text-zinc-100 cursor-pointer'
            : 'inline-flex h-9 w-full items-center justify-between gap-2 rounded-[7px] border border-zinc-900/22 bg-white/90 px-3 font-mono text-[11px] font-medium text-zinc-950 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] data-[state=open]:border-[var(--accent)] dark:border-white/18 dark:bg-white/5 dark:text-zinc-100 dark:hover:bg-white/10 cursor-pointer',
          className
        )}
      >
        {compactChevron ? (
          <ChevronDown className="h-3 w-3 opacity-80" />
        ) : (
          <>
            <span className="truncate">
              <SelectPrimitive.Value placeholder={placeholder} />
            </span>
            <SelectPrimitive.Icon asChild>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform duration-150" />
            </SelectPrimitive.Icon>
          </>
        )}
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'apple-glass-overlay expand-surface z-[100] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[7px] border p-1 text-zinc-900 dark:text-zinc-100',
            compactChevron && 'min-w-[155px]',
            contentClassName
          )}
        >
          <SelectPrimitive.Viewport className="p-0.5">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                className="relative flex w-full cursor-pointer select-none items-center justify-between gap-3 rounded-[5px] px-2.5 py-1.5 font-mono text-[11px] font-medium text-zinc-800 outline-none transition-colors data-[highlighted]:bg-[var(--accent)] data-[highlighted]:text-[var(--accent-fg)] data-[state=checked]:font-bold dark:text-zinc-200 dark:data-[highlighted]:bg-[var(--accent)] dark:data-[highlighted]:text-[var(--accent-fg)]"
              >
                <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check className="h-3.5 w-3.5" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
