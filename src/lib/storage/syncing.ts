import type { LocalStorageAdapter } from '@/lib/storage/local';
import { mergeUserStates } from '@/lib/storage/stateHelpers';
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
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  destroy() {
    if (this.batchTimer) clearTimeout(this.batchTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('beforeunload', this.handleFlushOnExit);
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
    if (options?.isBarrier) {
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
      this.emit('syncing');
      const remoteState = await this.remote.load();
      const latestLocal = await this.local.load();
      if (isRemoteStateEmpty(remoteState)) {
        this.emit('synced');
        return { state: latestLocal, changed: false };
      }

      const merged = mergeUserStates(latestLocal, remoteState);
      const changed = !isDeepEqual(latestLocal, merged);
      if (changed) {
        await this.local.writeAll(merged);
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
    this.enqueue(() => this.remote!.saveProblem(p), {
      coalesceKey: `problem:${p.problemId}`,
    });
  }

  async saveMany(ps: ProblemProgress[]): Promise<void> {
    if (ps.length === 0) return;
    await this.local.saveMany(ps);
    if (ps.length === 1) {
      const p = ps[0]!;
      this.enqueue(() => this.remote!.saveMany([p]), {
        coalesceKey: `problem:${p.problemId}`,
      });
      return;
    }
    const keys = new Set(ps.map((p) => `problem:${p.problemId}`));
    this.enqueue(() => this.remote!.saveMany(ps), { supersedingKeys: keys });
  }

  async saveContests(contests: ContestEntry[]): Promise<void> {
    if (contests.length === 0) return;
    await this.local.saveContests(contests);
    if (!this.remote) {
      this.emit('local');
      return;
    }
    const runBatch = async () => {
      if (this.remote!.saveContests) {
        await this.remote!.saveContests(contests);
      } else {
        await Promise.all(contests.map((c) => this.remote!.saveEntity('contest', c)));
      }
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
    this.enqueue(() => this.remote!.saveSettings(s), {
      coalesceKey: 'settings',
    });
  }

  async saveReviewEvent(problemId: string, entry: ReviewHistoryEntry): Promise<void> {
    if (!this.remote?.saveReviewEvent) return;
    this.enqueue(() => this.remote!.saveReviewEvent!(problemId, entry));
  }

  async saveEntity(kind: EntityKind, e: unknown): Promise<void> {
    await this.local.saveEntity(kind, e);
    this.enqueue(() => this.remote!.saveEntity(kind, e), {
      coalesceKey: getEntityCoalesceKey(kind, e),
    });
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

  async wipe(): Promise<void> {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.queue = this.flushing && this.queue.length > 0 ? [this.queue[0]!] : [];
    await this.local.wipe();
    if (this.remote) {
      await this.remote.wipe();
    }
  }
}
