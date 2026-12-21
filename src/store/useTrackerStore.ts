'use client';

import { create } from 'zustand';
import { PROBLEMS_BY_ID } from '@/data/problems';
import {
  enrollInReview,
  recordReviewOutcome,
  resetReviewCycle,
  shouldAutoEnrollReview,
  toLocalDateString,
  unenrollFromReview,
} from '@/lib/srs/scheduler';
import { evaluateAchievements } from '@/lib/stats/derived';
import { isSolvedStatus } from '@/lib/stats/progress';
import { LocalStorageAdapter } from '@/lib/storage/local';
import {
  createDefaultUserState,
  createExportBundle,
  mergeUserStates,
} from '@/lib/storage/stateHelpers';
import { getSupabaseAuthStorageKey, getSupabaseClient, isSupabaseConfigured, SupabaseAdapter } from '@/lib/storage/supabase';
import { createDualAuthStorage } from '@/lib/storage/cookies';
import { SyncingAdapter } from '@/lib/storage/syncing';
import type {
  AssessmentResult,
  ContestEntry,
  DpStages,
  ExportBundle,
  LabProgress,
  MockInterview,
  PlanState,
  ProblemNote,
  ProblemProgress,
  ProfileMeta,
  Status,
  SyncStatus,
  UserSettings,
  UserState,
} from '@/types';

const BROADCAST_CHANNEL = 'dsa27:sync';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'warning' | 'destructive';
  undoAction?: () => void;
}

export interface AuthUserSummary {
  id: string;
  email: string;
}

export interface TrackerStore {
  initialized: boolean;
  loading: boolean;
  state: UserState;
  syncStatus: SyncStatus;
  authUser: AuthUserSummary | null;
  storageWarning: string | null;
  pendingGuestMerge: {
    guestState: UserState;
    userId: string;
    email: string;
  } | null;
  toasts: ToastItem[];
  activeProblemId: string | null;

  // Lifecycle
  init: () => Promise<void>;
  refreshFromStorage: () => Promise<void>;
  refreshFromLocal: () => Promise<void>;
  setActiveProblemId: (id: string | null) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  dismissStorageWarning: () => void;

  // Problem actions
  setProblemStatus: (problemId: string, status: Status) => void;
  toggleBookmark: (problemId: string) => void;
  updateProblemMeta: (
    problemId: string,
    patch: Partial<Pick<ProblemProgress, 'keyPattern' | 'complexity' | 'usedHint' | 'dpStages'>>
  ) => void;
  addProblemTime: (problemId: string, deltaSec: number) => void;
  bulkMarkStepMandatory: (step: number, problemIds: string[]) => void;
  bulkClearStep: (step: number, problemIds: string[]) => void;

  // Notes & code
  saveNote: (problemId: string, patch: Partial<Omit<ProblemNote, 'problemId' | 'updatedAt'>>) => void;

  // Spaced repetition
  enrollReview: (problemId: string) => void;
  unenrollReview: (problemId: string) => void;
  completeReview: (problemId: string, outcome: 'nailed' | 'struggled') => void;
  resetReview: (problemId: string) => void;

  // Plan & Today
  updatePlan: (patch: Partial<PlanState>) => void;
  toggleDailyTask: (day: string, taskId: string) => void;
  toggleMaintenanceMode: () => void;
  logStudyMinutes: (day: string, deltaMinutes: number, maintenanceDone?: boolean) => void;

  // Contests, Lab, Assessments, Mocks, Checklist, Profile, Settings
  upsertContest: (contest: ContestEntry) => void;
  upsertContests: (contests: ContestEntry[]) => void;
  deleteContest: (id: string) => void;
  upsertLab: (dsKey: string, patch: Partial<Omit<LabProgress, 'dsKey' | 'updatedAt'>>) => void;
  addAssessment: (result: AssessmentResult) => void;
  deleteAssessment: (id: string) => void;
  addMockInterview: (mock: MockInterview) => void;
  deleteMockInterview: (id: string) => void;
  setChecklistOverride: (key: string, checked?: boolean) => void;
  updateProfile: (patch: Partial<ProfileMeta>) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  markProblemsSolved: (problemIds: string[], solvedAtByProblemId?: Record<string, string>) => number;
  markCfProblemsSolved: (cfProblemIds: string[]) => number;

  // Import/Export & Wipe
  exportBundle: () => Promise<ExportBundle>;
  importBundle: (rawJson: string, mode: 'merge' | 'replace') => Promise<void>;
  resetAllProgress: () => Promise<void>;

