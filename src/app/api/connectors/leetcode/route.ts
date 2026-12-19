import { NextRequest, NextResponse } from 'next/server';
import { LC_PROBLEMS } from '@/data/problems';
import { enforceRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

interface LcGraphQlResponse {
  data?: {
    matchedUser?: {
      username: string;
      submissionCalendar?: string | null;
      submitStatsGlobal?: {
        acSubmissionNum?: Array<{ difficulty: string; count: number }>;
      };
    } | null;
    userContestRanking?: {
      attendedContestsCount: number;
      rating: number;
      globalRanking?: number;
    } | null;
    userContestRankingHistory?: Array<{
      attended: boolean;
      rating: number;
      ranking: number;
      problemsSolved: number;
      contest: {
        title: string;
        startTime: number;
      };
    }> | null;
    recentAcSubmissionList?: Array<{
      title: string;
      titleSlug: string;
      timestamp: string;
    }> | null;
  };
  errors?: Array<{ message: string }>;
}

const LC_QUERY = `
  query dsa27UserProfile($username: String!) {
    matchedUser(username: $username) {
      username
      submissionCalendar
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
    }
    userContestRanking(username: $username) {
      attendedContestsCount
      rating
      globalRanking
    }
    userContestRankingHistory(username: $username) {
      attended
      rating
      ranking
      problemsSolved
      contest {
        title
        startTime
      }
    }
    recentAcSubmissionList(username: $username, limit: 20) {
      title
      titleSlug
      timestamp
    }
  }
`;

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const HANDLE_RE = /^[a-zA-Z0-9._-]{1,40}$/;
const PUBLIC_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
};
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };
const cache = new Map<string, { at: number; payload: unknown }>();

const SLUG_TO_PROBLEM_ID = new Map<string, string>(
  LC_PROBLEMS.filter((p) => p.slug).map((p) => [p.slug!, p.id])
);

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, {
    namespace: 'connector:leetcode',
    limit: 15,
    windowMs: 60 * 1000,
    message: 'Too many LeetCode sync requests. Please wait a minute and try again.',
  });
  if (limited) return limited;

  const username = req.nextUrl.searchParams.get('username')?.trim();
  if (!username || !HANDLE_RE.test(username)) {
    return NextResponse.json(
      { error: 'Valid LeetCode username is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const cacheKey = username.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(cached.payload, { headers: PUBLIC_CACHE_HEADERS });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const res = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: 'https://leetcode.com',
        Origin: 'https://leetcode.com',
        'User-Agent': 'DSA-27-Step-Tracker/1.0',
      },
      body: JSON.stringify({
        query: LC_QUERY,
        variables: { username },
      }),
      signal: controller.signal,
      cache: 'no-store',
    });

    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json(
        { error: `LeetCode returned HTTP ${res.status}. Try again in a moment.` },
        { status: res.status === 429 ? 429 : 502, headers: NO_STORE_HEADERS }
      );
    }

    const json = (await res.json()) as LcGraphQlResponse;
    const matched = json.data?.matchedUser;
    if (!matched) {
      return NextResponse.json(
        { error: `LeetCode user "${username}" was not found.` },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const acNums = matched.submitStatsGlobal?.acSubmissionNum ?? [];
    const getCount = (diff: string) =>
      acNums.find((item) => item.difficulty === diff)?.count ?? 0;

    const recentAc = json.data?.recentAcSubmissionList ?? [];
    const recentAcceptedProblemIds: string[] = [];
    const solvedAtByProblemId: Record<string, string> = {};

    for (const sub of recentAc) {
      const pid = SLUG_TO_PROBLEM_ID.get(sub.titleSlug);
      if (pid && !solvedAtByProblemId[pid]) {
        recentAcceptedProblemIds.push(pid);
        const sec = Number(sub.timestamp);
        if (Number.isFinite(sec) && sec > 0) {
          solvedAtByProblemId[pid] = new Date(sec * 1000).toISOString();
        }
      }
    }

    const attendedContests = (json.data?.userContestRankingHistory ?? [])
      .filter((c) => c.attended)
      .slice(-15)
      .map((c) => ({
        title: c.contest.title,
        date: new Date(c.contest.startTime * 1000).toISOString().slice(0, 10),
        rating: Math.round(c.rating),
        rank: c.ranking,
        solved: c.problemsSolved,
      }));

    const submissionCalendar: Record<string, number> = {};
    if (matched.submissionCalendar) {
      try {
        const rawCal = JSON.parse(matched.submissionCalendar) as Record<string, number>;
        for (const [ts, count] of Object.entries(rawCal)) {
          const sec = Number(ts);
          const n = Number(count);
          if (Number.isFinite(sec) && sec > 0 && Number.isFinite(n) && n > 0) {
            const dateStr = new Date(sec * 1000).toISOString().slice(0, 10);
            submissionCalendar[dateStr] = (submissionCalendar[dateStr] ?? 0) + n;
          }
        }
      } catch {
        // Ignore malformed submissionCalendar JSON
      }
    }

    const payload = {
      username: matched.username,
      totalSolved: getCount('All'),
      easySolved: getCount('Easy'),
      mediumSolved: getCount('Medium'),
      hardSolved: getCount('Hard'),
      contestsAttended:
        json.data?.userContestRanking?.attendedContestsCount ?? attendedContests.length,
      contestRating: json.data?.userContestRanking?.rating
        ? Math.round(json.data.userContestRanking.rating)
        : undefined,
      recentAcceptedProblemIds,
      solvedAtByProblemId,
      recentContests: attendedContests,
      recentScannedCount: recentAc.length,
      submissionCalendar,
    };

    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(cacheKey, { at: Date.now(), payload });
    return NextResponse.json(payload, { headers: PUBLIC_CACHE_HEADERS });
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'LeetCode request timed out.'
        : err instanceof Error
          ? err.message
          : 'Failed to reach LeetCode.';
    return NextResponse.json({ error: message }, { status: 502, headers: NO_STORE_HEADERS });
  }
}
