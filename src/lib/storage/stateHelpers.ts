import { DATA_VERSION } from '@/data/roadmap';
import { toLocalDateString } from '@/lib/srs/scheduler';
import type {
  ContestEntry,
  ExportBundle,
  ProblemProgress,
  ProfileMeta,
  ReviewHistoryEntry,
  StudyLogEntry,
  UserSettings,
  UserState,
} from '@/types';

export const SCHEMA_VERSION = 1;

export function generateDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dev-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultSettings(): UserSettings {
  return {
    theme: 'dark',
    accentTheme: 'amber',
    font: 'itim',
    defaultPlatform: 'both',
    showOptional: true,
    compactDensity: false,
    weekStartsOn: 'monday',
    timezone:
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        : 'UTC',
    dateFormat: 'YYYY-MM-DD',
    guestBannerDismissed: false,
    browserNotifications: false,
  };
}

export function createDefaultUserState(deviceId?: string): UserState {
  return {
    schemaVersion: SCHEMA_VERSION,
    deviceId: deviceId ?? generateDeviceId(),
    progress: {},
    notes: {},
    contests: [],
    lab: {},
    assessments: [],
    mocks: [],
    checklistOverrides: {},
    activityDays: {},
    plan: {
      plan: 'beginner',
      startDate: toLocalDateString(),
      maintenanceMode: false,
      maintenancePausedDays: 0,
      dailyTasksDone: {},
    },
    profile: {
      username: '',
      lcUsername: '',
      cfHandle: '',
      lcTotalSolved: 0,
      lcContestsCount: 0,
      cfRating: 0,
    },
    settings: createDefaultSettings(),
    unlockedAchievements: {},
  };
}

export function migrateState(raw: Partial<UserState>): UserState {
  const base = createDefaultUserState(raw.deviceId);
  const merged: UserState = {
    ...base,
    ...raw,
    schemaVersion: SCHEMA_VERSION,
    plan: { ...base.plan, ...(raw.plan ?? {}) },
    profile: { ...base.profile, ...(raw.profile ?? {}) },
    settings: { ...base.settings, ...(raw.settings ?? {}) },
    progress: raw.progress ?? {},
    notes: raw.notes ?? {},
    contests: raw.contests ?? [],
    lab: raw.lab ?? {},
    assessments: raw.assessments ?? [],
    mocks: raw.mocks ?? [],
    checklistOverrides: raw.checklistOverrides ?? {},
    activityDays: raw.activityDays ?? {},
    unlockedAchievements: raw.unlockedAchievements ?? {},
  };
  return merged;
}

