import { describe, expect, it } from 'vitest';
import {
  classifyReviewBucket,
  enrollInReview,
  recordReviewOutcome,
  shouldAutoEnrollReview,
} from '@/lib/srs/scheduler';
import type { ProblemProgress } from '@/types';

function makeProgress(overrides: Partial<ProblemProgress> = {}): ProblemProgress {
  return {
    problemId: 'lc-53',
    status: 'solved_hint',
    usedHint: true,
    attempts: 1,
    timeSpentSec: 1200,
    firstAttemptAt: '2026-12-01T10:00:00.000Z',
    bookmarked: false,
    review: {
      enrolled: false,
      stage: 0,
      mastery: 'new',
      history: [],
    },
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('Spaced Repetition Scheduler (D0 -> D3 -> D7 -> D14 -> D30)', () => {
  it('auto-enrolls when hint used, >30 min spent, or bookmarked', () => {
    expect(shouldAutoEnrollReview(makeProgress())).toBe(true);
    expect(
      shouldAutoEnrollReview(makeProgress({ status: 'solved', usedHint: false, timeSpentSec: 1900 }))
    ).toBe(true);
    expect(
      shouldAutoEnrollReview(makeProgress({ status: 'solved', usedHint: false, timeSpentSec: 600, bookmarked: true }))
    ).toBe(true);
    expect(
      shouldAutoEnrollReview(makeProgress({ status: 'solved', usedHint: false, timeSpentSec: 600, bookmarked: false }))
    ).toBe(false);
  });

  it('computes exact Day 3, Day 7, Day 14, Day 30 dates from firstAttemptAt and advances to Mastered', () => {
    const enrolled = enrollInReview(makeProgress(), '2026-12-01');
    expect(enrolled.review.enrolled).toBe(true);
    expect(enrolled.review.stage).toBe(1);
    expect(enrolled.review.nextReviewAt).toBe('2026-12-04'); // +3 days
    expect(enrolled.review.mastery).toBe('learning');
    expect(classifyReviewBucket(enrolled, '2026-12-03')).toBe('upcoming');
    expect(classifyReviewBucket(enrolled, '2026-12-04')).toBe('due_today');
    expect(classifyReviewBucket(enrolled, '2026-12-05')).toBe('overdue');

    const afterD3 = recordReviewOutcome(enrolled, 'nailed', '2026-12-04');
    expect(afterD3.review.stage).toBe(2);
    expect(afterD3.review.nextReviewAt).toBe('2026-12-08'); // +7 days from Dec 1
    expect(afterD3.review.mastery).toBe('reviewing');

    const afterD7 = recordReviewOutcome(afterD3, 'nailed', '2026-12-08');
    expect(afterD7.review.stage).toBe(3);
    expect(afterD7.review.nextReviewAt).toBe('2026-12-15'); // +14 days from Dec 1

    const afterD14 = recordReviewOutcome(afterD7, 'nailed', '2026-12-15');
    expect(afterD14.review.stage).toBe(4);
    expect(afterD14.review.nextReviewAt).toBe('2026-12-31'); // +30 days from Dec 1

    const afterD30 = recordReviewOutcome(afterD14, 'nailed', '2026-12-31');
    expect(afterD30.review.mastery).toBe('mastered');
    expect(afterD30.review.nextReviewAt).toBeUndefined();
    expect(classifyReviewBucket(afterD30, '2027-01-01')).toBe('mastered');
  });

  it('resets back to D3 (3 days from today) when marked Struggled', () => {
    const atD14 = enrollInReview(makeProgress(), '2026-12-01');
    const step2 = recordReviewOutcome(atD14, 'nailed', '2026-12-04');
    const struggled = recordReviewOutcome(step2, 'struggled', '2026-12-08');
    expect(struggled.review.stage).toBe(1);
    expect(struggled.review.nextReviewAt).toBe('2026-12-11');
    expect(struggled.review.mastery).toBe('learning');
    expect(struggled.review.history).toHaveLength(2);
  });
});
