'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import {
  Calculator,
  ExternalLink,
  Plus,
  Swords,
  Trash2,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { PlatformConnectorsCard } from '@/components/connectors/PlatformConnectorsCard';
import { UpcomingContestsCard } from '@/components/contests/UpcomingContestsCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress';
import { AppSelect } from '@/components/ui/select';
import { UI_STRINGS } from '@/data/i18n';
import { CF_PROBLEMS } from '@/data/problems';
import { CF_RATING_LADDER, CONTEST_CONSTRAINT_RULES } from '@/data/reference';
import { buildContestUrl } from '@/lib/links';
import { toLocalDateString } from '@/lib/srs/scheduler';
import { isSolvedStatus } from '@/lib/stats/progress';
import { formatDisplayDate, getCfRatingStyle } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';
import type { ContestEntry, Platform } from '@/types';

const RatingHistoryChart = dynamic(
  () => import('@/components/contests/RatingHistoryChart').then((m) => m.RatingHistoryChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-full animate-pulse rounded-lg bg-zinc-200/50 dark:bg-white/5" />
    ),
  }
);

export default function ContestsPage() {
  const {
    contests,
    progress,
    profile,
    dateFormat,
    upsertContest,
    deleteContest,
    updateProfile,
  } = useTrackerStore(
    useShallow((s) => ({
      contests: s.state.contests,
      progress: s.state.progress,
      profile: s.state.profile,
      dateFormat: s.state.settings.dateFormat,
      upsertContest: s.upsertContest,
      deleteContest: s.deleteContest,
      updateProfile: s.updateProfile,
    }))
  );

  const [platform, setPlatform] = React.useState<Platform>('cf');
  const [name, setName] = React.useState('');
  const [kind, setKind] = React.useState<'live' | 'virtual'>('live');
  const [date, setDate] = React.useState(() => toLocalDateString());
  const [solved, setSolved] = React.useState('2');
  const [rank, setRank] = React.useState('');
  const [ratingBefore, setRatingBefore] = React.useState('');
  const [ratingAfter, setRatingAfter] = React.useState('');
  const [upsolveInput, setUpsolveInput] = React.useState('');
  const [notes, setNotes] = React.useState('');

  const [constraintN, setConstraintN] = React.useState('200000');

  const ladderStats = React.useMemo(() => {
    return CF_RATING_LADDER.map((stage) => {
      const inBand = CF_PROBLEMS.filter(
        (p) => (p.rating ?? 0) >= stage.min && (p.rating ?? 0) <= stage.max
      );
      const solvedCount = inBand.filter((p) =>
        isSolvedStatus(progress[p.id]?.status)
      ).length;
      return { ...stage, total: inBand.length, solved: solvedCount };
    });
  }, [progress]);

  const ratingChartData = React.useMemo(() => {
    return [...contests]
      .filter((c) => c.ratingAfter !== undefined)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((c) => ({
        date: c.date,
        name: c.name,
        rating: c.ratingAfter,
      }));
  }, [contests]);

  const suggestedRule = React.useMemo(() => {
    const n = Number(constraintN);
    if (!Number.isFinite(n) || n <= 0) return null;
    return (
      CONTEST_CONSTRAINT_RULES.find((r) => n <= r.maxN) ??
      CONTEST_CONSTRAINT_RULES[CONTEST_CONSTRAINT_RULES.length - 1]!
    );
  }, [constraintN]);

  const handleAddContest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const upsolveList = upsolveInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, idx) => ({
        id: `up-${Date.now()}-${idx}`,
        label,
        done: false,
      }));

    const entry: ContestEntry = {
      id: `ct-${Date.now()}`,
      platform,
      name: name.trim(),
      kind,
      date,
      solved: Number(solved) || 0,
      rank: rank ? Number(rank) : undefined,
      ratingBefore: ratingBefore ? Number(ratingBefore) : undefined,
      ratingAfter: ratingAfter ? Number(ratingAfter) : undefined,
      upsolve: upsolveList,
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    upsertContest(entry);
    if (entry.platform === 'cf' && entry.ratingAfter) {
      updateProfile({ cfRating: entry.ratingAfter });
    }
    setName('');
    setUpsolveInput('');
    setNotes('');
  };

  const lcContestCount = contests.filter((c) => c.platform === 'lc').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contests &amp; CF Rating Ladder</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{UI_STRINGS.cfNote}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Logged Contests: {contests.length} / 15</Badge>
          <Badge variant="secondary">LC Contests: {Math.max(lcContestCount, profile.lcContestsCount)} / 20</Badge>
        </div>
      </div>

      {/* Clean Upcoming Contests (CF + LC, cached 15m) */}
      <UpcomingContestsCard />

      {/* Unified LeetCode + Codeforces Connectors */}
      <PlatformConnectorsCard />

      {/* Rating Ladder (§9) */}
      <Card>
        <CardHeader>
          <CardTitle>Codeforces 6-Stage Rating Ladder</CardTitle>
          <CardDescription>{UI_STRINGS.ethicsNote}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ladderStats.map((st) => {
            const pct = st.total > 0 ? Math.round((st.solved / st.total) * 100) : 0;
            const style = getCfRatingStyle(st.min);
            return (
              <div
                key={st.stage}
                className="rounded-xl border border-zinc-200 p-3.5 space-y-2 dark:border-zinc-800"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-zinc-500">
                    Stage {st.stage}
                  </span>
                  <Badge className={style.className}>{st.range}</Badge>
                </div>
                <div className="text-sm font-semibold">{st.rankName}</div>
                <p className="text-xs text-zinc-500">{st.focus}</p>
                <div className="space-y-1 pt-1">
                  <div className="flex justify-between text-xs">
                    <span>Roadmap CF solved</span>
                    <span className="font-mono">
                      {st.solved}/{st.total}
                    </span>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Rating Chart + Constraint Cheat Sheet */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Rating History</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {ratingChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-zinc-400">
                Log rated contests or sync your CF handle to chart your rating curve.
              </div>
            ) : (
              <RatingHistoryChart data={ratingChartData} />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-orange-600" />
              Contest-Constraint Cheat Sheet (§17)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <label htmlFor="calc-n" className="font-medium whitespace-nowrap">
                Enter N:
              </label>
              <Input
                id="calc-n"
                type="number"
                value={constraintN}
                onChange={(e) => setConstraintN(e.target.value)}
                className="h-8 font-mono text-xs"
              />
            </div>
            {suggestedRule && (
              <div className="rounded-lg border border-orange-200 bg-orange-50/70 p-2.5 dark:border-orange-900/50 dark:bg-orange-950/30">
                <div className="font-semibold text-orange-800 dark:text-orange-200">
                  Target: {suggestedRule.complexity}
                </div>
                <div className="text-zinc-600 dark:text-zinc-300">{suggestedRule.patterns}</div>
              </div>
            )}
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {CONTEST_CONSTRAINT_RULES.map((r) => (
                <div key={r.maxN} className="flex justify-between py-1.5 gap-2">
                  <span className="font-mono font-semibold">N ≤ {r.maxN.toLocaleString()}</span>
                  <span className="text-zinc-500 text-right">{r.complexity}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Log Contest + Upsolve Tracker */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Log Live or Virtual Contest</CardTitle>
            <CardDescription>{UI_STRINGS.upsolveRule}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddContest} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <AppSelect<Platform>
                  ariaLabel="Contest platform"
                  value={platform}
                  onValueChange={setPlatform}
                  options={[
                    { value: 'cf', label: 'Codeforces' },
                    { value: 'lc', label: 'LeetCode' },
                  ]}
                />
                <AppSelect<'live' | 'virtual'>
                  ariaLabel="Contest kind"
                  value={kind}
                  onValueChange={setKind}
                  options={[
                    { value: 'live', label: 'Live Rated' },
                    { value: 'virtual', label: 'Virtual' },
                  ]}
                />
              </div>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contest name (e.g. CF Round 993 Div. 3)"
              />
              <div className="grid grid-cols-2 gap-2">
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                <Input
                  type="number"
                  min={0}
                  value={solved}
                  onChange={(e) => setSolved(e.target.value)}
                  placeholder="Solved count"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  type="number"
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  placeholder="Rank"
                />
                <Input
                  type="number"
                  value={ratingBefore}
                  onChange={(e) => setRatingBefore(e.target.value)}
                  placeholder="Rating before"
                />
                <Input
                  type="number"
                  value={ratingAfter}
                  onChange={(e) => setRatingAfter(e.target.value)}
                  placeholder="Rating after"
                />
              </div>
              <Input
                value={upsolveInput}
                onChange={(e) => setUpsolveInput(e.target.value)}
                placeholder="Upsolve targets (comma-separated, e.g. D, E)"
              />
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Post-contest reflection & mistakes..."
              />
              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" />
                Add Contest Entry
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-orange-600" />
              Contest History &amp; Upsolve Queue ({contests.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {contests.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-400">
                No contests logged yet. Aim for weekly CF Div. 3/2 or LC Weekly/Biweekly contests.
              </p>
            ) : (
              contests.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-zinc-200 p-3.5 text-sm space-y-2 dark:border-zinc-800"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={c.platform === 'cf' ? 'secondary' : 'accent'}>
                          {c.platform.toUpperCase()}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {c.kind}
                        </Badge>
                        <a
                          href={buildContestUrl(c)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-zinc-950 transition-colors hover:text-[var(--accent-text)] hover:underline dark:text-zinc-50"
                        >
                          <span>{c.name}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" />
                        </a>
                      </div>
                      <div className="mt-1 text-xs text-zinc-500">
                        {formatDisplayDate(c.date, dateFormat)} · Solved: {c.solved}
                        {c.rank !== undefined && ` · Rank #${c.rank}`}
                        {c.ratingAfter !== undefined &&
                          ` · Rating: ${c.ratingBefore ?? '?'} → ${c.ratingAfter}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteContest(c.id)}
                      aria-label={`Delete ${c.name}`}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {c.upsolve.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {c.upsolve.map((item) => (
                        <label
                          key={item.id}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 px-2 py-1 text-xs dark:border-zinc-800"
                        >
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() => {
                              upsertContest({
                                ...c,
                                upsolve: c.upsolve.map((u) =>
                                  u.id === item.id ? { ...u, done: !u.done } : u
                                ),
                                updatedAt: new Date().toISOString(),
                              });
                            }}
                            className="h-3.5 w-3.5 accent-orange-600"
                          />
                          <span className={item.done ? 'line-through text-zinc-400' : ''}>
                            Upsolve: {item.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                  {c.notes && <p className="text-xs text-zinc-500">{c.notes}</p>}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