function mergeHistory(a: ReviewHistoryEntry[], b: ReviewHistoryEntry[]): ReviewHistoryEntry[] {
  const seen = new Set<string>();
  const out: ReviewHistoryEntry[] = [];
  for (const item of [...a, ...b]) {
    const key = `${item.stage}-${item.outcome}-${item.at}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out.sort((x, y) => x.at.localeCompare(y.at));
}

function pickNewer<T extends { updatedAt: string }>(a?: T, b?: T): T | undefined {
  if (!a) return b;
  if (!b) return a;
  return b.updatedAt > a.updatedAt ? b : a;
}

function pickNewerIso(a?: string, b?: string): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return b > a ? b : a;
}

/**
 * Merges two ProfileMeta objects without letting empty strings, missing `0002`
 * columns (`undefined`), or older sync timestamps overwrite valid handles/stats.
 * When timestamps tie, `incoming` takes precedence for non-empty values.
 */
export function mergeProfiles(local: ProfileMeta, incoming: ProfileMeta): ProfileMeta {
  const localLc = local.lcUsername.trim();
  const incLc = incoming.lcUsername.trim();
  const sameLc =
    localLc.length > 0 && incLc.length > 0 && localLc.toLowerCase() === incLc.toLowerCase();

  const localCf = local.cfHandle.trim();
  const incCf = incoming.cfHandle.trim();
  const sameCf =
    localCf.length > 0 && incCf.length > 0 && localCf.toLowerCase() === incCf.toLowerCase();

  const lcIncomingNewer =
    Boolean(incoming.lastLcSyncedAt) &&
    (!local.lastLcSyncedAt || incoming.lastLcSyncedAt! >= local.lastLcSyncedAt);
  const lcLocalNewer =
    Boolean(local.lastLcSyncedAt) &&
    (!incoming.lastLcSyncedAt || local.lastLcSyncedAt! > incoming.lastLcSyncedAt);

  const lcPrimary = lcLocalNewer ? local : incoming;
  const lcSecondary = lcLocalNewer ? incoming : local;
  const preserveLcSecondary = lcIncomingNewer || lcLocalNewer ? sameLc || !lcPrimary.lastLcSyncedAt : true;

  const cfIncomingNewer =
    Boolean(incoming.lastCfSyncedAt) &&
    (!local.lastCfSyncedAt || incoming.lastCfSyncedAt! >= local.lastCfSyncedAt);
  const cfLocalNewer =
    Boolean(local.lastCfSyncedAt) &&
    (!incoming.lastCfSyncedAt || local.lastCfSyncedAt! > incoming.lastCfSyncedAt);

  const cfPrimary = cfLocalNewer ? local : incoming;
  const cfSecondary = cfLocalNewer ? incoming : local;
  const preserveCfSecondary = cfIncomingNewer || cfLocalNewer ? sameCf || !cfPrimary.lastCfSyncedAt : true;

  return {
    username: incoming.username.trim() ? incoming.username : local.username,
    lcUsername: incLc ? incoming.lcUsername : local.lcUsername,
    cfHandle: incCf ? incoming.cfHandle : local.cfHandle,
    lcTotalSolved:
      lcIncomingNewer || lcLocalNewer
        ? lcPrimary.lcTotalSolved || (preserveLcSecondary ? lcSecondary.lcTotalSolved : 0)
        : Math.max(local.lcTotalSolved, incoming.lcTotalSolved),
    lcEasySolved:
      lcPrimary.lcEasySolved ?? (preserveLcSecondary ? lcSecondary.lcEasySolved : undefined),
    lcMediumSolved:
      lcPrimary.lcMediumSolved ?? (preserveLcSecondary ? lcSecondary.lcMediumSolved : undefined),
    lcHardSolved:
      lcPrimary.lcHardSolved ?? (preserveLcSecondary ? lcSecondary.lcHardSolved : undefined),
    lcContestsCount:
      lcIncomingNewer || lcLocalNewer
        ? lcPrimary.lcContestsCount || (preserveLcSecondary ? lcSecondary.lcContestsCount : 0)
        : Math.max(local.lcContestsCount, incoming.lcContestsCount),
    lcRating: lcPrimary.lcRating ?? (preserveLcSecondary ? lcSecondary.lcRating : undefined),
    cfRating:
      cfIncomingNewer || cfLocalNewer
        ? cfPrimary.cfRating || (preserveCfSecondary ? cfSecondary.cfRating : 0)
        : Math.max(local.cfRating, incoming.cfRating),
    cfMaxRating:
      cfPrimary.cfMaxRating ?? (preserveCfSecondary ? cfSecondary.cfMaxRating : undefined),
    cfRank: cfPrimary.cfRank ?? (preserveCfSecondary ? cfSecondary.cfRank : undefined),
    lastSyncedAt: pickNewerIso(local.lastSyncedAt, incoming.lastSyncedAt),
    lastLcSyncedAt: pickNewerIso(local.lastLcSyncedAt, incoming.lastLcSyncedAt),
    lastCfSyncedAt: pickNewerIso(local.lastCfSyncedAt, incoming.lastCfSyncedAt),
  };
}

export function mergeUserStates(local: UserState, incoming: UserState): UserState {
  const progress: Record<string, ProblemProgress> = {};
  const allProblemIds = new Set([...Object.keys(local.progress), ...Object.keys(incoming.progress)]);
  for (const id of allProblemIds) {
    const a = local.progress[id];
    const b = incoming.progress[id];
    if (!a && b) progress[id] = b;
    else if (a && !b) progress[id] = a;
    else if (a && b) {
      const newer = b.updatedAt > a.updatedAt ? b : a;
      progress[id] = {
        ...newer,
        review: {
          ...newer.review,
          history: mergeHistory(a.review.history, b.review.history),
        },
      };
    }
  }

  const notes = { ...local.notes };
  for (const [id, note] of Object.entries(incoming.notes)) {
    const winner = pickNewer(notes[id], note);
    if (winner) notes[id] = winner;
  }

  const contestMap = new Map<string, ContestEntry>();
  for (const c of [...local.contests, ...incoming.contests]) {
    const prev = contestMap.get(c.id);
    if (!prev || c.updatedAt > prev.updatedAt) contestMap.set(c.id, c);
  }

  const lab = { ...local.lab };
  for (const [k, item] of Object.entries(incoming.lab)) {
    const winner = pickNewer(lab[k], item);
    if (winner) lab[k] = winner;
  }

  const assessmentMap = new Map(local.assessments.map((a) => [a.id, a]));
  for (const a of incoming.assessments) assessmentMap.set(a.id, a);

  const mockMap = new Map(local.mocks.map((m) => [m.id, m]));
  for (const m of incoming.mocks) mockMap.set(m.id, m);

  const activityDays: Record<string, StudyLogEntry> = { ...local.activityDays };
  for (const [day, entry] of Object.entries(incoming.activityDays)) {
    const prev = activityDays[day];
    if (!prev) {
      activityDays[day] = entry;
    } else {
      activityDays[day] = {
        day,
        minutes: Math.max(prev.minutes, entry.minutes),
        problemsTouched: Math.max(prev.problemsTouched, entry.problemsTouched),
        reviewsCompleted: Math.max(prev.reviewsCompleted, entry.reviewsCompleted),
        maintenanceDone: Boolean(prev.maintenanceDone || entry.maintenanceDone),
      };
    }
  }

  const unlockedAchievements = { ...local.unlockedAchievements };
  for (const [k, at] of Object.entries(incoming.unlockedAchievements)) {
    if (!unlockedAchievements[k] || at < unlockedAchievements[k]!) {
      unlockedAchievements[k] = at;
    }
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    deviceId: local.deviceId,
    progress,
    notes,
    contests: Array.from(contestMap.values()).sort((a, b) => b.date.localeCompare(a.date)),
    lab,
    assessments: Array.from(assessmentMap.values()),
    mocks: Array.from(mockMap.values()),
    checklistOverrides: { ...local.checklistOverrides, ...incoming.checklistOverrides },
    activityDays,
    plan: incoming.plan.startDate ? incoming.plan : local.plan,
    profile: mergeProfiles(local.profile, incoming.profile),
    settings: { ...local.settings, ...incoming.settings },
    unlockedAchievements,
  };
}

export function createExportBundle(state: UserState): ExportBundle {
  return {
    schemaVersion: SCHEMA_VERSION,
    dataVersion: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    state,
  };
}
