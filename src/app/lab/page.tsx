'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ChevronRight } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Input, Textarea } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress';
import { AppSelect } from '@/components/ui/select';
import { LAB_DATA_STRUCTURES } from '@/data/lab';
import { cn } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';

export default function LabPage() {
  const { lab, upsertLab } = useTrackerStore(
    useShallow((s) => ({
      lab: s.state.lab,
      upsertLab: s.upsertLab,
    }))
  );

  const [selectedKey, setSelectedKey] = React.useState<string>(
    LAB_DATA_STRUCTURES[0]?.key ?? ''
  );

  const implementedCount = React.useMemo(
    () => LAB_DATA_STRUCTURES.filter((ds) => lab[ds.key]?.implemented).length,
    [lab]
  );
  const pct = Math.round((implementedCount / LAB_DATA_STRUCTURES.length) * 100);

  const activeIdx = Math.max(
    0,
    LAB_DATA_STRUCTURES.findIndex((d) => d.key === selectedKey)
  );
  const ds = LAB_DATA_STRUCTURES[activeIdx]!;
  const item = lab[ds.key];
  const prevDs = activeIdx > 0 ? LAB_DATA_STRUCTURES[activeIdx - 1] : null;
  const nextDs =
    activeIdx < LAB_DATA_STRUCTURES.length - 1 ? LAB_DATA_STRUCTURES[activeIdx + 1] : null;

  return (
    <div className="space-y-5 pb-8">
      {/* Calm Single-Row Header */}
      <div className="flex flex-col gap-3 border-b border-zinc-900/12 pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-white/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Java Lab
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            Build 13 core data structures from scratch in Java.
          </p>
        </div>
        <div className="w-full sm:w-52 space-y-1.5">
          <div className="flex justify-between font-mono text-[11px] tabular-nums">
            <span className="text-zinc-500">Implemented</span>
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {implementedCount} / {LAB_DATA_STRUCTURES.length}
            </span>
          </div>
          <ProgressBar value={pct} />
        </div>
      </div>

      {/* Mobile Picker */}
      <div className="lg:hidden">
        <AppSelect
          ariaLabel="Select data structure"
          value={ds.key}
          onValueChange={setSelectedKey}
          options={LAB_DATA_STRUCTURES.map((d) => {
            const st = lab[d.key];
            const done =
              (st?.implemented ? 1 : 0) + (st?.dryRun ? 1 : 0) + (st?.fromMemory ? 1 : 0);
            return {
              value: d.key,
              label: `#${d.order} ${d.name} (${done}/3)`,
            };
          })}
        />
      </div>

      {/* Master-Detail Split Workspace */}
      <div className="grid items-start gap-5 lg:grid-cols-[260px_1fr]">
        {/* Left List */}
        <aside
          aria-label="Data structures"
          className="no-scrollbar apple-glass hidden max-h-[calc(100vh-8rem)] overflow-y-auto rounded-[8px] border p-2 lg:sticky lg:top-[4.5rem] lg:block"
        >
          <div className="space-y-0.5">
            {LAB_DATA_STRUCTURES.map((d) => {
              const st = lab[d.key];
              const done =
                (st?.implemented ? 1 : 0) + (st?.dryRun ? 1 : 0) + (st?.fromMemory ? 1 : 0);
              const active = d.key === ds.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedKey(d.key)}
                  className={cn(
                    'relative flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[12.5px] transition-colors cursor-pointer',
                    active
                      ? 'bg-zinc-900/[0.07] font-semibold text-zinc-950 dark:bg-white/[0.08] dark:text-zinc-50'
                      : 'text-zinc-600 hover:bg-zinc-900/[0.04] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-zinc-100'
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-[#ffa116]"
                    />
                  )}
                  {done === 3 ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#00b8a3] stroke-[2.5]" />
                  ) : done > 0 ? (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#ffa116]" />
                  ) : (
                    <span className="h-2 w-2 shrink-0 rounded-full border border-zinc-400/60 dark:border-zinc-600" />
                  )}
                  <span className="w-5 shrink-0 font-mono text-[10px] tabular-nums text-zinc-400">
                    {String(d.order).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{d.name}</span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-zinc-400">
                    {done}/3
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Detail Pane */}
        <section key={ds.key} className="apple-glass min-w-0 rounded-[8px] border">
          <div className="border-b border-zinc-900/10 px-5 py-4 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
                  <span>Phase {ds.phase}</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-[#ffa116]">#{ds.order}</span>
                </div>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {ds.name}
                </h2>
                <p className="mt-1 font-mono text-xs text-zinc-500">
                  {ds.coreOps} · {ds.complexity}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ds.relatedSteps.map((s) => (
                  <Link
                    key={s}
                    href={`/roadmap#step-${s}`}
                    className="rounded-[5px] border border-zinc-900/14 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-600 transition-colors hover:border-[#ffa116] hover:text-[#ffa116] dark:border-white/14 dark:text-zinc-300"
                  >
                    Step {s} →
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-5 p-5">
            {/* Focus & Common Mistake */}
            <div className="space-y-3 text-sm">
              <p className="leading-relaxed text-zinc-700 dark:text-zinc-300">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mr-2">
                  Focus
                </span>
                {ds.implementationFocus}
              </p>

              <div className="flex items-start gap-2.5 border-l-2 border-[#ffa116] bg-[#ffa116]/6 py-2 pl-3 pr-3 text-xs text-zinc-700 dark:text-zinc-300">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffa116]" />
                <span>
                  <strong className="text-zinc-900 dark:text-zinc-100">Watch out: </strong>
                  {ds.commonMistake}
                </span>
              </div>
            </div>

            {/* 3-Step Completion Checklist */}
            <div className="space-y-2">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Progress Checklist
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ['implemented', 'Implemented', 'Coded from scratch'],
                    ['dryRun', 'Dry-run done', 'Traced edge cases'],
                    ['fromMemory', 'From memory', 'Rebuilt without notes'],
                  ] as const
                ).map(([field, label, hint]) => {
                  const checked = Boolean(item?.[field]);
                  return (
                    <button
                      key={field}
                      type="button"
                      onClick={() => upsertLab(ds.key, { [field]: !checked })}
                      className={cn(
                        'doherty-press flex items-start gap-2.5 rounded-[7px] border p-3 text-left transition-colors cursor-pointer',
                        checked
                          ? 'border-[#00b8a3]/50 bg-[#00b8a3]/10'
                          : 'border-zinc-900/14 hover:bg-zinc-900/[0.03] dark:border-white/12 dark:hover:bg-white/[0.04]'
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                          checked
                            ? 'border-[#00b8a3] bg-[#00b8a3] text-white'
                            : 'border-zinc-400 dark:border-zinc-600'
                        )}
                      >
                        {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {label}
                        </div>
                        <div className="text-[11px] text-zinc-500">{hint}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* GitHub Link & Notes */}
            <div className="space-y-3 border-t border-zinc-900/10 pt-4 dark:border-white/[0.08]">
              <div className="space-y-1">
                <label className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  GitHub Link (optional)
                </label>
                <Input
                  type="url"
                  defaultValue={item?.githubUrl ?? ''}
                  placeholder="https://github.com/..."
                  onBlur={(e) => upsertLab(ds.key, { githubUrl: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.blur();
                    }
                  }}
                />
              </div>
              <div className="space-y-1">
                <label className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Notes &amp; Invariants
                </label>
                <Textarea
                  rows={4}
                  defaultValue={item?.notes ?? ''}
                  placeholder="Key edge cases, invariants, or reminders..."
                  onBlur={(e) => upsertLab(ds.key, { notes: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Prev / Next Footer */}
          <div className="flex items-center justify-between border-t border-zinc-900/10 px-4 py-3 dark:border-white/[0.08]">
            {prevDs ? (
              <button
                type="button"
                onClick={() => setSelectedKey(prevDs.key)}
                className="doherty-press inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-600 hover:bg-zinc-900/6 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-100 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {prevDs.name}
              </button>
            ) : (
              <span />
            )}
            {nextDs ? (
              <button
                type="button"
                onClick={() => setSelectedKey(nextDs.key)}
                className="doherty-press inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-600 hover:bg-zinc-900/6 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-100 cursor-pointer"
              >
                {nextDs.name}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
