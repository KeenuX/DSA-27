import { PROBLEMS } from '@/data/problems';
import { PHASES, STEPS } from '@/data/roadmap';
import type { Difficulty, Level, Problem, ProblemProgress, Status } from '@/types';

export interface ProgressBucket {
  solved: number;
  solvedIndependently: number;
  solvedWithHint: number;
  attempted: number;
  total: number;
  mandatorySolved: number;
  mandatoryTotal: number;
  pct: number;
  mandatoryPct: number;
}

export function isSolvedStatus(status?: Status): boolean {
  return status === 'solved' || status === 'solved_hint';
}

function emptyBucket(): ProgressBucket {
  return {
    solved: 0,
    solvedIndependently: 0,
    solvedWithHint: 0,
    attempted: 0,
    total: 0,
    mandatorySolved: 0,
    mandatoryTotal: 0,
    pct: 0,
    mandatoryPct: 0,
  };
}

function tallyProblem(bucket: ProgressBucket, problem: Problem, prog?: ProblemProgress) {
  bucket.total += 1;
  if (problem.req === 'M') {
    bucket.mandatoryTotal += 1;
  }
  const status = prog?.status ?? 'todo';
  if (status === 'attempted') {
    bucket.attempted += 1;
  } else if (status === 'solved_hint') {
    bucket.solved += 1;
    bucket.solvedWithHint += 1;
    if (problem.req === 'M') bucket.mandatorySolved += 1;
  } else if (status === 'solved') {
    bucket.solved += 1;
    bucket.solvedIndependently += 1;
    if (problem.req === 'M') bucket.mandatorySolved += 1;
  }
}

function finalizeBucket(bucket: ProgressBucket): ProgressBucket {
  bucket.pct = bucket.total > 0 ? Math.round((bucket.solved / bucket.total) * 100) : 0;
  bucket.mandatoryPct =
    bucket.mandatoryTotal > 0
      ? Math.round((bucket.mandatorySolved / bucket.mandatoryTotal) * 100)
      : 100;
  return bucket;
}

export interface RoadmapStats {
  overall: ProgressBucket;
  byPlatform: Record<'lc' | 'cf', ProgressBucket>;
  byLevel: Record<Level, ProgressBucket>;
  byPhase: Record<number, ProgressBucket>;
  byStep: Record<number, ProgressBucket>;
  lcDifficultySolved: Record<Difficulty, number>;
  lcDifficultyTotal: Record<Difficulty, number>;
  completedStepsCount: number;
}

export function computeRoadmapStats(progressMap: Record<string, ProblemProgress>): RoadmapStats {
  const overall = emptyBucket();
  const byPlatform: Record<'lc' | 'cf', ProgressBucket> = {
    lc: emptyBucket(),
    cf: emptyBucket(),
  };
  const byLevel: Record<Level, ProgressBucket> = {
    A: emptyBucket(),
    B: emptyBucket(),
    C: emptyBucket(),
  };
  const byPhase: Record<number, ProgressBucket> = {};
  for (const ph of PHASES) {
    byPhase[ph.phase] = emptyBucket();
  }
  const byStep: Record<number, ProgressBucket> = {};
  for (const st of STEPS) {
    byStep[st.step] = emptyBucket();
  }

  const lcDifficultySolved: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
  const lcDifficultyTotal: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };

  const stepToPhase = new Map<number, number>();
  for (const st of STEPS) {
    stepToPhase.set(st.step, st.phase);
  }

  for (const problem of PROBLEMS) {
    const prog = progressMap[problem.id];
    tallyProblem(overall, problem, prog);
    tallyProblem(byPlatform[problem.platform], problem, prog);
    if (problem.level) {
      tallyProblem(byLevel[problem.level], problem, prog);
    }
    const stepBucket = byStep[problem.step];
    if (stepBucket) tallyProblem(stepBucket, problem, prog);
    const phaseId = stepToPhase.get(problem.step);
    if (phaseId !== undefined && byPhase[phaseId]) {
      tallyProblem(byPhase[phaseId]!, problem, prog);
    }
    if (problem.platform === 'lc' && problem.difficulty) {
      lcDifficultyTotal[problem.difficulty] += 1;
      if (isSolvedStatus(prog?.status)) {
        lcDifficultySolved[problem.difficulty] += 1;
      }
    }
  }

  finalizeBucket(overall);
  finalizeBucket(byPlatform.lc);
  finalizeBucket(byPlatform.cf);
  finalizeBucket(byLevel.A);
  finalizeBucket(byLevel.B);
  finalizeBucket(byLevel.C);
  for (const k of Object.keys(byPhase)) finalizeBucket(byPhase[Number(k)]!);
  for (const k of Object.keys(byStep)) finalizeBucket(byStep[Number(k)]!);

  let completedStepsCount = 0;
  for (let s = 1; s <= 27; s++) {
    const b = byStep[s];
    if (b && b.mandatoryTotal > 0 && b.mandatorySolved >= b.mandatoryTotal) {
      completedStepsCount += 1;
    }
  }

  return {
    overall,
    byPlatform,
    byLevel,
    byPhase,
    byStep,
    lcDifficultySolved,
    lcDifficultyTotal,
    completedStepsCount,
  };
}
