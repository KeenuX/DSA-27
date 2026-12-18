'use client';

import * as React from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  HelpCircle,
  Info,
  Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BlurCrossfadeIcon } from '@/components/ui/motion';
import { AppSelect } from '@/components/ui/select';
import { cn, formatDuration, getCfRatingStyle } from '@/lib/utils';
import type { Problem, ProblemNote, ProblemProgress, Status } from '@/types';

interface ProblemRowProps {
  problem: Problem;
  progress?: ProblemProgress;
  note?: ProblemNote;
  compact?: boolean;
  focused?: boolean;
  onStatusChange: (id: string, status: Status) => void;
  onToggleBookmark: (id: string) => void;
  onOpenDrawer: (id: string) => void;
}

const NEXT_STATUS: Record<Status, Status> = {
  todo: 'solved',
  attempted: 'solved',
  solved_hint: 'solved',
  solved: 'todo',
};

function ReviewDots({ progress }: { progress?: ProblemProgress }) {
  const enrolled = progress?.review.enrolled;
  const stage = progress?.review.stage ?? 0;
  const mastered = progress?.review.mastery === 'mastered';
  const labels = ['D3', 'D7', 'D14', 'D30'];

  if (!enrolled) {
    return <span className="text-[11px] text-zinc-400">—</span>;
  }

  return (
    <div className="flex items-center gap-1" title={`Review stage: ${mastered ? 'Mastered' : labels[Math.max(0, stage - 1)]}`}>
      {labels.map((lbl, idx) => {
        const sIdx = idx + 1;
        const done = mastered || stage > sIdx;
        const current = !mastered && stage === sIdx;
        return (
          <span
            key={lbl}
            className={cn(
              'inline-flex h-2 w-2 rounded-full',
              done
                ? 'bg-[#00b8a3]'
                : current
                  ? 'bg-[#ffa116] ring-2 ring-[#ffa116]/35'
                  : 'bg-zinc-300 dark:bg-zinc-700'
            )}
            title={lbl}
          />
        );
      })}
    </div>
  );
}

