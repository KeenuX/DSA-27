import type { MasteryLevel, ProblemProgress, ReviewStage } from '@/types';

export const REVIEW_STAGE_DAYS: Record<ReviewStage, number> = {
  0: 0,
  1: 3,
  2: 7,
  3: 14,
  4: 30,
};

export const REVIEW_STAGE_GUIDANCE: Record<ReviewStage, { label: string; action: string }> = {
  0: { label: 'D0', action: 'Initial attempt logged' },
  1: { label: 'D3', action: 'Re-solve from blank editor without looking at notes' },
  2: { label: 'D7', action: 'Verify optimal O(T)/O(S) complexity cleanly' },
  3: { label: 'D14', action: 'Timed recall under interview pressure' },
  4: { label: 'D30', action: 'Monthly reassessment for permanent mastery' },
};

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function extractDateOnly(isoOrDate?: string, fallback?: string): string {
  if (!isoOrDate) return fallback ?? toLocalDateString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) return isoOrDate;
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return fallback ?? toLocalDateString();
  return toLocalDateString(parsed);
}

export function shouldAutoEnrollReview(progress: Pick<ProblemProgress, 'status' | 'usedHint' | 'timeSpentSec' | 'bookmarked'>): boolean {
  return (
    progress.status === 'solved_hint' ||
    progress.usedHint ||
    progress.timeSpentSec > 1800 ||
    progress.bookmarked
  );
}

export function enrollInReview(
  progress: ProblemProgress,
  todayStr: string = toLocalDateString()
): ProblemProgress {
  if (progress.review.enrolled && progress.review.mastery === 'mastered') {
    return progress;
  }
  const baseDate = extractDateOnly(progress.firstAttemptAt, todayStr);
  const nextReviewAt = progress.review.enrolled && progress.review.nextReviewAt
    ? progress.review.nextReviewAt
    : addDays(baseDate, REVIEW_STAGE_DAYS[1]);

  return {
    ...progress,
    review: {
      ...progress.review,
      enrolled: true,
      stage: progress.review.stage === 0 ? 1 : progress.review.stage,
      nextReviewAt,
      mastery: progress.review.mastery === 'new' ? 'learning' : progress.review.mastery,
    },
  };
}

export function unenrollFromReview(progress: ProblemProgress): ProblemProgress {
  return {
    ...progress,
    review: {
      ...progress.review,
      enrolled: false,
      nextReviewAt: undefined,
    },
  };
}

export function recordReviewOutcome(
  progress: ProblemProgress,
  outcome: 'nailed' | 'struggled',
  todayStr: string = toLocalDateString(),
  nowIso: string = new Date().toISOString()
): ProblemProgress {
  const currentStage = (progress.review.stage === 0 ? 1 : progress.review.stage) as ReviewStage;
  const baseDate = extractDateOnly(progress.firstAttemptAt, todayStr);
  const history = [
    ...progress.review.history,
    { stage: currentStage, outcome, at: nowIso },
  ];

  if (outcome === 'struggled') {
    return {
      ...progress,
      updatedAt: nowIso,
      review: {
        enrolled: true,
        stage: 1,
        nextReviewAt: addDays(todayStr, REVIEW_STAGE_DAYS[1]),
        mastery: 'learning',
        history,
      },
    };
  }

  // Nailed it -> advance
  if (currentStage >= 4) {
    return {
      ...progress,
      updatedAt: nowIso,
      review: {
        enrolled: true,
        stage: 4,
        nextReviewAt: undefined,
        mastery: 'mastered',
        history,
      },
    };
  }

  const nextStage = (currentStage + 1) as ReviewStage;
  const targetFromBase = addDays(baseDate, REVIEW_STAGE_DAYS[nextStage]);
  // If baseDate + targetDays is already before today (e.g., late review), schedule from today + delta
  const deltaDays = REVIEW_STAGE_DAYS[nextStage] - REVIEW_STAGE_DAYS[currentStage];
  const nextReviewAt = targetFromBase > todayStr ? targetFromBase : addDays(todayStr, deltaDays);

  const mastery: MasteryLevel = nextStage >= 2 ? 'reviewing' : 'learning';

  return {
    ...progress,
    updatedAt: nowIso,
    review: {
      enrolled: true,
      stage: nextStage,
      nextReviewAt,
      mastery,
      history,
    },
  };
}

export function resetReviewCycle(
  progress: ProblemProgress,
  todayStr: string = toLocalDateString(),
  nowIso: string = new Date().toISOString()
): ProblemProgress {
  return {
    ...progress,
    updatedAt: nowIso,
    review: {
      enrolled: true,
      stage: 1,
      nextReviewAt: addDays(todayStr, REVIEW_STAGE_DAYS[1]),
      mastery: 'learning',
      history: progress.review.history,
    },
  };
}

export type ReviewBucket = 'due_today' | 'overdue' | 'upcoming' | 'mastered';

export function classifyReviewBucket(
  progress: ProblemProgress,
  todayStr: string = toLocalDateString()
): ReviewBucket | null {
  if (!progress.review.enrolled) return null;
  if (progress.review.mastery === 'mastered') return 'mastered';
  const next = progress.review.nextReviewAt;
  if (!next) return 'upcoming';
  if (next < todayStr) return 'overdue';
  if (next === todayStr) return 'due_today';
  return 'upcoming';
}
