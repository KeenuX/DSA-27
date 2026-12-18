import { LAB_DATA_STRUCTURES } from '@/data/lab';
import { computeRoadmapStats } from '@/lib/stats/progress';
import { computeStreaks } from '@/lib/stats/streak';
import type { UserState } from '@/types';

export interface DerivedChecklistState {
  checked: boolean;
  autoDerived: boolean;
  reason: string;
}

export function evaluateAchievements(state: UserState): Record<string, string> {
  const now = new Date().toISOString();
  const next = { ...state.unlockedAchievements };
  const stats = computeRoadmapStats(state.progress);
  const streaks = computeStreaks(state.activityDays);

  const unlock = (id: string, condition: boolean) => {
    if (condition && !next[id]) {
      next[id] = now;
    }
  };

  unlock('first-solve', stats.overall.solved >= 1);
  unlock('indep-10-streak', stats.overall.solvedIndependently >= 10);
  unlock(
    'phase-1-complete',
    (stats.byPhase[1]?.mandatoryTotal ?? 0) > 0 &&
      (stats.byPhase[1]?.mandatorySolved ?? 0) >= (stats.byPhase[1]?.mandatoryTotal ?? 1)
  );
  unlock('phase-5-complete', stats.completedStepsCount >= 27);
  unlock('streak-7', streaks.longest >= 7);
  unlock('streak-30', streaks.longest >= 30);
  unlock('first-contest', state.contests.length >= 1);
  unlock(
    'all-13-ds',
    LAB_DATA_STRUCTURES.every((ds) => state.lab[ds.key]?.implemented)
  );
  unlock(
    'first-mastered',
    Object.values(state.progress).some((p) => p.review.mastery === 'mastered')
  );

  return next;
}

export function computeChecklistStatus(
  state: UserState
): Record<string, DerivedChecklistState> {
  const stats = computeRoadmapStats(state.progress);
  const labDoneCount = LAB_DATA_STRUCTURES.filter(
    (ds) => state.lab[ds.key]?.implemented || state.lab[ds.key]?.fromMemory
  ).length;
  const totalContests = Math.max(state.contests.length, state.profile.lcContestsCount) +
    (state.contests.length > 0 && state.profile.lcContestsCount > 0 ? 0 : 0);
  const loggedAndProfileContests =
    state.contests.length +
    (state.contests.some((c) => c.platform === 'lc') ? 0 : state.profile.lcContestsCount);
  const effectiveContests = Math.max(totalContests, loggedAndProfileContests);
  const mockCount = state.mocks.length;

  const autoMap: Record<string, { derived: boolean; reason: string }> = {
    'all-27-steps': {
      derived: stats.completedStepsCount >= 27,
      reason: `${stats.completedStepsCount}/27 steps have all mandatory problems solved`,
    },
    'all-13-lab-ds': {
      derived: labDoneCount >= 13,
      reason: `${labDoneCount}/13 data structures implemented in the Lab`,
    },
    'fifteen-contests': {
      derived: effectiveContests >= 15,
      reason: `${effectiveContests}/15 contests logged or recorded in profile`,
    },
    'five-mock-interviews': {
      derived: mockCount >= 5,
      reason: `${mockCount}/5 timed mock interviews logged`,
    },
  };

  const result: Record<string, DerivedChecklistState> = {};
  for (const key of [
    'complexity-on-sight',
    'java-toolkit-fluent',
    'all-27-steps',
    'all-13-lab-ds',
    'fifteen-contests',
    'five-mock-interviews',
  ]) {
    const auto = autoMap[key];
    const override = state.checklistOverrides[key];
    if (auto) {
      result[key] = {
        checked: override !== undefined ? override : auto.derived,
        autoDerived: override === undefined,
        reason: override !== undefined ? `Manually overridden (${auto.reason})` : auto.reason,
      };
    } else {
      result[key] = {
        checked: Boolean(override),
        autoDerived: false,
        reason: 'Self-assessed readiness check',
      };
    }
  }
  return result;
}
