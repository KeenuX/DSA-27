import type { LocalStorageAdapter } from '@/lib/storage/local';
import { mergeProfiles, mergeUserStates } from '@/lib/storage/stateHelpers';
import type { StorageAdapter } from '@/lib/storage/StorageAdapter';
import type {
  AssessmentResult,
  ContestEntry,
  EntityKind,
  ExportBundle,
  LabProgress,
  MockInterview,
  ProblemNote,
  ProblemProgress,
  ReviewHistoryEntry,
  StudyLogEntry,
  SyncStatus,
  UserSettings,
  UserState,
} from '@/types';

interface QueuedOp {
  id: string;
  coalesceKey?: string;
  isBarrier?: boolean;
  run: () => Promise<void>;
  attempts: number;
}

type BatchContestAdapter = StorageAdapter & {
  saveContests?: (contests: ContestEntry[]) => Promise<void>;
  saveReviewEvent?: (problemId: string, entry: ReviewHistoryEntry) => Promise<void>;
};

function getEntityCoalesceKey(kind: EntityKind, e: unknown): string {
  switch (kind) {
    case 'note':
      return `entity:note:${(e as ProblemNote).problemId}`;
    case 'contest':
      return `entity:contest:${(e as ContestEntry).id}`;
    case 'lab':
      return `entity:lab:${(e as LabProgress).dsKey}`;
    case 'assessment':
      return `entity:assessment:${(e as AssessmentResult).id}`;
    case 'mock':
      return `entity:mock:${(e as MockInterview).id}`;
    case 'checklistOverride':
      return `entity:checklistOverride:${(e as { key: string }).key}`;
    case 'activityDay':
      return `entity:activityDay:${(e as StudyLogEntry).day}`;
    case 'plan':
      return 'entity:plan';
    case 'profile':
      return 'entity:profile';
  }
}

function isRemoteStateEmpty(s: UserState): boolean {
  return (
    Object.keys(s.progress).length === 0 &&
    Object.keys(s.notes).length === 0 &&
    s.contests.length === 0 &&
    Object.keys(s.lab).length === 0 &&
    s.assessments.length === 0 &&
    s.mocks.length === 0 &&
    Object.keys(s.checklistOverrides).length === 0 &&
    Object.keys(s.activityDays).length === 0 &&
    Object.keys(s.unlockedAchievements).length === 0 &&
    !s.profile.username &&
    !s.profile.lcUsername &&
    !s.profile.cfHandle &&
    s.profile.lcTotalSolved === 0 &&
    s.profile.lcContestsCount === 0 &&
    s.profile.cfRating === 0 &&
    s.plan.plan === 'beginner' &&
    !s.plan.maintenanceMode
  );
}

function isDeepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (typeof a !== 'object') return false;

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!isDeepEqual(a[i], b[i])) return false;
    }
    return true;
  }

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA).filter((k) => objA[k] !== undefined);
  const keysB = Object.keys(objB).filter((k) => objB[k] !== undefined);
  if (keysA.length !== keysB.length) return false;

  for (const k of keysA) {
    if (!(k in objB) || !isDeepEqual(objA[k], objB[k])) return false;
  }
  return true;
}

function isNonRetryableSyncError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; code?: string };
  if (typeof e.status === 'number' && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) {
    return true;
  }
  // Postgres input/constraint errors that will never succeed on retry
  if (typeof e.code === 'string' && /^(22|23|42)/.test(e.code)) {
    return true;
  }
  return false;
}

export class SyncingAdapter implements StorageAdapter {
  /** Batch cloud writes every 2.5 minutes (local storage stays immediate). */
  private static readonly SYNC_INTERVAL_MS = 2.5 * 60 * 1000;
  private static readonly MAX_ATTEMPTS = 3;

