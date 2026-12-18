import { PLAN_META, TIMELINE_MODULES, WEEKLY_SCHEDULE, type TimelineModule } from '@/data/schedule';
import { addDays, toLocalDateString } from '@/lib/srs/scheduler';
import type { PlanType } from '@/types';

export interface ComputedModuleTimeline {
  module: TimelineModule;
  startWeek: number;
  endWeek: number;
  startDate: string;
  endDate: string;
  status: 'upcoming' | 'in_progress' | 'done' | 'behind';
  mandatoryTotal: number;
  mandatorySolved: number;
}

export function diffDays(fromDate: string, toDate: string): number {
  const [y1, m1, d1] = fromDate.split('-').map(Number);
  const [y2, m2, d2] = toDate.split('-').map(Number);
  const t1 = Date.UTC(y1 ?? 2026, (m1 ?? 1) - 1, d1 ?? 1);
  const t2 = Date.UTC(y2 ?? 2026, (m2 ?? 1) - 1, d2 ?? 1);
  return Math.floor((t2 - t1) / 86400000);
}

export function getEffectiveStartDate(startDate: string, pausedDays: number): string {
  return addDays(startDate, Math.max(0, pausedDays));
}

export function getCurrentWeek(
  startDate: string,
  pausedDays: number = 0,
  todayStr: string = toLocalDateString()
): number {
  const effectiveStart = getEffectiveStartDate(startDate, pausedDays);
  const elapsed = diffDays(effectiveStart, todayStr);
  if (elapsed < 0) return 1;
  return Math.floor(elapsed / 7) + 1;
}

export function computeModuleTimelines(params: {
  plan: PlanType;
  startDate: string;
  pausedDays: number;
  todayStr?: string;
  phaseMandatoryStats: Record<number, { solved: number; total: number }>;
}): ComputedModuleTimeline[] {
  const { plan, startDate, pausedDays, todayStr = toLocalDateString(), phaseMandatoryStats } = params;
  const effectiveStart = getEffectiveStartDate(startDate, pausedDays);
  const currentWeek = getCurrentWeek(startDate, pausedDays, todayStr);

  return TIMELINE_MODULES.map((mod) => {
    const [startWeek, endWeek] = plan === 'beginner' ? mod.beginnerWeeks : mod.acceleratedWeeks;
    const modStartDate = addDays(effectiveStart, (startWeek - 1) * 7);
    const modEndDate = addDays(effectiveStart, endWeek * 7 - 1);
    const stats = phaseMandatoryStats[mod.phase] ?? { solved: 0, total: 0 };

    let status: ComputedModuleTimeline['status'] = 'upcoming';
    if (mod.phase === 0) {
      status = currentWeek > endWeek ? 'done' : currentWeek >= startWeek ? 'in_progress' : 'upcoming';
    } else if (stats.total > 0 && stats.solved >= stats.total) {
      status = 'done';
    } else if (currentWeek > endWeek) {
      status = 'behind';
    } else if (currentWeek >= startWeek) {
      status = 'in_progress';
    } else {
      status = 'upcoming';
    }

    return {
      module: mod,
      startWeek,
      endWeek,
      startDate: modStartDate,
      endDate: modEndDate,
      status,
      mandatoryTotal: stats.total,
      mandatorySolved: stats.solved,
    };
  });
}

export function getTodayScheduleRow(todayStr: string = toLocalDateString()) {
  const [y, m, d] = todayStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  const dayIndex = dt.getUTCDay();
  return WEEKLY_SCHEDULE.find((r) => r.dayIndex === dayIndex) ?? WEEKLY_SCHEDULE[0]!;
}

export function generatePlanIcs(plan: PlanType, startDate: string, pausedDays: number = 0): string {
  const meta = PLAN_META[plan];
  const effectiveStart = getEffectiveStartDate(startDate, pausedDays);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DSA 27-Step Mastery Tracker//EN',
    `X-WR-CALNAME:${meta.label} (${meta.durationLabel})`,
  ];

  for (const mod of TIMELINE_MODULES) {
    const [startW, endW] = plan === 'beginner' ? mod.beginnerWeeks : mod.acceleratedWeeks;
    const evStart = addDays(effectiveStart, (startW - 1) * 7).replace(/-/g, '');
    const evEnd = addDays(effectiveStart, endW * 7).replace(/-/g, '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:dsa27-${plan}-${mod.id}@tracker`,
      `DTSTART;VALUE=DATE:${evStart}`,
      `DTEND;VALUE=DATE:${evEnd}`,
      `SUMMARY:${mod.title} (${mod.stepsLabel})`,
      `DESCRIPTION:${meta.label} - ${meta.dailyHours}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
