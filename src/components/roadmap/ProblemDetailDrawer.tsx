'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Star,
  Square,
  X,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { BlurCrossfadeIcon, RubberBandScroll } from '@/components/ui/motion';
import { AppSelect } from '@/components/ui/select';
import { PROBLEMS_BY_ID } from '@/data/problems';
import { UI_STRINGS } from '@/data/i18n';
import { REVIEW_STAGE_GUIDANCE } from '@/lib/srs/scheduler';
import { cn, formatDisplayDate, formatDuration, getCfRatingStyle } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';
import type { DpStages, Status } from '@/types';

const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: 'todo', label: 'Not started' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'solved_hint', label: 'Solved w/ hint' },
  { value: 'solved', label: 'Solved indep.' },
];

const LazyMarkdownPreview = dynamic(
  async () => {
    const [{ default: ReactMarkdown }, { default: remarkGfm }] = await Promise.all([
      import('react-markdown'),
      import('remark-gfm'),
    ]);
    return function MarkdownPreview({ content }: { content: string }) {
      return <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>;
    };
  },
  {
    ssr: false,
    loading: () => <p className="text-xs text-zinc-400">Loading preview...</p>,
  }
);

interface ProblemTimerProps {
  problemId: string;
  storedTimeSec: number;
  pendingSecRef: React.MutableRefObject<number>;
  onSaveTime: (problemId: string, deltaSec: number) => void;
}

