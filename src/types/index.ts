export type Platform = 'lc' | 'cf';
export type Status = 'todo' | 'attempted' | 'solved_hint' | 'solved';
export type Level = 'A' | 'B' | 'C'; // LC only
export type Req = 'M' | 'O';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type MasteryLevel = 'new' | 'learning' | 'reviewing' | 'mastered';
export type ReviewStage = 0 | 1 | 2 | 3 | 4; // D0, D3, D7, D14, D30
export type PlanType = 'beginner' | 'accelerated';

export interface Problem {
  id: string; // 'lc-53' | 'cf-4A'
  platform: Platform;
  step: number; // 1..27
  number?: number; // LC number
  cfId?: string; // '4A'
  title: string;
  slug?: string;
  difficulty?: Difficulty; // LC
  rating?: number; // CF
  level?: Level;
  req: Req;
  pattern: string;
  tags?: string[];
  why?: string;
  url: string;
}

export interface ReviewHistoryEntry {
  stage: number;
  outcome: 'nailed' | 'struggled';
  at: string;
}

export interface DpStages {
  recursion: boolean;
  memoization: boolean;
  tabulation: boolean;
  spaceOpt: boolean;
}

export interface ProblemProgress {
  problemId: string;
  status: Status;
  usedHint: boolean;
  attempts: number;
  timeSpentSec: number;
  firstAttemptAt?: string;
  solvedAt?: string;
  bookmarked: boolean;
  keyPattern?: string;
  complexity?: string;
  dpStages?: DpStages;
  review: {
    enrolled: boolean;
    stage: ReviewStage;
    nextReviewAt?: string; // YYYY-MM-DD
    mastery: MasteryLevel;
    history: ReviewHistoryEntry[];
  };
  deviceId?: string;
  updatedAt: string;
}

export interface ProblemNote {
  problemId: string;
  noteMd: string;
  solutionCode: string;
  solutionLang: 'java' | 'cpp' | 'python';
  githubUrl: string;
  updatedAt: string;
}

export interface UpsolveItem {
  id: string;
  label: string;
  url?: string;
  done: boolean;
}

export interface ContestEntry {
  id: string;
  platform: Platform;
  name: string;
  kind: 'live' | 'virtual';
  date: string; // YYYY-MM-DD
  solved: number;
  rank?: number;
  ratingBefore?: number;
  ratingAfter?: number;
  url?: string;
  upsolve: UpsolveItem[];
  notes: string;
  updatedAt: string;
}

export interface LabProgress {
  dsKey: string;
  implemented: boolean;
  dryRun: boolean;
  fromMemory: boolean;
  githubUrl: string;
  notes: string;
  updatedAt: string;
}

export interface AssessmentResult {
  id: string;
  phase: number; // 1..5
  checklist: Record<string, boolean>;
  passed: boolean;
  durationSec: number;
  notes: string;
  takenAt: string;
}

export interface MockInterview {
  id: string;
  takenAt: string;
  problem: string;
  selfRating: number; // 1..5
  wentWrong: string;
  edgeCasesMissed: string;
}

export interface StudyLogEntry {
  day: string; // YYYY-MM-DD
  minutes: number;
  problemsTouched: number;
  reviewsCompleted: number;
  maintenanceDone?: boolean;
}

export interface PlanState {
  plan: PlanType;
  startDate: string; // YYYY-MM-DD
  maintenanceMode: boolean;
  maintenancePausedDays: number;
  dailyTasksDone: Record<string, Record<string, boolean>>; // { '2026-12-18': { 'task-0': true } }
}

export interface ProfileMeta {
  username: string;
  lcUsername: string;
  cfHandle: string;
  lcTotalSolved: number;
  lcEasySolved?: number;
  lcMediumSolved?: number;
  lcHardSolved?: number;
  lcContestsCount: number;
  lcRating?: number;
  cfRating: number;
  cfMaxRating?: number;
  cfRank?: string;
  lastSyncedAt?: string;
  lastLcSyncedAt?: string;
  lastCfSyncedAt?: string;
}

export type AccentTheme = 'amber' | 'sage' | 'cobalt' | 'terracotta';
export type AppFont = 'itim' | 'classic';

export interface UserSettings {
  theme: 'system' | 'light' | 'dark';
  accentTheme?: AccentTheme;
  font?: AppFont;
  defaultPlatform: 'both' | 'lc' | 'cf';
  showOptional: boolean;
  compactDensity: boolean;
  weekStartsOn: 'monday' | 'sunday';
  timezone: string;
  dateFormat: 'YYYY-MM-DD' | 'MMM D, YYYY' | 'DD/MM/YYYY';
  guestBannerDismissed: boolean;
  browserNotifications: boolean;
  avatar?: string;
}

export interface UserState {
  schemaVersion: number;
  deviceId: string;
  progress: Record<string, ProblemProgress>;
  notes: Record<string, ProblemNote>;
  contests: ContestEntry[];
  lab: Record<string, LabProgress>;
  assessments: AssessmentResult[];
  mocks: MockInterview[];
  checklistOverrides: Record<string, boolean>;
  activityDays: Record<string, StudyLogEntry>;
  plan: PlanState;
  profile: ProfileMeta;
  settings: UserSettings;
  unlockedAchievements: Record<string, string>; // id -> unlocked ISO
}

export interface ExportBundle {
  schemaVersion: number;
  dataVersion: number;
  exportedAt: string;
  state: UserState;
}

export type EntityKind =
  | 'note'
  | 'contest'
  | 'lab'
  | 'assessment'
  | 'mock'
  | 'checklistOverride'
  | 'activityDay'
  | 'plan'
  | 'profile';

export type SyncStatus = 'local' | 'synced' | 'syncing' | 'offline' | 'error';

export interface StepDefinition {
  step: number; // 0..27
  phase: number; // 0..5 (0 = Prerequisites)
  title: string;
  shortTitle: string;
  coreConcepts: string[];
  referenceLinks: { label: string; href: string }[];
}

export interface PhaseDefinition {
  phase: number; // 1..5
  title: string;
  subtitle: string;
  stepsRange: [number, number];
  prerequisiteNote?: string;
}