  // Auth / Cloud
  flushSync: () => Promise<void>;
  resolveGuestMerge: (choice: 'merge' | 'replace' | 'separate') => Promise<void>;
  signOut: (clearLocalOnSignOut: boolean) => Promise<void>;
}

let activeAdapter: SyncingAdapter | null = null;
let broadcastChannel: BroadcastChannel | null = null;
let currentUserId = 'guest';
let initPromise: Promise<void> | null = null;
let authListenerAttached = false;
interface PendingEarlySession {
  id: string;
  email: string;
  event: string;
}
let pendingEarlySession: PendingEarlySession | null | undefined = undefined;
const readPendingEarlySession = (): PendingEarlySession | null | undefined => pendingEarlySession;
let recoveryTimer: ReturnType<typeof setTimeout> | null = null;
let onlineRecoveryHandler: (() => void) | null = null;

function clearAuthRecoveryHooks() {
  if (recoveryTimer) {
    clearTimeout(recoveryTimer);
    recoveryTimer = null;
  }
  if (onlineRecoveryHandler && typeof window !== 'undefined') {
    window.removeEventListener('online', onlineRecoveryHandler);
    onlineRecoveryHandler = null;
  }
}

function hasPersistedAuthToken(): boolean {
  if (typeof window === 'undefined') return false;
  const authKey = getSupabaseAuthStorageKey();
  if (!authKey) return false;
  const raw = createDualAuthStorage().getItem(authKey);
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as { refresh_token?: unknown };
    return typeof parsed?.refresh_token === 'string' && parsed.refresh_token.length > 0;
  } catch {
    return false;
  }
}

function defaultProgress(problemId: string, deviceId: string): ProblemProgress {
  return {
    problemId,
    status: 'todo',
    usedHint: false,
    attempts: 0,
    timeSpentSec: 0,
    bookmarked: false,
    dpStages: { recursion: false, memoization: false, tabulation: false, spaceOpt: false },
    review: {
      enrolled: false,
      stage: 0,
      mastery: 'new',
      history: [],
    },
    deviceId,
    updatedAt: new Date().toISOString(),
  };
}

function createAdapter(userId: string, set: (fn: (s: TrackerStore) => Partial<TrackerStore>) => void) {
  if (activeAdapter) {
    activeAdapter.destroy();
  }
  currentUserId = userId;
  const local = new LocalStorageAdapter(userId, {
    onQuotaExceeded: () => {
      set(() => ({
        storageWarning:
          'Browser storage quota exceeded! Export a JSON backup from Profile immediately to prevent data loss.',
      }));
    },
    onStorageUnavailable: () => {
      set(() => ({
        storageWarning:
          'Browser localStorage is unavailable (e.g. private browsing). Running with in-memory fallback.',
      }));
    },
  });

  const sb = getSupabaseClient();
  const remote = sb && userId !== 'guest' ? new SupabaseAdapter(sb, userId) : null;

  activeAdapter = new SyncingAdapter(local, remote, (syncStatus) => {
    set(() => ({ syncStatus }));
  });
  return activeAdapter;
}

function notifyOtherTabs() {
  if (typeof window === 'undefined') return;
  try {
    broadcastChannel?.postMessage({ type: 'state-updated', userId: currentUserId, at: Date.now() });
  } catch {
    // Ignore
  }
}

function bumpActivityDay(
  state: UserState,
  day: string,
  delta: { problemsTouched?: number; reviewsCompleted?: number; minutes?: number; maintenanceDone?: boolean }
) {
  const prev = state.activityDays[day] ?? {
    day,
    minutes: 0,
    problemsTouched: 0,
    reviewsCompleted: 0,
    maintenanceDone: false,
  };
  const next = {
    day,
    minutes: Math.max(0, prev.minutes + (delta.minutes ?? 0)),
    problemsTouched: Math.max(0, prev.problemsTouched + (delta.problemsTouched ?? 0)),
    reviewsCompleted: Math.max(0, prev.reviewsCompleted + (delta.reviewsCompleted ?? 0)),
    maintenanceDone: delta.maintenanceDone ?? prev.maintenanceDone,
  };
  return next;
}

