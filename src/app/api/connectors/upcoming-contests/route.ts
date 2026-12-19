import { NextRequest, NextResponse } from 'next/server';
import { enforceRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export interface UpcomingContestItem {
  id: string;
  platform: 'cf' | 'lc';
  name: string;
  startTimeSec: number;
  durationSec: number;
  url: string;
}

interface CfContestRow {
  id: number;
  name: string;
  phase: string;
  durationSeconds: number;
  startTimeSeconds?: number;
}

interface LcUpcomingRow {
  title: string;
  titleSlug: string;
  startTime: number;
  duration: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 7000;
const PUBLIC_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
};

let cachedPayload: {
  at: number;
  data: { contests: UpcomingContestItem[]; fetchedAt: string; partial: boolean };
} | null = null;

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCodeforcesUpcoming(): Promise<UpcomingContestItem[]> {
  const res = await fetchWithTimeout('https://codeforces.com/api/contest.list?gym=false', {
    method: 'GET',
  });
  if (!res.ok) throw new Error(`CF HTTP ${res.status}`);
  const json = (await res.json()) as { status: string; result?: CfContestRow[] };
  if (json.status !== 'OK' || !Array.isArray(json.result)) {
    throw new Error('CF response invalid');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  return json.result
    .filter((c) => c.phase === 'BEFORE' && typeof c.startTimeSeconds === 'number' && c.startTimeSeconds > nowSec)
    .sort((a, b) => (a.startTimeSeconds ?? 0) - (b.startTimeSeconds ?? 0))
    .slice(0, 6)
    .map((c) => ({
      id: `cf-${c.id}`,
      platform: 'cf' as const,
      name: c.name,
      startTimeSec: c.startTimeSeconds!,
      durationSec: c.durationSeconds,
      url: `https://codeforces.com/contest/${c.id}`,
    }));
}

const LC_UPCOMING_QUERY = `
  query dsa27UpcomingContests {
    upcomingContests {
      title
      titleSlug
      startTime
      duration
    }
  }
`;

async function fetchLeetCodeUpcoming(): Promise<UpcomingContestItem[]> {
  const res = await fetchWithTimeout('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com/contest/',
    },
    body: JSON.stringify({ query: LC_UPCOMING_QUERY }),
  });
  if (!res.ok) throw new Error(`LC HTTP ${res.status}`);
  const json = (await res.json()) as {
    data?: { upcomingContests?: LcUpcomingRow[] };
  };
  const list = json.data?.upcomingContests;
  if (!Array.isArray(list)) {
    throw new Error('LC response invalid');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  return list
    .filter((c) => typeof c.startTime === 'number' && c.startTime > nowSec)
    .sort((a, b) => a.startTime - b.startTime)
    .slice(0, 4)
    .map((c) => ({
      id: `lc-${c.titleSlug}`,
      platform: 'lc' as const,
      name: c.title,
      startTimeSec: c.startTime,
      durationSec: c.duration,
      url: `https://leetcode.com/contest/${c.titleSlug}/`,
    }));
}

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, {
    namespace: 'connector:upcoming-contests',
    limit: 30,
    windowMs: 60 * 1000,
    message: 'Too many contest refresh requests. Please wait a moment and try again.',
  });
  if (limited) return limited;

  if (cachedPayload && Date.now() - cachedPayload.at < CACHE_TTL_MS) {
    return NextResponse.json(cachedPayload.data, { headers: PUBLIC_CACHE_HEADERS });
  }

  const [cfRes, lcRes] = await Promise.allSettled([
    fetchCodeforcesUpcoming(),
    fetchLeetCodeUpcoming(),
  ]);

  const cfContests = cfRes.status === 'fulfilled' ? cfRes.value : [];
  const lcContests = lcRes.status === 'fulfilled' ? lcRes.value : [];
  const partial = cfRes.status === 'rejected' || lcRes.status === 'rejected';

  const contests = [...cfContests, ...lcContests].sort(
    (a, b) => a.startTimeSec - b.startTimeSec
  );

  const data = {
    contests,
    fetchedAt: new Date().toISOString(),
    partial,
  };

  if (contests.length > 0) {
    cachedPayload = { at: Date.now(), data };
  }

  return NextResponse.json(data, {
    status: contests.length === 0 && partial ? 502 : 200,
    headers: contests.length > 0 ? PUBLIC_CACHE_HEADERS : { 'Cache-Control': 'no-store' },
  });
}