export const ProblemRow = React.memo(function ProblemRow({
  problem,
  progress,
  note,
  compact,
  focused,
  onStatusChange,
  onToggleBookmark,
  onOpenDrawer,
}: ProblemRowProps) {
  const [whyOpen, setWhyOpen] = React.useState(false);
  const status: Status = progress?.status ?? 'todo';
  const hasNote = Boolean(note?.noteMd?.trim() || note?.solutionCode?.trim());
  const cfStyle = getCfRatingStyle(problem.rating);

  const statusButton = (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onStatusChange(problem.id, NEXT_STATUS[status]);
        }}
        aria-label={`Toggle status for ${problem.title} (currently ${status})`}
        title={`Click to toggle (${status.replace('_', ' ')})`}
        className={cn(
          'doherty-press flex h-6 w-6 items-center justify-center rounded-md border transition-colors',
          status === 'solved' &&
            'border-[#00b8a3] bg-[#00b8a3] text-white',
          status === 'solved_hint' &&
            'border-[#ffa116] bg-[#ffa116] text-zinc-950',
          status === 'attempted' &&
            'border-[#ffa116]/70 bg-[#ffa116]/15 text-[#c97800] dark:text-[#ffa116]',
          status === 'todo' &&
            'border-zinc-300 bg-white/70 text-zinc-400 hover:border-zinc-400 dark:border-white/20 dark:bg-white/5'
        )}
      >
        <BlurCrossfadeIcon iconKey={status}>
          {status === 'solved' ? (
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          ) : status === 'solved_hint' ? (
            <HelpCircle className="h-3.5 w-3.5" />
          ) : status === 'attempted' ? (
            <Circle className="h-2.5 w-2.5 fill-current" />
          ) : null}
        </BlurCrossfadeIcon>
      </button>
      <AppSelect<Status>
        ariaLabel={`Set status for ${problem.title}`}
        value={status}
        compactChevron
        onValueChange={(val) => onStatusChange(problem.id, val)}
        options={[
          { value: 'todo', label: 'Not started' },
          { value: 'attempted', label: 'Attempted' },
          { value: 'solved_hint', label: 'With hint' },
          { value: 'solved', label: 'Solved' },
        ]}
      />
    </div>
  );

  return (
    <>
      <tr
        onClick={() => onOpenDrawer(problem.id)}
        className={cn(
          'cursor-pointer border-b border-zinc-200/60 transition-colors hover:bg-zinc-100/60 dark:border-white/6 dark:hover:bg-white/5',
          focused && 'bg-[#ffa116]/12 ring-1 ring-inset ring-[#ffa116]',
          (status === 'solved' || status === 'solved_hint') && 'bg-[#00b8a3]/5 dark:bg-[#00b8a3]/6'
        )}
      >
        <td className={cn('px-3', compact ? 'py-1.5' : 'py-2.5')}>{statusButton}</td>
        <td className={cn('px-2 font-mono text-xs text-zinc-500', compact ? 'py-1.5' : 'py-2.5')}>
          {problem.platform === 'lc' ? problem.number : problem.cfId}
        </td>
        <td className={cn('px-3', compact ? 'py-1.5' : 'py-2.5')}>
          <div className="flex items-center gap-2">
            <a
              href={problem.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-zinc-900 hover:text-[#c97800] dark:text-zinc-100 dark:hover:text-[#ffa116] inline-flex items-center gap-1"
            >
              <span>{problem.title}</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
            </a>
            {(problem.step === 26 || problem.step === 27) && progress?.dpStages && (
              <span
                className="hidden 2xl:inline-flex gap-0.5 text-[10px] font-mono text-zinc-500"
                title="4-Stage DP Mastery: Rec / Memo / Tab / SpaceOpt"
              >
                {(['recursion', 'memoization', 'tabulation', 'spaceOpt'] as const).map((k, i) => (
                  <span
                    key={k}
                    className={cn(
                      'px-1 rounded',
                      progress.dpStages?.[k]
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800'
                    )}
                  >
                    {['R', 'M', 'T', 'S'][i]}
                  </span>
                ))}
              </span>
            )}
          </div>
        </td>
        <td className={cn('px-2 whitespace-nowrap', compact ? 'py-1.5' : 'py-2.5')}>
          {problem.difficulty ? (
            <Badge
              variant={
                problem.difficulty === 'Easy'
                  ? 'easy'
                  : problem.difficulty === 'Medium'
                    ? 'medium'
                    : 'hard'
              }
            >
              {problem.difficulty}
            </Badge>
          ) : (
            <Badge className={cfStyle.className}>{cfStyle.label}</Badge>
          )}
        </td>
        <td className={cn('px-2 text-xs text-zinc-600 dark:text-zinc-400', compact ? 'py-1.5' : 'py-2.5')}>
          {problem.pattern}
        </td>
        <td className={cn('px-2', compact ? 'py-1.5' : 'py-2.5')}>
          <Badge variant={problem.req === 'M' ? 'mandatory' : 'optional'}>
            {problem.req}
          </Badge>
        </td>
        <td className={cn('px-2 text-center', compact ? 'py-1.5' : 'py-2.5')}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setWhyOpen((v) => !v);
            }}
            aria-label={`Why solve ${problem.title}`}
            title={problem.why}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-orange-600 dark:hover:bg-zinc-800"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </td>
        <td className={cn('px-2 text-center', compact ? 'py-1.5' : 'py-2.5')}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(problem.id);
            }}
            aria-label={`Open notes for ${problem.title}`}
            className={cn(
              'rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800',
              hasNote ? 'text-orange-600 dark:text-orange-400' : 'text-zinc-400'
            )}
          >
            <FileText className={cn('h-3.5 w-3.5', hasNote && 'fill-orange-100 dark:fill-orange-950')} />
          </button>
        </td>
        <td className={cn('px-2 text-center', compact ? 'py-1.5' : 'py-2.5')}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark(problem.id);
            }}
            aria-label={`Bookmark ${problem.title}`}
            className="doherty-press rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <BlurCrossfadeIcon iconKey={progress?.bookmarked ? 'bm-on' : 'bm-off'}>
              <Star
                className={cn(
                  'h-3.5 w-3.5',
                  progress?.bookmarked && 'fill-amber-400 text-amber-500'
                )}
              />
            </BlurCrossfadeIcon>
          </button>
        </td>
        <td className={cn('px-2 font-mono text-xs text-zinc-500 whitespace-nowrap', compact ? 'py-1.5' : 'py-2.5')}>
          {progress?.timeSpentSec ? formatDuration(progress.timeSpentSec) : '—'}
        </td>
        <td className={cn('px-3', compact ? 'py-1.5' : 'py-2.5')}>
          <ReviewDots progress={progress} />
        </td>
      </tr>
      {whyOpen && problem.why && (
        <tr className="bg-orange-50/40 dark:bg-orange-950/20">
          <td colSpan={11} className="px-4 py-2 text-xs text-zinc-700 dark:text-zinc-300">
            <strong className="text-orange-700 dark:text-orange-300">Why solve this: </strong>
            {problem.why}
          </td>
        </tr>
      )}
    </>
  );
});

