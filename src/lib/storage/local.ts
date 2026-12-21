import { idbClearNamespace, idbDel, idbGet, idbSet } from '@/lib/storage/idb';
import {
  createDefaultUserState,
  createExportBundle,
  mergeUserStates,
  migrateState,
  SCHEMA_VERSION,
} from '@/lib/storage/stateHelpers';
import type { StorageAdapter } from '@/lib/storage/StorageAdapter';
import type {
  AssessmentResult,
  ContestEntry,
  EntityKind,
  ExportBundle,
  LabProgress,
  MockInterview,
  PlanState,
  ProblemNote,
  ProblemProgress,
  ProfileMeta,
  StudyLogEntry,
  UserSettings,
  UserState,
} from '@/types';

const PREFIX = 'dsa27:v1';

export interface StorageWarningHandler {
  onQuotaExceeded?: (err: unknown) => void;
  onStorageUnavailable?: (err: unknown) => void;
}

export class LocalStorageAdapter implements StorageAdapter {
  private readonly namespace: string;
  private readonly idbPrefix: string;
  private memoryState: UserState | null = null;
  private pendingWrites = new Map<string, unknown>();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private warnings: StorageWarningHandler;

  constructor(userId: string = 'guest', warnings: StorageWarningHandler = {}) {
    this.namespace = `${PREFIX}:${userId}`;
    this.idbPrefix = `${this.namespace}:notes:`;
    this.warnings = warnings;
    if (typeof window !== 'undefined') {
      window.addEventListener('visibilitychange', this.handleFlush);
      window.addEventListener('beforeunload', this.handleFlush);
      window.addEventListener('pagehide', this.handleFlush);
    }
  }

  destroy() {
    this.flushNow();
    if (typeof window !== 'undefined') {
      window.removeEventListener('visibilitychange', this.handleFlush);
      window.removeEventListener('beforeunload', this.handleFlush);
      window.removeEventListener('pagehide', this.handleFlush);
    }
  }

  private key(section: string): string {
    return `${this.namespace}:${section}`;
  }

