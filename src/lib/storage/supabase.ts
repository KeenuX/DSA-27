import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  createDefaultUserState,
  createExportBundle,
  mergeUserStates,
  migrateState,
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
  ReviewStage,
  StudyLogEntry,
  UserSettings,
  UserState,
} from '@/types';

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
        },
      }
    );
  }
  return cachedClient;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Converts arbitrary client string IDs (e.g. "ct-...", "cf-rc-...", "as-...", "mk-...")
 * into deterministic RFC-4122-shaped UUIDs so Postgres `uuid` columns accept them
 * and repeated upserts/deletes stay idempotent.
 */
function toUuid(raw: string): string {
  if (UUID_RE.test(raw)) return raw;
  const seeds = [0x811c9dc5, 0x9e3779b1, 0x85ebca6b, 0xc2b2ae35];
  const parts = seeds.map((seed) => {
    let h = seed >>> 0;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  });
  const hex = parts.join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export class SupabaseAdapter implements StorageAdapter {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async load(): Promise<UserState> {
    const base = createDefaultUserState();

    const [
      profileRes,
      progRes,
      notesRes,
      contestsRes,
      labRes,
      assessRes,
      mocksRes,
      checklistRes,
      activityRes,
    ] = await Promise.all([
      this.client.from('profiles').select('*').eq('id', this.userId).maybeSingle(),
      this.client.from('problem_progress').select('*').eq('user_id', this.userId),
      this.client.from('problem_notes').select('*').eq('user_id', this.userId),
      this.client.from('contests').select('*').eq('user_id', this.userId),
      this.client.from('lab_progress').select('*').eq('user_id', this.userId),
      this.client.from('assessment_results').select('*').eq('user_id', this.userId),
      this.client.from('mock_interviews').select('*').eq('user_id', this.userId),
      this.client.from('checklist_overrides').select('*').eq('user_id', this.userId),
      this.client.from('activity_days').select('*').eq('user_id', this.userId),
    ]);

    const firstErr =
      profileRes.error ||
      progRes.error ||
      notesRes.error ||
      contestsRes.error ||
      labRes.error ||
      assessRes.error ||
      mocksRes.error ||
      checklistRes.error ||
      activityRes.error;
    if (firstErr) throw firstErr;

    const progress: Record<string, ProblemProgress> = {};
    for (const row of progRes.data ?? []) {
      progress[row.problem_id as string] = {
        problemId: row.problem_id as string,
        status: row.status as ProblemProgress['status'],
        usedHint: Boolean(row.used_hint),
        attempts: Number(row.attempts ?? 0),
        timeSpentSec: Number(row.time_spent_sec ?? 0),
        firstAttemptAt: (row.first_attempt_at as string | null) ?? undefined,
        solvedAt: (row.solved_at as string | null) ?? undefined,
        bookmarked: Boolean(row.bookmarked),
        keyPattern: (row.key_pattern as string | null) ?? undefined,
        complexity: (row.complexity as string | null) ?? undefined,
        dpStages: (row.dp_stages as ProblemProgress['dpStages']) ?? undefined,
        review: {
          enrolled: Boolean(row.review_enrolled),
          stage: (Number(row.review_stage ?? 0) as ReviewStage) ?? 0,
          nextReviewAt: (row.next_review_at as string | null) ?? undefined,
          mastery: (row.mastery as ProblemProgress['review']['mastery']) ?? 'new',
          history: [],
        },
        deviceId: (row.device_id as string | null) ?? undefined,
        updatedAt: (row.updated_at as string) ?? new Date().toISOString(),
      };
    }

    const notes: Record<string, ProblemNote> = {};
    for (const row of notesRes.data ?? []) {
      notes[row.problem_id as string] = {
        problemId: row.problem_id as string,
        noteMd: (row.note_md as string) ?? '',
        solutionCode: (row.solution_code as string) ?? '',
        solutionLang: ((row.solution_lang as ProblemNote['solutionLang']) ?? 'java'),
        githubUrl: (row.github_url as string) ?? '',
        updatedAt: (row.updated_at as string) ?? new Date().toISOString(),
      };
    }

    const contests: ContestEntry[] = (contestsRes.data ?? []).map((row) => ({
      id: row.id as string,
      platform: row.platform as ContestEntry['platform'],
      name: (row.name as string) ?? '',
      kind: row.kind as ContestEntry['kind'],
      date: row.contest_date as string,
      solved: Number(row.solved ?? 0),
      rank: row.rank !== null ? Number(row.rank) : undefined,
      ratingBefore: row.rating_before !== null ? Number(row.rating_before) : undefined,
      ratingAfter: row.rating_after !== null ? Number(row.rating_after) : undefined,
      upsolve: (row.upsolve as ContestEntry['upsolve']) ?? [],
      notes: (row.notes as string) ?? '',
      updatedAt: (row.updated_at as string) ?? new Date().toISOString(),
    }));

    const lab: Record<string, LabProgress> = {};
    for (const row of labRes.data ?? []) {
      lab[row.ds_key as string] = {
        dsKey: row.ds_key as string,
        implemented: Boolean(row.implemented),
        dryRun: Boolean(row.dry_run),
        fromMemory: Boolean(row.from_memory),
        githubUrl: (row.github_url as string) ?? '',
        notes: (row.notes as string) ?? '',
        updatedAt: (row.updated_at as string) ?? new Date().toISOString(),
      };
    }

    const assessments: AssessmentResult[] = (assessRes.data ?? []).map((row) => ({
      id: row.id as string,
      phase: Number(row.phase),
      checklist: (row.checklist as Record<string, boolean>) ?? {},
      passed: Boolean(row.passed),
      durationSec: Number(row.duration_sec ?? 0),
      notes: (row.notes as string) ?? '',
      takenAt: (row.taken_at as string) ?? new Date().toISOString(),
    }));

    const mocks: MockInterview[] = (mocksRes.data ?? []).map((row) => ({
      id: row.id as string,
      takenAt: (row.taken_at as string) ?? new Date().toISOString(),
      problem: (row.problem as string) ?? '',
      selfRating: Number(row.self_rating ?? 3),
      wentWrong: (row.went_wrong as string) ?? '',
      edgeCasesMissed: (row.edge_cases_missed as string) ?? '',
    }));

    const checklistOverrides: Record<string, boolean> = {};
    for (const row of checklistRes.data ?? []) {
      checklistOverrides[row.item_key as string] = Boolean(row.checked);
    }

    const activityDays: Record<string, StudyLogEntry> = {};
    for (const row of activityRes.data ?? []) {
      const day = row.day as string;
      activityDays[day] = {
        day,
        minutes: Number(row.minutes ?? 0),
        problemsTouched: Number(row.solved_count ?? 0),
        reviewsCompleted: Number(row.reviews_count ?? 0),
      };
    }

    const prof = profileRes.data;
    const rawSettings = (prof?.settings as Partial<UserSettings> | null) ?? {};

    return migrateState({
      ...base,
      progress,
      notes,
      contests,
      lab,
      assessments,
      mocks,
      checklistOverrides,
      activityDays,
      plan: {
        ...base.plan,
        plan: (prof?.plan as PlanState['plan']) ?? 'beginner',
        startDate: (prof?.plan_start as string) ?? base.plan.startDate,
        maintenanceMode: Boolean(prof?.maintenance_mode),
      },
      profile: {
        username: (prof?.username as string) ?? '',
        lcUsername: (prof?.lc_username as string) ?? '',
        cfHandle: (prof?.cf_handle as string) ?? '',
        lcTotalSolved: Number(prof?.lc_total_solved ?? 0),
        lcContestsCount: Number(prof?.lc_contests_count ?? 0),
        cfRating: Number(prof?.cf_rating ?? 0),
      },
      settings: { ...base.settings, ...rawSettings },
    });
  }

  async saveProblem(p: ProblemProgress): Promise<void> {
    await this.saveMany([p]);
  }

  async saveMany(ps: ProblemProgress[]): Promise<void> {
    if (ps.length === 0) return;
    const rows = ps.map((p) => ({
      user_id: this.userId,
      problem_id: p.problemId,
      status: p.status,
      used_hint: p.usedHint,
      attempts: p.attempts,
      time_spent_sec: p.timeSpentSec,
      first_attempt_at: p.firstAttemptAt ?? null,
      solved_at: p.solvedAt ?? null,
      bookmarked: p.bookmarked,
      key_pattern: p.keyPattern ?? null,
      complexity: p.complexity ?? null,
      dp_stages: p.dpStages ?? null,
      review_enrolled: p.review.enrolled,
      review_stage: p.review.stage,
      next_review_at: p.review.nextReviewAt ?? null,
      mastery: p.review.mastery,
      device_id: p.deviceId ?? null,
      updated_at: p.updatedAt,
    }));
    const { error } = await this.client.from('problem_progress').upsert(rows);
    if (error) throw error;
  }

  private toNoteRow(n: ProblemNote) {
    return {
      user_id: this.userId,
      problem_id: n.problemId,
      note_md: n.noteMd,
      solution_code: n.solutionCode,
      solution_lang: n.solutionLang,
      github_url: n.githubUrl,
      updated_at: n.updatedAt,
    };
  }

  private toContestRow(c: ContestEntry) {
    return {
      id: toUuid(c.id),
      user_id: this.userId,
      platform: c.platform,
      name: c.name,
      kind: c.kind,
      contest_date: c.date,
      solved: c.solved,
      rank: c.rank ?? null,
      rating_before: c.ratingBefore ?? null,
      rating_after: c.ratingAfter ?? null,
      upsolve: c.upsolve,
      notes: c.notes,
      updated_at: c.updatedAt,
    };
  }

  private toLabRow(l: LabProgress) {
    return {
      user_id: this.userId,
      ds_key: l.dsKey,
      implemented: l.implemented,
      dry_run: l.dryRun,
      from_memory: l.fromMemory,
      github_url: l.githubUrl,
      notes: l.notes,
      updated_at: l.updatedAt,
    };
  }

  private toAssessmentRow(a: AssessmentResult) {
    return {
      id: toUuid(a.id),
      user_id: this.userId,
      phase: a.phase,
      checklist: a.checklist,
      passed: a.passed,
      duration_sec: a.durationSec,
      notes: a.notes,
      taken_at: a.takenAt,
    };
  }

  private toMockRow(m: MockInterview) {
    return {
      id: toUuid(m.id),
      user_id: this.userId,
      taken_at: m.takenAt,
      problem: m.problem,
      self_rating: m.selfRating,
      went_wrong: m.wentWrong,
      edge_cases_missed: m.edgeCasesMissed,
    };
  }

  private toChecklistRow(itemKey: string, checked: boolean) {
    return {
      user_id: this.userId,
      item_key: itemKey,
      checked,
    };
  }

  private toActivityDayRow(d: StudyLogEntry) {
    return {
      user_id: this.userId,
      day: d.day,
      solved_count: d.problemsTouched,
      reviews_count: d.reviewsCompleted,
      minutes: d.minutes,
    };
  }

  async saveContests(contests: ContestEntry[]): Promise<void> {
    if (contests.length === 0) return;
    const { error } = await this.client
      .from('contests')
      .upsert(contests.map((c) => this.toContestRow(c)));
    if (error) throw error;
  }

  async saveSettings(s: UserSettings): Promise<void> {
    const { error } = await this.client
      .from('profiles')
      .upsert({ id: this.userId, settings: s });
    if (error) throw error;
  }

  async saveEntity(kind: EntityKind, e: unknown): Promise<void> {
    switch (kind) {
      case 'note': {
        const { error } = await this.client
          .from('problem_notes')
          .upsert(this.toNoteRow(e as ProblemNote));
        if (error) throw error;
        break;
      }
      case 'contest': {
        const { error } = await this.client
          .from('contests')
          .upsert(this.toContestRow(e as ContestEntry));
        if (error) throw error;
        break;
      }
      case 'lab': {
        const { error } = await this.client
          .from('lab_progress')
          .upsert(this.toLabRow(e as LabProgress));
        if (error) throw error;
        break;
      }
      case 'assessment': {
        const { error } = await this.client
          .from('assessment_results')
          .upsert(this.toAssessmentRow(e as AssessmentResult));
        if (error) throw error;
        break;
      }
      case 'mock': {
        const { error } = await this.client
          .from('mock_interviews')
          .upsert(this.toMockRow(e as MockInterview));
        if (error) throw error;
        break;
      }
      case 'checklistOverride': {
        const ov = e as { key: string; checked?: boolean };
        if (ov.checked === undefined) {
          await this.deleteEntity('checklistOverride', ov.key);
        } else {
          const { error } = await this.client
            .from('checklist_overrides')
            .upsert(this.toChecklistRow(ov.key, ov.checked));
          if (error) throw error;
        }
        break;
      }
      case 'activityDay': {
        const { error } = await this.client
          .from('activity_days')
          .upsert(this.toActivityDayRow(e as StudyLogEntry));
        if (error) throw error;
        break;
      }
      case 'plan': {
        const pl = e as PlanState;
        const { error } = await this.client.from('profiles').upsert({
          id: this.userId,
          plan: pl.plan,
          plan_start: pl.startDate,
          maintenance_mode: pl.maintenanceMode,
        });
        if (error) throw error;
        break;
      }
      case 'profile': {
        const pf = e as ProfileMeta;
        const { error } = await this.client.from('profiles').upsert({
          id: this.userId,
          username: pf.username || null,
          lc_username: pf.lcUsername,
          cf_handle: pf.cfHandle,
          lc_total_solved: pf.lcTotalSolved,
          lc_contests_count: pf.lcContestsCount,
          cf_rating: pf.cfRating,
        });
        if (error) throw error;
        break;
      }
    }
  }

  async deleteEntity(kind: EntityKind, id: string): Promise<void> {
    const tableMap: Partial<Record<EntityKind, string>> = {
      note: 'problem_notes',
      contest: 'contests',
      assessment: 'assessment_results',
      mock: 'mock_interviews',
      checklistOverride: 'checklist_overrides',
    };
    const table = tableMap[kind];
    if (!table) return;
    const keyCol =
      kind === 'note' ? 'problem_id' : kind === 'checklistOverride' ? 'item_key' : 'id';
    const keyVal = keyCol === 'id' ? toUuid(id) : id;
    const { error } = await this.client
      .from(table)
      .delete()
      .eq('user_id', this.userId)
      .eq(keyCol, keyVal);
    if (error) throw error;
  }

  async exportAll(): Promise<ExportBundle> {
    const state = await this.load();
    return createExportBundle(state);
  }

  async importAll(b: ExportBundle, mode: 'merge' | 'replace'): Promise<UserState> {
    let next: UserState;
    if (mode === 'replace') {
      await this.wipe();
      next = migrateState(b.state);
    } else {
      const current = await this.load();
      next = mergeUserStates(current, migrateState(b.state));
    }

    const noteRows = Object.values(next.notes).map((n) => this.toNoteRow(n));
    const contestRows = next.contests.map((c) => this.toContestRow(c));
    const labRows = Object.values(next.lab).map((l) => this.toLabRow(l));
    const assessRows = next.assessments.map((a) => this.toAssessmentRow(a));
    const mockRows = next.mocks.map((m) => this.toMockRow(m));
    const checklistRows = Object.entries(next.checklistOverrides).map(([key, checked]) =>
      this.toChecklistRow(key, checked)
    );
    const activityRows = Object.values(next.activityDays).map((d) => this.toActivityDayRow(d));

    const ops: Array<PromiseLike<{ error: unknown }>> = [
      this.client.from('profiles').upsert({
        id: this.userId,
        plan: next.plan.plan,
        plan_start: next.plan.startDate,
        maintenance_mode: next.plan.maintenanceMode,
        username: next.profile.username || null,
        lc_username: next.profile.lcUsername,
        cf_handle: next.profile.cfHandle,
        lc_total_solved: next.profile.lcTotalSolved,
        lc_contests_count: next.profile.lcContestsCount,
        cf_rating: next.profile.cfRating,
        settings: next.settings,
      }),
    ];

    if (noteRows.length > 0) {
      ops.push(this.client.from('problem_notes').upsert(noteRows));
    }
    if (contestRows.length > 0) {
      ops.push(this.client.from('contests').upsert(contestRows));
    }
    if (labRows.length > 0) {
      ops.push(this.client.from('lab_progress').upsert(labRows));
    }
    if (assessRows.length > 0) {
      ops.push(this.client.from('assessment_results').upsert(assessRows));
    }
    if (mockRows.length > 0) {
      ops.push(this.client.from('mock_interviews').upsert(mockRows));
    }
    if (checklistRows.length > 0) {
      ops.push(this.client.from('checklist_overrides').upsert(checklistRows));
    }
    if (activityRows.length > 0) {
      ops.push(this.client.from('activity_days').upsert(activityRows));
    }

    const [, results] = await Promise.all([
      this.saveMany(Object.values(next.progress)),
      Promise.all(ops),
    ]);
    for (const res of results) {
      if (res.error) throw res.error;
    }
    return next;
  }

  async wipe(): Promise<void> {
    const tables = [
      'problem_progress',
      'problem_notes',
      'review_events',
      'activity_days',
      'contests',
      'lab_progress',
      'assessment_results',
      'mock_interviews',
      'checklist_overrides',
    ];
    await Promise.all(
      tables.map((t) => this.client.from(t).delete().eq('user_id', this.userId))
    );
  }
}
