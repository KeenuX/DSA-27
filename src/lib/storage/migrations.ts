import { z } from 'zod';

export {
  SCHEMA_VERSION,
  generateDeviceId,
  createDefaultSettings,
  createDefaultUserState,
  migrateState,
  mergeUserStates,
  createExportBundle,
} from '@/lib/storage/stateHelpers';

const reviewHistorySchema = z.object({
  stage: z.number(),
  outcome: z.enum(['nailed', 'struggled']),
  at: z.string(),
});

const problemProgressSchema = z.object({
  problemId: z.string(),
  status: z.enum(['todo', 'attempted', 'solved_hint', 'solved']),
  usedHint: z.boolean(),
  attempts: z.number(),
  timeSpentSec: z.number(),
  firstAttemptAt: z.string().optional(),
  solvedAt: z.string().optional(),
  bookmarked: z.boolean(),
  keyPattern: z.string().optional(),
  complexity: z.string().optional(),
  dpStages: z
    .object({
      recursion: z.boolean(),
      memoization: z.boolean(),
      tabulation: z.boolean(),
      spaceOpt: z.boolean(),
    })
    .optional(),
  review: z.object({
    enrolled: z.boolean(),
    stage: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    nextReviewAt: z.string().optional(),
    mastery: z.enum(['new', 'learning', 'reviewing', 'mastered']),
    history: z.array(reviewHistorySchema),
  }),
  deviceId: z.string().optional(),
  updatedAt: z.string(),
});

const problemNoteSchema = z.object({
  problemId: z.string(),
  noteMd: z.string(),
  solutionCode: z.string(),
  solutionLang: z.enum(['java', 'cpp', 'python']),
  githubUrl: z.string(),
  updatedAt: z.string(),
});

const contestEntrySchema = z.object({
  id: z.string(),
  platform: z.enum(['lc', 'cf']),
  name: z.string(),
  kind: z.enum(['live', 'virtual']),
  date: z.string(),
  solved: z.number(),
  rank: z.number().optional(),
  ratingBefore: z.number().optional(),
  ratingAfter: z.number().optional(),
  url: z.string().optional(),
  upsolve: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      url: z.string().optional(),
      done: z.boolean(),
    })
  ),
  notes: z.string(),
  updatedAt: z.string(),
});

const labProgressSchema = z.object({
  dsKey: z.string(),
  implemented: z.boolean(),
  dryRun: z.boolean(),
  fromMemory: z.boolean(),
  githubUrl: z.string(),
  notes: z.string(),
  updatedAt: z.string(),
});

const assessmentResultSchema = z.object({
  id: z.string(),
  phase: z.number(),
  checklist: z.record(z.boolean()),
  passed: z.boolean(),
  durationSec: z.number(),
  notes: z.string(),
  takenAt: z.string(),
});

const mockInterviewSchema = z.object({
  id: z.string(),
  takenAt: z.string(),
  problem: z.string(),
  selfRating: z.number(),
  wentWrong: z.string(),
  edgeCasesMissed: z.string(),
});

const studyLogSchema = z.object({
  day: z.string(),
  minutes: z.number(),
  problemsTouched: z.number(),
  reviewsCompleted: z.number(),
  maintenanceDone: z.boolean().optional(),
});

export const exportBundleSchema = z.object({
  schemaVersion: z.number(),
  dataVersion: z.number(),
  exportedAt: z.string(),
  state: z.object({
    schemaVersion: z.number(),
    deviceId: z.string(),
    progress: z.record(problemProgressSchema),
    notes: z.record(problemNoteSchema),
    contests: z.array(contestEntrySchema),
    lab: z.record(labProgressSchema),
    assessments: z.array(assessmentResultSchema),
    mocks: z.array(mockInterviewSchema),
    checklistOverrides: z.record(z.boolean()),
    activityDays: z.record(studyLogSchema),
    plan: z.object({
      plan: z.enum(['beginner', 'accelerated']),
      startDate: z.string(),
      maintenanceMode: z.boolean(),
      maintenancePausedDays: z.number(),
      dailyTasksDone: z.record(z.record(z.boolean())),
    }),
    profile: z.object({
      username: z.string(),
      lcUsername: z.string(),
      cfHandle: z.string(),
      lcTotalSolved: z.number(),
      lcEasySolved: z.number().optional(),
      lcMediumSolved: z.number().optional(),
      lcHardSolved: z.number().optional(),
      lcContestsCount: z.number(),
      lcRating: z.number().optional(),
      cfRating: z.number(),
      cfMaxRating: z.number().optional(),
      cfRank: z.string().optional(),
      lastSyncedAt: z.string().optional(),
      lastLcSyncedAt: z.string().optional(),
      lastCfSyncedAt: z.string().optional(),
    }),
    settings: z.object({
      theme: z.enum(['system', 'light', 'dark']),
      accentTheme: z.enum(['amber', 'sage', 'cobalt', 'terracotta']).optional(),
      font: z.enum(['itim', 'classic']).optional(),
      defaultPlatform: z.enum(['both', 'lc', 'cf']),
      showOptional: z.boolean(),
      compactDensity: z.boolean(),
      weekStartsOn: z.enum(['monday', 'sunday']),
      timezone: z.string(),
      dateFormat: z.enum(['YYYY-MM-DD', 'MMM D, YYYY', 'DD/MM/YYYY']),
      guestBannerDismissed: z.boolean(),
      browserNotifications: z.boolean(),
      avatar: z.string().optional(),
    }),
    unlockedAchievements: z.record(z.string()),
  }),
});