export const ProblemMobileCard = React.memo(function ProblemMobileCard({
  problem,
  progress,
  note,
  onStatusChange,
  onToggleBookmark,
  onOpenDrawer,
}: ProblemRowProps) {
  const status: Status = progress?.status ?? 'todo';
  const hasNote = Boolean(note?.noteMd?.trim() || note?.solutionCode?.trim());
  const cfStyle = getCfRatingStyle(problem.rating);

  return (
    <div
      onClick={() => onOpenDrawer(problem.id)}
      className={cn(
        'rounded-2xl border border-zinc-200/80 bg-white/95 p-3.5 shadow-2xs transition-colors dark:border-white/10 dark:bg-[#232325]',
        (status === 'solved' || status === 'solved_hint') && 'border-[#00b8a3]/40'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onStatusChange(problem.id, NEXT_STATUS[status]);
            }}
            aria-label={`Toggle ${problem.title}`}
            className={cn(
              'doherty-press mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border',
              status === 'solved' && 'border-emerald-500 bg-emerald-500 text-white',
              status === 'solved_hint' && 'border-amber-500 bg-amber-500 text-white',
              status === 'attempted' && 'border-orange-400 bg-orange-50 text-orange-600',
              status === 'todo' && 'border-zinc-300 dark:border-zinc-700'
            )}
          >
            {(status === 'solved' || status === 'solved_hint') && (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
          </button>
          <div className="min-w-0">
            <a
              href={problem.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-sm font-semibold text-zinc-900 hover:text-orange-600 dark:text-zinc-100 inline-flex items-center gap-1"
            >
              <span className="font-mono text-xs text-zinc-500">
                {problem.platform === 'lc' ? `#${problem.number}` : problem.cfId}
              </span>
              <span className="truncate">{problem.title}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
            <p className="mt-0.5 text-xs text-zinc-500">{problem.pattern}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(problem.id);
          }}
          aria-label={`Bookmark ${problem.title}`}
          className="doherty-press p-1 text-zinc-400"
        >
          <Star className={cn('h-4 w-4', progress?.bookmarked && 'fill-amber-400 text-amber-500')} />
        </button>
      </div>

      {problem.why && (
        <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{problem.why}</p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {problem.difficulty ? (
            <Badge
              variant={
                problem.difficulty === 'Easy'
                  ? 'easy'
                  : problem.difficulty === 'Medium'
                    ? 'medium'
                    : 'hard'
              }
            >
              {problem.difficulty}
            </Badge>
          ) : (
            <Badge className={cfStyle.className}>{cfStyle.label}</Badge>
          )}
          <Badge variant={problem.req === 'M' ? 'mandatory' : 'optional'}>
            {problem.req}
          </Badge>
          {problem.level && <Badge variant="secondary">Lvl {problem.level}</Badge>}
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          {hasNote && <FileText className="h-3.5 w-3.5 text-orange-600" />}
          <ReviewDots progress={progress} />
        </div>
      </div>
    </div>
  );
});
