import { describe, expect, it } from 'vitest';
import { PROBLEMS, LC_PROBLEMS, CF_PROBLEMS } from '@/data/problems';
import { PHASES, STEPS } from '@/data/roadmap';
import { LAB_DATA_STRUCTURES } from '@/data/lab';
import { PHASE_ASSESSMENTS } from '@/data/assessments';
import { READINESS_CHECKLIST } from '@/data/checklist';
import { BASIC_MATH_TABLE } from '@/data/reference';

describe('Curriculum dataset integrity', () => {
  it('has 28 steps (Step 0 through Step 27) and 5 phases', () => {
    expect(STEPS).toHaveLength(28);
    expect(STEPS[0]?.step).toBe(0);
    expect(STEPS[27]?.step).toBe(27);
    expect(PHASES).toHaveLength(5);
  });

  it('has exactly 171 LeetCode problems and 66 Codeforces problems', () => {
    expect(LC_PROBLEMS).toHaveLength(171);
    expect(CF_PROBLEMS).toHaveLength(66);
    expect(PROBLEMS).toHaveLength(237);
  });

  it('has unique problem IDs and valid step assignments (1..27)', () => {
    const ids = new Set<string>();
    for (const p of PROBLEMS) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      expect(p.step).toBeGreaterThanOrEqual(1);
      expect(p.step).toBeLessThanOrEqual(27);
      expect(p.why?.trim().length).toBeGreaterThan(0);
    }
  });

  it('generates valid LeetCode and Codeforces outbound URLs for every problem', () => {
    for (const p of LC_PROBLEMS) {
      expect(p.url).toMatch(/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
      expect(p.id).toBe(`lc-${p.number}`);
    }
    for (const p of CF_PROBLEMS) {
      expect(p.url).toMatch(/^https:\/\/codeforces\.com\/problemset\/problem\/\d+\/[A-Z]\d?$/);
      expect(p.id).toBe(`cf-${p.cfId}`);
    }
  });

  it('has 13 Lab data structures, 5 phase assessments, 6 readiness items, and 8 math topics', () => {
    expect(LAB_DATA_STRUCTURES).toHaveLength(13);
    expect(PHASE_ASSESSMENTS).toHaveLength(5);
    expect(READINESS_CHECKLIST).toHaveLength(6);
    expect(BASIC_MATH_TABLE).toHaveLength(8);
  });
});
