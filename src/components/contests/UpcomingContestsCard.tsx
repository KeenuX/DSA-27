'use client';

import * as React from 'react';
import { CalendarClock, ExternalLink, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { UpcomingContestItem } from '@/app/api/connectors/upcoming-contests/route';

const DEFAULT_VISIBLE = 4;

function formatDuration(durationSec: number): string {
  const totalMins = Math.round(durationSec / 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatCountdown(startTimeSec: number, nowSec: number): string {
  const diff = startTimeSec - nowSec;
  if (diff <= 0) return 'Starting';
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  if (days > 0) return `in ${days}d ${hours}h`;
  if (hours > 0) return `in ${hours}h ${mins}m`;
  return `in ${Math.max(1, mins)}m`;
}

function formatLocalStart(startTimeSec: number): string {
  const d = new Date(startTimeSec * 1000);
  return d.toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function UpcomingContestsCard() {
  const [contests, setContests] = React.useState<UpcomingContestItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState(false);
  const [filter, setFilter] = React.useState<'all' | 'cf' | 'lc'>('all');
  const [expanded, setExpanded] = React.useState(false);
  const [nowSec, setNowSec] = React.useState(() => Math.floor(Date.now() / 1000));

  const load = React.useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setError(false);
    try {
      const res = await fetch('/api/connectors/upcoming-contests');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { contests?: UpcomingContestItem[] };
      setContests(Array.isArray(json.contests) ? json.contests : []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    void load(false);
    const tick = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 60_000);
    return () => clearInterval(tick);
  }, [load]);

  const filtered = React.useMemo(
    () =>
      contests.filter(
        (c) => c.startTimeSec > nowSec - 60 && (filter === 'all' || c.platform === filter)
      ),
    [contests, filter, nowSec]
  );

  const visible = expanded ? filtered : filtered.slice(0, DEFAULT_VISIBLE);
  const hiddenCount = Math.max(0, filtered.length - DEFAULT_VISIBLE);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[var(--accent)]" />
            Upcoming Contests
          </CardTitle>

          <div className="flex items-center gap-1.5">
            {(['all', 'cf', 'lc'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setFilter(tab);
                  setExpanded(false);
                }}
                className={cn(
                  'rounded-[5px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer',
                  filter === tab
                    ? 'border-zinc-950 bg-[var(--accent)] text-[var(--accent-fg)] dark:border-[var(--accent)]'
                    : 'border-zinc-900/14 text-zinc-500 hover:border-zinc-900/30 hover:text-zinc-900 dark:border-white/14 dark:text-zinc-400 dark:hover:text-zinc-100'
                )}
              >
                {tab}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void load(true)}
              disabled={refreshing}
              aria-label="Refresh upcoming contests"
              title="Refresh"
              className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-[5px] border border-zinc-900/14 text-zinc-500 transition-colors hover:border-zinc-900/30 hover:text-zinc-900 disabled:opacity-50 dark:border-white/14 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
            >
              <RefreshCw className={cn('h-3 w-3', refreshing && 'animate-spin')} />
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-2">
        {loading ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="yt-shimmer h-14 rounded-[7px]" />
            ))}
          </div>
        ) : error && contests.length === 0 ? (
          <p className="py-2 text-xs text-zinc-500">
            Could not load upcoming contests right now. Check back shortly or hit refresh.
          </p>
        ) : visible.length === 0 ? (
          <p className="py-2 text-xs text-zinc-500">
            No upcoming {filter === 'all' ? '' : `${filter.toUpperCase()} `}contests scheduled right
            now.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {visible.map((c) => {
              const within24h = c.startTimeSec - nowSec <= 86400;
              return (
                <a
                  key={c.id}
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-[7px] border border-zinc-900/12 bg-zinc-900/[0.02] px-3.5 py-2.5 transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] dark:border-white/10 dark:bg-white/[0.02]"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Badge variant={c.platform === 'cf' ? 'secondary' : 'accent'}>
                        {c.platform.toUpperCase()}
                      </Badge>
                      <span className="truncate text-sm font-semibold text-zinc-900 group-hover:text-[var(--accent-text)] dark:text-zinc-100">
                        {c.name}
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                    <div className="text-[11px] text-zinc-500 tabular-nums">
                      {formatLocalStart(c.startTimeSec)} · {formatDuration(c.durationSec)}
                    </div>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider tabular-nums',
                      within24h ? 'text-[var(--accent-text)]' : 'text-zinc-500 dark:text-zinc-400'
                    )}
                  >
                    {formatCountdown(c.startTimeSec, nowSec)}
                  </span>
                </a>
              );
            })}
          </div>
        )}

        {hiddenCount > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 hover:text-[var(--accent-text)] cursor-pointer"
            >
              {expanded ? 'Show fewer' : `Show ${hiddenCount} more`}
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
