import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SyncedCheckBadgeProps {
  label: string;
  className?: string;
}

/**
 * Compact green check-box indicator for synced states.
 * Shows full sync details on hover via a lightweight glass tooltip.
 */
export function SyncedCheckBadge({ label, className }: SyncedCheckBadgeProps) {
  return (
    <span
      tabIndex={0}
      aria-label={label}
      className={cn('group relative inline-flex items-center justify-center focus:outline-none', className)}
    >
      <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#00b8a3] bg-[#00b8a3]/18 text-[#00b8a3] transition-colors group-hover:bg-[#00b8a3] group-hover:text-white">
        <Check className="h-2.5 w-2.5 stroke-[3]" />
      </span>
      <span
        role="tooltip"
        className="apple-glass-overlay pointer-events-none absolute right-0 top-[calc(100%+6px)] z-30 whitespace-nowrap rounded-[7px] border px-2 py-1 font-mono text-[10px] font-medium text-zinc-900 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 dark:text-zinc-100"
      >
        {label}
      </span>
    </span>
  );
}
