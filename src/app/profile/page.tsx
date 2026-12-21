'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  Cloud,
  Download,
  LogOut,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { PlatformConnectorsCard } from '@/components/connectors/PlatformConnectorsCard';
import { FontPicker } from '@/components/profile/FontPicker';
import { ThemePicker } from '@/components/profile/ThemePicker';
import { LAUNCH_TOUR_EVENT } from '@/components/tour/ProductTour';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { AppSelect } from '@/components/ui/select';
import { SyncedCheckBadge } from '@/components/ui/synced-check';
import { PROFILE_AVATARS } from '@/data/avatars';
import { UI_STRINGS } from '@/data/i18n';
import { PROBLEMS } from '@/data/problems';
import { DEFAULT_ACCENT_THEME, DEFAULT_APP_FONT } from '@/data/themes';
import { computeRoadmapStats } from '@/lib/stats/progress';
import { exportBundleSchema } from '@/lib/storage/migrations';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/storage/supabase';
import { cn, downloadTextFile } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';
import type { AccentTheme, ExportBundle, PlanType, UserSettings } from '@/types';

export default function ProfilePage() {
  const {
    profile,
    plan,
    progress,
    settings,
    authUser,
    updateProfile,
    updatePlan,
    updateSettings,
    flushSync,
    exportBundle,
    importBundle,
    resetAllProgress,
    signOut,
    addToast,
  } = useTrackerStore(
    useShallow((s) => ({
      profile: s.state.profile,
      plan: s.state.plan,
      progress: s.state.progress,
      settings: s.state.settings,
      authUser: s.authUser,
      updateProfile: s.updateProfile,
      updatePlan: s.updatePlan,
      updateSettings: s.updateSettings,
      flushSync: s.flushSync,
      exportBundle: s.exportBundle,
      importBundle: s.importBundle,
      resetAllProgress: s.resetAllProgress,
      signOut: s.signOut,
      addToast: s.addToast,
    }))
  );

  const [tab, setTab] = React.useState<'overview' | 'settings'>('overview');
  const [editOpen, setEditOpen] = React.useState(false);
  const [editName, setEditName] = React.useState(profile.username);
  const [lcUsername, setLcUsername] = React.useState(profile.lcUsername);
  const [cfHandle, setCfHandle] = React.useState(profile.cfHandle);
  const currentAccent: AccentTheme = settings.accentTheme ?? DEFAULT_ACCENT_THEME;
  const currentFont = settings.font ?? DEFAULT_APP_FONT;
  const [editPlan, setEditPlan] = React.useState<PlanType>(plan.plan);
  const [editAvatar, setEditAvatar] = React.useState<string>(settings.avatar ?? '');
  const [editAccent, setEditAccent] = React.useState<AccentTheme>(currentAccent);
  const [editError, setEditError] = React.useState<string | null>(null);
  const [editSaving, setEditSaving] = React.useState(false);

  const [importPreview, setImportPreview] = React.useState<{
    raw: string;
    bundle: ExportBundle;
  } | null>(null);
  const [importError, setImportError] = React.useState<string | null>(null);
  const [resetModal, setResetModal] = React.useState(false);
  const [confirmReset, setConfirmReset] = React.useState('');
  const [clearLocalOnSignOut, setClearLocalOnSignOut] = React.useState(false);

  React.useEffect(() => {
    setEditName(profile.username);
    setLcUsername(profile.lcUsername);
    setCfHandle(profile.cfHandle);
    setEditPlan(plan.plan);
    setEditAvatar(settings.avatar ?? '');
    setEditAccent(currentAccent);
  }, [profile, plan.plan, settings.avatar, currentAccent]);

  // Live-preview selected color theme while Edit Profile modal is open; revert on Cancel/Close
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    if (editOpen) {
      document.documentElement.dataset.accent = editAccent;
    } else {
      document.documentElement.dataset.accent = currentAccent;
    }
  }, [editOpen, editAccent, currentAccent]);

  React.useEffect(() => {
    return () => {
      if (typeof window !== 'undefined') {
        document.documentElement.dataset.accent =
          useTrackerStore.getState().state.settings.accentTheme ?? DEFAULT_ACCENT_THEME;
      }
    };
  }, []);

  const cloudAvailable = isSupabaseConfigured();
  const stats = React.useMemo(() => computeRoadmapStats(progress), [progress]);

  const displayName =
    profile.username?.trim() || authUser?.email?.split('@')[0] || 'Guest Learner';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = editName.trim();
    const cleanLc = lcUsername.trim();
    const cleanCf = cfHandle.trim();
    const lcChanged = cleanLc.toLowerCase() !== profile.lcUsername.trim().toLowerCase();
    const cfChanged = cleanCf.toLowerCase() !== profile.cfHandle.trim().toLowerCase();
    setEditError(null);

    const sb = getSupabaseClient();
    if (sb && authUser && (cleanName !== profile.username.trim() || lcChanged || cfChanged)) {
      setEditSaving(true);
      const dbPayload: Record<string, unknown> = {
        id: authUser.id,
        lc_username: cleanLc,
        cf_handle: cleanCf,
        plan: editPlan,
      };
      if (cleanName !== profile.username.trim()) {
        dbPayload.username = cleanName || null;
      }
      if (lcChanged) {
        dbPayload.lc_total_solved = 0;
        dbPayload.lc_contests_count = 0;
      }
      if (cfChanged) {
        dbPayload.cf_rating = 0;
      }
      const { error: upsertErr } = await sb.from('profiles').upsert(dbPayload);
      if (upsertErr) {
        setEditSaving(false);
        if (upsertErr.code === '23505') {
          setEditError('That username is already taken. Please choose another one.');
        } else {
          setEditError(upsertErr.message || 'Could not save profile changes.');
        }
        return;
      }
      // Best-effort clear of extended 0002 sync columns when handle changed or cleared
      if (lcChanged || cfChanged) {
        const extClear: Record<string, unknown> = { id: authUser.id };
        if (lcChanged) {
          extClear.lc_easy_solved = 0;
          extClear.lc_medium_solved = 0;
          extClear.lc_hard_solved = 0;
          extClear.lc_rating = 0;
          extClear.last_lc_synced_at = null;
        }
        if (cfChanged) {
          extClear.cf_max_rating = 0;
          extClear.cf_rank = null;
          extClear.last_cf_synced_at = null;
        }
        await sb.from('profiles').upsert(extClear);
      }
      setEditSaving(false);
    }

    updateProfile({
      username: cleanName,
      lcUsername: cleanLc,
      cfHandle: cleanCf,
      ...(lcChanged
        ? {
            lcTotalSolved: 0,
            lcEasySolved: undefined,
            lcMediumSolved: undefined,
            lcHardSolved: undefined,
            lcContestsCount: 0,
            lcRating: undefined,
            lastLcSyncedAt: undefined,
          }
        : {}),
      ...(cfChanged
        ? {
            cfRating: 0,
            cfMaxRating: undefined,
            cfRank: undefined,
            lastCfSyncedAt: undefined,
          }
        : {}),
    });
    updatePlan({ plan: editPlan });
    updateSettings({ avatar: editAvatar || undefined, accentTheme: editAccent });
    await flushSync();
    setEditOpen(false);
    addToast({ title: 'Profile updated', variant: 'success' });
  };

  const handleExportJson = async () => {
    const bundle = await exportBundle();
    downloadTextFile(
      `dsa27-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
  };

  const handleExportFullCsv = () => {
    const headers = [
      'ID',
      'Platform',
      'Step',
      'Title',
      'Difficulty/Rating',
      'Level',
      'Req',
      'Status',
      'TimeSec',
      'Bookmarked',
      'KeyPattern',
      'Complexity',
      'ReviewStage',
      'Mastery',
    ];
    const currProgress = useTrackerStore.getState().state.progress;
    const rows = PROBLEMS.map((p) => {
      const prog = currProgress[p.id];
      return [
        p.id,
        p.platform.toUpperCase(),
        p.step,
        p.title,
        p.difficulty ?? p.rating ?? '',
        p.level ?? '-',
        p.req,
        prog?.status ?? 'todo',
        prog?.timeSpentSec ?? 0,
        prog?.bookmarked ? 'yes' : 'no',
        prog?.keyPattern ?? '',
        prog?.complexity ?? '',
        prog?.review.enrolled ? `D${[0, 3, 7, 14, 30][prog.review.stage]}` : '-',
        prog?.review.mastery ?? 'new',
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(',');
    });
    downloadTextFile(
      `dsa27-all-problems-${new Date().toISOString().slice(0, 10)}.csv`,
      [headers.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = exportBundleSchema.parse(JSON.parse(text)) as ExportBundle;
      setImportPreview({ raw: text, bundle: parsed });
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Invalid backup file');
    }
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      {/* Elevated Profile Hero Card */}
      <section className="apple-glass relative overflow-hidden rounded-[8px] border border-zinc-900/22 dark:border-white/20">
        {/* Identity Header with subtle architectural dot texture + logo brace watermark */}
        <div
          className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between bg-[radial-gradient(rgba(14,14,16,0.08)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:16px_16px]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-6 top-1/2 -translate-y-1/2 font-mono text-8xl font-black tracking-tighter text-zinc-900/[0.04] dark:text-white/[0.04] hidden sm:block"
          >
            {'{ }'}
          </span>

          <div className="relative z-10 flex items-center gap-4 min-w-0">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-[var(--avatar-ring)] bg-white font-mono text-2xl font-extrabold text-zinc-950 shadow-[2px_2px_0_0_rgba(14,14,16,0.16)] dark:bg-[#1e1e22] dark:text-zinc-50 dark:shadow-[2px_2px_0_0_#000000]">
              {authUser && settings.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.avatar}
                  alt={displayName}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-black tracking-tight text-zinc-950 sm:text-[26px] dark:text-zinc-50">
                  {displayName}
                </h1>
                {authUser && (
                  <SyncedCheckBadge label="Cloud sync active (batched every 2.5 min)" />
                )}
              </div>

              <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                {authUser?.email ?? 'Local guest mode'}
                {' · '}
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {plan.plan === 'beginner' ? 'Beginner (25w)' : 'Accelerated (16w)'}
                </span>
              </p>

              {(profile.lcUsername || profile.cfHandle) && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {profile.lcUsername && (
                    <span className="rounded-[5px] border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-text)]">
                      LC · {profile.lcUsername}
                    </span>
                  )}
                  {profile.cfHandle && (
                    <span className="rounded-[5px] border border-blue-500/35 bg-blue-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                      CF · {profile.cfHandle}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-2">
            {authUser ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditName(profile.username);
                    setLcUsername(profile.lcUsername);
                    setCfHandle(profile.cfHandle);
                    setEditPlan(plan.plan);
                    setEditAvatar(settings.avatar ?? '');
                    setEditAccent(currentAccent);
                    setEditError(null);
                    setEditOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Profile
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void signOut(clearLocalOnSignOut)}
                  className="transition-colors duration-300 ease-out hover:border-[#ff375f]/40 hover:bg-[#ff375f]/12 hover:text-[#ff375f] dark:hover:border-[#ff375f]/40 dark:hover:bg-[#ff375f]/15 dark:hover:text-[#ff375f]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button type="button" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button type="button" variant="outline" size="sm">
                    Create account
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Integrated Read-Only Stats Strip */}
        <div className="grid grid-cols-2 divide-x divide-y divide-zinc-900/12 border-t border-zinc-900/12 bg-zinc-900/[0.03] sm:grid-cols-4 sm:divide-y-0 dark:divide-white/[0.08] dark:border-white/[0.1] dark:bg-black/25">
          {[
            { label: 'Roadmap', value: `${stats.overall.solved}/${stats.overall.total}`, accent: 'text-[var(--accent-text)]' },
            { label: 'LC Solved', value: String(profile.lcTotalSolved), accent: 'text-zinc-900 dark:text-zinc-100' },
            { label: 'LC Contests', value: String(profile.lcContestsCount), accent: 'text-zinc-900 dark:text-zinc-100' },
            { label: 'CF Rating', value: profile.cfRating ? String(profile.cfRating) : 'Unrated', accent: 'text-[#00b8a3]' },
          ].map((stat) => (
            <div key={stat.label} className="px-5 py-3.5">
              <div className="font-mono text-[10px] font-semibold text-zinc-400">
                {stat.label}
              </div>
              <div className={cn('mt-0.5 font-mono text-lg font-bold tabular-nums', stat.accent)}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Clean 2-Tab Navigation */}
      <div className="flex items-center gap-1 border-b border-zinc-900/12 dark:border-white/10">
        {(
          [
            ['overview', 'Overview & Sync'],
            ['settings', 'Settings & Data'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'relative px-4 py-2.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer',
              tab === id
                ? 'text-zinc-950 dark:text-zinc-50'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            )}
          >
            {label}
            {tab === id && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent)]"
              />
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' ? (
        <div className="space-y-5">
          <PlatformConnectorsCard />

          {/* Cloud Account Info */}
          <section className="apple-glass rounded-[8px] border p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border border-zinc-900/12 bg-zinc-900/[0.04] text-[var(--accent)] dark:border-white/12 dark:bg-white/[0.05]">
                <Cloud className="h-4 w-4" />
              </span>
              <div className="flex-1 space-y-2 text-sm">
                <div>
                  <h2 className="text-sm font-bold tracking-tight">Cloud Sync</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {!cloudAvailable
                      ? UI_STRINGS.cloudUnavailable
                      : authUser
                        ? 'Changes save instantly in your browser and sync to Supabase every 2.5 minutes.'
                        : 'Running locally in this browser. Sign in to back up and sync across devices.'}
                  </p>
                </div>

                {authUser && (
                  <button
                    type="button"
                    onClick={() => setClearLocalOnSignOut((v) => !v)}
                    className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                        clearLocalOnSignOut
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-zinc-400 dark:border-zinc-600'
                      )}
                    >
                      {clearLocalOnSignOut && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    Clear local browser cache when signing out
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Preferences */}
          <section className="apple-glass rounded-[8px] border">
            <div className="flex items-center justify-between border-b border-zinc-900/10 px-5 py-3.5 dark:border-white/[0.08]">
              <h2 className="text-sm font-bold tracking-tight">Preferences</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.dispatchEvent(new Event(LAUNCH_TOUR_EVENT))}
              >
                Replay Tour
              </Button>
            </div>
            <div className="space-y-4 p-5 text-sm">
              <div className="space-y-2">
                <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Color theme
                </span>
                <ThemePicker
                  value={currentAccent}
                  onChange={(accentTheme) => updateSettings({ accentTheme })}
                />
              </div>
              <div className="space-y-2 border-t border-zinc-900/10 pt-4 dark:border-white/[0.08]">
                <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Font
                </span>
                <FontPicker
                  value={currentFont}
                  onChange={(font) => updateSettings({ font })}
                />
              </div>
              <div className="grid gap-4 border-t border-zinc-900/10 pt-4 sm:grid-cols-2 dark:border-white/[0.08]">
              <div className="space-y-1">
                <label htmlFor="set-theme" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Appearance
                </label>
                <AppSelect<UserSettings['theme']>
                  id="set-theme"
                  value={settings.theme}
                  onValueChange={(val) => updateSettings({ theme: val })}
                  options={[
                    { value: 'dark', label: 'Dark' },
                    { value: 'light', label: 'Light' },
                    { value: 'system', label: 'System default' },
                  ]}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="set-plat" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Default Platform View
                </label>
                <AppSelect<UserSettings['defaultPlatform']>
                  id="set-plat"
                  value={settings.defaultPlatform}
                  onValueChange={(val) => updateSettings({ defaultPlatform: val })}
                  options={[
                    { value: 'both', label: 'Both (LC + CF)' },
                    { value: 'lc', label: 'LeetCode only' },
                    { value: 'cf', label: 'Codeforces only' },
                  ]}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="set-date" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Date Format
                </label>
                <AppSelect<UserSettings['dateFormat']>
                  id="set-date"
                  value={settings.dateFormat}
                  onValueChange={(val) => updateSettings({ dateFormat: val })}
                  options={[
                    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
                    { value: 'MMM D, YYYY', label: 'MMM D, YYYY' },
                    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
                  ]}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="set-week" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Week Starts On
                </label>
                <AppSelect<UserSettings['weekStartsOn']>
                  id="set-week"
                  value={settings.weekStartsOn}
                  onValueChange={(val) => updateSettings({ weekStartsOn: val })}
                  options={[
                    { value: 'monday', label: 'Monday' },
                    { value: 'sunday', label: 'Sunday' },
                  ]}
                />
              </div>

              <button
                type="button"
                onClick={() => updateSettings({ showOptional: !settings.showOptional })}
                className="flex items-center gap-2.5 pt-1 text-left text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                <span
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                    settings.showOptional
                      ? 'border-[#00b8a3] bg-[#00b8a3] text-white'
                      : 'border-zinc-400 dark:border-zinc-600'
                  )}
                >
                  {settings.showOptional && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                </span>
                Show optional [O] problems by default
              </button>

              <button
                type="button"
                onClick={() => updateSettings({ compactDensity: !settings.compactDensity })}
                className="flex items-center gap-2.5 pt-1 text-left text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                <span
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                    settings.compactDensity
                      ? 'border-[#00b8a3] bg-[#00b8a3] text-white'
                      : 'border-zinc-400 dark:border-zinc-600'
                  )}
                >
                  {settings.compactDensity && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                </span>
                Compact problem row density
              </button>
              </div>
            </div>
          </section>

          {/* Backup & Export */}
          <section className="apple-glass rounded-[8px] border">
            <div className="border-b border-zinc-900/10 px-5 py-3.5 dark:border-white/[0.08]">
              <h2 className="text-sm font-bold tracking-tight">Backup &amp; Export</h2>
              <p className="text-xs text-zinc-500">
                Save or restore your progress, notes, code, and contests.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 p-5">
              <Button type="button" variant="outline" size="sm" onClick={() => void handleExportJson()}>
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleExportFullCsv}>
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
              <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-[7px] border border-zinc-900/20 bg-white/85 px-3 font-mono text-[11px] font-semibold text-zinc-900 hover:bg-white dark:border-white/20 dark:bg-white/6 dark:text-zinc-100 dark:hover:bg-white/12">
                <Upload className="h-3.5 w-3.5" />
                Import JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                />
              </label>
              {importError && <p className="w-full pt-1 text-xs text-[#ff375f]">{importError}</p>}
            </div>
          </section>

          {/* Danger Zone */}
          <section className="apple-glass flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[#ff375f]/30 border-l-2 border-l-[#ff375f] p-5">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#ff375f]">
                <AlertTriangle className="h-4 w-4" />
                Danger Zone
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Permanently wipe all progress, notes, contests, and settings.
              </p>
            </div>
            <Button variant="destructive" size="sm" onClick={() => setResetModal(true)}>
              <Trash2 className="h-3.5 w-3.5" />
              Reset All Progress
            </Button>
          </section>
        </div>
      )}

      {/* Edit Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Profile"
        description="Update your display name, coding handles, and study pace."
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          {/* Avatar Picker (9 generated avatars) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Avatar</span>
              {editAvatar && (
                <button
                  type="button"
                  onClick={() => setEditAvatar('')}
                  className="font-mono text-[10px] font-semibold text-zinc-500 hover:text-[var(--accent-text)] cursor-pointer"
                >
                  Use initials
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
              {PROFILE_AVATARS.map((av) => {
                const selected = editAvatar === av.src;
                return (
                  <button
                    key={av.id}
                    type="button"
                    title={av.label}
                    aria-label={`Select ${av.label} avatar`}
                    onClick={() => setEditAvatar(av.src)}
                    className={cn(
                      'doherty-press relative aspect-square overflow-hidden rounded-full border transition-all cursor-pointer',
                      selected
                        ? 'border-[var(--accent)] ring-2 ring-[var(--accent-border)] scale-105'
                        : 'border-zinc-900/12 opacity-80 hover:opacity-100 hover:border-zinc-400/50 dark:border-white/12'
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={av.src}
                      alt={av.label}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium">Color Theme</span>
            <ThemePicker value={editAccent} onChange={setEditAccent} compact />
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-prof-name" className="text-xs font-medium">
              Display Name
            </label>
            <Input
              id="edit-prof-name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="e.g. Alex"
              autoFocus
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="edit-prof-lc" className="text-xs font-medium">
                LeetCode Username
              </label>
              <Input
                id="edit-prof-lc"
                value={lcUsername}
                onChange={(e) => setLcUsername(e.target.value)}
                placeholder="e.g. java_coder"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-prof-cf" className="text-xs font-medium">
                Codeforces Handle
              </label>
              <Input
                id="edit-prof-cf"
                value={cfHandle}
                onChange={(e) => setCfHandle(e.target.value)}
                placeholder="e.g. cp_learner"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="edit-prof-plan" className="text-xs font-medium">
              Study Pace
            </label>
            <AppSelect<PlanType>
              ariaLabel="Study pace"
              value={editPlan}
              onValueChange={setEditPlan}
              options={[
                { value: 'beginner', label: 'Beginner (25 weeks)' },
                { value: 'accelerated', label: 'Accelerated (16 weeks)' },
              ]}
            />
          </div>
          {editError && <p className="text-xs font-medium text-[#ff375f]">{editError}</p>}
          <div className="flex justify-end gap-2 border-t border-zinc-900/12 pt-4 dark:border-white/12">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={editSaving}
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={editSaving}>
              {editSaving ? 'Saving…' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Import Preview Modal */}
      <Modal
        open={Boolean(importPreview)}
        onClose={() => setImportPreview(null)}
        title="Import JSON Backup"
        description={
          importPreview
            ? `Exported ${importPreview.bundle.exportedAt.slice(0, 10)} · ${
                Object.keys(importPreview.bundle.state.progress).length
              } problem records · ${importPreview.bundle.state.contests.length} contests.`
            : ''
        }
      >
        <div className="space-y-4 text-sm">
          <p className="text-zinc-600 dark:text-zinc-300">
            Choose whether to <strong>Merge</strong> (union, newest timestamp wins) or{' '}
            <strong>Replace</strong> your current data completely.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setImportPreview(null)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (!importPreview) return;
                await importBundle(importPreview.raw, 'replace');
                setImportPreview(null);
                addToast({ title: 'Backup restored (Replace)', variant: 'success' });
              }}
            >
              Replace
            </Button>
            <Button
              size="sm"
              onClick={async () => {
                if (!importPreview) return;
                await importBundle(importPreview.raw, 'merge');
                setImportPreview(null);
                addToast({ title: 'Backup merged successfully', variant: 'success' });
              }}
            >
              Merge
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reset confirm modal */}
      <Modal
        open={resetModal}
        onClose={() => {
          setResetModal(false);
          setConfirmReset('');
        }}
        title="Reset all progress?"
        description="Deletes all progress, notes, contests, lab items, and settings. Type RESET to confirm."
      >
        <div className="space-y-4">
          <Input
            value={confirmReset}
            onChange={(e) => setConfirmReset(e.target.value)}
            onKeyDown={async (e) => {
              if (e.key === 'Enter' && confirmReset === 'RESET') {
                e.preventDefault();
                await resetAllProgress();
                setResetModal(false);
                setConfirmReset('');
                addToast({ title: 'All progress reset', variant: 'warning' });
              }
            }}
            placeholder="Type RESET"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setResetModal(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={confirmReset !== 'RESET'}
              onClick={async () => {
                await resetAllProgress();
                setResetModal(false);
                setConfirmReset('');
                addToast({ title: 'All progress reset', variant: 'warning' });
              }}
            >
              Reset Everything
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