export const useTrackerStore = create<TrackerStore>((set, get) => ({
  initialized: false,
  loading: true,
  state: createDefaultUserState(),
  syncStatus: 'local',
  authUser: null,
  storageWarning: null,
  pendingGuestMerge: null,
  toasts: [],
  activeProblemId: null,

  init: async () => {
    if (get().initialized) return;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' && !broadcastChannel) {
        broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL);
        broadcastChannel.onmessage = (ev) => {
          if (ev.data?.type === 'state-updated' && ev.data?.userId === currentUserId) {
            void get().refreshFromLocal();
          }
        };
      }

      const sb = getSupabaseClient();
      const canUseSupabase = Boolean(sb && isSupabaseConfigured());

      const switchToUser = async (
        newId: string,
        email: string,
        checkGuestMerge: boolean
      ) => {
        if (newId === currentUserId && get().initialized) {
          if (get().authUser?.id !== newId || get().authUser?.email !== email) {
            set({ authUser: { id: newId, email } });
          }
          return;
        }

        let guestState: UserState | null = null;
        if (checkGuestMerge && currentUserId === 'guest') {
          const guestLocal = new LocalStorageAdapter('guest');
          const loadedGuest = await guestLocal.load();
          guestLocal.destroy();
          const hasGuestData =
            Object.keys(loadedGuest.progress).length > 0 ||
            Object.keys(loadedGuest.notes).length > 0 ||
            loadedGuest.contests.length > 0 ||
            Object.keys(loadedGuest.lab).length > 0;
          if (hasGuestData) {
            guestState = loadedGuest;
          }
        }

        const nextAdapter = createAdapter(newId, set);
        const nextLocal = await nextAdapter.loadLocal();
        set({
          authUser: { id: newId, email },
          state: nextLocal,
          syncStatus: 'syncing',
          pendingGuestMerge: null,
        });

        const res = await nextAdapter.syncRemote();
        if (activeAdapter !== nextAdapter) return;
        if (res.changed) {
          set({ state: res.state });
        }
        if (guestState) {
          set({ pendingGuestMerge: { guestState, userId: newId, email } });
        }
      };

      const switchToGuest = async () => {
        if (currentUserId === 'guest' && !get().authUser && get().initialized) return;
        const nextAdapter = createAdapter('guest', set);
        const loaded = await nextAdapter.loadLocal();
        set({
          authUser: null,
          state: loaded,
          syncStatus: 'local',
          pendingGuestMerge: null,
        });
      };

      const scheduleAuthRecovery = (attempt = 0) => {
        if (!sb || !canUseSupabase || get().authUser || !hasPersistedAuthToken()) {
          clearAuthRecoveryHooks();
          return;
        }
        const retry = async () => {
          if (get().authUser || !hasPersistedAuthToken()) {
            clearAuthRecoveryHooks();
            return;
          }
          try {
            const { data, error } = await sb.auth.getSession();
            if (data.session?.user) {
              clearAuthRecoveryHooks();
              await switchToUser(
                data.session.user.id,
                data.session.user.email ?? 'Signed in user',
                false
              );
              return;
            }
            if (!error && !hasPersistedAuthToken()) {
              clearAuthRecoveryHooks();
              return;
            }
          } catch {
            // Keep persisted session and retry when network stabilizes
          }
          if (attempt < 2) {
            scheduleAuthRecovery(attempt + 1);
          }
        };

        if (recoveryTimer) clearTimeout(recoveryTimer);
        const delayMs = attempt === 0 ? 2000 : 5000;
        recoveryTimer = setTimeout(() => {
          recoveryTimer = null;
          void retry();
        }, delayMs);

        if (!onlineRecoveryHandler && typeof window !== 'undefined') {
          onlineRecoveryHandler = () => {
            void retry();
          };
          window.addEventListener('online', onlineRecoveryHandler);
        }
      };

      pendingEarlySession = undefined;

      // Register listener BEFORE getSession() / loadLocal() so early INITIAL_SESSION
      // and TOKEN_REFRESHED events are never missed.
      if (sb && canUseSupabase && !authListenerAttached) {
        authListenerAttached = true;
        try {
          sb.auth.onAuthStateChange((event, session) => {
            if (
              event === 'INITIAL_SESSION' ||
              event === 'SIGNED_IN' ||
              event === 'TOKEN_REFRESHED' ||
              event === 'USER_UPDATED'
            ) {
              if (session?.user) {
                clearAuthRecoveryHooks();
                const newId = session.user.id;
                const email = session.user.email ?? 'Signed in user';
                if (!get().initialized) {
                  pendingEarlySession = { id: newId, email, event };
                  return;
                }
                // Run outside Supabase's synchronous subscriber notification await
                void switchToUser(newId, email, event === 'SIGNED_IN');
              } else if (
                event === 'INITIAL_SESSION' &&
                !get().initialized &&
                pendingEarlySession === undefined
              ) {
                pendingEarlySession = null;
              }
            } else if (event === 'SIGNED_OUT') {
              clearAuthRecoveryHooks();
              if (!get().initialized) {
                pendingEarlySession = null;
                return;
              }
              void switchToGuest();
            }
          });
        } catch {
          // Ignore auth listener errors
        }
      }

      let userId = 'guest';
      let authUser: AuthUserSummary | null = null;
      let shouldRecoverSession = false;

      if (sb && canUseSupabase) {
        try {
          const { data, error } = await sb.auth.getSession();
          if (data.session?.user) {
            userId = data.session.user.id;
            authUser = {
              id: data.session.user.id,
              email: data.session.user.email ?? 'Signed in user',
            };
          } else if (error && hasPersistedAuthToken()) {
            // Transient network/timeout error while refreshing an expired token on reopen
            shouldRecoverSession = true;
          }
        } catch {
          if (hasPersistedAuthToken()) {
            shouldRecoverSession = true;
          }
        }
      }

      const earlyAfterGetSession = readPendingEarlySession();
      if (!authUser && earlyAfterGetSession) {
        userId = earlyAfterGetSession.id;
        authUser = { id: earlyAfterGetSession.id, email: earlyAfterGetSession.email };
        shouldRecoverSession = false;
      }

      const adapter = createAdapter(userId, set);
      const localState = await adapter.loadLocal();

      set({
        initialized: true,
        loading: false,
        state: localState,
        authUser,
        syncStatus: authUser ? 'syncing' : 'local',
      });

      // Reconcile if a session arrived via listener while loadLocal() was running
      const earlyAfterLoadLocal = readPendingEarlySession();
      if (earlyAfterLoadLocal && earlyAfterLoadLocal.id !== userId) {
        await switchToUser(
          earlyAfterLoadLocal.id,
          earlyAfterLoadLocal.email,
          earlyAfterLoadLocal.event === 'SIGNED_IN'
        );
        return;
      }

      if (authUser) {
        clearAuthRecoveryHooks();
        void adapter.syncRemote().then((res) => {
          if (activeAdapter === adapter && res.changed) {
            set({ state: res.state });
          }
        });
      } else if (shouldRecoverSession) {
        scheduleAuthRecovery(0);
      }
    })();

    try {
      await initPromise;
    } finally {
      initPromise = null;
    }
  },

  refreshFromStorage: async () => {
    if (!activeAdapter) return;
    const fresh = await activeAdapter.load();
    set({ state: fresh });
  },

  refreshFromLocal: async () => {
    if (!activeAdapter) return;
    const fresh = await activeAdapter.loadLocal(true);
    set({ state: fresh });
  },

  setActiveProblemId: (id) => set({ activeProblemId: id }),

  addToast: (toast) => {
    const id = Math.random().toString(36).slice(2, 10);
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 8000);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  dismissStorageWarning: () => set({ storageWarning: null }),

  setProblemStatus: (problemId, status) => {
    const currentState = get().state;
    const nowIso = new Date().toISOString();
    const today = toLocalDateString();
    const existing = currentState.progress[problemId] ?? defaultProgress(problemId, currentState.deviceId);
    const wasSolved = isSolvedStatus(existing.status);
    const nowSolved = isSolvedStatus(status);

    let updated: ProblemProgress = {
      ...existing,
      status,
      usedHint: status === 'solved_hint' ? true : status === 'solved' ? false : existing.usedHint,
      attempts: status !== 'todo' ? Math.max(1, existing.attempts + (existing.status !== status ? 1 : 0)) : existing.attempts,
      firstAttemptAt: existing.firstAttemptAt ?? (status !== 'todo' ? nowIso : undefined),
      solvedAt: nowSolved ? existing.solvedAt ?? nowIso : undefined,
      deviceId: currentState.deviceId,
      updatedAt: nowIso,
    };

    if (shouldAutoEnrollReview(updated) && !updated.review.enrolled) {
      updated = enrollInReview(updated, today);
    }

    const nextActivity =
      status !== 'todo'
        ? bumpActivityDay(currentState, today, {
            problemsTouched: !wasSolved && nowSolved ? 1 : status === 'attempted' && existing.status === 'todo' ? 1 : 0,
          })
        : currentState.activityDays[today];

    const nextState: UserState = {
      ...currentState,
      progress: { ...currentState.progress, [problemId]: updated },
      activityDays: nextActivity
        ? { ...currentState.activityDays, [today]: nextActivity }
        : currentState.activityDays,
    };
    nextState.unlockedAchievements = evaluateAchievements(nextState);

    set({ state: nextState });
    void activeAdapter?.saveProblem(updated);
    if (nextActivity) void activeAdapter?.saveEntity('activityDay', nextActivity);
    notifyOtherTabs();
  },

  toggleBookmark: (problemId) => {
    const currentState = get().state;
    const nowIso = new Date().toISOString();
    const today = toLocalDateString();
    const existing = currentState.progress[problemId] ?? defaultProgress(problemId, currentState.deviceId);
    let updated: ProblemProgress = {
      ...existing,
      bookmarked: !existing.bookmarked,
      updatedAt: nowIso,
    };
    if (updated.bookmarked && !updated.review.enrolled) {
      updated = enrollInReview(updated, today);
    }
    const nextState: UserState = {
      ...currentState,
      progress: { ...currentState.progress, [problemId]: updated },
    };
    set({ state: nextState });
    void activeAdapter?.saveProblem(updated);
    notifyOtherTabs();
  },

  updateProblemMeta: (problemId, patch) => {
    const currentState = get().state;
    const nowIso = new Date().toISOString();
    const existing = currentState.progress[problemId] ?? defaultProgress(problemId, currentState.deviceId);
    let updated: ProblemProgress = {
      ...existing,
      ...patch,
      dpStages: patch.dpStages
        ? ({ ...(existing.dpStages ?? { recursion: false, memoization: false, tabulation: false, spaceOpt: false }), ...patch.dpStages } as DpStages)
        : existing.dpStages,
      updatedAt: nowIso,
    };
    if (shouldAutoEnrollReview(updated) && !updated.review.enrolled) {
      updated = enrollInReview(updated, toLocalDateString());
    }
    set({
      state: {
        ...currentState,
        progress: { ...currentState.progress, [problemId]: updated },
      },
    });
    void activeAdapter?.saveProblem(updated);
    notifyOtherTabs();
  },

  addProblemTime: (problemId, deltaSec) => {
    if (deltaSec <= 0) return;
    const currentState = get().state;
    const nowIso = new Date().toISOString();
    const today = toLocalDateString();
    const existing = currentState.progress[problemId] ?? defaultProgress(problemId, currentState.deviceId);
    let updated: ProblemProgress = {
      ...existing,
      timeSpentSec: existing.timeSpentSec + deltaSec,
      firstAttemptAt: existing.firstAttemptAt ?? nowIso,
      updatedAt: nowIso,
    };
    if (updated.timeSpentSec > 1800 && !updated.review.enrolled) {
      updated = enrollInReview(updated, today);
    }
    set({
      state: {
        ...currentState,
        progress: { ...currentState.progress, [problemId]: updated },
      },
    });
    void activeAdapter?.saveProblem(updated);
    notifyOtherTabs();
  },

  bulkMarkStepMandatory: (step, problemIds) => {
    const currentState = get().state;
    const snapshot: Record<string, ProblemProgress | undefined> = {};
    const nowIso = new Date().toISOString();
    const today = toLocalDateString();
    const nextProgress = { ...currentState.progress };
    const changed: ProblemProgress[] = [];

    for (const id of problemIds) {
      const p = PROBLEMS_BY_ID[id];
      if (!p || p.req !== 'M') continue;
      snapshot[id] = currentState.progress[id];
      const existing = currentState.progress[id] ?? defaultProgress(id, currentState.deviceId);
      if (isSolvedStatus(existing.status)) continue;
      const updated: ProblemProgress = {
        ...existing,
        status: 'solved',
        attempts: Math.max(1, existing.attempts),
        firstAttemptAt: existing.firstAttemptAt ?? nowIso,
        solvedAt: existing.solvedAt ?? nowIso,
        updatedAt: nowIso,
      };
      nextProgress[id] = updated;
      changed.push(updated);
    }

    if (changed.length === 0) return;

    const activity = bumpActivityDay(currentState, today, { problemsTouched: changed.length });
    const nextState: UserState = {
      ...currentState,
      progress: nextProgress,
      activityDays: { ...currentState.activityDays, [today]: activity },
    };
    nextState.unlockedAchievements = evaluateAchievements(nextState);

    set({ state: nextState });
    void activeAdapter?.saveMany(changed);
    void activeAdapter?.saveEntity('activityDay', activity);
    notifyOtherTabs();

    get().addToast({
      title: `Marked ${changed.length} mandatory problems done in Step ${step}`,
      variant: 'success',
      undoAction: () => {
        const cur = get().state;
        const reverted = { ...cur.progress };
        const toSave: ProblemProgress[] = [];
        for (const [id, prev] of Object.entries(snapshot)) {
          if (prev) {
            reverted[id] = prev;
            toSave.push(prev);
          } else {
            const reset = defaultProgress(id, cur.deviceId);
            reverted[id] = reset;
            toSave.push(reset);
          }
        }
        set({ state: { ...cur, progress: reverted } });
        void activeAdapter?.saveMany(toSave);
        notifyOtherTabs();
      },
    });
  },

  bulkClearStep: (step, problemIds) => {
    const currentState = get().state;
    const snapshot: Record<string, ProblemProgress> = {};
    const nextProgress = { ...currentState.progress };
    const cleared: ProblemProgress[] = [];

    for (const id of problemIds) {
      const existing = currentState.progress[id];
      if (!existing || existing.status === 'todo') continue;
      snapshot[id] = existing;
      const reset = defaultProgress(id, currentState.deviceId);
      nextProgress[id] = reset;
      cleared.push(reset);
    }

    if (cleared.length === 0) return;

    set({ state: { ...currentState, progress: nextProgress } });
    void activeAdapter?.saveMany(cleared);
    notifyOtherTabs();

    get().addToast({
      title: `Cleared progress for ${cleared.length} problems in Step ${step}`,
      variant: 'warning',
      undoAction: () => {
        const cur = get().state;
        const restored = { ...cur.progress, ...snapshot };
        set({ state: { ...cur, progress: restored } });
        void activeAdapter?.saveMany(Object.values(snapshot));
        notifyOtherTabs();
      },
    });
  },

  saveNote: (problemId, patch) => {
    const currentState = get().state;
    const existing: ProblemNote = currentState.notes[problemId] ?? {
      problemId,
      noteMd: '',
      solutionCode: '',
      solutionLang: 'java',
      githubUrl: '',
      updatedAt: new Date().toISOString(),
    };
    const updated: ProblemNote = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    set({
      state: {
        ...currentState,
        notes: { ...currentState.notes, [problemId]: updated },
      },
    });
    void activeAdapter?.saveEntity('note', updated);
    notifyOtherTabs();
  },

  enrollReview: (problemId) => {
    const currentState = get().state;
    const existing = currentState.progress[problemId] ?? defaultProgress(problemId, currentState.deviceId);
    const updated = {
      ...enrollInReview(existing),
      updatedAt: new Date().toISOString(),
    };
    set({
      state: {
        ...currentState,
        progress: { ...currentState.progress, [problemId]: updated },
      },
    });
    void activeAdapter?.saveProblem(updated);
    notifyOtherTabs();
  },

  unenrollReview: (problemId) => {
    const currentState = get().state;
    const existing = currentState.progress[problemId];
    if (!existing) return;
    const updated = {
      ...unenrollFromReview(existing),
      updatedAt: new Date().toISOString(),
    };
    set({
      state: {
        ...currentState,
        progress: { ...currentState.progress, [problemId]: updated },
      },
    });
    void activeAdapter?.saveProblem(updated);
    notifyOtherTabs();
  },

  completeReview: (problemId, outcome) => {
    const currentState = get().state;
    const existing = currentState.progress[problemId] ?? defaultProgress(problemId, currentState.deviceId);
    const today = toLocalDateString();
    const updated = recordReviewOutcome(existing, outcome, today);
    const activity = bumpActivityDay(currentState, today, { reviewsCompleted: 1 });
    const nextState: UserState = {
      ...currentState,
      progress: { ...currentState.progress, [problemId]: updated },
      activityDays: { ...currentState.activityDays, [today]: activity },
    };
    nextState.unlockedAchievements = evaluateAchievements(nextState);

    set({ state: nextState });
    void activeAdapter?.saveProblem(updated);
    void activeAdapter?.saveEntity('activityDay', activity);
    const latestReviewEvent = updated.review.history[updated.review.history.length - 1];
    if (latestReviewEvent) {
      void activeAdapter?.saveReviewEvent(problemId, latestReviewEvent);
    }
    notifyOtherTabs();
  },

  resetReview: (problemId) => {
    const currentState = get().state;
    const existing = currentState.progress[problemId];
    if (!existing) return;
    const updated = resetReviewCycle(existing);
    set({
      state: {
        ...currentState,
        progress: { ...currentState.progress, [problemId]: updated },
      },
    });
    void activeAdapter?.saveProblem(updated);
    notifyOtherTabs();
  },

  updatePlan: (patch) => {
    const currentState = get().state;
    const updated: PlanState = { ...currentState.plan, ...patch };
    set({ state: { ...currentState, plan: updated } });
    void activeAdapter?.saveEntity('plan', updated);
    notifyOtherTabs();
  },

  toggleDailyTask: (day, taskId) => {
    const currentState = get().state;
    const dayMap = currentState.plan.dailyTasksDone[day] ?? {};
    const updatedPlan: PlanState = {
      ...currentState.plan,
      dailyTasksDone: {
        ...currentState.plan.dailyTasksDone,
        [day]: { ...dayMap, [taskId]: !dayMap[taskId] },
      },
    };
    set({ state: { ...currentState, plan: updatedPlan } });
    void activeAdapter?.saveEntity('plan', updatedPlan);
    notifyOtherTabs();
  },

  toggleMaintenanceMode: () => {
    const currentState = get().state;
    const nextMode = !currentState.plan.maintenanceMode;
    const updatedPlan: PlanState = {
      ...currentState.plan,
      maintenanceMode: nextMode,
    };
    set({ state: { ...currentState, plan: updatedPlan } });
    void activeAdapter?.saveEntity('plan', updatedPlan);
    notifyOtherTabs();
  },

  logStudyMinutes: (day, deltaMinutes, maintenanceDone) => {
    const currentState = get().state;
    const activity = bumpActivityDay(currentState, day, {
      minutes: deltaMinutes,
      maintenanceDone,
    });
    const nextState: UserState = {
      ...currentState,
      activityDays: { ...currentState.activityDays, [day]: activity },
    };
    nextState.unlockedAchievements = evaluateAchievements(nextState);
    set({ state: nextState });
    void activeAdapter?.saveEntity('activityDay', activity);
    notifyOtherTabs();
  },

  upsertContest: (contest) => {
    const currentState = get().state;
    const exists = currentState.contests.some((c) => c.id === contest.id);
    const nextContests = exists
      ? currentState.contests.map((c) => (c.id === contest.id ? contest : c))
      : [contest, ...currentState.contests];
    const nextState: UserState = { ...currentState, contests: nextContests };
    nextState.unlockedAchievements = evaluateAchievements(nextState);
    set({ state: nextState });
    void activeAdapter?.saveEntity('contest', contest);
    notifyOtherTabs();
  },

  upsertContests: (contests) => {
    if (contests.length === 0) return;
    const currentState = get().state;
    const incomingById = new Map<string, ContestEntry>();
    for (const c of contests) {
      incomingById.set(c.id, c);
    }
    const deduped = Array.from(incomingById.values());
    const existingIds = new Set(currentState.contests.map((c) => c.id));
    const updatedExisting = currentState.contests.map((c) => incomingById.get(c.id) ?? c);
    const newlyAdded = deduped.filter((c) => !existingIds.has(c.id));
    const nextContests = [...newlyAdded.reverse(), ...updatedExisting];
    const nextState: UserState = { ...currentState, contests: nextContests };
    nextState.unlockedAchievements = evaluateAchievements(nextState);
    set({ state: nextState });
    void activeAdapter?.saveContests(deduped);
    notifyOtherTabs();
  },

  deleteContest: (id) => {
    const currentState = get().state;
    set({
      state: {
        ...currentState,
        contests: currentState.contests.filter((c) => c.id !== id),
      },
    });
    void activeAdapter?.deleteEntity('contest', id);
    notifyOtherTabs();
  },

  upsertLab: (dsKey, patch) => {
    const currentState = get().state;
    const existing: LabProgress = currentState.lab[dsKey] ?? {
      dsKey,
      implemented: false,
      dryRun: false,
      fromMemory: false,
      githubUrl: '',
      notes: '',
      updatedAt: new Date().toISOString(),
    };
    const updated: LabProgress = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const nextState: UserState = {
      ...currentState,
      lab: { ...currentState.lab, [dsKey]: updated },
    };
    nextState.unlockedAchievements = evaluateAchievements(nextState);
    set({ state: nextState });
    void activeAdapter?.saveEntity('lab', updated);
    notifyOtherTabs();
  },

  addAssessment: (result) => {
    const currentState = get().state;
    set({
      state: {
        ...currentState,
        assessments: [result, ...currentState.assessments],
      },
    });
    void activeAdapter?.saveEntity('assessment', result);
    notifyOtherTabs();
  },

  deleteAssessment: (id) => {
    const currentState = get().state;
    set({
      state: {
        ...currentState,
        assessments: currentState.assessments.filter((a) => a.id !== id),
      },
    });
    void activeAdapter?.deleteEntity('assessment', id);
    notifyOtherTabs();
  },

  addMockInterview: (mock) => {
    const currentState = get().state;
    set({
      state: {
        ...currentState,
        mocks: [mock, ...currentState.mocks],
      },
    });
    void activeAdapter?.saveEntity('mock', mock);
    notifyOtherTabs();
  },

  deleteMockInterview: (id) => {
    const currentState = get().state;
    set({
      state: {
        ...currentState,
        mocks: currentState.mocks.filter((m) => m.id !== id),
      },
    });
    void activeAdapter?.deleteEntity('mock', id);
    notifyOtherTabs();
  },

  setChecklistOverride: (key, checked) => {
    const currentState = get().state;
    const next = { ...currentState.checklistOverrides };
    if (checked === undefined) {
      delete next[key];
    } else {
      next[key] = checked;
    }
    set({ state: { ...currentState, checklistOverrides: next } });
    void activeAdapter?.saveEntity('checklistOverride', { key, checked });
    notifyOtherTabs();
  },

  updateProfile: (patch) => {
    const currentState = get().state;
    const updated: ProfileMeta = { ...currentState.profile, ...patch };
    set({ state: { ...currentState, profile: updated } });
    void activeAdapter?.saveEntity('profile', updated);
    notifyOtherTabs();
  },

  updateSettings: (patch) => {
    const currentState = get().state;
    const updated: UserSettings = { ...currentState.settings, ...patch };
    set({ state: { ...currentState, settings: updated } });
    void activeAdapter?.saveSettings(updated);
    notifyOtherTabs();
  },

  markProblemsSolved: (problemIds, solvedAtByProblemId) => {
    const currentState = get().state;
    const fallbackNow = new Date().toISOString();
    const nextProgress = { ...currentState.progress };
    const changed: ProblemProgress[] = [];

    for (const id of problemIds) {
      if (!PROBLEMS_BY_ID[id]) continue;
      const existing = currentState.progress[id] ?? defaultProgress(id, currentState.deviceId);
      if (isSolvedStatus(existing.status)) continue;
      const solvedIso = solvedAtByProblemId?.[id] ?? fallbackNow;
      const updated: ProblemProgress = {
        ...existing,
        status: 'solved',
        attempts: Math.max(1, existing.attempts),
        firstAttemptAt: existing.firstAttemptAt ?? solvedIso,
        solvedAt: existing.solvedAt ?? solvedIso,
        updatedAt: fallbackNow,
      };
      nextProgress[id] = updated;
      changed.push(updated);
    }

    if (changed.length > 0) {
      const nextState: UserState = { ...currentState, progress: nextProgress };
      nextState.unlockedAchievements = evaluateAchievements(nextState);
      set({ state: nextState });
      void activeAdapter?.saveMany(changed);
      notifyOtherTabs();
    }
    return changed.length;
  },

  markCfProblemsSolved: (cfProblemIds) => {
    return get().markProblemsSolved(cfProblemIds);
  },

  exportBundle: async () => {
    if (activeAdapter) {
      return activeAdapter.exportAll();
    }
    return createExportBundle(get().state);
  },

  importBundle: async (rawJson, mode) => {
    const parsed = JSON.parse(rawJson) as unknown;
    const { exportBundleSchema } = await import('@/lib/storage/migrations');
    const validated = exportBundleSchema.parse(parsed) as ExportBundle;
    if (!activeAdapter) throw new Error('Storage adapter unavailable');
    const next = await activeAdapter.importAll(validated, mode);
    set({ state: next });
    notifyOtherTabs();
  },

  resetAllProgress: async () => {
    await activeAdapter?.wipe();
    const fresh = createDefaultUserState();
    set({ state: fresh });
    notifyOtherTabs();
  },

  flushSync: async () => {
    if (!activeAdapter) return;
    await activeAdapter.flushQueue();
  },

  resolveGuestMerge: async (choice) => {
    const pending = get().pendingGuestMerge;
    if (!pending || !activeAdapter) {
      set({ pendingGuestMerge: null });
      return;
    }

    const { guestState } = pending;
    if (choice === 'merge') {
      const merged = mergeUserStates(get().state, guestState);
      await activeAdapter.importAll(createExportBundle(merged), 'replace');
      set({ state: merged, pendingGuestMerge: null });
      get().addToast({
        title: 'Guest progress merged into your account',
        variant: 'success',
      });
    } else if (choice === 'replace') {
      await activeAdapter.importAll(createExportBundle(guestState), 'replace');
      set({ state: guestState, pendingGuestMerge: null });
      get().addToast({
        title: 'Account data replaced with device progress',
        variant: 'success',
      });
    } else {
      set({ pendingGuestMerge: null });
    }
  },

  signOut: async (clearLocalOnSignOut) => {
    clearAuthRecoveryHooks();
    const sb = getSupabaseClient();
    if (clearLocalOnSignOut && activeAdapter) {
      // Only clear browser-side cache — never wipe remote Supabase account data on sign-out
      await activeAdapter.wipeLocalOnly();
    } else if (activeAdapter) {
      await activeAdapter.flushQueue();
    }
    if (sb) {
      await sb.auth.signOut();
    }
    const adapter = createAdapter('guest', set);
    const loaded = await adapter.loadLocal();
    set({
      authUser: null,
      state: loaded,
      syncStatus: 'local',
      pendingGuestMerge: null,
    });
  },
}));
