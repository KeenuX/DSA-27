import { addDays, toLocalDateString } from '@/lib/srs/scheduler';
import type { StudyLogEntry } from '@/types';

export function isActiveStudyDay(entry?: StudyLogEntry): boolean {
  if (!entry) return false;
  return (
    entry.problemsTouched > 0 ||
    entry.reviewsCompleted > 0 ||
    Boolean(entry.maintenanceDone) ||
    entry.minutes > 0
  );
}

export function computeStreaks(
  activityDays: Record<string, StudyLogEntry>,
  todayStr: string = toLocalDateString()
): { current: number; longest: number } {
  const activeDates = Object.keys(activityDays)
    .filter((day) => isActiveStudyDay(activityDays[day]))
    .sort();

  if (activeDates.length === 0) {
    return { current: 0, longest: 0 };
  }

  // Longest streak across all sorted dates
  let longest = 1;
  let run = 1;
  for (let i = 1; i < activeDates.length; i++) {
    const prev = activeDates[i - 1]!;
    const curr = activeDates[i]!;
    if (addDays(prev, 1) === curr) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  // Current streak: must include today or yesterday
  const activeSet = new Set(activeDates);
  const yesterday = addDays(todayStr, -1);
  let anchor: string | null = null;
  if (activeSet.has(todayStr)) {
    anchor = todayStr;
  } else if (activeSet.has(yesterday)) {
    anchor = yesterday;
  }

  if (!anchor) {
    return { current: 0, longest };
  }

  let current = 0;
  let cursor = anchor;
  while (activeSet.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  return { current, longest };
}

export interface HeatmapCell {
  date: string;
  count: number;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function buildHeatmapDays(
  activityDays: Record<string, StudyLogEntry>,
  daysCount: number = 365,
  todayStr: string = toLocalDateString()
): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const date = addDays(todayStr, -i);
    const entry = activityDays[date];
    const count =
      (entry?.problemsTouched ?? 0) +
      (entry?.reviewsCompleted ?? 0) +
      (entry?.maintenanceDone ? 1 : 0);
    const minutes = entry?.minutes ?? 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count >= 5 || minutes >= 120) level = 4;
    else if (count >= 3 || minutes >= 60) level = 3;
    else if (count >= 2 || minutes >= 30) level = 2;
    else if (count >= 1 || minutes > 0) level = 1;
    cells.push({ date, count, minutes, level });
  }
  return cells;
}

export function buildLcHeatmapDays(
  submissionCalendar: Record<string, number>,
  daysCount: number = 180,
  todayStr: string = toLocalDateString()
): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const date = addDays(todayStr, -i);
    const count = submissionCalendar[date] ?? 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count >= 10) level = 4;
    else if (count >= 6) level = 3;
    else if (count >= 3) level = 2;
    else if (count >= 1) level = 1;
    cells.push({ date, count, minutes: 0, level });
  }
  return cells;
}
