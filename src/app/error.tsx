'use client';

import * as React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h2 className="text-xl font-bold">Something went wrong</h2>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        {error.message || 'An unexpected error occurred while rendering this page.'}
      </p>
      <Button onClick={reset} className="mt-6">
        <RefreshCw className="h-4 w-4" />
        Try again
      </Button>
    </div>
  );
}
