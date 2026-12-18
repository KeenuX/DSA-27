'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  ExternalLink,
  FileText,
  Filter,
  HelpCircle,
  Keyboard,
  MoreHorizontal,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { BlurCrossfadeIcon } from '@/components/ui/motion';
import { ProgressBar, ProgressRing } from '@/components/ui/progress';
import { AppSelect } from '@/components/ui/select';
import { PROBLEMS } from '@/data/problems';
import { PHASES, STEPS } from '@/data/roadmap';
import { classifyReviewBucket } from '@/lib/srs/scheduler';
import { computeRoadmapStats, isSolvedStatus } from '@/lib/stats/progress';
import { cn, getCfRatingStyle } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';
import type { Problem, ProblemNote, ProblemProgress, Status, StepDefinition } from '@/types';

const LazyProblemDetailDrawer = dynamic(
  () => import('@/components/roadmap/ProblemDetailDrawer').then((m) => m.ProblemDetailDrawer),
  { ssr: false }
);

function RoadmapDrawerSlot() {
  const activeProblemId = useTrackerStore((s) => s.activeProblemId);
  if (activeProblemId === null) return null;
  return <LazyProblemDetailDrawer />;
}

const SEARCH_TEXT_BY_ID = new Map<string, string>(
  PROBLEMS.map((p) => [
    p.id,
    `${p.id} ${p.number ?? ''} ${p.cfId ?? ''} ${p.title} ${p.pattern} ${(p.tags ?? []).join(' ')}`.toLowerCase(),
  ])
);

const NEXT_STATUS: Record<Status, Status> = {
  todo: 'solved',
  attempted: 'solved',
  solved_hint: 'solved',
  solved: 'todo',
};

interface CleanProblemRowProps {
  problem: Problem;
  progress?: ProblemProgress;
  note?: ProblemNote;
  compact: boolean;
  focused: boolean;
  onStatusChange: (id: string, status: Status) => void;
  onToggleBookmark: (id: string) => void;
  onOpenDrawer: (id: string) => void;
}

const CleanProblemRow = React.memo(function CleanProblemRow({
  problem,
  progress,
  note,
  compact,
  focused,
  onStatusChange,
  onToggleBookmark,
  onOpenDrawer,
}: CleanProblemRowProps) {
  const status: Status = progress?.status ?? 'todo';
  const hasNote = Boolean(note?.noteMd?.trim() || note?.solutionCode?.trim());
  const isSolved = status === 'solved' || status === 'solved_hint';
  const cfStyle = getCfRatingStyle(problem.rating);

  const diffNode = problem.difficulty ? (
    <span
      className={cn(
        'font-mono text-[11px] font-medium tabular-nums',
        problem.difficulty === 'Easy' && 'text-[#00b8a3]',
        problem.difficulty === 'Medium' && 'text-[#d98700] dark:text-[#ffa116]',
        problem.difficulty === 'Hard' && 'text-[#ff375f]'
      )}
    >
      {problem.difficulty === 'Medium' ? 'Med' : problem.difficulty}
    </span>
  ) : (
    <span className="font-mono text-[11px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
      {cfStyle.label}
    </span>
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenDrawer(problem.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDrawer(problem.id);
        }
      }}
      className={cn(
        'group flex items-center gap-3 border-b border-zinc-900/8 px-4 transition-colors last:border-b-0 hover:bg-zinc-900/[0.035] dark:border-white/[0.06] dark:hover:bg-white/[0.035] cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#ffa116]',
        compact ? 'py-2' : 'py-2.5',
        focused && 'bg-[#ffa116]/10 ring-1 ring-inset ring-[#ffa116]/70'
      )}
    >
      {/* Status circle toggle */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onStatusChange(problem.id, NEXT_STATUS[status]);
        }}
        aria-label={`Toggle status for ${problem.title}`}
        title={`Status: ${status.replace('_', ' ')}`}
        className={cn(
          'doherty-press flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
          status === 'solved' && 'border-[#00b8a3] bg-[#00b8a3] text-white',
          status === 'solved_hint' && 'border-[#ffa116] bg-[#ffa116] text-zinc-950',
          status === 'attempted' && 'border-[#ffa116] bg-[#ffa116]/15 text-[#ffa116]',
          status === 'todo' &&
            'border-zinc-400/70 bg-transparent text-transparent hover:border-zinc-600 dark:border-zinc-600 dark:hover:border-zinc-400'
        )}
      >
        <BlurCrossfadeIcon iconKey={status}>
          {status === 'solved' ? (
            <Check className="h-3 w-3 stroke-[2.8]" />
          ) : status === 'solved_hint' ? (
            <HelpCircle className="h-3 w-3" />
          ) : status === 'attempted' ? (
            <span className="h-1.5 w-1.5 rounded-full bg-[#ffa116]" />
          ) : null}
        </BlurCrossfadeIcon>
      </button>

      {/* Monospace ID */}
      <span className="hidden w-14 shrink-0 font-mono text-[11px] tabular-nums text-zinc-400 sm:inline-block dark:text-zinc-500">
        {problem.platform === 'lc' ? problem.number : problem.cfId}
      </span>

      {/* Title + external link */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span
          className={cn(
            'truncate text-[13.5px] font-medium transition-colors',
            isSolved
              ? 'text-zinc-500 line-through decoration-zinc-400/60 dark:text-zinc-400 dark:decoration-zinc-600'
              : 'text-zinc-900 dark:text-zinc-100'
          )}
        >
          {problem.title}
        </span>
        <a
          href={problem.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          aria-label={`Open ${problem.title} on ${problem.platform === 'lc' ? 'LeetCode' : 'Codeforces'}`}
          className="shrink-0 text-zinc-400 opacity-0 transition-opacity hover:text-[#ffa116] group-hover:opacity-100 focus-visible:opacity-100"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        {problem.req === 'M' && (
          <span
            title="Mandatory"
            className="hidden shrink-0 font-mono text-[9px] font-semibold uppercase tracking-wider text-zinc-400 md:inline-block dark:text-zinc-500"
          >
            M
          </span>
        )}
      </div>

      {/* Pattern (muted, desktop) */}
      <span className="hidden max-w-[160px] truncate text-xs text-zinc-500 lg:inline-block dark:text-zinc-400">
        {problem.pattern}
      </span>

      {/* Single clean Difficulty / Rating */}
      <div className="w-12 shrink-0 text-right">{diffNode}</div>

      {/* Note + Bookmark icons */}
      <div className="flex w-12 shrink-0 items-center justify-end gap-1">
        {hasNote ? (
          <FileText
            className="h-3.5 w-3.5 text-[#ffa116]"
            aria-label="Has notes"
          />
        ) : (
          <span className="w-3.5" aria-hidden="true" />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(problem.id);
          }}
          aria-label={`Bookmark ${problem.title}`}
          className={cn(
            'doherty-press rounded p-0.5 transition-colors cursor-pointer',
            progress?.bookmarked
              ? 'text-[#ffa116]'
              : 'text-zinc-400/70 opacity-0 hover:text-zinc-700 group-hover:opacity-100 focus-visible:opacity-100 dark:text-zinc-500 dark:hover:text-zinc-300'
          )}
        >
          <BlurCrossfadeIcon iconKey={progress?.bookmarked ? 'bm-on' : 'bm-off'}>
            <Star className={cn('h-3.5 w-3.5', progress?.bookmarked && 'fill-[#ffa116]')} />
          </BlurCrossfadeIcon>
        </button>
      </div>
    </div>
  );
});

