import { PLAN_META, TIMELINE_MODULES } from '@/data/schedule';
import { diffDays, getEffectiveStartDate } from '@/lib/plan/timeline';
import { toLocalDateString } from '@/lib/srs/scheduler';
import type { PlanType } from '@/types';

export interface OnTrackReport {
  status: 'ahead' | 'on_track' | 'behind';
  currentWeek: number;
  totalWeeks: number;
  expectedPct: number;
  actualPct: number;
  expectedSolved: number;
  actualSolved: number;
  totalMandatory: number;
  deltaProblems: number; // positive = ahead, negative = behind
}

export function computeExpectedProgress(params: {
  plan: PlanType;
  startDate: string;
  pausedDays: number;
  maintenanceMode: boolean;
  todayStr?: string;
  phaseMandatoryTotals: Record<number, number>;
  actualMandatorySolved: number;
}): OnTrackReport {
  const {
    plan,
    startDate,
    pausedDays,
    todayStr = toLocalDateString(),
    phaseMandatoryTotals,
    actualMandatorySolved,
  } = params;

  const meta = PLAN_META[plan];
  const effectiveStart = getEffectiveStartDate(startDate, pausedDays);
  const elapsedDays = Math.max(0, diffDays(effectiveStart, todayStr));
  const currentWeek = Math.min(meta.totalWeeks, Math.floor(elapsedDays / 7) + 1);
  const elapsedWeeksFloat = Math.min(meta.totalWeeks, elapsedDays / 7);

  let totalMandatory = 0;
  let expectedSolvedFloat = 0;

  for (const mod of TIMELINE_MODULES) {
    if (mod.phase === 0) continue;
    const modTotal = phaseMandatoryTotals[mod.phase] ?? 0;
    totalMandatory += modTotal;

    const [startW, endW] = plan === 'beginner' ? mod.beginnerWeeks : mod.acceleratedWeeks;
    const modStartWeek0 = startW - 1; // 0-indexed start
    const modWeeks = endW - startW + 1;

    if (elapsedWeeksFloat <= modStartWeek0) {
      continue;
    }
    const progressInModule = Math.min(1, (elapsedWeeksFloat - modStartWeek0) / modWeeks);
    expectedSolvedFloat += modTotal * progressInModule;
  }

  const expectedSolved = Math.round(expectedSolvedFloat);
  const deltaProblems = actualMandatorySolved - expectedSolved;
  const expectedPct = totalMandatory > 0 ? Math.round((expectedSolved / totalMandatory) * 100) : 0;
  const actualPct =
    totalMandatory > 0 ? Math.round((actualMandatorySolved / totalMandatory) * 100) : 0;

  let status: OnTrackReport['status'] = 'on_track';
  if (deltaProblems >= 3) {
    status = 'ahead';
  } else if (deltaProblems <= -3) {
    status = 'behind';
  }

  return {
    status,
    currentWeek,
    totalWeeks: meta.totalWeeks,
    expectedPct,
    actualPct,
    expectedSolved,
    actualSolved: actualMandatorySolved,
    totalMandatory,
    deltaProblems,
  };
}
