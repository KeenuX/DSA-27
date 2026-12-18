'use client';

import * as React from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { ProgressBar } from '@/components/ui/progress';
import { READINESS_CHECKLIST } from '@/data/checklist';
import { computeChecklistStatus } from '@/lib/stats/derived';
import { cn } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';

export default function ChecklistPage() {
  const {
    progress,
    lab,
    contests,
    lcContestsCount,
    mocks,
    checklistOverrides,
    setChecklistOverride,
  } = useTrackerStore(
    useShallow((s) => ({
      progress: s.state.progress,
      lab: s.state.lab,
      contests: s.state.contests,
      lcContestsCount: s.state.profile.lcContestsCount,
      mocks: s.state.mocks,
      checklistOverrides: s.state.checklistOverrides,
      setChecklistOverride: s.setChecklistOverride,
    }))
  );

  const statusMap = React.useMemo(() => {
    const baseState = useTrackerStore.getState().state;
    return computeChecklistStatus({
      ...baseState,
      progress,
      lab,
      contests,
      profile: { ...baseState.profile, lcContestsCount },
      mocks,
      checklistOverrides,
    });
  }, [progress, lab, contests, lcContestsCount, mocks, checklistOverrides]);

  const checkedCount = READINESS_CHECKLIST.filter((item) => statusMap[item.key]?.checked).length;
  const pct = Math.round((checkedCount / READINESS_CHECKLIST.length) * 100);

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8">
      {/* Calm Header */}
      <div className="flex flex-col gap-3 border-b border-zinc-900/12 pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-white/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Checklist
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            Items 3–6 update automatically from your progress. Click any row to toggle manually.
          </p>
        </div>
        <div className="w-full sm:w-44 space-y-1.5">
          <div className="flex justify-between font-mono text-[11px] tabular-nums">
            <span className="text-zinc-500">Ready</span>
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {checkedCount} / {READINESS_CHECKLIST.length}
            </span>
          </div>
          <ProgressBar value={pct} />
        </div>
      </div>

      {/* Single Unified Checklist Surface */}
      <section className="apple-glass divide-y divide-zinc-900/8 rounded-[8px] border dark:divide-white/[0.06]">
        {READINESS_CHECKLIST.map((item) => {
          const derived = statusMap[item.key]!;
          const hasOverride = checklistOverrides[item.key] !== undefined;

          return (
            <div
              key={item.key}
              className="flex items-start justify-between gap-4 px-5 py-4 transition-colors hover:bg-zinc-900/[0.025] dark:hover:bg-white/[0.025]"
            >
              <button
                type="button"
                onClick={() => setChecklistOverride(item.key, !derived.checked)}
                className="doherty-press flex flex-1 items-start gap-3.5 text-left cursor-pointer"
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                    derived.checked
                      ? 'border-[#00b8a3] bg-[#00b8a3] text-white'
                      : 'border-zinc-400/70 dark:border-zinc-600'
                  )}
                >
                  {derived.checked && <Check className="h-3 w-3 stroke-[2.8]" />}
                </span>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                      0{item.order}
                    </span>
                    <span
                      className={cn(
                        'text-sm font-semibold',
                        derived.checked
                          ? 'text-zinc-500 line-through decoration-zinc-400/60 dark:text-zinc-400 dark:decoration-zinc-600'
                          : 'text-zinc-900 dark:text-zinc-100'
                      )}
                    >
                      {item.label}
                    </span>
                    {item.autoDerivable && !hasOverride && (
                      <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
                        auto
                      </span>
                    )}
                    {item.autoDerivable && hasOverride && (
                      <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#ffa116]">
                        manual
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {item.description}
                  </p>
                  <p
                    className={cn(
                      'font-mono text-[11px]',
                      derived.checked ? 'text-[#00b8a3]' : 'text-zinc-400 dark:text-zinc-500'
                    )}
                  >
                    {derived.reason}
                  </p>
                </div>
              </button>

              {item.autoDerivable && hasOverride && (
                <button
                  type="button"
                  onClick={() => setChecklistOverride(item.key, undefined)}
                  title="Reset to automatic status"
                  className="doherty-press inline-flex shrink-0 items-center gap-1 rounded-[5px] border border-zinc-900/14 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 hover:border-[#ffa116] hover:text-[#ffa116] dark:border-white/14 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Auto
                </button>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
