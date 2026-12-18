'use client';

import * as React from 'react';
import { Check, CheckCircle2, Clock, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { AppSelect } from '@/components/ui/select';
import { MOCK_INTERVIEW_PHASES, PHASE_ASSESSMENTS } from '@/data/assessments';
import { cn, formatDisplayDate } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface PhaseCountdownButtonProps {
  phase: number;
  recommendedMinutes: number;
  isActive: boolean;
  onActivate: (phase: number) => void;
  remainingRef: React.MutableRefObject<number>;
}

const PhaseCountdownButton = React.memo(function PhaseCountdownButton({
  phase,
  recommendedMinutes,
  isActive,
  onActivate,
  remainingRef,
}: PhaseCountdownButtonProps) {
  const [remainingSec, setRemainingSec] = React.useState(recommendedMinutes * 60);
  const [timerRunning, setTimerRunning] = React.useState(false);

  React.useEffect(() => {
    if (isActive) {
      const initial = recommendedMinutes * 60;
      setRemainingSec(initial);
      remainingRef.current = initial;
      setTimerRunning(true);
    } else {
      setTimerRunning(false);
    }
  }, [isActive, recommendedMinutes, remainingRef]);

  React.useEffect(() => {
    if (!isActive || !timerRunning) return;
    const id = setInterval(() => {
      setRemainingSec((s) => {
        const next = s > 0 ? s - 1 : 0;
        remainingRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isActive, timerRunning, remainingRef]);

  return (
    <Button
      size="sm"
      variant={isActive ? 'secondary' : 'outline'}
      onClick={() => (isActive ? setTimerRunning((r) => !r) : onActivate(phase))}
    >
      <Clock className="h-3.5 w-3.5" />
      {isActive
        ? `${formatCountdown(remainingSec)} · ${timerRunning ? 'Pause' : 'Resume'}`
        : `Start ${recommendedMinutes}m timer`}
    </Button>
  );
});

interface MockTimerHeaderProps {
  resetSignal: number;
  onElapsedMinChange: (min: number) => void;
}

const MockTimerHeader = React.memo(function MockTimerHeader({
  resetSignal,
  onElapsedMinChange,
}: MockTimerHeaderProps) {
  const [mockSeconds, setMockSeconds] = React.useState(0);
  const [mockRunning, setMockRunning] = React.useState(false);

  React.useEffect(() => {
    if (resetSignal === 0) return;
    setMockRunning(false);
    setMockSeconds(0);
  }, [resetSignal]);

  React.useEffect(() => {
    if (!mockRunning) return;
    const id = setInterval(() => {
      setMockSeconds((s) => Math.min(45 * 60, s + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [mockRunning]);

  const elapsedMin = Math.floor(mockSeconds / 60);
  React.useEffect(() => {
    onElapsedMinChange(elapsedMin);
  }, [elapsedMin, onElapsedMinChange]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-lg font-bold tabular-nums">
        {formatCountdown(mockSeconds)} <span className="text-xs font-normal text-zinc-500">/ 45:00</span>
      </span>
      <Button size="sm" onClick={() => setMockRunning((r) => !r)}>
        {mockRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {mockRunning ? 'Pause' : 'Start'}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setMockRunning(false);
          setMockSeconds(0);
        }}
      >
        Reset
      </Button>
    </div>
  );
});

export default function AssessmentsPage() {
  const {
    assessments,
    mocks,
    dateFormat,
    addAssessment,
    deleteAssessment,
    addMockInterview,
    deleteMockInterview,
  } = useTrackerStore(
    useShallow((s) => ({
      assessments: s.state.assessments,
      mocks: s.state.mocks,
      dateFormat: s.state.settings.dateFormat,
      addAssessment: s.addAssessment,
      deleteAssessment: s.deleteAssessment,
      addMockInterview: s.addMockInterview,
      deleteMockInterview: s.deleteMockInterview,
    }))
  );

  const [tab, setTab] = React.useState<'phases' | 'mocks'>('phases');
  const [selectedPhase, setSelectedPhase] = React.useState<number>(
    PHASE_ASSESSMENTS[0]?.phase ?? 1
  );

  // Assessment state
  const [activePhase, setActivePhase] = React.useState<number | null>(null);
  const remainingRef = React.useRef(0);
  const [checkMap, setCheckMap] = React.useState<Record<string, boolean>>({});
  const [assessNotes, setAssessNotes] = React.useState('');

  // Mock interview state
  const [mockElapsedMin, setMockElapsedMin] = React.useState(0);
  const [mockResetSignal, setMockResetSignal] = React.useState(0);
  const [mockProblem, setMockProblem] = React.useState('');
  const [mockRating, setMockRating] = React.useState('4');
  const [mockWrong, setMockWrong] = React.useState('');
  const [mockEdges, setMockEdges] = React.useState('');

  const startTimedAttempt = React.useCallback((phase: number) => {
    setActivePhase(phase);
  }, []);

  const logAssessment = (phase: number, passed: boolean, recommendedMins: number) => {
    const usedSec =
      activePhase === phase ? recommendedMins * 60 - remainingRef.current : recommendedMins * 60;
    addAssessment({
      id: `as-${Date.now()}`,
      phase,
      checklist: { ...checkMap },
      passed,
      durationSec: Math.max(0, usedSec),
      notes: assessNotes.trim(),
      takenAt: new Date().toISOString(),
    });
    setActivePhase(null);
    setAssessNotes('');
  };

  const handleAddMock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mockProblem.trim()) return;
    addMockInterview({
      id: `mk-${Date.now()}`,
      takenAt: new Date().toISOString(),
      problem: mockProblem.trim(),
      selfRating: Number(mockRating) || 3,
      wentWrong: mockWrong.trim(),
      edgeCasesMissed: mockEdges.trim(),
    });
    setMockProblem('');
    setMockWrong('');
    setMockEdges('');
    setMockResetSignal((n) => n + 1);
  };

  const pa = PHASE_ASSESSMENTS.find((p) => p.phase === selectedPhase) ?? PHASE_ASSESSMENTS[0]!;
  const history = assessments.filter((a) => a.phase === pa.phase);
  const passedOnce = history.some((h) => h.passed);
  const isActive = activePhase === pa.phase;

  return (
    <div className="space-y-5 pb-8">
      {/* Calm Header with 2-Tab Switch */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-900/12 pb-4 dark:border-white/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Assessments
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            Self-check each phase or run a timed 45-minute mock interview.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Assessment sections"
          className="inline-flex rounded-[7px] border border-zinc-900/15 bg-zinc-900/[0.04] p-0.5 dark:border-white/12 dark:bg-white/[0.04]"
        >
          {(
            [
              ['phases', 'Phase Checks'],
              ['mocks', `45m Mocks (${mocks.length}/5)`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                'doherty-press rounded-[5px] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                tab === id
                  ? 'bg-zinc-950 text-[#ffa116] dark:bg-[#ffa116] dark:text-zinc-950'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Phase Checks (Master-Detail) */}
      {tab === 'phases' ? (
        <div className="grid items-start gap-5 lg:grid-cols-[248px_1fr]">
          <aside className="apple-glass rounded-[8px] border p-2 space-y-0.5">
            {PHASE_ASSESSMENTS.map((p) => {
              const pHist = assessments.filter((a) => a.phase === p.phase);
              const passed = pHist.some((h) => h.passed);
              const active = p.phase === selectedPhase;
              return (
                <button
                  key={p.phase}
                  type="button"
                  onClick={() => setSelectedPhase(p.phase)}
                  className={cn(
                    'relative flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer',
                    active
                      ? 'bg-zinc-900/[0.07] font-semibold text-zinc-950 dark:bg-white/[0.08] dark:text-zinc-50'
                      : 'text-zinc-600 hover:bg-zinc-900/[0.04] dark:text-zinc-400 dark:hover:bg-white/[0.04]'
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-[#ffa116]"
                    />
                  )}
                  {passed ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#00b8a3] stroke-[2.5]" />
                  ) : (
                    <span className="h-2 w-2 shrink-0 rounded-full border border-zinc-400/60 dark:border-zinc-600" />
                  )}
                  <span className="flex-1 truncate">Phase {p.phase}</span>
                  <span className="font-mono text-[10px] tabular-nums text-zinc-400">
                    {p.recommendedMinutes}m
                  </span>
                </button>
              );
            })}
          </aside>

          <section className="apple-glass rounded-[8px] border">
            <div className="border-b border-zinc-900/10 px-5 py-4 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    <span>Phase {pa.phase} Check</span>
                    <span>·</span>
                    <span>{pa.recommendedMinutes} min target</span>
                    {passedOnce && <span className="text-[#00b8a3]">· Passed</span>}
                  </div>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                    {pa.title}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{pa.summary}</p>
                </div>

                <PhaseCountdownButton
                  phase={pa.phase}
                  recommendedMinutes={pa.recommendedMinutes}
                  isActive={isActive}
                  onActivate={startTimedAttempt}
                  remainingRef={remainingRef}
                />
              </div>
            </div>

            <div className="space-y-4 p-5">
              <div className="space-y-1.5">
                {pa.criteria.map((c) => {
                  const checked = Boolean(checkMap[c.id]);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCheckMap((m) => ({ ...m, [c.id]: !checked }))}
                      className={cn(
                        'doherty-press flex w-full items-center gap-3 rounded-[6px] border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer',
                        checked
                          ? 'border-[#00b8a3]/45 bg-[#00b8a3]/10 text-zinc-500 dark:text-zinc-400'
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
                      <span className={cn(checked && 'line-through')}>{c.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <Input
                  value={assessNotes}
                  onChange={(e) => setAssessNotes(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      logAssessment(pa.phase, true, pa.recommendedMinutes);
                    }
                  }}
                  placeholder="Optional note about weak areas..."
                  className="flex-1"
                />
                <Button
                  size="sm"
                  className="h-9"
                  onClick={() => logAssessment(pa.phase, true, pa.recommendedMinutes)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Log Pass
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9"
                  onClick={() => logAssessment(pa.phase, false, pa.recommendedMinutes)}
                >
                  Needs Retry
                </Button>
              </div>

              {history.length > 0 && (
                <div className="border-t border-zinc-900/10 pt-3 dark:border-white/[0.08]">
                  <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Past Attempts
                  </div>
                  <div className="divide-y divide-zinc-900/8 dark:divide-white/[0.05]">
                    {history.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between py-2 text-xs text-zinc-500"
                      >
                        <span>
                          <span className="tabular-nums">
                            {formatDisplayDate(h.takenAt, dateFormat)}
                          </span>{' '}
                          ·{' '}
                          <strong className={h.passed ? 'text-[#00b8a3]' : 'text-[#ff375f]'}>
                            {h.passed ? 'PASS' : 'RETRY'}
                          </strong>
                          {h.notes && ` — ${h.notes}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteAssessment(h.id)}
                          aria-label="Delete assessment attempt"
                          className="p-1 hover:text-[#ff375f] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      ) : (
        /* Tab 2: 45-Minute Mock Interview */
        <section className="apple-glass rounded-[8px] border">
          <div className="flex flex-col gap-3 border-b border-zinc-900/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
            <div>
              <h2 className="text-base font-bold tracking-tight">45-Minute Mock Interview</h2>
              <p className="text-xs text-zinc-500">
                Completed {mocks.length} of 5 target sessions.
              </p>
            </div>
            <MockTimerHeader
              resetSignal={mockResetSignal}
              onElapsedMinChange={setMockElapsedMin}
            />
          </div>

          <div className="grid gap-6 p-5 lg:grid-cols-12">
            {/* Clean 4-phase timeline */}
            <div className="space-y-2 lg:col-span-5">
              {MOCK_INTERVIEW_PHASES.map((ph) => {
                const active = mockElapsedMin >= ph.startMin && mockElapsedMin < ph.endMin;
                return (
                  <div
                    key={ph.rangeLabel}
                    className={cn(
                      'border-l-2 py-2 pl-3 text-xs transition-colors',
                      active
                        ? 'border-[#ffa116] bg-[#ffa116]/8'
                        : 'border-zinc-900/14 dark:border-white/12'
                    )}
                  >
                    <div
                      className={cn(
                        'font-mono text-[11px] font-bold',
                        active ? 'text-[#ffa116]' : 'text-zinc-700 dark:text-zinc-300'
                      )}
                    >
                      {ph.rangeLabel} · {ph.title}
                    </div>
                    <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">{ph.guidance}</p>
                  </div>
                );
              })}
            </div>

            {/* Log form + history */}
            <div className="space-y-4 lg:col-span-7">
              <form onSubmit={handleAddMock} className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input
                    required
                    value={mockProblem}
                    onChange={(e) => setMockProblem(e.target.value)}
                    placeholder="Problem name or topic"
                    className="sm:col-span-2"
                  />
                  <AppSelect
                    ariaLabel="Self rating"
                    value={mockRating}
                    onValueChange={setMockRating}
                    options={[
                      { value: '5', label: 'Rating: 5/5' },
                      { value: '4', label: 'Rating: 4/5' },
                      { value: '3', label: 'Rating: 3/5' },
                      { value: '2', label: 'Rating: 2/5' },
                      { value: '1', label: 'Rating: 1/5' },
                    ]}
                  />
                </div>
                <Textarea
                  rows={2}
                  value={mockWrong}
                  onChange={(e) => setMockWrong(e.target.value)}
                  placeholder="What went wrong or communication notes?"
                />
                <Input
                  value={mockEdges}
                  onChange={(e) => setMockEdges(e.target.value)}
                  placeholder="Edge cases missed (optional)"
                />
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" />
                  Save Mock Log
                </Button>
              </form>

              {mocks.length > 0 && (
                <div className="divide-y divide-zinc-900/8 border-t border-zinc-900/10 pt-2 dark:divide-white/[0.05] dark:border-white/[0.08]">
                  {mocks.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start justify-between py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold">
                          {m.problem}{' '}
                          <span className="font-mono text-[#ffa116]">{m.selfRating}/5</span>
                        </div>
                        <div className="mt-0.5 text-zinc-500">
                          {formatDisplayDate(m.takenAt, dateFormat)}
                          {m.wentWrong && ` · ${m.wentWrong}`}
                          {m.edgeCasesMissed && ` · Missed: ${m.edgeCasesMissed}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteMockInterview(m.id)}
                        aria-label="Delete mock entry"
                        className="p-1 text-zinc-400 hover:text-[#ff375f] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