export function RoadmapTracker() {
  const searchParams = useSearchParams();
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const filtersRef = React.useRef<HTMLDivElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const {
    progress,
    notes,
    showOptional,
    compactDensity,
    defaultPlatform,
    setProblemStatus,
    toggleBookmark,
    bulkMarkStepMandatory,
    bulkClearStep,
    resetAllProgress,
    setActiveProblemId,
  } = useTrackerStore(
    useShallow((s) => ({
      progress: s.state.progress,
      notes: s.state.notes,
      showOptional: s.state.settings.showOptional,
      compactDensity: s.state.settings.compactDensity,
      defaultPlatform: s.state.settings.defaultPlatform,
      setProblemStatus: s.setProblemStatus,
      toggleBookmark: s.toggleBookmark,
      bulkMarkStepMandatory: s.bulkMarkStepMandatory,
      bulkClearStep: s.bulkClearStep,
      resetAllProgress: s.resetAllProgress,
      setActiveProblemId: s.setActiveProblemId,
    }))
  );

  // Filters initialized from URL query params
  const [platform, setPlatform] = React.useState<'both' | 'lc' | 'cf'>(() => {
    const p = searchParams.get('platform');
    return p === 'lc' || p === 'cf' || p === 'both' ? p : defaultPlatform;
  });
  const [query, setQuery] = React.useState(() => searchParams.get('q') ?? '');
  const deferredQuery = React.useDeferredValue(query);
  const [statusFilter, setStatusFilter] = React.useState<string>(
    () => searchParams.get('status') ?? 'all'
  );
  const [diffFilter, setDiffFilter] = React.useState<string>(
    () => searchParams.get('diff') ?? 'all'
  );
  const [levelFilter, setLevelFilter] = React.useState<string>(
    () => searchParams.get('level') ?? 'all'
  );
  const [mandatoryOnly, setMandatoryOnly] = React.useState(() => searchParams.get('req') === 'M');
  const [bookmarkedOnly, setBookmarkedOnly] = React.useState(() => searchParams.get('bm') === '1');
  const [hasNoteOnly, setHasNoteOnly] = React.useState(() => searchParams.get('note') === '1');
  const [dueOnly, setDueOnly] = React.useState(() => searchParams.get('due') === '1');
  const [cfBand, setCfBand] = React.useState<string>(() => searchParams.get('cf') ?? 'all');

  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [focusedIndex, setFocusedIndex] = React.useState(-1);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [resetModalOpen, setResetModalOpen] = React.useState(false);
  const [resetConfirmText, setResetConfirmText] = React.useState('');
  const [confirmStepAction, setConfirmStepAction] = React.useState<{
    kind: 'mark' | 'clear';
    step: number;
    ids: string[];
  } | null>(null);

  const stats = React.useMemo(() => computeRoadmapStats(progress), [progress]);

  // Default selected step = first step with remaining mandatory problems
  const [selectedStep, setSelectedStep] = React.useState<number>(() => {
    for (let s = 1; s <= 27; s++) {
      const b = computeRoadmapStats(useTrackerStore.getState().state.progress).byStep[s];
      if (b && b.mandatorySolved < b.mandatoryTotal) return s;
    }
    return 1;
  });

  // Sync URL hash (#step-N) on mount
  React.useEffect(() => {
    const hash = window.location.hash;
    const match = /^#step-(\d+)$/.exec(hash);
    if (match && match[1]) {
      const s = Number(match[1]);
      if (s >= 0 && s <= 27) setSelectedStep(s);
    }
  }, []);

  // Close popovers on outside click (ignore portaled Radix Select menus)
  React.useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-radix-popper-content-wrapper], [role="listbox"]')) {
        return;
      }
      if (filtersRef.current && !filtersRef.current.contains(target as Node)) {
        setFiltersOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Sync filters to URL query string (debounced)
  React.useEffect(() => {
    const params = new URLSearchParams();
    if (platform !== 'both') params.set('platform', platform);
    if (query) params.set('q', query);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (diffFilter !== 'all') params.set('diff', diffFilter);
    if (levelFilter !== 'all') params.set('level', levelFilter);
    if (mandatoryOnly) params.set('req', 'M');
    if (bookmarkedOnly) params.set('bm', '1');
    if (hasNoteOnly) params.set('note', '1');
    if (dueOnly) params.set('due', '1');
    if (cfBand !== 'all') params.set('cf', cfBand);
    const qs = params.toString();
    const timer = window.setTimeout(() => {
      const nextUrl = qs
        ? `${window.location.pathname}?${qs}${window.location.hash}`
        : `${window.location.pathname}${window.location.hash}`;
      const curr = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (curr !== nextUrl) window.history.replaceState(null, '', nextUrl);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [
    platform,
    query,
    statusFilter,
    diffFilter,
    levelFilter,
    mandatoryOnly,
    bookmarkedOnly,
    hasNoteOnly,
    dueOnly,
    cfBand,
  ]);

  // Filter matching problems across all steps
  const filteredProblems = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return PROBLEMS.filter((p) => {
      if (platform !== 'both' && p.platform !== platform) return false;
      if (!showOptional && p.req === 'O' && !mandatoryOnly) return false;
      if (mandatoryOnly && p.req !== 'M') return false;

      const prog = progress[p.id];
      const st: Status = prog?.status ?? 'todo';
      if (statusFilter === 'todo' && st !== 'todo') return false;
      if (statusFilter === 'attempted' && st !== 'attempted') return false;
      if (statusFilter === 'solved' && !isSolvedStatus(st)) return false;
      if (statusFilter === 'solved_indep' && st !== 'solved') return false;
      if (statusFilter === 'solved_hint' && st !== 'solved_hint') return false;

      if (diffFilter !== 'all') {
        if (p.platform !== 'lc' || p.difficulty !== diffFilter) return false;
      }
      if (levelFilter !== 'all') {
        if (p.platform !== 'lc' || p.level !== levelFilter) return false;
      }
      if (cfBand !== 'all') {
        if (p.platform !== 'cf' || !p.rating) return false;
        const r = p.rating;
        if (cfBand === '800-1000' && (r < 800 || r > 1000)) return false;
        if (cfBand === '1100-1300' && (r < 1100 || r > 1300)) return false;
        if (cfBand === '1400-1600' && (r < 1400 || r > 1600)) return false;
        if (cfBand === '1700-1900' && (r < 1700 || r > 1900)) return false;
        if (cfBand === '2000+' && r < 2000) return false;
      }

      if (bookmarkedOnly && !prog?.bookmarked) return false;
      if (hasNoteOnly) {
        const n = notes[p.id];
        if (!n?.noteMd?.trim() && !n?.solutionCode?.trim()) return false;
      }
      if (dueOnly) {
        if (!prog) return false;
        const bucket = classifyReviewBucket(prog);
        if (bucket !== 'due_today' && bucket !== 'overdue') return false;
      }
      if (q) {
        const hay = SEARCH_TEXT_BY_ID.get(p.id) ?? '';
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    platform,
    showOptional,
    mandatoryOnly,
    progress,
    notes,
    statusFilter,
    diffFilter,
    levelFilter,
    cfBand,
    bookmarkedOnly,
    hasNoteOnly,
    dueOnly,
    deferredQuery,
  ]);

  const byStepFiltered = React.useMemo(() => {
    const map = new Map<number, Problem[]>();
    for (const p of filteredProblems) {
      const list = map.get(p.step) ?? [];
      list.push(p);
      map.set(p.step, list);
    }
    return map;
  }, [filteredProblems]);

  const activeStepDef: StepDefinition = STEPS[selectedStep] ?? STEPS[1]!;
  const activeStepProblems = React.useMemo(
    () => byStepFiltered.get(selectedStep) ?? [],
    [byStepFiltered, selectedStep]
  );
  const activeLcProblems = React.useMemo(
    () => activeStepProblems.filter((p) => p.platform === 'lc'),
    [activeStepProblems]
  );
  const activeCfProblems = React.useMemo(
    () =>
      activeStepProblems
        .filter((p) => p.platform === 'cf')
        .sort((a, b) => (a.rating ?? 0) - (b.rating ?? 0)),
    [activeStepProblems]
  );
  const activeOrderedProblems = React.useMemo(
    () => [...activeLcProblems, ...activeCfProblems],
    [activeLcProblems, activeCfProblems]
  );

  const activeStepStat = stats.byStep[selectedStep] ?? {
    solved: 0,
    total: 0,
    pct: 0,
    mandatorySolved: 0,
    mandatoryTotal: 0,
    solvedIndependently: 0,
    solvedWithHint: 0,
  };

  const activeFilterCount =
    (statusFilter !== 'all' ? 1 : 0) +
    (diffFilter !== 'all' ? 1 : 0) +
    (levelFilter !== 'all' ? 1 : 0) +
    (cfBand !== 'all' ? 1 : 0) +
    (mandatoryOnly ? 1 : 0) +
    (bookmarkedOnly ? 1 : 0) +
    (hasNoteOnly ? 1 : 0) +
    (dueOnly ? 1 : 0);

  const clearAllFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setDiffFilter('all');
    setLevelFilter('all');
    setCfBand('all');
    setMandatoryOnly(false);
    setBookmarkedOnly(false);
    setHasNoteOnly(false);
    setDueOnly(false);
  };

  // Keyboard shortcuts
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (e.key === '/' && !inInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.key === '?' && !inInput) {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (inInput) return;

      if (e.key === 'j') {
        setFocusedIndex((i) => Math.min(activeOrderedProblems.length - 1, i + 1));
      } else if (e.key === 'k') {
        setFocusedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'x' && focusedIndex >= 0) {
        const p = activeOrderedProblems[focusedIndex];
        if (p) {
          const curr = progress[p.id]?.status ?? 'todo';
          setProblemStatus(p.id, isSolvedStatus(curr) ? 'todo' : 'solved');
        }
      } else if (e.key === 'n' && focusedIndex >= 0) {
        const p = activeOrderedProblems[focusedIndex];
        if (p) setActiveProblemId(p.id);
      } else if (e.key === 'r' && focusedIndex >= 0) {
        const p = activeOrderedProblems[focusedIndex];
        if (p) toggleBookmark(p.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeOrderedProblems, focusedIndex, progress, setProblemStatus, setActiveProblemId, toggleBookmark]);

  const selectStep = (step: number) => {
    setSelectedStep(step);
    setFocusedIndex(-1);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#step-${step}`);
    }
  };

  const focusedProblemId =
    focusedIndex >= 0 ? (activeOrderedProblems[focusedIndex]?.id ?? null) : null;

  const hasFilterQuery = Boolean(query.trim()) || activeFilterCount > 0;
  const activePhase = PHASES.find((ph) => ph.phase === activeStepDef.phase);
  const mandatoryIdsInStep = PROBLEMS.filter(
    (p) => p.step === selectedStep && p.req === 'M'
  ).map((p) => p.id);
  const allIdsInStep = PROBLEMS.filter((p) => p.step === selectedStep).map((p) => p.id);

  const renderSidebarStepRow = (stepDef: StepDefinition) => {
    const s = stepDef.step;
    const isActive = selectedStep === s;
    const st = stats.byStep[s];
    const matchCount = byStepFiltered.get(s)?.length ?? 0;
    const isDone = st && st.total > 0 && st.mandatorySolved >= st.mandatoryTotal && st.mandatoryTotal > 0;

    return (
      <button
        key={s}
        type="button"
        onClick={() => selectStep(s)}
        className={cn(
          'relative flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer',
          isActive
            ? 'bg-zinc-900/[0.07] font-semibold text-zinc-950 dark:bg-white/[0.08] dark:text-zinc-50'
            : 'text-zinc-600 hover:bg-zinc-900/[0.04] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-zinc-100',
          hasFilterQuery && matchCount === 0 && !isActive && 'opacity-40'
        )}
      >
        {/* Active left indicator bar */}
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-[#ffa116]"
          />
        )}

        {/* Minimal status dot */}
        {isDone ? (
          <Check className="h-3.5 w-3.5 shrink-0 text-[#00b8a3] stroke-[2.5]" />
        ) : st && st.solved > 0 ? (
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#ffa116]" />
        ) : (
          <span className="h-2 w-2 shrink-0 rounded-full border border-zinc-400/60 dark:border-zinc-600" />
        )}

        <span className="w-5 shrink-0 font-mono text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500">
          {String(s).padStart(2, '0')}
        </span>

        <span className="min-w-0 flex-1 truncate">{stepDef.shortTitle}</span>

        <span className="shrink-0 font-mono text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500">
          {hasFilterQuery ? matchCount : st && st.total > 0 ? `${st.solved}/${st.total}` : '—'}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      {/* Minimal Single-Row Top Toolbar */}
      <div className="flex flex-col gap-3 border-b border-zinc-900/12 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
        <div className="flex items-center gap-3">
          <ProgressRing value={stats.overall.pct} size={36} strokeWidth={3.5} />
          <div>
            <h1 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              Roadmap
            </h1>
            <p className="font-mono text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {stats.overall.solved}/{stats.overall.total} solved ·{' '}
              {stats.overall.mandatorySolved}/{stats.overall.mandatoryTotal} mandatory
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Minimal Platform Toggle */}
          <div
            role="group"
            aria-label="Platform filter"
            className="inline-flex rounded-[7px] border border-zinc-900/15 bg-zinc-900/[0.04] p-0.5 dark:border-white/12 dark:bg-white/[0.04]"
          >
            {(
              [
                ['both', 'All'],
                ['lc', 'LC'],
                ['cf', 'CF'],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPlatform(val)}
                className={cn(
                  'doherty-press rounded-[5px] px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider transition-colors cursor-pointer',
                  platform === val
                    ? 'bg-zinc-950 text-[#ffa116] dark:bg-[#ffa116] dark:text-zinc-950'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                )}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1 sm:w-52 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400" />
            <Input
              ref={searchInputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search (/)"
              aria-label="Search problems"
              className="h-8 pl-8 text-xs"
            />
          </div>

          {/* Filters Popover */}
          <div ref={filtersRef} className="relative">
            <Button
              type="button"
              variant={activeFilterCount > 0 ? 'default' : 'outline'}
              size="sm"
              className="h-8"
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="ml-0.5 font-mono text-[10px]">{activeFilterCount}</span>
              )}
            </Button>

            {filtersOpen && (
              <div className="apple-glass-overlay expand-surface absolute right-0 top-[calc(100%+8px)] z-50 w-[min(20rem,calc(100vw-2rem))] rounded-[8px] border p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Filter Problems
                  </span>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="font-mono text-[10px] font-semibold text-[#ffa116] hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {/* Status */}
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Status
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['all', 'All'],
                        ['todo', 'Todo'],
                        ['attempted', 'Attempted'],
                        ['solved', 'Solved'],
                        ['solved_hint', 'Hint'],
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setStatusFilter(val)}
                        className={cn(
                          'doherty-press rounded-[5px] border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                          statusFilter === val
                            ? 'border-[#ffa116] bg-[#ffa116] text-zinc-950'
                            : 'border-zinc-900/15 text-zinc-600 hover:border-zinc-900/30 dark:border-white/14 dark:text-zinc-300 dark:hover:border-white/30'
                        )}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* LC Difficulty */}
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    LC Difficulty
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['all', 'All'],
                        ['Easy', 'Easy'],
                        ['Medium', 'Med'],
                        ['Hard', 'Hard'],
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setDiffFilter(val)}
                        className={cn(
                          'doherty-press rounded-[5px] border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                          diffFilter === val
                            ? 'border-[#ffa116] bg-[#ffa116] text-zinc-950'
                            : 'border-zinc-900/15 text-zinc-600 hover:border-zinc-900/30 dark:border-white/14 dark:text-zinc-300 dark:hover:border-white/30'
                        )}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Level */}
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Level
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['all', 'All'],
                        ['A', 'A'],
                        ['B', 'B'],
                        ['C', 'C'],
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setLevelFilter(val)}
                        className={cn(
                          'doherty-press rounded-[5px] border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                          levelFilter === val
                            ? 'border-[#ffa116] bg-[#ffa116] text-zinc-950'
                            : 'border-zinc-900/15 text-zinc-600 hover:border-zinc-900/30 dark:border-white/14 dark:text-zinc-300 dark:hover:border-white/30'
                        )}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* CF Rating */}
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    CF Rating
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['all', 'All'],
                        ['800-1000', '800–1000'],
                        ['1100-1300', '1100–1300'],
                        ['1400-1600', '1400–1600'],
                        ['1700-1900', '1700–1900'],
                        ['2000+', '2000+'],
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setCfBand(val)}
                        className={cn(
                          'doherty-press rounded-[5px] border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                          cfBand === val
                            ? 'border-[#ffa116] bg-[#ffa116] text-zinc-950'
                            : 'border-zinc-900/15 text-zinc-600 hover:border-zinc-900/30 dark:border-white/14 dark:text-zinc-300 dark:hover:border-white/30'
                        )}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Toggles */}
                <div className="border-t border-zinc-900/10 pt-2.5 dark:border-white/10">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['Mandatory', mandatoryOnly, setMandatoryOnly],
                        ['Bookmarked', bookmarkedOnly, setBookmarkedOnly],
                        ['Has note', hasNoteOnly, setHasNoteOnly],
                        ['Due review', dueOnly, setDueOnly],
                      ] as const
                    ).map(([lbl, active, setter]) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setter((v) => !v)}
                        className={cn(
                          'doherty-press rounded-[5px] border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                          active
                            ? 'border-[#00b8a3] bg-[#00b8a3]/18 text-[#00b8a3]'
                            : 'border-zinc-900/15 text-zinc-500 hover:border-zinc-900/30 dark:border-white/14 dark:text-zinc-400'
                        )}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Overflow Menu */}
          <div ref={menuRef} className="relative">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label="More options"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>

            {menuOpen && (
              <div className="apple-glass-overlay expand-surface absolute right-0 top-[calc(100%+8px)] z-40 w-52 rounded-[8px] border p-1.5 text-xs">
                {mandatoryIdsInStep.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmStepAction({
                        kind: 'mark',
                        step: selectedStep,
                        ids: mandatoryIdsInStep,
                      });
                    }}
                    className="flex w-full items-center gap-2 rounded-[5px] px-2.5 py-2 text-left text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5 text-[#00b8a3]" />
                    Mark Step {selectedStep} M done
                  </button>
                )}
                {allIdsInStep.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmStepAction({
                        kind: 'clear',
                        step: selectedStep,
                        ids: allIdsInStep,
                      });
                    }}
                    className="flex w-full items-center gap-2 rounded-[5px] px-2.5 py-2 text-left text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-zinc-400" />
                    Clear Step {selectedStep}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShortcutsOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-[5px] px-2.5 py-2 text-left text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/8 cursor-pointer"
                >
                  <Keyboard className="h-3.5 w-3.5 text-zinc-400" />
                  Keyboard shortcuts
                </button>
                <div className="my-1 border-t border-zinc-900/10 dark:border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setResetModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-[5px] px-2.5 py-2 text-left text-[#ff375f] hover:bg-[#ff375f]/10 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset all progress
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Filter Chips (only shown when filtering) */}
      {hasFilterQuery && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-mono text-zinc-400">
            {filteredProblems.length} matches
          </span>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 hover:bg-zinc-900/10 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              &ldquo;{query}&rdquo; <X className="h-3 w-3" />
            </button>
          )}
          {statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              status: {statusFilter} <X className="h-3 w-3" />
            </button>
          )}
          {diffFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setDiffFilter('all')}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              {diffFilter} <X className="h-3 w-3" />
            </button>
          )}
          {levelFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setLevelFilter('all')}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              Level {levelFilter} <X className="h-3 w-3" />
            </button>
          )}
          {cfBand !== 'all' && (
            <button
              type="button"
              onClick={() => setCfBand('all')}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              CF {cfBand} <X className="h-3 w-3" />
            </button>
          )}
          {mandatoryOnly && (
            <button
              type="button"
              onClick={() => setMandatoryOnly(false)}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              mandatory <X className="h-3 w-3" />
            </button>
          )}
          {bookmarkedOnly && (
            <button
              type="button"
              onClick={() => setBookmarkedOnly(false)}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              bookmarked <X className="h-3 w-3" />
            </button>
          )}
          {hasNoteOnly && (
            <button
              type="button"
              onClick={() => setHasNoteOnly(false)}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              has note <X className="h-3 w-3" />
            </button>
          )}
          {dueOnly && (
            <button
              type="button"
              onClick={() => setDueOnly(false)}
              className="inline-flex items-center gap-1 rounded-[5px] border border-zinc-900/15 bg-zinc-900/5 px-2 py-0.5 font-mono text-zinc-700 dark:border-white/14 dark:bg-white/6 dark:text-zinc-200 cursor-pointer"
            >
              due review <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={clearAllFilters}
            className="ml-1 font-mono text-[10px] font-semibold text-[#ffa116] hover:underline cursor-pointer"
          >
            Reset
          </button>
        </div>
      )}

      {/* Mobile Step Picker */}
      <div className="lg:hidden">
        <AppSelect
          ariaLabel="Jump to step"
          value={String(selectedStep)}
          onValueChange={(v) => selectStep(Number(v))}
          options={STEPS.map((st) => {
            const b = stats.byStep[st.step];
            const suffix = b && b.total > 0 ? ` (${b.solved}/${b.total})` : '';
            return {
              value: String(st.step),
              label: `Step ${st.step} — ${st.shortTitle}${suffix}`,
            };
          })}
        />
      </div>

      {/* Option B: Master-Detail Split Workspace */}
      <div className="grid items-start gap-5 lg:grid-cols-[264px_1fr]">
        {/* Left Step Sidebar */}
        <aside
          aria-label="Curriculum steps"
          className="no-scrollbar apple-glass hidden max-h-[calc(100vh-8rem)] overflow-y-auto rounded-[8px] border p-2.5 lg:sticky lg:top-[4.5rem] lg:block"
        >
          {/* Step 0 */}
          <div className="mb-3">
            <div className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
              Start
            </div>
            {STEPS[0] && renderSidebarStepRow(STEPS[0])}
          </div>

          {/* Phases 1–5 */}
          {PHASES.map((ph) => {
            const phaseSteps = STEPS.filter(
              (s) => s.step >= ph.stepsRange[0] && s.step <= ph.stepsRange[1]
            );
            const phStat = stats.byPhase[ph.phase];
            return (
              <div key={ph.phase} className="mb-3 last:mb-0">
                <div className="flex items-center justify-between px-2.5 pb-1 pt-1">
                  <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
                    P{ph.phase} · {ph.title.replace(/^Phase \d+:\s*/i, '')}
                  </span>
                  {phStat && phStat.total > 0 && (
                    <span className="font-mono text-[9px] tabular-nums text-zinc-400 dark:text-zinc-600">
                      {phStat.solved}/{phStat.total}
                    </span>
                  )}
                </div>
                <div className="space-y-0.5">
                  {phaseSteps.map((stepDef) => renderSidebarStepRow(stepDef))}
                </div>
              </div>
            );
          })}
        </aside>

        {/* Right Detail Pane */}
        <section className="apple-glass min-w-0 rounded-[8px] border">
          {/* Step Header */}
          <div className="border-b border-zinc-900/10 px-5 py-4 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
                  <span>{activePhase ? `Phase ${activePhase.phase}` : 'Prerequisites'}</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-[#ffa116]">Step {activeStepDef.step}</span>
                </div>
                <h2 className="text-lg font-bold tracking-tight text-zinc-950 sm:text-xl dark:text-zinc-50">
                  {activeStepDef.title}
                </h2>
              </div>

              {activeStepStat.total > 0 && (
                <div className="w-full shrink-0 sm:w-44">
                  <div className="mb-1.5 flex items-baseline justify-between font-mono text-[11px] tabular-nums">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {activeStepStat.solved} / {activeStepStat.total}
                    </span>
                    <span className="text-zinc-500">{activeStepStat.pct}%</span>
                  </div>
                  <ProgressBar value={activeStepStat.pct} />
                </div>
              )}
            </div>

            {/* Subtle Core Concepts & Reference Links */}
            {(activeStepDef.coreConcepts.length > 0 || activeStepDef.referenceLinks.length > 0) && (
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                {activeStepDef.coreConcepts.slice(0, 5).join(' · ')}
                {activeStepDef.referenceLinks.map((ref) => (
                  <Link
                    key={ref.href}
                    href={ref.href}
                    className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ffa116] hover:underline"
                  >
                    {ref.label} →
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Problem List Body */}
          {selectedStep === 0 ? (
            <div className="space-y-4 p-5 text-sm">
              <p className="text-zinc-600 dark:text-zinc-300">
                Quick checklist before starting Step 1. Everything you need is in the{' '}
                <Link href="/reference" className="font-medium text-[#ffa116] hover:underline">
                  Java Reference
                </Link>
                .
              </p>
              <ul className="divide-y divide-zinc-900/8 rounded-[6px] border border-zinc-900/10 dark:divide-white/[0.06] dark:border-white/[0.08]">
                {activeStepDef.coreConcepts.map((concept) => (
                  <li
                    key={concept}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#ffa116]" />
                    {concept}
                  </li>
                ))}
              </ul>
            </div>
          ) : activeOrderedProblems.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                No problems match your current filters in Step {selectedStep}.
              </p>
              {hasFilterQuery && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={clearAllFilters}
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <div>
              {/* LeetCode Group */}
              {activeLcProblems.length > 0 && (
                <div>
                  <div className="flex items-center justify-between border-b border-zinc-900/8 bg-zinc-900/[0.025] px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-zinc-400">
                    <span>LeetCode</span>
                    <span>{activeLcProblems.length}</span>
                  </div>
                  {activeLcProblems.map((p) => (
                    <CleanProblemRow
                      key={p.id}
                      problem={p}
                      progress={progress[p.id]}
                      note={notes[p.id]}
                      compact={compactDensity}
                      focused={focusedProblemId === p.id}
                      onStatusChange={setProblemStatus}
                      onToggleBookmark={toggleBookmark}
                      onOpenDrawer={setActiveProblemId}
                    />
                  ))}
                </div>
              )}

              {/* Codeforces Group */}
              {activeCfProblems.length > 0 && (
                <div>
                  <div className="flex items-center justify-between border-y border-zinc-900/8 bg-zinc-900/[0.025] px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 first:border-t-0 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-zinc-400">
                    <span>Codeforces</span>
                    <span>{activeCfProblems.length}</span>
                  </div>
                  {activeCfProblems.map((p) => (
                    <CleanProblemRow
                      key={p.id}
                      problem={p}
                      progress={progress[p.id]}
                      note={notes[p.id]}
                      compact={compactDensity}
                      focused={focusedProblemId === p.id}
                      onStatusChange={setProblemStatus}
                      onToggleBookmark={toggleBookmark}
                      onOpenDrawer={setActiveProblemId}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Previous / Next Step Footer */}
          <div className="flex items-center justify-between border-t border-zinc-900/10 px-4 py-3 dark:border-white/[0.08]">
            {selectedStep > 0 ? (
              <button
                type="button"
                onClick={() => selectStep(selectedStep - 1)}
                className="doherty-press inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-600 hover:bg-zinc-900/6 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-100 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Step {selectedStep - 1}
              </button>
            ) : (
              <span />
            )}

            {selectedStep < 27 ? (
              <button
                type="button"
                onClick={() => selectStep(selectedStep + 1)}
                className="doherty-press inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-600 hover:bg-zinc-900/6 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-100 cursor-pointer"
              >
                Step {selectedStep + 1}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span />
            )}
          </div>
        </section>
      </div>

      {/* Problem Detail Drawer */}
      <RoadmapDrawerSlot />

      {/* Bulk Step Confirm Modal */}
      <Modal
        open={Boolean(confirmStepAction)}
        onClose={() => setConfirmStepAction(null)}
        title={
          confirmStepAction?.kind === 'mark'
            ? `Mark Step ${confirmStepAction.step} mandatory problems done?`
            : `Clear progress for Step ${confirmStepAction?.step}?`
        }
        description="Undo available for 8 seconds."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setConfirmStepAction(null)}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant={confirmStepAction?.kind === 'clear' ? 'destructive' : 'default'}
            onClick={() => {
              if (!confirmStepAction) return;
              if (confirmStepAction.kind === 'mark') {
                bulkMarkStepMandatory(confirmStepAction.step, confirmStepAction.ids);
              } else {
                bulkClearStep(confirmStepAction.step, confirmStepAction.ids);
              }
              setConfirmStepAction(null);
            }}
          >
            Confirm
          </Button>
        </div>
      </Modal>

      {/* Reset All Progress Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => {
          setResetModalOpen(false);
          setResetConfirmText('');
        }}
        title="Reset all progress?"
        description="Deletes all solved statuses, notes, contests, and revision data. Type RESET to confirm."
      >
        <div className="space-y-4">
          <Input
            value={resetConfirmText}
            onChange={(e) => setResetConfirmText(e.target.value)}
            onKeyDown={async (e) => {
              if (e.key === 'Enter' && resetConfirmText === 'RESET') {
                e.preventDefault();
                await resetAllProgress();
                setResetModalOpen(false);
                setResetConfirmText('');
              }
            }}
            placeholder="Type RESET to confirm"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setResetModalOpen(false);
                setResetConfirmText('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={resetConfirmText !== 'RESET'}
              onClick={async () => {
                await resetAllProgress();
                setResetModalOpen(false);
                setResetConfirmText('');
              }}
            >
              Wipe Everything
            </Button>
          </div>
        </div>
      </Modal>

      {/* Keyboard Shortcuts Modal */}
      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title="Keyboard Shortcuts"
        description="Quick keys for navigating the roadmap."
      >
        <div className="space-y-1 text-sm">
          {[
            ['/', 'Search'],
            ['j / k', 'Next / previous row'],
            ['x', 'Toggle solved'],
            ['n', 'Open notes & timer'],
            ['r', 'Bookmark'],
            ['?', 'Show shortcuts'],
          ].map(([key, desc]) => (
            <div
              key={key}
              className="flex items-center justify-between border-b border-zinc-900/8 py-2 last:border-0 dark:border-white/[0.06]"
            >
              <span className="text-zinc-600 dark:text-zinc-300">{desc}</span>
              <kbd className="rounded-[5px] border border-zinc-300 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] dark:border-zinc-700 dark:bg-zinc-800">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
