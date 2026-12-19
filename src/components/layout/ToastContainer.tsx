'use client';

import * as React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { cn } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useTrackerStore(
    useShallow((s) => ({
      toasts: s.toasts,
      dismissToast: s.dismissToast,
    }))
  );

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 no-print"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'apple-glass-overlay flex items-start gap-3 rounded-[8px] border p-3.5',
            toast.variant === 'warning' && 'border-[var(--accent-border)]',
            toast.variant === 'success' && 'border-[#00b8a3]/40',
            toast.variant === 'destructive' && 'border-[#ff375f]/40'
          )}
        >
          {toast.variant === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00b8a3]" />
          ) : toast.variant === 'warning' || toast.variant === 'destructive' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {toast.description}
              </p>
            )}
            {toast.undoAction && (
              <button
                type="button"
                onClick={() => {
                  toast.undoAction?.();
                  dismissToast(toast.id);
                }}
                className="mt-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline"
              >
                Undo
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-1 text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
