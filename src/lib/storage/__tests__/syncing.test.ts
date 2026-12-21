import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalStorageAdapter } from '@/lib/storage/local';
import { createDefaultUserState, mergeProfiles, mergeUserStates } from '@/lib/storage/stateHelpers';
import { SupabaseAdapter } from '@/lib/storage/supabase';
import { SyncingAdapter } from '@/lib/storage/syncing';
import type { StorageAdapter } from '@/lib/storage/StorageAdapter';
import type { EntityKind, ExportBundle, ProblemProgress, UserSettings, UserState } from '@/types';
import type { SupabaseClient } from '@supabase/supabase-js';

function createMockRemote(initial: UserState): StorageAdapter & {
  savedEntities: Array<{ kind: EntityKind; payload: unknown }>;
  savedSettings: UserSettings[];
  savedProblems: ProblemProgress[];
  wipeCalls: number;
  setState: (next: UserState) => void;
} {
  let remoteState = structuredClone(initial);
  const savedEntities: Array<{ kind: EntityKind; payload: unknown }> = [];
  const savedSettings: UserSettings[] = [];
  const savedProblems: ProblemProgress[] = [];
  let wipeCalls = 0;

  return {
    savedEntities,
    savedSettings,
    savedProblems,
    get wipeCalls() {
      return wipeCalls;
    },
    setState(next: UserState) {
      remoteState = structuredClone(next);
    },
    async load() {
      return structuredClone(remoteState);
    },
    async saveProblem(p) {
      savedProblems.push(p);
      remoteState.progress[p.problemId] = p;
    },
    async saveMany(ps) {
      savedProblems.push(...ps);
      for (const p of ps) remoteState.progress[p.problemId] = p;
    },
    async saveSettings(s) {
      savedSettings.push(s);
      remoteState.settings = s;
    },
    async saveEntity(kind, e) {
      savedEntities.push({ kind, payload: e });
      if (kind === 'profile') remoteState.profile = structuredClone(e as UserState['profile']);
      if (kind === 'plan') remoteState.plan = structuredClone(e as UserState['plan']);
    },
    async deleteEntity() {
      // No-op
    },
    async exportAll(): Promise<ExportBundle> {
      return {
        schemaVersion: 1,
        dataVersion: 1,
        exportedAt: new Date().toISOString(),
        state: structuredClone(remoteState),
      };
    },
    async importAll(b) {
      remoteState = structuredClone(b.state);
      return structuredClone(remoteState);
    },
    async wipe() {
      wipeCalls += 1;
    },
  };
}