function ProblemTimer({
  problemId,
  storedTimeSec,
  pendingSecRef,
  onSaveTime,
}: ProblemTimerProps) {
  const [timerRunning, setTimerRunning] = React.useState(false);
  const [sessionSec, setSessionSec] = React.useState(0);

  React.useEffect(() => {
    setTimerRunning(false);
    setSessionSec(0);
    pendingSecRef.current = 0;
  }, [problemId, pendingSecRef]);

  React.useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSessionSec((s) => {
        const next = s + 1;
        pendingSecRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, pendingSecRef]);

  const handleStopAndSaveTimer = () => {
    setTimerRunning(false);
    const sec = pendingSecRef.current;
    if (sec > 0) {
      pendingSecRef.current = 0;
      setSessionSec(0);
      onSaveTime(problemId, sec);
    }
  };

  const totalSec = storedTimeSec + sessionSec;

  return (
    <div className="rounded-xl border border-zinc-200/80 bg-white/90 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Clock className="h-4 w-4 text-[#ffa116]" />
          <div>
            <div className="text-xs text-zinc-500">Problem Timer</div>
            <div className="font-mono text-lg font-bold tabular-nums">
              {formatDuration(totalSec)}
              {sessionSec > 0 && (
                <span className="ml-2 text-xs font-normal text-[#ffa116]">
                  (+{formatDuration(sessionSec)} active)
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={timerRunning ? 'secondary' : 'default'}
            onClick={() => setTimerRunning((r) => !r)}
          >
            <BlurCrossfadeIcon iconKey={timerRunning ? 'pause' : 'play'}>
              {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </BlurCrossfadeIcon>
            {timerRunning ? 'Pause' : 'Start'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={sessionSec === 0}
            onClick={handleStopAndSaveTimer}
          >
            <Square className="h-3.5 w-3.5" />
            Save Time
          </Button>
        </div>
      </div>
      {totalSec >= 1800 && (
        <p className="mt-2.5 text-xs font-medium text-amber-700 dark:text-amber-300">
          {totalSec >= 2100 ? UI_STRINGS.timerHints.thirtyFiveMin : UI_STRINGS.timerHints.thirtyMin}
        </p>
      )}
    </div>
  );
}

export function ProblemDetailDrawer() {
  const activeProblemId = useTrackerStore((s) => s.activeProblemId);
  const progress = useTrackerStore((s) =>
    s.activeProblemId ? s.state.progress[s.activeProblemId] : undefined
  );
  const note = useTrackerStore((s) =>
    s.activeProblemId ? s.state.notes[s.activeProblemId] : undefined
  );
  const dateFormat = useTrackerStore((s) => s.state.settings.dateFormat);
  const {
    setActiveProblemId,
    setProblemStatus,
    toggleBookmark,
    updateProblemMeta,
    addProblemTime,
    saveNote,
    enrollReview,
    unenrollReview,
    completeReview,
    resetReview,
  } = useTrackerStore(
    useShallow((s) => ({
      setActiveProblemId: s.setActiveProblemId,
      setProblemStatus: s.setProblemStatus,
      toggleBookmark: s.toggleBookmark,
      updateProblemMeta: s.updateProblemMeta,
      addProblemTime: s.addProblemTime,
      saveNote: s.saveNote,
      enrollReview: s.enrollReview,
      unenrollReview: s.unenrollReview,
      completeReview: s.completeReview,
      resetReview: s.resetReview,
    }))
  );

  const problem = activeProblemId ? PROBLEMS_BY_ID[activeProblemId] : undefined;

  const pendingSessionSecRef = React.useRef(0);
  const [noteTab, setNoteTab] = React.useState<'write' | 'preview'>('write');
  const [keyPattern, setKeyPattern] = React.useState('');
  const [complexity, setComplexity] = React.useState('');
  const [noteMd, setNoteMd] = React.useState('');
  const [solutionCode, setSolutionCode] = React.useState('');
  const [solutionLang, setSolutionLang] = React.useState<'java' | 'cpp' | 'python'>('java');
  const [githubUrl, setGithubUrl] = React.useState('');

  // Sync local form fields when problem changes
  React.useEffect(() => {
    if (!activeProblemId) return;
    pendingSessionSecRef.current = 0;
    setKeyPattern(progress?.keyPattern ?? '');
    setComplexity(progress?.complexity ?? '');
    setNoteMd(note?.noteMd ?? '');
    setSolutionCode(note?.solutionCode ?? '');
    setSolutionLang(note?.solutionLang ?? 'java');
    setGithubUrl(note?.githubUrl ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProblemId]);

  const handleClose = React.useCallback(() => {
    const pending = pendingSessionSecRef.current;
    if (pending > 0 && activeProblemId) {
      pendingSessionSecRef.current = 0;
      addProblemTime(activeProblemId, pending);
    }
    setActiveProblemId(null);
  }, [activeProblemId, addProblemTime, setActiveProblemId]);

  // Escape to close
  React.useEffect(() => {
    if (!activeProblemId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeProblemId, handleClose]);

  if (!problem) return null;

  const isDpStep = problem.step === 26 || problem.step === 27;
  const dpStages: DpStages = progress?.dpStages ?? {
    recursion: false,
    memoization: false,
    tabulation: false,
    spaceOpt: false,
  };

  const cfStyle = getCfRatingStyle(problem.rating);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Problem details: ${problem.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <aside className="apple-glass-overlay expand-drawer flex h-full w-full max-w-2xl flex-col border-l border-zinc-200/80 shadow-2xl dark:border-white/10">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono">
                {problem.platform === 'lc' ? `LC #${problem.number}` : `CF ${problem.cfId}`}
              </Badge>
              <Badge variant={problem.req === 'M' ? 'mandatory' : 'optional'}>
                {problem.req === 'M' ? 'Mandatory' : 'Optional'}
              </Badge>
              {problem.level && <Badge variant="secondary">Level {problem.level}</Badge>}
              {problem.difficulty && (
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
              )}
              {problem.rating !== undefined && (
                <Badge className={cfStyle.className}>{cfStyle.label}</Badge>
              )}
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
              <a
                href={problem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-orange-600 dark:hover:text-orange-400"
              >
                {problem.title}
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Step {problem.step} · Pattern: {problem.pattern}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleBookmark(problem.id)}
              aria-label={progress?.bookmarked ? 'Remove revision bookmark' : 'Bookmark for revision'}
              className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <BlurCrossfadeIcon iconKey={progress?.bookmarked ? 'bm-on' : 'bm-off'}>
                <Star
                  className={cn(
                    'h-4 w-4',
                    progress?.bookmarked && 'fill-amber-400 text-amber-500'
                  )}
                />
              </BlurCrossfadeIcon>
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close problem drawer"
              className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <RubberBandScroll className="flex-1 overflow-y-auto">
        <div className="space-y-6 px-5 py-5">
          {/* Why Solve This */}
          {problem.why && (
            <div className="rounded-xl border border-[#ffa116]/30 bg-[#ffa116]/10 p-3.5 text-sm">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#b56b00] dark:text-[#ffa116]">
                <Lightbulb className="h-3.5 w-3.5" />
                Why Solve This
              </div>
              <p className="text-zinc-800 dark:text-zinc-200">{problem.why}</p>
            </div>
          )}

          {/* Status selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Status (Attempts: {progress?.attempts ?? 0})
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_OPTIONS.map((opt) => {
                const active = (progress?.status ?? 'todo') === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setProblemStatus(problem.id, opt.value)}
                    className={cn(
                      'rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors',
                      active
                        ? 'border-[#ffa116] bg-[#ffa116]/15 text-[#b56b00] dark:border-[#ffa116] dark:bg-[#ffa116]/18 dark:text-[#ffa116]'
                        : 'border-zinc-200/80 bg-white/60 text-zinc-700 hover:bg-white/90 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Built-in Timer */}
          <ProblemTimer
            key={problem.id}
            problemId={problem.id}
            storedTimeSec={progress?.timeSpentSec ?? 0}
            pendingSecRef={pendingSessionSecRef}
            onSaveTime={addProblemTime}
          />

          {/* 4-Stage DP Mastery for Steps 26 & 27 */}
          {isDpStep && (
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Four-Stage DP Mastery
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    ['recursion', '1. Recursion'],
                    ['memoization', '2. Memoization'],
                    ['tabulation', '3. Tabulation'],
                    ['spaceOpt', '4. Space Opt'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 px-2.5 py-2 text-xs font-medium dark:border-zinc-800"
                  >
                    <input
                      type="checkbox"
                      checked={dpStages[key]}
                      onChange={(e) =>
                        updateProblemMeta(problem.id, {
                          dpStages: { ...dpStages, [key]: e.target.checked },
                        })
                      }
                      className="h-3.5 w-3.5 accent-orange-600"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Key Pattern & O(T/S) */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="drawer-key-pattern" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Key Pattern
              </label>
              <Input
                id="drawer-key-pattern"
                value={keyPattern}
                placeholder="e.g. Monotonic deque"
                onChange={(e) => setKeyPattern(e.target.value)}
                onBlur={() => updateProblemMeta(problem.id, { keyPattern })}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="drawer-complexity" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Complexity O(T / S)
              </label>
              <Input
                id="drawer-complexity"
                value={complexity}
                placeholder="e.g. O(N) / O(K)"
                onChange={(e) => setComplexity(e.target.value)}
                onBlur={() => updateProblemMeta(problem.id, { complexity })}
              />
            </div>
          </div>

          {/* Spaced Repetition */}
          <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-orange-600" />
                <span className="text-sm font-semibold">Spaced Repetition</span>
                <Badge variant="secondary" className="capitalize">
                  {progress?.review.mastery ?? 'new'}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                {progress?.review.enrolled ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => resetReview(problem.id)}
                    >
                      Reset to D3
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => unenrollReview(problem.id)}
                    >
                      Un-enroll
                    </Button>
                  </>
                ) : (
                  <Button type="button" size="sm" onClick={() => enrollReview(problem.id)}>
                    Add to Revision
                  </Button>
                )}
              </div>
            </div>

            {progress?.review.enrolled && (
              <div className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Current stage:{' '}
                    <strong className="text-zinc-900 dark:text-zinc-100">
                      {REVIEW_STAGE_GUIDANCE[progress.review.stage].label}
                    </strong>{' '}
                    — {REVIEW_STAGE_GUIDANCE[progress.review.stage].action}
                  </span>
                  <span>
                    Next due:{' '}
                    <strong>
                      {formatDisplayDate(progress.review.nextReviewAt, dateFormat)}
                    </strong>
                  </span>
                </div>
                {progress.review.mastery !== 'mastered' && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => completeReview(problem.id, 'nailed')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Nailed it
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => completeReview(problem.id, 'struggled')}
                    >
                      Struggled (reset D3)
                    </Button>
                    <Link href="/revision" className="ml-auto self-center text-orange-600 hover:underline">
                      Revision Queue →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Markdown Notes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Notes (Markdown)
              </label>
              <div className="flex rounded-lg border border-zinc-200 p-0.5 text-xs dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setNoteTab('write')}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium',
                    noteTab === 'write' && 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  )}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setNoteTab('preview')}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium',
                    noteTab === 'preview' && 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  )}
                >
                  Preview
                </button>
              </div>
            </div>
            {noteTab === 'write' ? (
              <Textarea
                rows={5}
                value={noteMd}
                placeholder="Key idea, edge cases, or mistakes..."
                onChange={(e) => setNoteMd(e.target.value)}
                onBlur={() => saveNote(problem.id, { noteMd })}
              />
            ) : (
              <div className="prose prose-sm dark:prose-invert min-h-[120px] max-w-none rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                {noteMd.trim() ? (
                  <LazyMarkdownPreview content={noteMd} />
                ) : (
                  <p className="text-zinc-400">No notes written yet.</p>
                )}
              </div>
            )}
          </div>

          {/* Solution Code & GitHub Link */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="drawer-code" className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Solution Code
              </label>
              <AppSelect<'java' | 'cpp' | 'python'>
                ariaLabel="Solution language"
                value={solutionLang}
                className="h-8 w-28"
                onValueChange={(lang) => {
                  setSolutionLang(lang);
                  saveNote(problem.id, { solutionLang: lang });
                }}
                options={[
                  { value: 'java', label: 'Java' },
                  { value: 'cpp', label: 'C++' },
                  { value: 'python', label: 'Python' },
                ]}
              />
            </div>
            <Textarea
              id="drawer-code"
              rows={7}
              value={solutionCode}
              placeholder="// Your Java solution..."
              className="font-mono text-xs"
              onChange={(e) => setSolutionCode(e.target.value)}
              onBlur={() => saveNote(problem.id, { solutionCode })}
            />
            <div className="space-y-1">
              <label htmlFor="drawer-gh" className="text-xs text-zinc-500">
                GitHub Link
              </label>
              <Input
                id="drawer-gh"
                type="url"
                value={githubUrl}
                placeholder="https://github.com/username/dsa-java/blob/main/..."
                onChange={(e) => setGithubUrl(e.target.value)}
                onBlur={() => saveNote(problem.id, { githubUrl })}
              />
            </div>
          </div>
        </div>
        </RubberBandScroll>
      </aside>
    </div>
  );
}
