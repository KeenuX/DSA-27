'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Minus,
  PauseCircle,
  PlayCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProgressRing } from '@/components/ui/progress';
import { AppSelect } from '@/components/ui/select';
import { PROBLEMS } from '@/data/problems';
import { PLAN_META } from '@/data/schedule';
import { computeExpectedProgress } from '@/lib/plan/expectedProgress';
import {
  computeModuleTimelines,
  generatePlanIcs,
  getTodayScheduleRow,
} from '@/lib/plan/timeline';
import { addDays, classifyReviewBucket, toLocalDateString } from '@/lib/srs/scheduler';
import { computeRoadmapStats, isSolvedStatus } from '@/lib/stats/progress';
import { cn, downloadTextFile, formatDisplayDate } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';
import type { PlanType } from '@/types';

export default function TodayPage() {
  const {
    progress,
    plan,
    cfRating,
    activityDays,
    dateFormat,
    updatePlan,
    toggleDailyTask,
    toggleMaintenanceMode,
    logStudyMinutes,
  } = useTrackerStore(
    useShallow((s) => ({
      progress: s.state.progress,
      plan: s.state.plan,
      cfRating: s.state.profile.cfRating,
      activityDays: s.state.activityDays,
      dateFormat: s.state.settings.dateFormat,
      updatePlan: s.updatePlan,
      toggleDailyTask: s.toggleDailyTask,
      toggleMaintenanceMode: s.toggleMaintenanceMode,
      logStudyMinutes: s.logStudyMinutes,
    }))
  );
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const today = toLocalDateString();

  const stats = React.useMemo(() => computeRoadmapStats(progress), [progress]);

  const phaseMandatoryTotals = React.useMemo(() => {
    const map: Record<number, number> = {};
    for (let ph = 1; ph <= 5; ph++) {
      map[ph] = stats.byPhase[ph]?.mandatoryTotal ?? 0;
    }
    return map;
  }, [stats.byPhase]);

  const phaseMandatoryStats = React.useMemo(() => {
    const map: Record<number, { solved: number; total: number }> = {
      0: { solved: 0, total: 0 },
    };
    for (let ph = 1; ph <= 5; ph++) {
      map[ph] = {
        solved: stats.byPhase[ph]?.mandatorySolved ?? 0,
        total: stats.byPhase[ph]?.mandatoryTotal ?? 0,
      };
    }
    return map;
  }, [stats.byPhase]);

  const report = React.useMemo(
    () =>
      computeExpectedProgress({
        plan: plan.plan,
        startDate: plan.startDate,
        pausedDays: plan.maintenancePausedDays,
        maintenanceMode: plan.maintenanceMode,
        todayStr: today,
        phaseMandatoryTotals,
        actualMandatorySolved: stats.overall.mandatorySolved,
      }),
    [plan, today, phaseMandatoryTotals, stats.overall.mandatorySolved]
  );

  const timelines = React.useMemo(
    () =>
      computeModuleTimelines({
        plan: plan.plan,
        startDate: plan.startDate,
        pausedDays: plan.maintenancePausedDays,
        todayStr: today,
        phaseMandatoryStats,
      }),
    [plan, today, phaseMandatoryStats]
  );

  const todaySchedule = getTodayScheduleRow(today);
  const planTasks =
    plan.plan === 'beginner'
      ? todaySchedule.beginner.tasks
      : todaySchedule.accelerated.tasks;
  const doneMap = plan.dailyTasksDone[today] ?? {};
  const tasksDoneCount = planTasks.filter((t) => Boolean(doneMap[t.id])).length;
  const hasContestTask = planTasks.some((t) => t.kind === 'contest');

  // Auto-suggested next unsolved mandatory problems
  const suggestedProblems = React.useMemo(() => {
    const unsolvedMandatory = PROBLEMS.filter(
      (p) => p.req === 'M' && !isSolvedStatus(progress[p.id]?.status)
    );
    const needLcLevel = planTasks.find((t) => t.kind === 'lc')?.level;
    const needCf = planTasks.some((t) => t.kind === 'cf');

    const lcPick = unsolvedMandatory
      .filter((p) => p.platform === 'lc' && (!needLcLevel || p.level === needLcLevel))
      .slice(0, 3);
    const cfTarget = Math.max(800, cfRating || 800) + (plan.plan === 'accelerated' ? 100 : 0);
    const cfPick = needCf
      ? unsolvedMandatory
          .filter((p) => p.platform === 'cf')
          .sort(
            (a, b) =>
              Math.abs((a.rating ?? 800) - cfTarget) - Math.abs((b.rating ?? 800) - cfTarget)
          )
          .slice(0, 2)
      : [];

    return [...lcPick, ...cfPick];
  }, [progress, planTasks, cfRating, plan.plan]);

  const dueRevisions = React.useMemo(
    () =>
      Object.values(progress).filter((p) => {
        const b = classifyReviewBucket(p, today);
        return b === 'due_today' || b === 'overdue';
      }),
    [progress, today]
  );

  const last7Days = React.useMemo(() => {
    const dayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const rows: { day: string; label: string; minutes: number; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(today, -i);
      const parsed = new Date(`${d}T12:00:00`);
      const label = dayLabels[parsed.getDay()] ?? '';
      rows.push({
        day: d,
        label,
        minutes: activityDays[d]?.minutes ?? 0,
        isToday: i === 0,
      });
    }
    return rows;
  }, [activityDays, today]);

  const weeklyMinutes = React.useMemo(
    () => last7Days.reduce((acc, r) => acc + r.minutes, 0),
    [last7Days]
  );

  const todayMinutes = activityDays[today]?.minutes ?? 0;
  const dailyGoalMinutes = plan.plan === 'accelerated' ? 150 : 90;
  const dailyGoalPct = Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100));
  const dailyGoalHit = todayMinutes >= dailyGoalMinutes;
  const maxDayMinutes = Math.max(dailyGoalMinutes, ...last7Days.map((r) => r.minutes), 60);
  const planMeta = PLAN_META[plan.plan];

  const activePhaseNum = React.useMemo(() => {
    const current = timelines.find(
      (t) => t.module.phase > 0 && (t.status === 'in_progress' || t.status === 'behind')
    );
    return current?.module.phase ?? 1;
  }, [timelines]);

  const remainingMandatory = Math.max(0, report.totalMandatory - report.actualSolved);

  const statusText =
    report.status === 'ahead'
      ? `Ahead by ${report.deltaProblems}`
      : report.status === 'on_track'
        ? 'On track'
        : `Behind ${Math.abs(report.deltaProblems)}`;

  const statusCls =
    report.status === 'ahead'
      ? 'border-[#00b8a3]/40 bg-[#00b8a3]/10 text-[#007a6c] dark:text-[#00d1b9]'
      : report.status === 'on_track'
        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
        : 'border-[#ff375f]/40 bg-[#ff375f]/10 text-[#c2153a] dark:text-[#ff5c7c]';

  return (
    <div className="space-y-6 pb-8">
      {/* Calm Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-900/12 pb-4 dark:border-white/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {todaySchedule.dayName}
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            Daily goal: <strong className="text-zinc-800 dark:text-zinc-200">{planMeta.dailyHours}</strong> ·{' '}
            {planMeta.label} pace
          </p>
        </div>

        <div className="flex items-center gap-2">
          {plan.maintenanceMode && (
            <button
              type="button"
              onClick={toggleMaintenanceMode}
              className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)] cursor-pointer"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Paused · Resume
            </button>
          )}
          <Button
            type="button"
            variant={settingsOpen ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSettingsOpen((v) => !v)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Plan Settings
          </Button>
        </div>
      </div>

      {/* Collapsible Plain-English Plan Settings */}
      {settingsOpen && (
        <div className="apple-glass expand-surface rounded-[8px] border p-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Study Pace
              </label>
              <AppSelect<PlanType>
                ariaLabel="Study plan pace"
                value={plan.plan}
                onValueChange={(val) => updatePlan({ plan: val })}
                options={[
                  { value: 'beginner', label: 'Beginner (20–25 wk)' },
                  { value: 'accelerated', label: 'Accelerated (12–16 wk)' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="today-start-date"
                className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500"
              >
                Plan Start Date
              </label>
              <Input
                id="today-start-date"
                type="date"
                value={plan.startDate}
                onChange={(e) => updatePlan({ startDate: e.target.value })}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Taking a Break?
              </span>
              <Button
                type="button"
                variant={plan.maintenanceMode ? 'default' : 'outline'}
                size="sm"
                className="h-9 w-full"
                onClick={toggleMaintenanceMode}
              >
                {plan.maintenanceMode ? (
                  <>
                    <PlayCircle className="h-4 w-4" />
                    Resume Full Plan
                  </>
                ) : (
                  <>
                    <PauseCircle className="h-4 w-4" />
                    Pause Plan
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-1.5">
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Calendar Sync
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 w-full"
                onClick={() =>
                  downloadTextFile(
                    `dsa27-${plan.plan}-plan.ics`,
                    generatePlanIcs(plan.plan, plan.startDate, plan.maintenancePausedDays),
                    'text/calendar;charset=utf-8'
                  )
                }
              >
                <Download className="h-4 w-4" />
                Add to Calendar (.ics)
              </Button>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-zinc-500">
            <strong>Pause Plan</strong> switches to a light 30 min/day mode so you keep your streak
            during exams or busy weeks without falling behind.
          </p>
        </div>
      )}

      {/* Hero Focus Row: Expanded Your Progress & Time Studied + compact Revisions rail */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Hero Block 1: Your Progress */}
        <section className="apple-glass relative flex flex-col justify-between overflow-hidden rounded-[8px] border p-5 sm:p-6 lg:col-span-5">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[var(--accent)]"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Your Progress
            </span>
            {!plan.maintenanceMode && (
              <span
                className={cn(
                  'rounded-[5px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                  statusCls
                )}
              >
                {statusText}
              </span>
            )}
          </div>

          <div className="my-5 flex items-center gap-5">
            <div className="shrink-0">
              <ProgressRing
                value={report.actualPct}
                size={84}
                strokeWidth={7}
                label={`${Math.round(report.actualPct)}%`}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-3xl font-black tracking-tight tabular-nums text-zinc-950 sm:text-[34px] dark:text-zinc-50">
                Week {report.currentWeek}{' '}
                <span className="text-sm font-medium text-zinc-500">of {report.totalWeeks}</span>
              </div>
              <p className="text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {report.actualSolved}
                </strong>{' '}
                of {report.totalMandatory} required solved
                <span className="text-zinc-400"> · </span>
                {remainingMandatory} left
              </p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                Active: Phase {activePhaseNum}
              </p>
            </div>
          </div>

          {/* 5-Phase Segmented Progress Rail */}
          <div className="space-y-2 border-t border-zinc-900/10 pt-3.5 dark:border-white/[0.08]">
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((ph) => {
                const phStat = stats.byPhase[ph];
                const phTotal = phStat?.mandatoryTotal ?? 0;
                const phSolved = phStat?.mandatorySolved ?? 0;
                const phPct = phTotal > 0 ? Math.round((phSolved / phTotal) * 100) : 0;
                const done = phTotal > 0 && phSolved >= phTotal;
                const isActive = ph === activePhaseNum;
                return (
                  <Link
                    key={ph}
                    href={`/roadmap#phase-${ph}`}
                    title={`Phase ${ph}: ${phSolved}/${phTotal} required (${phPct}%)`}
                    className="group space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider">
                      <span
                        className={cn(
                          'font-bold transition-colors group-hover:text-[var(--accent-text)]',
                          isActive
                            ? 'text-[var(--accent-text)]'
                            : done
                              ? 'text-[#00b8a3]'
                              : 'text-zinc-500'
                        )}
                      >
                        P{ph}
                      </span>
                      <span className="tabular-nums text-zinc-400">{phPct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-[2px] border border-zinc-900/12 bg-zinc-900/8 dark:border-white/12 dark:bg-white/8">
                      <div
                        className={cn(
                          'h-full transition-[width] duration-200',
                          done ? 'bg-[#00b8a3]' : 'bg-[var(--accent)]'
                        )}
                        style={{ width: `${phPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Hero Block 2: Time Studied */}
        <section className="apple-glass relative flex flex-col justify-between overflow-hidden rounded-[8px] border p-5 sm:p-6 lg:col-span-5">
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 h-[2px]',
              dailyGoalHit ? 'bg-[#00b8a3]' : 'bg-[var(--accent)]'
            )}
          />

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Time Studied
            </span>
            <span className="rounded-[5px] border border-zinc-900/14 bg-zinc-900/[0.04] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-zinc-600 dark:border-white/12 dark:bg-white/[0.05] dark:text-zinc-300">
              {(weeklyMinutes / 60).toFixed(1)}h this week
            </span>
          </div>

          <div className="my-5 flex items-end justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black tracking-tight tabular-nums text-zinc-950 sm:text-[34px] dark:text-zinc-50">
                  {(todayMinutes / 60).toFixed(1)}h
                </span>
                <span className="text-sm font-medium text-zinc-500">today</span>
              </div>
              <p className="text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                {dailyGoalHit ? (
                  <span className="font-semibold text-[#00b8a3]">Daily goal reached</span>
                ) : (
                  <>
                    <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {dailyGoalPct}%
                    </strong>{' '}
                    of {(dailyGoalMinutes / 60).toFixed(1)}h target
                  </>
                )}
              </p>
              <div className="h-1.5 w-36 max-w-full overflow-hidden rounded-[2px] border border-zinc-900/12 bg-zinc-900/8 dark:border-white/12 dark:bg-white/8">
                <div
                  className={cn(
                    'h-full transition-[width] duration-200',
                    dailyGoalHit ? 'bg-[#00b8a3]' : 'bg-[var(--accent)]'
                  )}
                  style={{ width: `${dailyGoalPct}%` }}
                />
              </div>
            </div>

            {/* Compact 7-day study rhythm spark-bars */}
            <div
              className="flex h-16 shrink-0 items-end gap-1.5"
              aria-label="Last 7 days study minutes"
            >
              {last7Days.map((row) => {
                const heightPct =
                  row.minutes > 0 ? Math.max(14, Math.round((row.minutes / maxDayMinutes) * 100)) : 8;
                return (
                  <div
                    key={row.day}
                    title={`${formatDisplayDate(row.day, dateFormat)}: ${(row.minutes / 60).toFixed(1)}h (${row.minutes}m)`}
                    className="flex h-full flex-col items-center justify-end gap-1"
                  >
                    <div className="flex h-12 w-3.5 items-end overflow-hidden rounded-[3px] bg-zinc-900/[0.06] dark:bg-white/[0.06]">
                      <div
                        className={cn(
                          'w-full rounded-[2px] transition-[height] duration-200',
                          row.isToday
                            ? dailyGoalHit
                              ? 'bg-[#00b8a3]'
                              : 'bg-[var(--accent)]'
                            : row.minutes > 0
                              ? 'bg-zinc-500/70 dark:bg-zinc-400/65'
                              : 'bg-zinc-900/10 dark:bg-white/10'
                        )}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={cn(
                        'font-mono text-[9px] leading-none',
                        row.isToday ? 'font-bold text-[var(--accent-text)]' : 'text-zinc-400'
                      )}
                    >
                      {row.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tactile 1-click log bar */}
          <div className="flex items-center gap-1.5 border-t border-zinc-900/10 pt-3.5 dark:border-white/[0.08]">
            {[15, 30, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => logStudyMinutes(today, mins)}
                className="doherty-press flex-1 rounded-[6px] border border-zinc-900/16 bg-zinc-900/[0.04] py-2 font-mono text-[11px] font-bold text-zinc-800 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] dark:border-white/14 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:border-[var(--accent)] cursor-pointer"
              >
                +{mins}m
              </button>
            ))}
            {todayMinutes > 0 && (
              <button
                type="button"
                onClick={() => logStudyMinutes(today, -15)}
                title="Remove 15m from today"
                aria-label="Remove 15 minutes from today"
                className="doherty-press inline-flex h-[34px] w-9 shrink-0 items-center justify-center rounded-[6px] border border-zinc-900/14 bg-zinc-900/[0.03] text-zinc-500 transition-colors hover:border-[#ff375f]/50 hover:bg-[#ff375f]/10 hover:text-[#ff375f] dark:border-white/12 dark:bg-white/[0.04] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </section>

        {/* Compact Revisions Rail */}
        <section className="apple-glass flex flex-col justify-between rounded-[8px] border p-5 lg:col-span-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Revisions Due
          </span>
          <div className="my-4 space-y-1">
            <div className="text-3xl font-black tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
              {dueRevisions.length}
            </div>
            <p className="text-[11px] leading-snug text-zinc-500">
              {dueRevisions.length === 0
                ? 'All caught up'
                : 'Ready for recall check'}
            </p>
          </div>
          <Link href="/revision" className="block">
            <Button size="sm" variant="outline" className="w-full justify-between">
              Review
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </section>
      </div>

      {/* Main Action Area */}
      {plan.maintenanceMode ? (
        <div className="apple-glass rounded-[8px] border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5 space-y-3">
          <h2 className="text-base font-bold">Plan is Paused</h2>
          <p className="max-w-xl text-sm text-zinc-600 dark:text-zinc-300">
            Daily checklists and contests are hidden. Just spend <strong>30 minutes</strong> on any
            one problem or review to keep your streak alive.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" onClick={() => logStudyMinutes(today, 30, true)}>
              <CheckCircle2 className="h-4 w-4" />
              Mark 30m done today
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                updatePlan({ maintenancePausedDays: plan.maintenancePausedDays + 7 })
              }
            >
              Push deadline +7 days ({plan.maintenancePausedDays}d paused)
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-12">
          {/* Step 1: Up Next Problems (Primary action, wider!) */}
          <section className="apple-glass rounded-[8px] border lg:col-span-7">
            <div className="flex items-center justify-between border-b border-zinc-900/10 px-5 py-3.5 dark:border-white/[0.08]">
              <div>
                <h2 className="text-sm font-bold tracking-tight">Up Next to Solve</h2>
                <p className="text-xs text-zinc-500">
                  Start here — open on LeetCode or jump to its step.
                </p>
              </div>
              <Link
                href="/roadmap"
                className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-text)] hover:underline"
              >
                Full roadmap →
              </Link>
            </div>

            <div className="divide-y divide-zinc-900/8 dark:divide-white/[0.06]">
              {suggestedProblems.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-zinc-500">
                  You&apos;ve solved all suggested problems for today!
                </div>
              ) : (
                suggestedProblems.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-zinc-900 hover:text-[var(--accent-text)] dark:text-zinc-100"
                      >
                        <span className="shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">
                          {p.platform === 'lc' ? `#${p.number}` : p.cfId}
                        </span>
                        <span className="truncate">{p.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                      </a>
                      <div className="mt-0.5 text-xs text-zinc-500">
                        Step {p.step} · {p.pattern}
                      </div>
                    </div>
                    <Link href={`/roadmap#step-${p.step}`} className="shrink-0">
                      <Button size="sm" variant="outline">
                        Step {p.step}
                      </Button>
                    </Link>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Step 2: Today's Checklist */}
          <section className="apple-glass rounded-[8px] border lg:col-span-5">
            <div className="flex items-center justify-between border-b border-zinc-900/10 px-5 py-3.5 dark:border-white/[0.08]">
              <div>
                <h2 className="text-sm font-bold tracking-tight">Today&apos;s Checklist</h2>
                <p className="text-xs text-zinc-500">
                  {tasksDoneCount} of {planTasks.length} completed
                </p>
              </div>
            </div>

            <div className="space-y-2 p-4">
              {planTasks.map((task) => {
                const checked = Boolean(doneMap[task.id]);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggleDailyTask(today, task.id)}
                    className={cn(
                      'doherty-press flex w-full items-center gap-3 rounded-[6px] border px-3 py-2.5 text-left text-sm transition-colors cursor-pointer',
                      checked
                        ? 'border-[#00b8a3]/40 bg-[#00b8a3]/10 text-zinc-500 dark:text-zinc-400'
                        : 'border-zinc-900/12 hover:bg-zinc-900/[0.03] dark:border-white/10 dark:hover:bg-white/[0.04]'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                        checked
                          ? 'border-[#00b8a3] bg-[#00b8a3] text-white'
                          : 'border-zinc-400 dark:border-zinc-600'
                      )}
                    >
                      {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <span className={cn(checked && 'line-through')}>{task.label}</span>
                  </button>
                );
              })}

              {hasContestTask && stats.overall.solved < 15 && (
                <p className="pt-2 text-[11px] leading-relaxed text-zinc-500">
                  Just starting out? Feel free to skip the live contest for now and solve the{' '}
                  <strong>Up Next</strong> problems on the left instead.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Clean Full Schedule Table */}
      <section className="apple-glass rounded-[8px] border">
        <div className="flex items-center justify-between border-b border-zinc-900/10 px-5 py-3.5 dark:border-white/[0.08]">
          <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight">
            <Calendar className="h-4 w-4 text-[var(--accent)]" />
            Full Schedule · {planMeta.durationLabel}
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            {planMeta.label}
          </span>
        </div>

        <div className="no-scrollbar overflow-x-auto px-5 py-2">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-900/10 font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:border-white/[0.08]">
                <th className="py-2 pr-4">Phase</th>
                <th className="py-2 pr-4">Weeks</th>
                <th className="py-2 pr-4">Dates</th>
                <th className="py-2 pr-4">Required</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {timelines.map((t) => (
                <tr
                  key={t.module.id}
                  className="border-b border-zinc-900/8 last:border-0 dark:border-white/[0.05]"
                >
                  <td className="py-2.5 pr-4 font-medium">
                    {t.module.title}{' '}
                    <span className="text-xs font-normal text-zinc-500">
                      ({t.module.stepsLabel})
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs tabular-nums text-zinc-500">
                    {t.startWeek === t.endWeek
                      ? `Wk ${t.startWeek}`
                      : `Wk ${t.startWeek}–${t.endWeek}`}
                  </td>
                  <td className="py-2.5 pr-4 text-xs tabular-nums text-zinc-500">
                    {formatDisplayDate(t.startDate, dateFormat)} →{' '}
                    {formatDisplayDate(t.endDate, dateFormat)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">
                    {t.module.phase === 0 ? '—' : `${t.mandatorySolved}/${t.mandatoryTotal}`}
                  </td>
                  <td className="py-2.5 text-right">
                    <span
                      className={cn(
                        'font-mono text-[10px] font-semibold uppercase tracking-wider',
                        t.status === 'done' && 'text-[#00b8a3]',
                        t.status === 'in_progress' && 'text-[var(--accent-text)]',
                        t.status === 'behind' && 'text-[#ff375f]',
                        t.status === 'upcoming' && 'text-zinc-400 dark:text-zinc-500'
                      )}
                    >
                      {t.status === 'in_progress'
                        ? 'Current'
                        : t.status === 'done'
                          ? 'Done'
                          : t.status === 'behind'
                            ? 'Behind'
                            : 'Later'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
