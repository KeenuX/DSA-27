import { describe, expect, it } from 'vitest';
import { computeExpectedProgress } from '@/lib/plan/expectedProgress';
import { computeModuleTimelines } from '@/lib/plan/timeline';

const PHASE_TOTALS: Record<number, number> = {
  1: 77,
  2: 26,
  3: 28,
  4: 18,
  5: 22,
};

describe('Study plan timeline & expected progress', () => {
  it('computes module status and week ranges for Beginner vs Accelerated', () => {
    const beginner = computeModuleTimelines({
      plan: 'beginner',
      startDate: '2026-12-01',
      pausedDays: 0,
      todayStr: '2026-12-18', // Week 3
      phaseMandatoryStats: {
        0: { solved: 0, total: 0 },
        1: { solved: 10, total: 77 },
        2: { solved: 0, total: 26 },
        3: { solved: 0, total: 28 },
        4: { solved: 0, total: 18 },
        5: { solved: 0, total: 22 },
      },
    });
    expect(beginner[0]?.startWeek).toBe(1);
    expect(beginner[0]?.endWeek).toBe(2);
    expect(beginner[0]?.status).toBe('done');
    expect(beginner[1]?.startWeek).toBe(3);
    expect(beginner[1]?.endWeek).toBe(8);
    expect(beginner[1]?.status).toBe('in_progress');
  });

  it('reports ahead, on_track, and behind based on start date and progress', () => {
    const start = computeExpectedProgress({
      plan: 'accelerated',
      startDate: '2026-12-01',
      pausedDays: 0,
      maintenanceMode: false,
      todayStr: '2026-12-22', // 3 weeks elapsed (Week 4): Step 0 (1w) + 2w of Phase 1 (3w total) => ~51 expected
      phaseMandatoryTotals: PHASE_TOTALS,
      actualMandatorySolved: 51,
    });
    expect(start.status).toBe('on_track');

    const behind = computeExpectedProgress({
      plan: 'accelerated',
      startDate: '2026-12-01',
      pausedDays: 0,
      maintenanceMode: false,
      todayStr: '2026-12-22',
      phaseMandatoryTotals: PHASE_TOTALS,
      actualMandatorySolved: 10,
    });
    expect(behind.status).toBe('behind');
    expect(behind.deltaProblems).toBeLessThan(0);

    const ahead = computeExpectedProgress({
      plan: 'accelerated',
      startDate: '2026-12-01',
      pausedDays: 0,
      maintenanceMode: false,
      todayStr: '2026-12-22',
      phaseMandatoryTotals: PHASE_TOTALS,
      actualMandatorySolved: 90,
    });
    expect(ahead.status).toBe('ahead');
    expect(ahead.deltaProblems).toBeGreaterThan(0);
  });
});
