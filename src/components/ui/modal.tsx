'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          'apple-glass-overlay expand-surface relative w-full max-w-lg rounded-[8px] border p-6',
          className
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-zinc-900/12 pb-3 dark:border-white/12">
          <div>
            <h2 className="text-base font-bold uppercase tracking-wide text-zinc-950 dark:text-zinc-50">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-[5px] border border-transparent p-1 text-zinc-500 hover:border-zinc-900/20 hover:bg-zinc-900/5 hover:text-zinc-950 dark:hover:border-white/20 dark:hover:bg-white/10 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
