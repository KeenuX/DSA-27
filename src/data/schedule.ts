import type { PlanType } from '@/types';

export interface WeeklyScheduleRow {
  dayIndex: number; // 0=Sunday .. 6=Saturday
  dayName: string;
  beginner: {
    summary: string;
    tasks: { id: string; label: string; kind: 'learn' | 'lc' | 'cf' | 'ds' | 'revision' | 'contest' | 'review'; level?: 'A' | 'B' | 'C' }[];
  };
  accelerated: {
    summary: string;
    tasks: { id: string; label: string; kind: 'learn' | 'lc' | 'cf' | 'ds' | 'revision' | 'contest' | 'review'; level?: 'A' | 'B' | 'C' }[];
  };
}

export const WEEKLY_SCHEDULE: WeeklyScheduleRow[] = [
  {
    dayIndex: 1,
    dayName: 'Monday',
    beginner: {
      summary: 'Learn new step concepts + 2 LC Level A',
      tasks: [
        { id: 'mon-b-1', label: 'Learn new step core concepts & Java notes', kind: 'learn' },
        { id: 'mon-b-2', label: 'Solve 2 LeetCode Level A problems', kind: 'lc', level: 'A' },
      ],
    },
    accelerated: {
      summary: 'Learn new step + 2 LC Level B + 1 CF',
      tasks: [
        { id: 'mon-a-1', label: 'Learn new step core concepts & patterns', kind: 'learn' },
        { id: 'mon-a-2', label: 'Solve 2 LeetCode Level B problems', kind: 'lc', level: 'B' },
        { id: 'mon-a-3', label: 'Solve 1 Codeforces problem in current step', kind: 'cf' },
      ],
    },
  },
  {
    dayIndex: 2,
    dayName: 'Tuesday',
    beginner: {
      summary: '2 LC Level A/B + Java DS implementation',
      tasks: [
        { id: 'tue-b-1', label: 'Solve 2 LeetCode Level A/B problems', kind: 'lc', level: 'B' },
        { id: 'tue-b-2', label: 'Implement current phase Java DS from scratch (Lab)', kind: 'ds' },
      ],
    },
    accelerated: {
      summary: '3 LC Level B/C (timed 35 min each)',
      tasks: [
        { id: 'tue-a-1', label: 'Solve 3 LeetCode Level B/C problems (35 min limit each)', kind: 'lc', level: 'B' },
      ],
    },
  },
  {
    dayIndex: 3,
    dayName: 'Wednesday',
    beginner: {
      summary: '2–3 Codeforces problems (current rating band)',
      tasks: [
        { id: 'wed-b-1', label: 'Solve 2–3 Codeforces problems in current rating band', kind: 'cf' },
      ],
    },
    accelerated: {
      summary: '3 Codeforces problems (target +100 rating)',
      tasks: [
        { id: 'wed-a-1', label: 'Solve 3 Codeforces problems (target +100 above current rating)', kind: 'cf' },
      ],
    },
  },
  {
    dayIndex: 4,
    dayName: 'Thursday',
    beginner: {
      summary: 'Learn subtopic / Java API + 2 LC Level B',
      tasks: [
        { id: 'thu-b-1', label: 'Review subtopic / Java Collections API caveats', kind: 'learn' },
        { id: 'thu-b-2', label: 'Solve 2 LeetCode Level B problems', kind: 'lc', level: 'B' },
      ],
    },
    accelerated: {
      summary: 'From-scratch DS coding + 2 LC Level B/C',
      tasks: [
        { id: 'thu-a-1', label: 'Code 1 Java data structure from scratch in Lab', kind: 'ds' },
        { id: 'thu-a-2', label: 'Solve 2 LeetCode Level B/C problems', kind: 'lc', level: 'C' },
      ],
    },
  },
  {
    dayIndex: 5,
    dayName: 'Friday',
    beginner: {
      summary: '2 LC Level B + 3-day spaced revision',
      tasks: [
        { id: 'fri-b-1', label: 'Solve 2 LeetCode Level B problems', kind: 'lc', level: 'B' },
        { id: 'fri-b-2', label: 'Clear due 3-day spaced repetition items', kind: 'revision' },
      ],
    },
    accelerated: {
      summary: 'LC Virtual Contest or 2 Hard/Med-Hard LC',
      tasks: [
        { id: 'fri-a-1', label: 'Complete LC Virtual Contest or 2 Hard/Med-Hard LC problems', kind: 'contest' },
      ],
    },
  },
  {
    dayIndex: 6,
    dayName: 'Saturday',
    beginner: {
      summary: 'Codeforces Div. 3/2 Contest (or Virtual)',
      tasks: [
        { id: 'sat-b-1', label: 'Compete in Codeforces Div. 3/2 Live or Virtual Contest', kind: 'contest' },
      ],
    },
    accelerated: {
      summary: 'LC Biweekly + Codeforces Contest / Virtual',
      tasks: [
        { id: 'sat-a-1', label: 'Compete in LeetCode Biweekly Contest', kind: 'contest' },
        { id: 'sat-a-2', label: 'Compete in Codeforces Div. 3/2 Live or Virtual Contest', kind: 'contest' },
      ],
    },
  },
  {
    dayIndex: 0,
    dayName: 'Sunday',
    beginner: {
      summary: 'Upsolve 1–2 CF problems + weekly tracker review',
      tasks: [
        { id: 'sun-b-1', label: 'Upsolve 1–2 CF problems above contest solve count', kind: 'cf' },
        { id: 'sun-b-2', label: 'Weekly tracker & spaced-repetition review', kind: 'review' },
      ],
    },
    accelerated: {
      summary: 'LC Weekly Contest + Upsolve + 7/14-day revision',
      tasks: [
        { id: 'sun-a-1', label: 'Compete in LeetCode Weekly Contest', kind: 'contest' },
        { id: 'sun-a-2', label: 'Upsolve contest misses (30+ min effort before editorial)', kind: 'cf' },
        { id: 'sun-a-3', label: 'Complete due 7/14/30-day spaced revisions', kind: 'revision' },
      ],
    },
  },
];

