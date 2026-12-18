import type {
  EntityKind,
  ExportBundle,
  ProblemProgress,
  UserSettings,
  UserState,
} from '@/types';

export interface StorageAdapter {
  load(): Promise<UserState>;
  saveProblem(p: ProblemProgress): Promise<void>;
  saveMany(ps: ProblemProgress[]): Promise<void>;
  saveSettings(s: UserSettings): Promise<void>;
  saveEntity(kind: EntityKind, e: unknown): Promise<void>;
  deleteEntity(kind: EntityKind, id: string): Promise<void>;
  exportAll(): Promise<ExportBundle>;
  importAll(b: ExportBundle, mode: 'merge' | 'replace'): Promise<UserState>;
  wipe(): Promise<void>;
}
