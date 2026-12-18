'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PROBLEMS_BY_ID } from '@/data/problems';
import {
  classifyReviewBucket,
  REVIEW_STAGE_GUIDANCE,
  toLocalDateString,
  type ReviewBucket,
} from '@/lib/srs/scheduler';
import { cn, downloadTextFile, formatDisplayDate, formatDuration } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';
import type { ProblemProgress } from '@/types';

const TABS: { key: ReviewBucket; label: string }[] = [
  { key: 'due_today', label: 'Due today' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'mastered', label: 'Mastered' },
];

export default function RevisionPage() {
  const {
    progress,
    dateFormat,
    completeReview,
    resetReview,
    unenrollReview,
    setActiveProblemId,
  } = useTrackerStore(
    useShallow((s) => ({
      progress: s.state.progress,
      dateFormat: s.state.settings.dateFormat,
      completeReview: s.completeReview,
      resetReview: s.resetReview,
      unenrollReview: s.unenrollReview,
      setActiveProblemId: s.setActiveProblemId,
    }))
  );
  const [activeTab, setActiveTab] = React.useState<ReviewBucket>('due_today');
  const today = toLocalDateString();

  const enrolledItems = React.useMemo(() => {
    const groups: Record<ReviewBucket, { id: string; prog: ProblemProgress }[]> = {
      due_today: [],
      overdue: [],
      upcoming: [],
      mastered: [],
    };
    for (const prog of Object.values(progress)) {
      if (!prog.review.enrolled || !PROBLEMS_BY_ID[prog.problemId]) continue;
      const bucket = classifyReviewBucket(prog, today);
      if (bucket) groups[bucket].push({ id: prog.problemId, prog });
    }
    for (const k of Object.keys(groups) as ReviewBucket[]) {
      groups[k].sort((a, b) =>
        (a.prog.review.nextReviewAt ?? '9999').localeCompare(
          b.prog.review.nextReviewAt ?? '9999'
        )
      );
    }
    return groups;
  }, [progress, today]);

  const allEnrolled = React.useMemo(
    () =>
      Object.values(progress)
        .filter((p) => p.review.enrolled && PROBLEMS_BY_ID[p.problemId])
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [progress]
  );

  const exportCsv = () => {
    const headers = [
      'Plat/ID',
      'Problem Name',
      'Topic / Diff',
      'Date/Time',
      'Indep/Hint',
      'Key Pattern & O(T/S)',
      'Rev (3/7/14/30d) & Mastery',
    ];
    const rows = allEnrolled.map((prog) => {
      const p = PROBLEMS_BY_ID[prog.problemId]!;
      const platId = p.platform === 'lc' ? `LC-${p.number}` : `CF-${p.cfId}`;
      const topicDiff = `Step ${p.step} / ${p.difficulty ?? p.rating ?? ''}`;
      const dt = `${formatDisplayDate(prog.firstAttemptAt, dateFormat)} (${formatDuration(prog.timeSpentSec)})`;
      const indep = prog.usedHint || prog.status === 'solved_hint' ? 'Hint' : 'Indep';
      const pat = `${prog.keyPattern || p.pattern} | ${prog.complexity || '-'}`;
      const rev = `${REVIEW_STAGE_GUIDANCE[prog.review.stage].label} (${prog.review.mastery})`;
      return [platId, p.title, topicDiff, dt, indep, pat, rev]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });
    downloadTextFile(
      `dsa27-revision-log-${today}.csv`,
      [headers.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
  };

  const currentList = enrolledItems[activeTab];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Revision Queue</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Review schedule: Day 0 → Day 3 → Day 7 → Day 14 → Day 30.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Log
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Queue Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        {TABS.map((t) => {
          const count = enrolledItems[t.key].length;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors',
                activeTab === t.key
                  ? 'border-[#ffa116] bg-[#ffa116]/15 text-[#b56b00] dark:bg-[#ffa116]/18 dark:text-[#ffa116]'
                  : 'border-zinc-200/80 bg-white/75 text-zinc-700 hover:bg-white/90 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300 dark:hover:bg-white/10'
              )}
            >
              <span>{t.label}</span>
              <Badge variant="secondary">{count}</Badge>
            </button>
          );
        })}
      </div>

      {/* Active Queue Cards */}
      <div className="space-y-3 no-print">
        {currentList.length === 0 ? (
          <Card className="p-8 text-center">
            <RotateCcw className="mx-auto mb-2 h-7 w-7 text-zinc-400" />
            <p className="text-sm font-medium">Nothing here yet</p>
            <p className="mt-1 text-xs text-zinc-500">
              Star ★ a problem or solve with a hint on the{' '}
              <Link href="/roadmap" className="text-[#c97800] hover:underline dark:text-[#ffa116]">
                Roadmap
              </Link>{' '}
              to add it here.
            </p>
          </Card>
        ) : (
          currentList.map(({ id, prog }) => {
            const p = PROBLEMS_BY_ID[id]!;
            const stageInfo = REVIEW_STAGE_GUIDANCE[prog.review.stage];
            return (
              <Card key={id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="font-mono">
                        {p.platform === 'lc' ? `LC #${p.number}` : `CF ${p.cfId}`}
                      </Badge>
                      <Badge variant="accent">{stageInfo.label}</Badge>
                      <Badge variant="secondary" className="capitalize">
                        {prog.review.mastery}
                      </Badge>
                      <span className="text-xs text-zinc-500">
                        Due:{' '}
                        {formatDisplayDate(prog.review.nextReviewAt, dateFormat)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-base font-semibold hover:text-orange-600 inline-flex items-center gap-1"
                      >
                        {p.title}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      <strong>Review goal:</strong> {stageInfo.action}
                      {prog.keyPattern && ` · Pattern: ${prog.keyPattern}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {prog.review.mastery !== 'mastered' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => completeReview(id, 'nailed')}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Nailed it
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => completeReview(id, 'struggled')}
                        >
                          Struggled
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => resetReview(id)}>
                      Reset
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-zinc-400"
                      onClick={() => unenrollReview(id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Printable 7-column Revision Log (§14) */}
      <Card>
        <CardHeader>
          <CardTitle>Printable Revision &amp; Performance Tracking Log</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="print-table w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <th className="px-3 py-2">Plat/ID</th>
                <th className="px-3 py-2">Problem Name</th>
                <th className="px-3 py-2">Topic / Diff</th>
                <th className="px-3 py-2">Date/Time</th>
                <th className="px-3 py-2">Indep/Hint</th>
                <th className="px-3 py-2">Key Pattern &amp; O(T/S)</th>
                <th className="px-3 py-2">Rev (3/7/14/30d) &amp; Mastery</th>
              </tr>
            </thead>
            <tbody>
              {allEnrolled.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-zinc-400">
                    No enrolled revision entries yet.
                  </td>
                </tr>
              ) : (
                allEnrolled.map((prog) => {
                  const p = PROBLEMS_BY_ID[prog.problemId]!;
                  return (
                    <tr
                      key={prog.problemId}
                      onClick={() => setActiveProblemId(p.id)}
                      className="cursor-pointer border-b border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800/70 dark:hover:bg-zinc-900/40"
                    >
                      <td className="px-3 py-2 font-mono">
                        {p.platform === 'lc' ? `LC-${p.number}` : `CF-${p.cfId}`}
                      </td>
                      <td className="px-3 py-2 font-medium">{p.title}</td>
                      <td className="px-3 py-2">
                        Step {p.step} · {p.difficulty ?? p.rating}
                      </td>
                      <td className="px-3 py-2">
                        {formatDisplayDate(prog.firstAttemptAt, dateFormat)} ·{' '}
                        {formatDuration(prog.timeSpentSec)}
                      </td>
                      <td className="px-3 py-2">
                        {prog.usedHint || prog.status === 'solved_hint' ? 'Hint' : 'Indep'}
                      </td>
                      <td className="px-3 py-2">
                        {prog.keyPattern || p.pattern}
                        {prog.complexity ? ` (${prog.complexity})` : ''}
                      </td>
                      <td className="px-3 py-2">
                        {REVIEW_STAGE_GUIDANCE[prog.review.stage].label} ·{' '}
                        <span className="capitalize">{prog.review.mastery}</span>
                        {prog.review.nextReviewAt
                          ? ` (next ${formatDisplayDate(prog.review.nextReviewAt, dateFormat)})`
                          : ''}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