export interface TimelineModule {
  id: string;
  phase: number; // 0 for Step 0, 1..5 for Phases
  title: string;
  stepsLabel: string;
  beginnerWeeks: [number, number];
  acceleratedWeeks: [number, number];
}

export const TIMELINE_MODULES: TimelineModule[] = [
  {
    id: 'step-0',
    phase: 0,
    title: 'Step 0: Java, Complexity & Basic Math',
    stepsLabel: 'Step 0',
    beginnerWeeks: [1, 2],
    acceleratedWeeks: [1, 1],
  },
  {
    id: 'phase-1',
    phase: 1,
    title: 'Phase 1: Foundations & Array Patterns',
    stepsLabel: 'Steps 1–9',
    beginnerWeeks: [3, 8],
    acceleratedWeeks: [2, 4],
  },
  {
    id: 'phase-2',
    phase: 2,
    title: 'Phase 2: Linear Data Structures',
    stepsLabel: 'Steps 10–12',
    beginnerWeeks: [9, 11],
    acceleratedWeeks: [5, 6],
  },
  {
    id: 'phase-3',
    phase: 3,
    title: 'Phase 3: Recursion, Trees, Heaps & Tries',
    stepsLabel: 'Steps 13–18',
    beginnerWeeks: [12, 16],
    acceleratedWeeks: [7, 9],
  },
  {
    id: 'phase-4',
    phase: 4,
    title: 'Phase 4: Graph Algorithms & Shortest Paths',
    stepsLabel: 'Steps 19–24',
    beginnerWeeks: [17, 20],
    acceleratedWeeks: [10, 12],
  },
  {
    id: 'phase-5',
    phase: 5,
    title: 'Phase 5: Greedy & Dynamic Programming + Mock Prep',
    stepsLabel: 'Steps 25–27',
    beginnerWeeks: [21, 25],
    acceleratedWeeks: [13, 16],
  },
];

export const PLAN_META: Record<
  PlanType,
  {
    label: string;
    durationLabel: string;
    totalWeeks: number;
    dailyHours: string;
    weeklyHours: string;
  }
> = {
  beginner: {
    label: 'Beginner Plan',
    durationLabel: '20–25 weeks',
    totalWeeks: 25,
    dailyHours: '1.5–2.5 h/day',
    weeklyHours: '12–16 h/wk',
  },
  accelerated: {
    label: 'Accelerated Plan',
    durationLabel: '12–16 weeks',
    totalWeeks: 16,
    dailyHours: '2.5–3.5 h/day',
    weeklyHours: '18–24 h/wk',
  },
};