  private readonly local: LocalStorageAdapter;
  private readonly remote: BatchContestAdapter | null;
  private readonly onStatusChange?: (status: SyncStatus) => void;
  private queue: QueuedOp[] = [];
  private flushing = false;
  private batchTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    local: LocalStorageAdapter,
    remote: BatchContestAdapter | null,
    onStatusChange?: (status: SyncStatus) => void
  ) {
    this.local = local;
    this.remote = remote;
    this.onStatusChange = onStatusChange;

    if (typeof window !== 'undefined' && this.remote) {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('beforeunload', this.handleFlushOnExit);
      window.addEventListener('pagehide', this.handleFlushOnExit);
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  destroy() {
    if (this.batchTimer) clearTimeout(this.batchTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('beforeunload', this.handleFlushOnExit);
      window.removeEventListener('pagehide', this.handleFlushOnExit);
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.local.destroy();
  }

  private handleOnline = () => {
    void this.flushQueue();
  };

  private handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden' && this.queue.length > 0) {
      void this.flushQueue();
    }
  };

  private handleFlushOnExit = () => {
    if (this.queue.length > 0) {
      void this.flushQueue();
    }
  };

  private scheduleBatchFlush() {
    if (this.batchTimer) return;
    this.batchTimer = setTimeout(() => {
      this.batchTimer = null;
      void this.flushQueue();
    }, SyncingAdapter.SYNC_INTERVAL_MS);
  }

  private emit(status: SyncStatus) {
    this.onStatusChange?.(status);
  }

  private enqueue(
    op: () => Promise<void>,
    options?: {
      coalesceKey?: string;
      supersedingKeys?: Set<string>;
      isBarrier?: boolean;
      immediate?: boolean;
    }
  ) {
    if (!this.remote) {
      this.emit('local');
      return;
    }

    let lastBarrierIdx = -1;
    for (let i = this.queue.length - 1; i >= 0; i--) {
      if (this.queue[i]!.isBarrier) {
        lastBarrierIdx = i;
        break;
      }
    }
    const searchFrom = Math.max(this.flushing ? 1 : 0, lastBarrierIdx + 1);

    if (options?.coalesceKey || (options?.supersedingKeys && options.supersedingKeys.size > 0)) {
      const targetKey = options.coalesceKey;
      const superseding = options.supersedingKeys;
      for (let i = this.queue.length - 1; i >= searchFrom; i--) {
        const existingKey = this.queue[i]!.coalesceKey;
        if (!existingKey) continue;
        if (existingKey === targetKey || superseding?.has(existingKey)) {
          this.queue.splice(i, 1);
        }
      }
    }

    this.queue.push({
      id: Math.random().toString(36).slice(2),
      coalesceKey: options?.coalesceKey,
      isBarrier: options?.isBarrier,
      run: op,
      attempts: 0,
    });
    if (options?.isBarrier || options?.immediate) {
      if (this.batchTimer) {
        clearTimeout(this.batchTimer);
        this.batchTimer = null;
      }
      void this.flushQueue();
    } else {
      this.scheduleBatchFlush();
    }
  }

  async flushQueue(): Promise<void> {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
    if (!this.remote) {
      this.emit('local');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.emit('offline');
      return;
    }
    if (this.flushing || this.queue.length === 0) {
      if (this.queue.length === 0) this.emit('synced');
      return;
    }

    this.flushing = true;
    this.emit('syncing');

    while (this.queue.length > 0) {
      const next = this.queue[0]!;
      try {
        await next.run();
        this.queue.shift();
      } catch (err) {
        next.attempts += 1;
        // Stop infinite retry loops on permanent 4xx/schema errors or after MAX_ATTEMPTS
        if (isNonRetryableSyncError(err) || next.attempts >= SyncingAdapter.MAX_ATTEMPTS) {
          this.queue.shift();
          this.emit('error');
          if (process.env.NODE_ENV !== 'production') {
            console.warn('[SyncingAdapter] Dropped failed sync op to prevent retry loop:', err);
          }
          continue;
        }
        this.flushing = false;
        const backoffMs = Math.min(30000, 1000 * 2 ** Math.min(next.attempts, 5));
        this.emit(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
        if (this.retryTimer) clearTimeout(this.retryTimer);
        this.retryTimer = setTimeout(() => void this.flushQueue(), backoffMs);
        return;
      }
    }

    this.flushing = false;
    this.emit('synced');
  }

  async loadLocal(forceReload = false): Promise<UserState> {
    const localState = await this.local.load(forceReload);
    if (!this.remote) {
      this.emit('local');
    }
    return localState;
  }

  async syncRemote(): Promise<{ state: UserState; changed: boolean }> {
    const localState = await this.local.load();
    if (!this.remote) {
      this.emit('local');
      return { state: localState, changed: false };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.emit('offline');
      return { state: localState, changed: false };
    }
    try {
      // Flush any unsent in-memory edits before pulling remote so stale server state cannot win
      if (this.queue.length > 0) {
        await this.flushQueue();
      }
      this.emit('syncing');
      const remoteState = await this.remote.load();
      const latestLocal = await this.local.load();
      const dirty = this.local.getDirtyKeys();

      if (isRemoteStateEmpty(remoteState)) {
        const pushPromises: Array<Promise<void>> = [];
        if (dirty.profile && (latestLocal.profile.lcUsername || latestLocal.profile.cfHandle || latestLocal.profile.username)) {
          const at = dirty.profile;
          pushPromises.push(
            this.remote.saveEntity('profile', latestLocal.profile).then(() => {
              this.local.clearDirty('profile', at);
            })
          );
        }
        if (dirty.plan) {
          const at = dirty.plan;
          pushPromises.push(
            this.remote.saveEntity('plan', latestLocal.plan).then(() => {
              this.local.clearDirty('plan', at);
            })
          );
        }
        if (dirty.settings) {
          const at = dirty.settings;
          pushPromises.push(
            this.remote.saveSettings(latestLocal.settings).then(() => {
              this.local.clearDirty('settings', at);
            })
          );
        }
        if (dirty.progress) {
          const unsyncedProgress = Object.values(latestLocal.progress);
          if (unsyncedProgress.length > 0) {
            const at = dirty.progress;
            pushPromises.push(
              this.remote.saveMany(unsyncedProgress).then(() => {
                this.local.clearDirty('progress', at);
              })
            );
          }
        }
        if (dirty.contests && latestLocal.contests.length > 0) {
          const at = dirty.contests;
          const saveBatch = this.remote.saveContests
            ? this.remote.saveContests(latestLocal.contests)
            : Promise.all(latestLocal.contests.map((c) => this.remote!.saveEntity('contest', c))).then(() => undefined);
          pushPromises.push(
            saveBatch.then(() => {
              this.local.clearDirty('contests', at);
            })
          );
        }
        if (pushPromises.length > 0) {
          await Promise.allSettled(pushPromises);
        }
        this.emit('synced');
        return { state: latestLocal, changed: false };
      }

      const baseMerged = mergeUserStates(latestLocal, remoteState);

      // Preserve dirty local singletons and push them back to Supabase;
      // when NOT dirty, trust remote (so intentional clears on another device propagate),
      // while retaining extended 0002 columns locally if the remote schema lacks them.
      let resolvedProfile = baseMerged.profile;
      const pushOps: Array<() => Promise<void>> = [];

      if (dirty.profile) {
        resolvedProfile = mergeProfiles(remoteState.profile, latestLocal.profile);
        const at = dirty.profile;
        const snapshot = resolvedProfile;
        pushOps.push(async () => {
          await this.remote!.saveEntity('profile', snapshot);
          this.local.clearDirty('profile', at);
        });
      } else {
        const remoteProfile = remoteState.profile;
        const localProfile = latestLocal.profile;
        const sameLc =
          Boolean(remoteProfile.lcUsername.trim()) &&
          remoteProfile.lcUsername.trim().toLowerCase() === localProfile.lcUsername.trim().toLowerCase();
        const sameCf =
          Boolean(remoteProfile.cfHandle.trim()) &&
          remoteProfile.cfHandle.trim().toLowerCase() === localProfile.cfHandle.trim().toLowerCase();

        resolvedProfile = {
          ...remoteProfile,
          lcEasySolved: remoteProfile.lcEasySolved ?? (sameLc ? localProfile.lcEasySolved : undefined),
          lcMediumSolved: remoteProfile.lcMediumSolved ?? (sameLc ? localProfile.lcMediumSolved : undefined),
          lcHardSolved: remoteProfile.lcHardSolved ?? (sameLc ? localProfile.lcHardSolved : undefined),
          lcRating: remoteProfile.lcRating ?? (sameLc ? localProfile.lcRating : undefined),
          lastLcSyncedAt: remoteProfile.lastLcSyncedAt ?? (sameLc ? localProfile.lastLcSyncedAt : undefined),
          cfMaxRating: remoteProfile.cfMaxRating ?? (sameCf ? localProfile.cfMaxRating : undefined),
          cfRank: remoteProfile.cfRank ?? (sameCf ? localProfile.cfRank : undefined),
          lastCfSyncedAt: remoteProfile.lastCfSyncedAt ?? (sameCf ? localProfile.lastCfSyncedAt : undefined),
          lastSyncedAt: remoteProfile.lastSyncedAt ?? ((sameLc || sameCf) ? localProfile.lastSyncedAt : undefined),
        };
      }

      const resolvedPlan = dirty.plan ? latestLocal.plan : remoteState.plan;
      if (dirty.plan) {
        const at = dirty.plan;
        const snapshot = resolvedPlan;
        pushOps.push(async () => {
          await this.remote!.saveEntity('plan', snapshot);
          this.local.clearDirty('plan', at);
        });
      }

      const resolvedSettings = dirty.settings ? latestLocal.settings : remoteState.settings;
      if (dirty.settings) {
        const at = dirty.settings;
        const snapshot = resolvedSettings;
        pushOps.push(async () => {
          await this.remote!.saveSettings(snapshot);
          this.local.clearDirty('settings', at);
        });
      }

      if (dirty.progress) {
        const at = dirty.progress;
        const toPush = Object.values(baseMerged.progress).filter((p) => {
          const remoteP = remoteState.progress[p.problemId];
          return !remoteP || p.updatedAt > remoteP.updatedAt;
        });
        if (toPush.length > 0) {
          pushOps.push(async () => {
            await this.remote!.saveMany(toPush);
            this.local.clearDirty('progress', at);
          });
        } else {
          this.local.clearDirty('progress', at);
        }
      }

      if (dirty.contests) {
        const at = dirty.contests;
        const remoteById = new Map(remoteState.contests.map((c) => [c.id, c]));
        const toPush = baseMerged.contests.filter((c) => {
          const remoteC = remoteById.get(c.id);
          return !remoteC || c.updatedAt > remoteC.updatedAt;
        });
        if (toPush.length > 0) {
          pushOps.push(async () => {
            if (this.remote!.saveContests) {
              await this.remote!.saveContests(toPush);
            } else {
              await Promise.all(toPush.map((c) => this.remote!.saveEntity('contest', c)));
            }
            this.local.clearDirty('contests', at);
          });
        } else {
          this.local.clearDirty('contests', at);
        }
      }

      const merged: UserState = {
        ...baseMerged,
        plan: resolvedPlan,
        profile: resolvedProfile,
        settings: resolvedSettings,
      };

      const changed = !isDeepEqual(latestLocal, merged);
      if (changed) {
        await this.local.writeAll(merged);
      }

      if (pushOps.length > 0) {
        await Promise.allSettled(pushOps.map((fn) => fn()));
      }

      this.emit('synced');
      return { state: changed ? merged : latestLocal, changed };
    } catch {
      this.emit('offline');
      return { state: await this.local.load(), changed: false };
    }
  }

  async load(): Promise<UserState> {
    const localState = await this.loadLocal();
    if (!this.remote) {
      return localState;
    }
    const res = await this.syncRemote();
    return res.state;
  }

  async saveProblem(p: ProblemProgress): Promise<void> {
    await this.local.saveProblem(p);
    if (!this.remote) {
      this.emit('local');
      return;
    }
    const at = Date.now();
    this.local.markDirty('progress', at);
    this.enqueue(
      async () => {
        await this.remote!.saveProblem(p);
        this.local.clearDirty('progress', at);
      },
      { coalesceKey: `problem:${p.problemId}` }
    );
  }

  async saveMany(ps: ProblemProgress[]): Promise<void> {
    if (ps.length === 0) return;
    await this.local.saveMany(ps);
    if (!this.remote) {
      this.emit('local');
      return;
    }
    const at = Date.now();
    this.local.markDirty('progress', at);
    if (ps.length === 1) {
      const p = ps[0]!;
      this.enqueue(
        async () => {
          await this.remote!.saveMany([p]);
          this.local.clearDirty('progress', at);
        },
        { coalesceKey: `problem:${p.problemId}` }
      );
      return;
    }
    const keys = new Set(ps.map((p) => `problem:${p.problemId}`));
    this.enqueue(
      async () => {
        await this.remote!.saveMany(ps);
        this.local.clearDirty('progress', at);
      },
      { supersedingKeys: keys }
    );
  }

  async saveContests(contests: ContestEntry[]): Promise<void> {
    if (contests.length === 0) return;
    await this.local.saveContests(contests);
    if (!this.remote) {
      this.emit('local');
      return;
    }
    const at = Date.now();
    this.local.markDirty('contests', at);
    const runBatch = async () => {
      if (this.remote!.saveContests) {
        await this.remote!.saveContests(contests);
      } else {
        await Promise.all(contests.map((c) => this.remote!.saveEntity('contest', c)));
      }
      this.local.clearDirty('contests', at);
    };
    if (contests.length === 1) {
      const c = contests[0]!;
      this.enqueue(runBatch, { coalesceKey: `entity:contest:${c.id}` });
      return;
    }
    const keys = new Set(contests.map((c) => `entity:contest:${c.id}`));
    this.enqueue(runBatch, { supersedingKeys: keys });
  }

  async saveSettings(s: UserSettings): Promise<void> {
    await this.local.saveSettings(s);
    if (!this.remote) {
      this.emit('local');
      return;
    }
    this.local.flushNow();
    const at = Date.now();
    this.local.markDirty('settings', at);
    this.enqueue(
      async () => {
        await this.remote!.saveSettings(s);
        this.local.clearDirty('settings', at);
      },
      { coalesceKey: 'settings', immediate: true }
    );
  }

  async saveReviewEvent(problemId: string, entry: ReviewHistoryEntry): Promise<void> {
    if (!this.remote?.saveReviewEvent) return;
    this.enqueue(() => this.remote!.saveReviewEvent!(problemId, entry));
  }

  async saveEntity(kind: EntityKind, e: unknown): Promise<void> {
    await this.local.saveEntity(kind, e);
    if (!this.remote) {
      this.emit('local');
      return;
    }
    const isImmediate = kind === 'profile' || kind === 'plan';
    const dirtyKey =
      kind === 'profile'
        ? 'profile'
        : kind === 'plan'
          ? 'plan'
          : kind === 'contest'
            ? 'contests'
            : null;
    if (isImmediate) {
      this.local.flushNow();
    }
    const at = Date.now();
    if (dirtyKey) {
      this.local.markDirty(dirtyKey, at);
    }
    this.enqueue(
      async () => {
        await this.remote!.saveEntity(kind, e);
        if (dirtyKey) {
          this.local.clearDirty(dirtyKey, at);
        }
      },
      {
        coalesceKey: getEntityCoalesceKey(kind, e),
        immediate: isImmediate,
      }
    );
  }

  async deleteEntity(kind: EntityKind, id: string): Promise<void> {
    await this.local.deleteEntity(kind, id);
    this.enqueue(() => this.remote!.deleteEntity(kind, id), {
      supersedingKeys: new Set([`entity:${kind}:${id}`]),
      isBarrier: true,
    });
  }

  async exportAll(): Promise<ExportBundle> {
    return this.local.exportAll();
  }

  async importAll(b: ExportBundle, mode: 'merge' | 'replace'): Promise<UserState> {
    const res = await this.local.importAll(b, mode);
    if (this.remote) {
      this.enqueue(
        async () => {
          await this.remote!.importAll(b, mode);
        },
        { isBarrier: true }
      );
    }
    return res;
  }

  async wipeLocalOnly(): Promise<void> {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.queue = this.flushing && this.queue.length > 0 ? [this.queue[0]!] : [];
    await this.local.wipe();
  }

  async wipe(): Promise<void> {
    await this.wipeLocalOnly();
    if (this.remote) {
      await this.remote.wipe();
    }
  }
}
