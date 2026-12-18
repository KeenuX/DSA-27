import { describe, expect, it, vi } from 'vitest';
import { computeRoadmapStats } from '@/lib/stats/progress';
import { computeStreaks } from '@/lib/stats/streak';
import { LocalStorageAdapter } from '@/lib/storage/local';
import { createExportBundle, exportBundleSchema } from '@/lib/storage/migrations';
import type { ProblemProgress, StudyLogEntry } from '@/types';

describe('Stats & Storage', () => {
  it('computes overall, mandatory, platform, and step progress accurately', () => {
    const prog: Record<string, ProblemProgress> = {
      'lc-1929': {
        problemId: 'lc-1929',
        status: 'solved',
        usedHint: false,
        attempts: 1,
        timeSpentSec: 300,
        bookmarked: false,
        review: { enrolled: false, stage: 0, mastery: 'new', history: [] },
        updatedAt: '2026-12-18T00:00:00.000Z',
      },
      'lc-73': {
        problemId: 'lc-73',
        status: 'solved_hint',
        usedHint: true,
        attempts: 2,
        timeSpentSec: 900,
        bookmarked: false,
        review: { enrolled: true, stage: 1, mastery: 'learning', history: [] },
        updatedAt: '2026-12-18T00:00:00.000Z',
      },
    };
    const stats = computeRoadmapStats(prog);
    expect(stats.overall.solved).toBe(2);
    expect(stats.overall.solvedIndependently).toBe(1);
    expect(stats.overall.solvedWithHint).toBe(1);
    // lc-73 is Optional, lc-1929 is Mandatory
    expect(stats.overall.mandatorySolved).toBe(1);
    expect(stats.byStep[1]?.solved).toBe(2);
    expect(stats.byStep[1]?.mandatorySolved).toBe(1);
    expect(stats.byPlatform.lc.solved).toBe(2);
    expect(stats.byPlatform.cf.solved).toBe(0);
  });

  it('computes current and longest streaks', () => {
    const days: Record<string, StudyLogEntry> = {
      '2026-12-10': { day: '2026-12-10', minutes: 45, problemsTouched: 2, reviewsCompleted: 0 },
      '2026-12-11': { day: '2026-12-11', minutes: 30, problemsTouched: 1, reviewsCompleted: 0 },
      '2026-12-12': { day: '2026-12-12', minutes: 60, problemsTouched: 3, reviewsCompleted: 1 },
      '2026-12-17': { day: '2026-12-17', minutes: 30, problemsTouched: 0, reviewsCompleted: 1 },
      '2026-12-18': { day: '2026-12-18', minutes: 30, problemsTouched: 0, reviewsCompleted: 0, maintenanceDone: true },
    };
    const streaks = computeStreaks(days, '2026-12-18');
    expect(streaks.current).toBe(2);
    expect(streaks.longest).toBe(3);
  });

  it('exports, validates with Zod, wipes, and restores identical state; handles QuotaExceededError', async () => {
    const quotaSpy = vi.fn();
    const adapter = new LocalStorageAdapter('test-user', { onQuotaExceeded: quotaSpy });
    await adapter.wipe();

    const p: ProblemProgress = {
      problemId: 'lc-1',
      status: 'solved',
      usedHint: false,
      attempts: 1,
      timeSpentSec: 420,
      bookmarked: true,
      keyPattern: 'HashMap complement',
      complexity: 'O(N) / O(N)',
      review: { enrolled: true, stage: 1, nextReviewAt: '2026-12-21', mastery: 'learning', history: [] },
      updatedAt: '2026-12-18T12:00:00.000Z',
    };

    await adapter.saveProblem(p);
    await adapter.saveEntity('note', {
      problemId: 'lc-1',
      noteMd: 'Use single pass map.',
      solutionCode: 'class Solution {}',
      solutionLang: 'java',
      githubUrl: '',
      updatedAt: '2026-12-18T12:00:00.000Z',
    });
    adapter.flushNow();

    const exported = await adapter.exportAll();
    const validated = exportBundleSchema.parse(createExportBundle(exported.state));
    expect(validated.state.progress['lc-1']?.keyPattern).toBe('HashMap complement');

    await adapter.wipe();
    const wiped = await adapter.load();
    expect(Object.keys(wiped.progress)).toHaveLength(0);

    const restored = await adapter.importAll(exported, 'replace');
    expect(restored.progress['lc-1']?.status).toBe('solved');
    expect(restored.notes['lc-1']?.noteMd).toBe('Use single pass map.');

    // Simulate QuotaExceededError
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    };
    await adapter.saveProblem({ ...p, timeSpentSec: 500 });
    adapter.flushNow();
    expect(quotaSpy).toHaveBeenCalled();
    Storage.prototype.setItem = origSetItem;

    adapter.destroy();
  });
});
