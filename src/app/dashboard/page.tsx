'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Flame,
  RotateCcw,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { ActivityHeatmap } from '@/components/dashboard/ActivityHeatmap';
import { PlatformConnectorsCard } from '@/components/connectors/PlatformConnectorsCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ProgressBar, ProgressRing } from '@/components/ui/progress';
import { ACHIEVEMENTS } from '@/data/achievements';
import { PROBLEMS } from '@/data/problems';
import { PHASES } from '@/data/roadmap';
import { computeExpectedProgress } from '@/lib/plan/expectedProgress';
import { syncLeetCodeUsername } from '@/lib/connectors/leetcode';
import { classifyReviewBucket, toLocalDateString } from '@/lib/srs/scheduler';
import { computeRoadmapStats, isSolvedStatus } from '@/lib/stats/progress';
import { buildHeatmapDays, buildLcHeatmapDays, computeStreaks } from '@/lib/stats/streak';
import { cn, getCfRankTitle } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';

const PhaseProgressChart = dynamic(
  () => import('@/components/dashboard/PhaseProgressChart').then((m) => m.PhaseProgressChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-full animate-pulse rounded-lg bg-zinc-200/50 dark:bg-white/5" />
    ),
  }
);

export default function DashboardPage() {
  const { progress, activityDays, plan, profile, unlockedAchievements } = useTrackerStore(
    useShallow((s) => ({
      progress: s.state.progress,
      activityDays: s.state.activityDays,
      plan: s.state.plan,
      profile: s.state.profile,
      unlockedAchievements: s.state.unlockedAchievements,
    }))
  );
  const today = toLocalDateString();
  const [heatmapRange, setHeatmapRange] = React.useState<180 | 365>(180);
  const [lcCalendar, setLcCalendar] = React.useState<Record<string, number>>({});
  const [lcCalLoading, setLcCalLoading] = React.useState(false);

  React.useEffect(() => {
    const username = profile.lcUsername?.trim();
    if (!username) {
      setLcCalendar({});
      return;
    }
    let active = true;
    setLcCalLoading(true);
    syncLeetCodeUsername(username)
      .then((res) => {
        if (active && res.submissionCalendar) {
          setLcCalendar(res.submissionCalendar);
        }
      })
      .catch(() => {
        // Leave empty silently if LeetCode API is temporarily unavailable
      })
      .finally(() => {
        if (active) setLcCalLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile.lcUsername]);

  const stats = React.useMemo(() => computeRoadmapStats(progress), [progress]);
  const streaks = React.useMemo(() => computeStreaks(activityDays, today), [activityDays, today]);
  const dsaHeatmap = React.useMemo(
    () => buildHeatmapDays(activityDays, heatmapRange, today),
    [activityDays, heatmapRange, today]
  );
  const lcHeatmap = React.useMemo(
    () => buildLcHeatmapDays(lcCalendar, heatmapRange, today),
    [lcCalendar, heatmapRange, today]
  );

  const dueCount = React.useMemo(
    () =>
      Object.values(progress).filter((p) => {
        const b = classifyReviewBucket(p, today);
        return b === 'due_today' || b === 'overdue';
      }).length,
    [progress, today]
  );

  const nextStep = React.useMemo(() => {
    for (let s = 1; s <= 27; s++) {
      const b = stats.byStep[s];
      if (b && b.mandatorySolved < b.mandatoryTotal) return s;
    }
    const firstTodo = PROBLEMS.find((p) => !isSolvedStatus(progress[p.id]?.status));
    return firstTodo?.step ?? 1;
  }, [stats.byStep, progress]);

  const phaseTotals = React.useMemo(() => {
    const map: Record<number, number> = {};
    for (const ph of PHASES) map[ph.phase] = stats.byPhase[ph.phase]?.mandatoryTotal ?? 0;
    return map;
  }, [stats.byPhase]);

  const planReport = React.useMemo(
    () =>
      computeExpectedProgress({
        plan: plan.plan,
        startDate: plan.startDate,
        pausedDays: plan.maintenancePausedDays,
        maintenanceMode: plan.maintenanceMode,
        todayStr: today,
        phaseMandatoryTotals: phaseTotals,
        actualMandatorySolved: stats.overall.mandatorySolved,
      }),
    [plan, today, phaseTotals, stats.overall.mandatorySolved]
  );

  const phaseChartData = React.useMemo(
    () =>
      PHASES.map((ph) => ({
        name: `P${ph.phase}`,
        Solved: stats.byPhase[ph.phase]?.solved ?? 0,
        Remaining: (stats.byPhase[ph.phase]?.total ?? 0) - (stats.byPhase[ph.phase]?.solved ?? 0),
      })),
    [stats.byPhase]
  );

  const lcSolvedTotal = stats.lcDifficultySolved.Easy + stats.lcDifficultySolved.Medium + stats.lcDifficultySolved.Hard;
  const pctEasy = lcSolvedTotal ? Math.round((stats.lcDifficultySolved.Easy / lcSolvedTotal) * 100) : 0;
  const pctMed = lcSolvedTotal ? Math.round((stats.lcDifficultySolved.Medium / lcSolvedTotal) * 100) : 0;
  const pctHard = lcSolvedTotal ? Math.round((stats.lcDifficultySolved.Hard / lcSolvedTotal) * 100) : 0;

  const cfRating = profile.cfRating || 0;
  const cfRank = getCfRankTitle(cfRating);

  // Group each 180-day heatmap into ~26 weeks (columns of 7 days)
  const dsaWeeks = React.useMemo(() => {
    const cols: typeof dsaHeatmap[] = [];
    for (let i = 0; i < dsaHeatmap.length; i += 7) {
      cols.push(dsaHeatmap.slice(i, i + 7));
    }
    return cols;
  }, [dsaHeatmap]);

  const lcWeeks = React.useMemo(() => {
    const cols: typeof lcHeatmap[] = [];
    for (let i = 0; i < lcHeatmap.length; i += 7) {
      cols.push(lcHeatmap.slice(i, i + 7));
    }
    return cols;
  }, [lcHeatmap]);

  const lcTotalSubs180 = React.useMemo(
    () => lcHeatmap.reduce((sum, cell) => sum + cell.count, 0),
    [lcHeatmap]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Your progress, streaks, revision queue, and platform stats.
          </p>
        </div>
        <Link href={`/roadmap#step-${nextStep}`}>
          <Button>
            Resume Step {nextStep}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 flex items-center gap-4">
          <ProgressRing value={stats.overall.pct} size={64} strokeWidth={6} />
          <div>
            <div className="text-xs text-zinc-500">Overall Solved</div>
            <div className="text-xl font-bold">
              {stats.overall.solved} / {stats.overall.total}
            </div>
            <div className="text-xs text-zinc-500">
              {stats.overall.mandatorySolved}/{stats.overall.mandatoryTotal} mandatory
            </div>
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-zinc-500">Active Streak</div>
            <div className="text-2xl font-bold flex items-center gap-1.5">
              <Flame className="h-5 w-5 text-orange-500" />
              {streaks.current} days
            </div>
            <div className="text-xs text-zinc-500">Longest: {streaks.longest} days</div>
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-zinc-500">Due for Revision</div>
            <div className="text-2xl font-bold flex items-center gap-1.5">
              <RotateCcw className="h-5 w-5 text-rose-500" />
              {dueCount}
            </div>
            <Link href="/revision" className="text-xs text-orange-600 hover:underline">
              Review queue →
            </Link>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-zinc-500">
            {plan.plan === 'beginner' ? 'Beginner Plan' : 'Accelerated Plan'}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xl font-bold">
              Week {planReport.currentWeek}/{planReport.totalWeeks}
            </span>
            <Badge
              variant={
                planReport.status === 'ahead'
                  ? 'easy'
                  : planReport.status === 'on_track'
                    ? 'accent'
                    : 'hard'
              }
            >
              {planReport.status === 'ahead'
                ? 'Ahead'
                : planReport.status === 'on_track'
                  ? 'On track'
                  : `Behind ${Math.abs(planReport.deltaProblems)}`}
            </Badge>
          </div>
          <Link href="/today" className="mt-1 inline-block text-xs text-orange-600 hover:underline">
            Today&apos;s plan →
          </Link>
        </Card>
      </div>

      {/* Charts + Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Phase Progress</CardTitle>
            <CardDescription>Solved vs. remaining by phase</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <PhaseProgressChart data={phaseChartData} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Platform &amp; Difficulty Mix</CardTitle>
            <CardDescription>Target: ~20% Easy · 65% Medium · 15% Hard</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span>LeetCode ({stats.byPlatform.lc.solved}/171)</span>
                <span className="font-mono">{stats.byPlatform.lc.pct}%</span>
              </div>
              <ProgressBar value={stats.byPlatform.lc.pct} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span>Codeforces ({stats.byPlatform.cf.solved}/66)</span>
                <span className="font-mono">{stats.byPlatform.cf.pct}%</span>
              </div>
              <ProgressBar value={stats.byPlatform.cf.pct} barClassName="bg-blue-500" />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              {(['A', 'B', 'C'] as const).map((lvl) => (
                <div
                  key={lvl}
                  className="rounded-lg border border-zinc-200 p-2 text-center dark:border-zinc-800"
                >
                  <div className="text-[11px] text-zinc-500">Level {lvl}</div>
                  <div className="font-mono font-bold">
                    {stats.byLevel[lvl].solved}/{stats.byLevel[lvl].total}
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-zinc-200 p-2.5 dark:border-zinc-800">
              <div className="mb-1 flex justify-between font-medium">
                <span>Your LC Mix</span>
                <span>
                  {pctEasy}% E · {pctMed}% M · {pctHard}% H
                </span>
              </div>
              <div className="text-[11px] text-zinc-500">
                Easy {stats.lcDifficultySolved.Easy}/{stats.lcDifficultyTotal.Easy} · Med{' '}
                {stats.lcDifficultySolved.Medium}/{stats.lcDifficultyTotal.Medium} · Hard{' '}
                {stats.lcDifficultySolved.Hard}/{stats.lcDifficultyTotal.Hard}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dual Heatmaps: LeetCode Submissions | DSA Time Spent */}
      <div className="space-y-3">
        <div className="flex items-center justify-end">
          <div
            role="group"
            aria-label="Heatmap date range"
            className="inline-flex rounded-[7px] border border-zinc-900/20 bg-zinc-900/5 p-0.5 dark:border-white/16 dark:bg-white/5"
          >
            {([180, 365] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setHeatmapRange(days)}
                className={cn(
                  'doherty-press rounded-[5px] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer',
                  heatmapRange === days
                    ? 'bg-zinc-950 text-[#ffa116] dark:bg-[#ffa116] dark:text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                )}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>LeetCode Submissions ({heatmapRange} Days)</CardTitle>
                  <CardDescription>
                    {profile.lcUsername
                      ? `${profile.lcUsername} · ${lcTotalSubs180} submissions in the last ${heatmapRange} days.`
                      : 'Connect your LeetCode username below to load your exact submission heatmap.'}
                  </CardDescription>
                </div>
                {lcCalLoading && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Loading…
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="no-scrollbar overflow-x-auto pb-4">
              <ActivityHeatmap weeks={lcWeeks} variant="lc" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>DSA Time Spent ({heatmapRange} Days)</CardTitle>
              <CardDescription>
                Daily study time, solves, revisions, and maintenance check-ins.
              </CardDescription>
            </CardHeader>
            <CardContent className="no-scrollbar overflow-x-auto pb-4">
              <ActivityHeatmap weeks={dsaWeeks} variant="dsa" />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Platform Connectors */}
      <PlatformConnectorsCard />

      {/* Platform Milestones */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4 text-orange-600" />
              LeetCode Milestones
            </CardTitle>
            <CardDescription>
              Sync above or edit in{' '}
              <Link href="/profile" className="text-[#c97800] underline dark:text-[#ffa116]">
                Profile
              </Link>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {[
              ['150 Solved Milestone', profile.lcTotalSolved, 150],
              ['300 Solved Milestone', profile.lcTotalSolved, 300],
              ['500+ Solved Milestone', profile.lcTotalSolved, 500],
              ['20+ Contests Attended', profile.lcContestsCount, 20],
            ].map(([label, val, target]) => {
              const v = Number(val);
              const t = Number(target);
              return (
                <div key={String(label)} className="space-y-1">
                  <div className="flex justify-between">
                    <span>{label}</span>
                    <span className="font-mono">
                      {v} / {t}
                    </span>
                  </div>
                  <ProgressBar value={Math.min(100, Math.round((v / t) * 100))} />
                </div>
              );
            })}
            <p className="pt-1 text-zinc-500">
              Long-term contest rating goals: <strong>Knight (1850+)</strong> ·{' '}
              <strong>Guardian (2150+)</strong>.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              Codeforces Rank
            </CardTitle>
            <CardDescription>
              Current rank by rating
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-zinc-500">Current Rating</span>
              <div className="text-right">
                <span className={cn('text-xl font-bold', cfRank.colorClass)}>
                  {cfRating || 'Unrated'} · {cfRank.title}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
              {[
                ['Newbie', '<1200', cfRating < 1200],
                ['Pupil', '1200+', cfRating >= 1200 && cfRating < 1400],
                ['Specialist', '1400+', cfRating >= 1400 && cfRating < 1600],
                ['Expert', '1600+', cfRating >= 1600 && cfRating < 1900],
                ['Cand. M.', '1900+', cfRating >= 1900],
              ].map(([name, range, active]) => (
                <div
                  key={String(name)}
                  className={cn(
                    'rounded-lg border p-2',
                    active
                      ? 'border-[#ffa116] bg-[#ffa116]/15 font-semibold'
                      : 'border-zinc-200/80 text-zinc-500 dark:border-white/10'
                  )}
                >
                  <div>{name}</div>
                  <div className="font-mono text-[10px]">{range}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Achievements */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-4 w-4 text-orange-600" />
            Achievements ({Object.keys(unlockedAchievements).length}/{ACHIEVEMENTS.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlockedAt = unlockedAchievements[ach.id];
            return (
              <div
                key={ach.id}
                className={cn(
                  'rounded-xl border p-3.5 transition-opacity',
                  unlockedAt
                    ? 'border-orange-300 bg-orange-50/40 dark:border-orange-900/70 dark:bg-orange-950/20'
                    : 'border-zinc-200 opacity-60 dark:border-zinc-800'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{ach.title}</span>
                  <Badge variant={unlockedAt ? 'accent' : 'secondary'}>
                    {unlockedAt ? 'Unlocked' : 'Locked'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-zinc-500">{ach.description}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
