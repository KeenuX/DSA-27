'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Link2,
  Lock,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Badge } from '@/components/ui/badge';
import { SyncedCheckBadge } from '@/components/ui/synced-check';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { syncCodeforcesHandle } from '@/lib/cf/api';
import { parseLeetCodeBulkInput, syncLeetCodeUsername } from '@/lib/connectors/leetcode';
import { buildContestUrl } from '@/lib/links';
import { formatDisplayDate, getCfRankTitle } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';
import type { ContestEntry } from '@/types';

const AUTO_SYNC_STALE_MS = 6 * 60 * 60 * 1000; // 6 hours
const autoSyncedHandles = new Set<string>();

function isSyncStale(iso?: string): boolean {
  if (!iso) return true;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return true;
  return Date.now() - ms > AUTO_SYNC_STALE_MS;
}

export function PlatformConnectorsCard() {
  const {
    initialized,
    syncStatus,
    authUser,
    profile,
    dateFormat,
    updateProfile,
    markProblemsSolved,
    upsertContests,
    flushSync,
    addToast,
  } = useTrackerStore(
    useShallow((s) => ({
      initialized: s.initialized,
      syncStatus: s.syncStatus,
      authUser: s.authUser,
      profile: s.state.profile,
      dateFormat: s.state.settings.dateFormat,
      updateProfile: s.updateProfile,
      markProblemsSolved: s.markProblemsSolved,
      upsertContests: s.upsertContests,
      flushSync: s.flushSync,
      addToast: s.addToast,
    }))
  );

  const [lcInput, setLcInput] = React.useState(profile.lcUsername || '');
  const [cfInput, setCfInput] = React.useState(profile.cfHandle || '');
  const [syncingLc, setSyncingLc] = React.useState(false);
  const [syncingCf, setSyncingCf] = React.useState(false);
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [bulkText, setBulkText] = React.useState('');

  const prevLcRef = React.useRef(profile.lcUsername || '');
  const prevCfRef = React.useRef(profile.cfHandle || '');

  React.useEffect(() => {
    const nextLc = profile.lcUsername || '';
    if (nextLc !== prevLcRef.current) {
      setLcInput((cur) => (cur === prevLcRef.current || !cur ? nextLc : cur));
      prevLcRef.current = nextLc;
    }
    const nextCf = profile.cfHandle || '';
    if (nextCf !== prevCfRef.current) {
      setCfInput((cur) => (cur === prevCfRef.current || !cur ? nextCf : cur));
      prevCfRef.current = nextCf;
    }
  }, [profile.lcUsername, profile.cfHandle]);

  const handleSyncLeetCode = React.useCallback(
    async (silent = false, targetHandle?: string): Promise<boolean> => {
      const clean = (targetHandle ?? lcInput).trim();
      if (!clean) return false;
      setSyncingLc(true);
      try {
        const res = await syncLeetCodeUsername(clean, { force: !silent });
        const newlyMarked = markProblemsSolved(
          res.recentAcceptedProblemIds,
          res.solvedAtByProblemId
        );
        const nowIso = new Date().toISOString();
        const latestState = useTrackerStore.getState().state;

        updateProfile({
          lcUsername: res.username,
          lcTotalSolved: res.totalSolved,
          lcEasySolved: res.easySolved,
          lcMediumSolved: res.mediumSolved,
          lcHardSolved: res.hardSolved,
          lcContestsCount: res.contestsAttended,
          lcRating: res.contestRating ?? latestState.profile.lcRating,
          lastLcSyncedAt: nowIso,
          lastSyncedAt: nowIso,
        });
        prevLcRef.current = res.username;
        setLcInput(res.username);

        const existingNames = new Set(latestState.contests.map((c) => c.name));
        const newLcContests: ContestEntry[] = res.recentContests
          .filter((rc) => !existingNames.has(rc.title))
          .map((rc, idx) => ({
            id: `lc-rc-${rc.date}-${idx}-${rc.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}`,
            platform: 'lc',
            name: rc.title,
            kind: 'live',
            date: rc.date,
            solved: rc.solved,
            rank: rc.rank,
            ratingAfter: rc.rating,
            url: buildContestUrl({ id: `lc-rc-${idx}`, platform: 'lc', name: rc.title }),
            upsolve: [],
            notes: 'Imported from LeetCode public connector',
            updatedAt: nowIso,
          }));
        if (newLcContests.length > 0) {
          upsertContests(newLcContests);
        }

        // Persist handle, stats, contests, and newly solved problems to Supabase immediately
        await flushSync();

        if (!silent) {
          addToast({
            title: `LeetCode "${res.username}" connected`,
            description: `${res.totalSolved} total solved (${res.easySolved}E / ${res.mediumSolved}M / ${res.hardSolved}H) · ${res.recentAcceptedProblemIds.length} matched in recent ${res.recentScannedCount} AC submissions (${newlyMarked} newly marked).`,
            variant: 'success',
          });
        }
        return true;
      } catch (err) {
        if (!silent) {
          addToast({
            title: 'LeetCode sync failed',
            description: err instanceof Error ? err.message : 'Unable to reach LeetCode public API.',
            variant: 'warning',
          });
        }
        return false;
      } finally {
        setSyncingLc(false);
      }
    },
    [lcInput, markProblemsSolved, updateProfile, upsertContests, flushSync, addToast]
  );

  const handleSyncCodeforces = React.useCallback(
    async (silent = false, targetHandle?: string): Promise<boolean> => {
      const clean = (targetHandle ?? cfInput).trim();
      if (!clean) return false;
      setSyncingCf(true);
      try {
        const res = await syncCodeforcesHandle(clean, { force: !silent });
        const newlyMarked = markProblemsSolved(
          res.acceptedProblemIds,
          res.solvedAtByProblemId
        );
        const nowIso = new Date().toISOString();
        const latestState = useTrackerStore.getState().state;

        updateProfile({
          cfHandle: res.user.handle,
          cfRating: res.user.rating ?? latestState.profile.cfRating,
          cfMaxRating: res.user.maxRating ?? latestState.profile.cfMaxRating,
          cfRank: res.user.rank ?? latestState.profile.cfRank,
          lastCfSyncedAt: nowIso,
          lastSyncedAt: nowIso,
        });
        prevCfRef.current = res.user.handle;
        setCfInput(res.user.handle);

        const existingNames = new Set(latestState.contests.map((c) => c.name));
        const newCfContests: ContestEntry[] = res.ratingHistory
          .slice(-15)
          .filter((rc) => !existingNames.has(rc.contestName))
          .map((rc) => ({
            id: `cf-rc-${rc.contestId}`,
            platform: 'cf',
            name: rc.contestName,
            kind: 'live',
            date: new Date(rc.ratingUpdateTimeSeconds * 1000).toISOString().slice(0, 10),
            solved: 0,
            rank: rc.rank,
            ratingBefore: rc.oldRating,
            ratingAfter: rc.newRating,
            url: `https://codeforces.com/contest/${rc.contestId}`,
            upsolve: [],
            notes: 'Imported from Codeforces public connector',
            updatedAt: nowIso,
          }));
        if (newCfContests.length > 0) {
          upsertContests(newCfContests);
        }

        // Persist handle, stats, contests, and newly solved problems to Supabase immediately
        await flushSync();

        if (!silent) {
          addToast({
            title: `Codeforces "${res.user.handle}" connected`,
            description: `Rating: ${res.user.rating ?? 'Unrated'} (${res.user.rank ?? 'newbie'}) · ${res.acceptedProblemIds.length} roadmap CF problems matched (${newlyMarked} newly marked).`,
            variant: 'success',
          });
        }
        return true;
      } catch (err) {
        if (!silent) {
          addToast({
            title: 'Codeforces sync failed',
            description:
              err instanceof Error ? err.message : 'Unable to reach Codeforces public API.',
            variant: 'warning',
          });
        }
        return false;
      } finally {
        setSyncingCf(false);
      }
    },
    [cfInput, markProblemsSolved, updateProfile, upsertContests, flushSync, addToast]
  );

  // Silently refresh already-connected handles once per session if never synced or stale (>6h)
  React.useEffect(() => {
    if (!initialized || !authUser || syncStatus === 'syncing') return;

    const lc = profile.lcUsername?.trim();
    if (lc && isSyncStale(profile.lastLcSyncedAt)) {
      const lcKey = `${authUser.id}:lc:${lc.toLowerCase()}`;
      if (!autoSyncedHandles.has(lcKey)) {
        autoSyncedHandles.add(lcKey);
        void handleSyncLeetCode(true, lc);
      }
    }

    const cf = profile.cfHandle?.trim();
    if (cf && isSyncStale(profile.lastCfSyncedAt)) {
      const cfKey = `${authUser.id}:cf:${cf.toLowerCase()}`;
      if (!autoSyncedHandles.has(cfKey)) {
        autoSyncedHandles.add(cfKey);
        void handleSyncCodeforces(true, cf);
      }
    }
  }, [
    initialized,
    authUser,
    syncStatus,
    profile.lcUsername,
    profile.lastLcSyncedAt,
    profile.cfHandle,
    profile.lastCfSyncedAt,
    handleSyncLeetCode,
    handleSyncCodeforces,
  ]);

  const handleSyncBoth = async () => {
    const tasks: Promise<boolean>[] = [];
    if (lcInput.trim()) tasks.push(handleSyncLeetCode(false));
    if (cfInput.trim()) tasks.push(handleSyncCodeforces(false));
    await Promise.all(tasks);
  };

  const handleBulkImportLc = async () => {
    const { matchedIds, unmatchedTokens } = parseLeetCodeBulkInput(bulkText);
    if (matchedIds.length === 0) {
      addToast({
        title: 'No matching roadmap LeetCode problems found',
        description: 'Paste problem numbers (e.g. 1, 53, 1929) or LeetCode URLs.',
        variant: 'warning',
      });
      return;
    }
    const newlyMarked = markProblemsSolved(matchedIds);
    await flushSync();
    addToast({
      title: `Imported ${matchedIds.length} roadmap LeetCode problems`,
      description: `${newlyMarked} newly marked solved${unmatchedTokens.length ? ` (${unmatchedTokens.length} not in the 171-problem roadmap)` : ''}.`,
      variant: 'success',
    });
    setBulkText('');
    setBulkOpen(false);
  };

  const cfRank = getCfRankTitle(profile.cfRating || 0);

  if (!authUser) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[7px] border border-zinc-900/15 bg-zinc-900/[0.04] text-zinc-500 dark:border-white/14 dark:bg-white/[0.05] dark:text-zinc-400">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold tracking-tight">Platform Connectors</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Sign in to connect your LeetCode &amp; Codeforces accounts and sync progress.
              </p>
            </div>
          </div>
          <Link href="/login">
            <Button size="sm">Sign in</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-[var(--accent)]" />
              Platform Connectors
            </CardTitle>
            <CardDescription>
              Sync public stats, contest history, and solved roadmap problems. No login needed.
            </CardDescription>
          </div>
          {(lcInput.trim() || cfInput.trim()) && (
            <Button
              type="button"
              size="sm"
              disabled={syncingLc || syncingCf}
              onClick={() => void handleSyncBoth()}
            >
              <RefreshCw
                className={syncingLc || syncingCf ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}
              />
              Sync Connected
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="grid gap-4 md:grid-cols-2">
        {/* LeetCode Connector */}
        <div className="rounded-xl border border-zinc-200/80 bg-white/50 p-4 space-y-3 dark:border-white/10 dark:bg-white/4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent-soft)] text-xs font-extrabold text-[var(--accent-text)]">
                LC
              </span>
              <span className="font-semibold text-sm">LeetCode Connector</span>
            </div>
            {profile.lcUsername && profile.lastLcSyncedAt ? (
              <SyncedCheckBadge
                label={`Synced ${formatDisplayDate(profile.lastLcSyncedAt, dateFormat)}`}
              />
            ) : profile.lcUsername ? (
              <Badge variant="outline">Saved · Not synced</Badge>
            ) : (
              <Badge variant="outline">Not synced</Badge>
            )}
          </div>

          <div className="flex gap-2">
            <Input
              value={lcInput}
              onChange={(e) => setLcInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && lcInput.trim() && !syncingLc) {
                  e.preventDefault();
                  void handleSyncLeetCode();
                }
              }}
              placeholder="LeetCode username"
              aria-label="LeetCode username connector"
            />
            <Button
              type="button"
              size="sm"
              disabled={syncingLc || !lcInput.trim()}
              onClick={() => void handleSyncLeetCode(false)}
            >
              <RefreshCw className={syncingLc ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
              {syncingLc ? 'Syncing…' : 'Sync LC'}
            </Button>
          </div>

          {profile.lcUsername && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="secondary">Total: {profile.lcTotalSolved}</Badge>
              {profile.lcEasySolved !== undefined && (
                <Badge variant="easy">{profile.lcEasySolved} Easy</Badge>
              )}
              {profile.lcMediumSolved !== undefined && (
                <Badge variant="medium">{profile.lcMediumSolved} Med</Badge>
              )}
              {profile.lcHardSolved !== undefined && (
                <Badge variant="hard">{profile.lcHardSolved} Hard</Badge>
              )}
              {profile.lcRating !== undefined && (
                <Badge variant="accent">Contest: {profile.lcRating}</Badge>
              )}
              <a
                href={`https://leetcode.com/u/${encodeURIComponent(profile.lcUsername)}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline"
              >
                Profile <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          <p className="text-[11px] text-zinc-500">
            Syncs total counts, contests, and your latest 20 accepted problems. Use bulk import for
            older solves.
          </p>

          <button
            type="button"
            onClick={() => setBulkOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline"
          >
            {bulkOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            Import older LeetCode solves
          </button>

          {bulkOpen && (
            <div className="space-y-2 pt-1">
              <Textarea
                rows={3}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="Paste LC numbers, slugs, or URLs (e.g. 1, 53, 1929, https://leetcode.com/problems/koko-eating-bananas/)"
                className="min-h-[72px] text-xs font-mono"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!bulkText.trim()}
                onClick={() => void handleBulkImportLc()}
              >
                <Upload className="h-3.5 w-3.5" />
                Match &amp; Mark Solved
              </Button>
            </div>
          )}
        </div>

        {/* Codeforces Connector */}
        <div className="rounded-xl border border-zinc-200/80 bg-white/50 p-4 space-y-3 dark:border-white/10 dark:bg-white/4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/15 text-xs font-extrabold text-blue-600 dark:text-blue-400">
                CF
              </span>
              <span className="font-semibold text-sm">Codeforces Connector</span>
            </div>
            {profile.cfHandle && profile.lastCfSyncedAt ? (
              <SyncedCheckBadge
                label={`Synced ${formatDisplayDate(profile.lastCfSyncedAt, dateFormat)}`}
              />
            ) : profile.cfHandle ? (
              <Badge variant="outline">Saved · Not synced</Badge>
            ) : (
              <Badge variant="outline">Not synced</Badge>
            )}
          </div>

          <div className="flex gap-2">
            <Input
              value={cfInput}
              onChange={(e) => setCfInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && cfInput.trim() && !syncingCf) {
                  e.preventDefault();
                  void handleSyncCodeforces();
                }
              }}
              placeholder="Codeforces handle (e.g. tourist)"
              aria-label="Codeforces handle connector"
            />
            <Button
              type="button"
              size="sm"
              disabled={syncingCf || !cfInput.trim()}
              onClick={() => void handleSyncCodeforces(false)}
            >
              <RefreshCw className={syncingCf ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
              {syncingCf ? 'Syncing…' : 'Sync CF'}
            </Button>
          </div>

          {profile.cfHandle && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="secondary">
                Rating: {profile.cfRating || 'Unrated'}
              </Badge>
              {profile.cfMaxRating !== undefined && (
                <Badge variant="outline">Max: {profile.cfMaxRating}</Badge>
              )}
              <span className={`font-semibold capitalize ${cfRank.colorClass}`}>
                {profile.cfRank ?? cfRank.title}
              </span>
              <a
                href={`https://codeforces.com/profile/${encodeURIComponent(profile.cfHandle)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
              >
                Profile <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          <p className="text-[11px] text-zinc-500">
            Syncs rating, rank, recent contests, and accepted roadmap problems from your public
            submissions.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
