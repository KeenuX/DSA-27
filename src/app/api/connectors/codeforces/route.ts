import { NextRequest, NextResponse } from 'next/server';
import { CF_PROBLEMS } from '@/data/problems';

export const dynamic = 'force-dynamic';

interface CfUserInfo {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
}

interface CfRatingChange {
  contestId: number;
  contestName: string;
  rank: number;
  oldRating: number;
  newRating: number;
  ratingUpdateTimeSeconds: number;
}

interface CfSubmission {
  verdict?: string;
  creationTimeSeconds?: number;
  problem: { contestId?: number; index?: string };
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const MIN_REQUEST_GAP_MS = 2100;

let lastFetchAt = 0;
const cache = new Map<string, { at: number; data: unknown }>();
const CF_ID_SET = new Set(CF_PROBLEMS.map((p) => p.id));

async function throttledCfFetch<T>(url: string): Promise<T> {
  const cached = cache.get(url);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.data as T;
  }

  const elapsed = Date.now() - lastFetchAt;
  if (elapsed < MIN_REQUEST_GAP_MS) {
    await new Promise((r) => setTimeout(r, MIN_REQUEST_GAP_MS - elapsed));
  }
  lastFetchAt = Date.now();

  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Codeforces API HTTP ${res.status}`);
  }
  const json = (await res.json()) as { status: string; comment?: string; result: T };
  if (json.status !== 'OK') {
    throw new Error(json.comment ?? 'Codeforces API returned an error');
  }
  cache.set(url, { at: Date.now(), data: json.result });
  return json.result;
}

export async function GET(req: NextRequest) {
  const handle = req.nextUrl.searchParams.get('handle')?.trim();
  if (!handle) {
    return NextResponse.json({ error: 'Codeforces handle is required.' }, { status: 400 });
  }

  const clean = encodeURIComponent(handle);

  try {
    const users = await throttledCfFetch<CfUserInfo[]>(
      `https://codeforces.com/api/user.info?handles=${clean}`
    );
    const user = users[0];
    if (!user) {
      return NextResponse.json({ error: `Codeforces handle "${handle}" not found.` }, { status: 404 });
    }

    let ratingHistory: CfRatingChange[] = [];
    try {
      ratingHistory = await throttledCfFetch<CfRatingChange[]>(
        `https://codeforces.com/api/user.rating?handle=${clean}`
      );
    } catch {
      // Unrated users may have empty or unavailable rating history
      ratingHistory = [];
    }

    const submissions = await throttledCfFetch<CfSubmission[]>(
      `https://codeforces.com/api/user.status?handle=${clean}&from=1&count=1500`
    );

    const acceptedProblemIds: string[] = [];
    const solvedAtByProblemId: Record<string, string> = {};
    let totalAcceptedSubmissions = 0;

    for (const sub of submissions) {
      if (sub.verdict !== 'OK' || !sub.problem.contestId || !sub.problem.index) continue;
      totalAcceptedSubmissions += 1;
      const pid = `cf-${sub.problem.contestId}${sub.problem.index}`;
      if (CF_ID_SET.has(pid) && !solvedAtByProblemId[pid]) {
        acceptedProblemIds.push(pid);
        if (sub.creationTimeSeconds) {
          solvedAtByProblemId[pid] = new Date(sub.creationTimeSeconds * 1000).toISOString();
        }
      }
    }

    return NextResponse.json({
      user,
      ratingHistory,
      acceptedProblemIds,
      solvedAtByProblemId,
      totalAcceptedSubmissions,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Codeforces sync failed';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