describe('Profile merging & SyncingAdapter persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('mergeProfiles preserves non-empty handles and defined stats against empty incoming values', () => {
    const local = {
      username: 'keenu',
      lcUsername: 'keenu_lc',
      cfHandle: 'keenu_cf',
      lcTotalSolved: 120,
      lcEasySolved: 40,
      lcMediumSolved: 65,
      lcHardSolved: 15,
      lcContestsCount: 8,
      lcRating: 1650,
      cfRating: 1320,
      cfMaxRating: 1380,
      cfRank: 'pupil',
      lastSyncedAt: '2026-12-21T10:00:00.000Z',
      lastLcSyncedAt: '2026-12-21T10:00:00.000Z',
      lastCfSyncedAt: '2026-12-21T10:00:00.000Z',
    };
    const staleRemote = {
      username: 'keenu',
      lcUsername: '',
      cfHandle: '',
      lcTotalSolved: 0,
      lcContestsCount: 0,
      cfRating: 0,
    };

    const merged = mergeProfiles(local, staleRemote);
    expect(merged.lcUsername).toBe('keenu_lc');
    expect(merged.cfHandle).toBe('keenu_cf');
    expect(merged.lcTotalSolved).toBe(120);
    expect(merged.lcEasySolved).toBe(40);
    expect(merged.lcRating).toBe(1650);
    expect(merged.cfRating).toBe(1320);
    expect(merged.cfMaxRating).toBe(1380);
    expect(merged.cfRank).toBe('pupil');
    expect(merged.lastLcSyncedAt).toBe('2026-12-21T10:00:00.000Z');
    expect(merged.lastCfSyncedAt).toBe('2026-12-21T10:00:00.000Z');

    const fullMerged = mergeUserStates(
      { ...createDefaultUserState(), profile: local },
      { ...createDefaultUserState(), profile: staleRemote }
    );
    expect(fullMerged.profile.lcUsername).toBe('keenu_lc');
    expect(fullMerged.profile.cfHandle).toBe('keenu_cf');
  });

  it('flushes profile, plan, and settings writes immediately instead of batching for 2.5 minutes', async () => {
    const local = new LocalStorageAdapter('sync-immediate-user');
    const remote = createMockRemote(createDefaultUserState());
    const syncing = new SyncingAdapter(local, remote);

    const profile = {
      ...createDefaultUserState().profile,
      username: 'alice',
      lcUsername: 'alice_lc',
      cfHandle: 'alice_cf',
      lcTotalSolved: 55,
      lastLcSyncedAt: '2026-12-21T12:00:00.000Z',
    };
    await syncing.saveEntity('profile', profile);
    await syncing.saveSettings(createDefaultUserState().settings);
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 20));

    expect(remote.savedEntities.some((e) => e.kind === 'profile')).toBe(true);
    expect(remote.savedSettings).toHaveLength(1);
    syncing.destroy();
  });

  it('preserves dirty local handles on syncRemote and pushes them to stale remote', async () => {
    const userId = 'dirty-profile-user';
    const local = new LocalStorageAdapter(userId);
    const base = createDefaultUserState();
    const localWithHandles: UserState = {
      ...base,
      profile: {
        ...base.profile,
        username: 'bob',
        lcUsername: 'bob_lc',
        cfHandle: 'bob_cf',
        lcTotalSolved: 88,
        lastLcSyncedAt: '2026-12-21T12:00:00.000Z',
      },
    };
    await local.writeAll(localWithHandles);
    local.markDirty('profile', Date.now());

    // Simulate reload where remote still has username but empty LC/CF handles
    const staleRemoteState: UserState = {
      ...createDefaultUserState(),
      profile: {
        ...createDefaultUserState().profile,
        username: 'bob',
        lcUsername: '',
        cfHandle: '',
      },
    };
    const remote = createMockRemote(staleRemoteState);
    const syncing = new SyncingAdapter(local, remote);

    const res = await syncing.syncRemote();
    expect(res.state.profile.lcUsername).toBe('bob_lc');
    expect(res.state.profile.cfHandle).toBe('bob_cf');
    expect(res.state.profile.lcTotalSolved).toBe(88);
    expect(remote.savedEntities.some((e) => e.kind === 'profile')).toBe(true);
    expect((await remote.load()).profile.lcUsername).toBe('bob_lc');
    expect(local.getDirtyKeys().profile).toBeUndefined();
    syncing.destroy();
  });

  it('accepts remote handle clear when local profile is NOT dirty', async () => {
    const userId = 'clean-profile-user';
    const local = new LocalStorageAdapter(userId);
    const base = createDefaultUserState();
    await local.writeAll({
      ...base,
      profile: {
        ...base.profile,
        username: 'carol',
        lcUsername: 'old_lc',
        cfHandle: 'old_cf',
      },
    });

    const remoteCleared: UserState = {
      ...createDefaultUserState(),
      profile: {
        ...createDefaultUserState().profile,
        username: 'carol',
        lcUsername: '',
        cfHandle: '',
      },
    };
    const remote = createMockRemote(remoteCleared);
    const syncing = new SyncingAdapter(local, remote);

    const res = await syncing.syncRemote();
    expect(res.state.profile.lcUsername).toBe('');
    expect(res.state.profile.cfHandle).toBe('');
    expect(remote.savedEntities).toHaveLength(0);
    syncing.destroy();
  });

  it('wipeLocalOnly clears browser cache without wiping remote cloud data', async () => {
    const local = new LocalStorageAdapter('wipe-local-user');
    await local.writeAll({
      ...createDefaultUserState(),
      profile: { ...createDefaultUserState().profile, lcUsername: 'keep_in_cloud' },
    });
    const remote = createMockRemote(createDefaultUserState());
    const syncing = new SyncingAdapter(local, remote);

    await syncing.wipeLocalOnly();
    expect(remote.wipeCalls).toBe(0);
    expect((await local.load(true)).profile.lcUsername).toBe('');
    syncing.destroy();
  });

  it('SupabaseAdapter.saveEntity(profile) omits empty username and undefined optional columns', async () => {
    const upsertSpy = vi.fn().mockResolvedValue({ error: null });
    const mockClient = {
      from: vi.fn(() => ({
        upsert: upsertSpy,
      })),
    } as unknown as SupabaseClient;

    const adapter = new SupabaseAdapter(mockClient, 'user-123');
    await adapter.saveEntity('profile', {
      username: '',
      lcUsername: 'my_lc',
      cfHandle: '',
      lcTotalSolved: 42,
      lcContestsCount: 3,
      cfRating: 0,
    });

    expect(upsertSpy).toHaveBeenCalledTimes(1);
    const payload = upsertSpy.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('username');
    expect(payload).not.toHaveProperty('lc_easy_solved');
    expect(payload).not.toHaveProperty('last_lc_synced_at');
    expect(payload.lc_username).toBe('my_lc');
    expect(payload.lc_total_solved).toBe(42);
  });
});