  private handleFlush = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      this.flushNow();
    } else if (typeof document === 'undefined' || document.visibilityState !== 'visible') {
      this.flushNow();
    }
  };

  private readLocal<T>(section: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(this.key(section));
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch (err) {
      this.warnings.onStorageUnavailable?.(err);
      return fallback;
    }
  }

  private queueWrite(section: string, data: unknown) {
    const k = this.key(section);
    this.pendingWrites.set(k, data);
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.flushNow();
    }, 350);
  }

  flushNow() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (typeof window === 'undefined') {
      this.pendingWrites.clear();
      return;
    }
    for (const [k, data] of this.pendingWrites.entries()) {
      let serialized: string;
      try {
        serialized = JSON.stringify(data);
      } catch {
        continue;
      }
      try {
        window.localStorage.setItem(k, serialized);
      } catch (err) {
        if (
          err instanceof Error &&
          (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')
        ) {
          this.warnings.onQuotaExceeded?.(err);
        } else {
          this.warnings.onStorageUnavailable?.(err);
        }
      }
    }
    this.pendingWrites.clear();
  }

  async load(forceReload = false): Promise<UserState> {
    if (this.memoryState && !forceReload) return this.memoryState;
    if (forceReload && this.pendingWrites.size > 0) {
      this.flushNow();
    }

    const defaults = createDefaultUserState();
    const meta = this.readLocal<{ schemaVersion?: number; deviceId?: string; unlockedAchievements?: Record<string, string> }>(
      'meta',
      {}
    );
    const progress = this.readLocal<Record<string, ProblemProgress>>('progress', {});
    const settings = this.readLocal<UserSettings>('settings', defaults.settings);
    const plan = this.readLocal<PlanState>('plan', defaults.plan);
    const contests = this.readLocal<ContestEntry[]>('contests', []);
    const lab = this.readLocal<Record<string, LabProgress>>('lab', {});
    const assessments = this.readLocal<AssessmentResult[]>('assessments', []);
    const mocks = this.readLocal<MockInterview[]>('mocks', []);
    const checklistOverrides = this.readLocal<Record<string, boolean>>('checklist', {});
    const activityDays = this.readLocal<Record<string, StudyLogEntry>>('activity', {});
    const profile = this.readLocal<ProfileMeta>('profile', defaults.profile);
    const notesIndex = this.readLocal<string[]>('notes_index', []);

    const notes: Record<string, ProblemNote> = {};
    await Promise.all(
      notesIndex.map(async (problemId) => {
        const note = await idbGet<ProblemNote>(`${this.idbPrefix}${problemId}`);
        if (note) notes[problemId] = note;
      })
    );

    const state = migrateState({
      schemaVersion: meta.schemaVersion ?? SCHEMA_VERSION,
      deviceId: meta.deviceId ?? defaults.deviceId,
      unlockedAchievements: meta.unlockedAchievements ?? {},
      progress,
      notes,
      contests,
      lab,
      assessments,
      mocks,
      checklistOverrides,
      activityDays,
      plan,
      profile,
      settings,
    });

    this.memoryState = state;
    return state;
  }

  private persistMeta(state: UserState) {
    this.queueWrite('meta', {
      schemaVersion: state.schemaVersion,
      deviceId: state.deviceId,
      unlockedAchievements: state.unlockedAchievements,
    });
  }

  async saveProblem(p: ProblemProgress): Promise<void> {
    const state = await this.load();
    state.progress[p.problemId] = p;
    this.queueWrite('progress', state.progress);
    this.persistMeta(state);
  }

  async saveMany(ps: ProblemProgress[]): Promise<void> {
    const state = await this.load();
    for (const p of ps) {
      state.progress[p.problemId] = p;
    }
    this.queueWrite('progress', state.progress);
    this.persistMeta(state);
  }

  async saveContests(contests: ContestEntry[]): Promise<void> {
    if (contests.length === 0) return;
    const state = await this.load();
    const byId = new Map<string, ContestEntry>();
    for (const c of contests) {
      byId.set(c.id, c);
    }
    const deduped = Array.from(byId.values());
    const existingIds = new Set(state.contests.map((c) => c.id));
    const updatedExisting = state.contests.map((c) => byId.get(c.id) ?? c);
    const newlyAdded = deduped.filter((c) => !existingIds.has(c.id));
    state.contests = [...newlyAdded.reverse(), ...updatedExisting];
    this.queueWrite('contests', state.contests);
    this.persistMeta(state);
  }

  async saveSettings(s: UserSettings): Promise<void> {
    const state = await this.load();
    state.settings = s;
    this.queueWrite('settings', s);
  }

  async saveEntity(kind: EntityKind, e: unknown): Promise<void> {
    const state = await this.load();
    switch (kind) {
      case 'note': {
        const note = e as ProblemNote;
        state.notes[note.problemId] = note;
        await idbSet(`${this.idbPrefix}${note.problemId}`, note);
        this.queueWrite('notes_index', Object.keys(state.notes));
        break;
      }
      case 'contest': {
        const contest = e as ContestEntry;
        const idx = state.contests.findIndex((c) => c.id === contest.id);
        if (idx >= 0) state.contests[idx] = contest;
        else state.contests.unshift(contest);
        this.queueWrite('contests', state.contests);
        break;
      }
      case 'lab': {
        const item = e as LabProgress;
        state.lab[item.dsKey] = item;
        this.queueWrite('lab', state.lab);
        break;
      }
      case 'assessment': {
        const res = e as AssessmentResult;
        const idx = state.assessments.findIndex((a) => a.id === res.id);
        if (idx >= 0) state.assessments[idx] = res;
        else state.assessments.unshift(res);
        this.queueWrite('assessments', state.assessments);
        break;
      }
      case 'mock': {
        const mock = e as MockInterview;
        const idx = state.mocks.findIndex((m) => m.id === mock.id);
        if (idx >= 0) state.mocks[idx] = mock;
        else state.mocks.unshift(mock);
        this.queueWrite('mocks', state.mocks);
        break;
      }
      case 'checklistOverride': {
        const ov = e as { key: string; checked?: boolean };
        if (ov.checked === undefined) {
          delete state.checklistOverrides[ov.key];
        } else {
          state.checklistOverrides[ov.key] = ov.checked;
        }
        this.queueWrite('checklist', state.checklistOverrides);
        break;
      }
      case 'activityDay': {
        const day = e as StudyLogEntry;
        state.activityDays[day.day] = day;
        this.queueWrite('activity', state.activityDays);
        break;
      }
      case 'plan': {
        state.plan = e as PlanState;
        this.queueWrite('plan', state.plan);
        break;
      }
      case 'profile': {
        state.profile = e as ProfileMeta;
        this.queueWrite('profile', state.profile);
        break;
      }
    }
    this.persistMeta(state);
  }

  async deleteEntity(kind: EntityKind, id: string): Promise<void> {
    const state = await this.load();
    switch (kind) {
      case 'note':
        delete state.notes[id];
        await idbDel(`${this.idbPrefix}${id}`);
        this.queueWrite('notes_index', Object.keys(state.notes));
        break;
      case 'contest':
        state.contests = state.contests.filter((c) => c.id !== id);
        this.queueWrite('contests', state.contests);
        break;
      case 'assessment':
        state.assessments = state.assessments.filter((a) => a.id !== id);
        this.queueWrite('assessments', state.assessments);
        break;
      case 'mock':
        state.mocks = state.mocks.filter((m) => m.id !== id);
        this.queueWrite('mocks', state.mocks);
        break;
      case 'checklistOverride':
        delete state.checklistOverrides[id];
        this.queueWrite('checklist', state.checklistOverrides);
        break;
      default:
        break;
    }
  }

  async saveAchievements(unlocked: Record<string, string>): Promise<void> {
    const state = await this.load();
    state.unlockedAchievements = unlocked;
    this.persistMeta(state);
  }

  async exportAll(): Promise<ExportBundle> {
    const state = await this.load();
    return createExportBundle(state);
  }

  async importAll(bundle: ExportBundle, mode: 'merge' | 'replace'): Promise<UserState> {
    const current = await this.load();
    const incoming = migrateState(bundle.state);
    const next = mode === 'replace' ? incoming : mergeUserStates(current, incoming);

    this.memoryState = next;
    await this.writeAll(next);
    return next;
  }

  async writeAll(state: UserState): Promise<void> {
    this.memoryState = state;
    this.queueWrite('progress', state.progress);
    this.queueWrite('settings', state.settings);
    this.queueWrite('plan', state.plan);
    this.queueWrite('contests', state.contests);
    this.queueWrite('lab', state.lab);
    this.queueWrite('assessments', state.assessments);
    this.queueWrite('mocks', state.mocks);
    this.queueWrite('checklist', state.checklistOverrides);
    this.queueWrite('activity', state.activityDays);
    this.queueWrite('profile', state.profile);
    this.queueWrite('notes_index', Object.keys(state.notes));
    this.persistMeta(state);

    await Promise.all(
      Object.values(state.notes).map((note) => idbSet(`${this.idbPrefix}${note.problemId}`, note))
    );
    this.flushNow();
  }

  getDirtyKeys(): Record<string, number> {
    return this.readLocal<Record<string, number>>('dirty', {});
  }

  markDirty(key: string, at: number = Date.now()): void {
    const dirty = { ...this.getDirtyKeys(), [key]: at };
    this.writeLocalImmediate('dirty', dirty);
  }

  clearDirty(key: string, upToAt: number): void {
    const dirty = this.getDirtyKeys();
    const existing = dirty[key];
    if (existing === undefined || existing > upToAt) return;
    const next = { ...dirty };
    delete next[key];
    this.writeLocalImmediate('dirty', next);
  }

  private writeLocalImmediate(section: string, data: unknown): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(this.key(section), JSON.stringify(data));
    } catch {
      // Ignore quota/privacy errors
    }
  }

  async wipe(): Promise<void> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.pendingWrites.clear();
    const sections = [
      'meta',
      'progress',
      'settings',
      'plan',
      'contests',
      'lab',
      'assessments',
      'mocks',
      'checklist',
      'activity',
      'profile',
      'notes_index',
      'dirty',
    ];
    if (typeof window !== 'undefined') {
      try {
        for (const s of sections) {
          window.localStorage.removeItem(this.key(s));
        }
      } catch {
        // Ignore
      }
    }
    await idbClearNamespace(this.idbPrefix);
    this.memoryState = createDefaultUserState();
  }
}
