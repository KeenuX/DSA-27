import { LC_PROBLEMS } from '@/data/problems';

export interface LeetCodeSyncResult {
  username: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  contestsAttended: number;
  contestRating?: number;
  recentAcceptedProblemIds: string[];
  solvedAtByProblemId: Record<string, string>;
  recentContests: Array<{
    title: string;
    date: string;
    rating: number;
    rank: number;
    solved: number;
  }>;
  recentScannedCount: number;
  submissionCalendar?: Record<string, number>;
}

const LC_CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;
const lcClientCache = new Map<string, { at: number; data: LeetCodeSyncResult }>();
const lcInFlight = new Map<string, Promise<LeetCodeSyncResult>>();

export async function syncLeetCodeUsername(
  username: string,
  options?: { force?: boolean }
): Promise<LeetCodeSyncResult> {
  const clean = username.trim();
  if (!clean) {
    throw new Error('Please enter a valid LeetCode username.');
  }

  const key = clean.toLowerCase();
  if (!options?.force) {
    const cached = lcClientCache.get(key);
    if (cached && Date.now() - cached.at < LC_CLIENT_CACHE_TTL_MS) {
      return cached.data;
    }
    const existing = lcInFlight.get(key);
    if (existing) {
      return existing;
    }
  }

  const promise = (async () => {
    const res = await fetch(`/api/connectors/leetcode?username=${encodeURIComponent(clean)}`);
    const json = (await res.json()) as LeetCodeSyncResult & { error?: string };
    if (!res.ok) {
      throw new Error(json.error ?? `LeetCode sync failed (HTTP ${res.status})`);
    }
    lcClientCache.set(key, { at: Date.now(), data: json });
    return json;
  })().finally(() => {
    lcInFlight.delete(key);
  });

  lcInFlight.set(key, promise);
  return promise;
}

const NUMBER_TO_ID = new Map<number, string>(
  LC_PROBLEMS.filter((p) => p.number !== undefined).map((p) => [p.number!, p.id])
);

const SLUG_TO_ID = new Map<string, string>(
  LC_PROBLEMS.filter((p) => p.slug).map((p) => [p.slug!.toLowerCase(), p.id])
);

/**
 * Parses pasted LeetCode problem numbers (#1, 53, 1929), slugs (two-sum),
 * or full URLs (https://leetcode.com/problems/two-sum/) into matching roadmap IDs.
 */
export function parseLeetCodeBulkInput(raw: string): {
  matchedIds: string[];
  unmatchedTokens: string[];
} {
  const tokens = raw
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const matchedSet = new Set<string>();
  const unmatchedTokens: string[] = [];

  for (const token of tokens) {
    // 1. Check URL: https://leetcode.com/problems/<slug>/...
    const urlMatch = /leetcode\.com\/problems\/([a-z0-9-]+)/i.exec(token);
    if (urlMatch && urlMatch[1]) {
      const id = SLUG_TO_ID.get(urlMatch[1].toLowerCase());
      if (id) {
        matchedSet.add(id);
      } else {
        unmatchedTokens.push(token);
      }
      continue;
    }

    // 2. Check numeric problem number: 1, #1, lc-1
    const numMatch = /^(?:lc-|#)?(\d+)$/i.exec(token);
    if (numMatch && numMatch[1]) {
      const id = NUMBER_TO_ID.get(Number(numMatch[1]));
      if (id) {
        matchedSet.add(id);
      } else {
        unmatchedTokens.push(token);
      }
      continue;
    }

    // 3. Check slug directly
    const slugId = SLUG_TO_ID.get(token.toLowerCase().replace(/^\/|\/$/g, ''));
    if (slugId) {
      matchedSet.add(slugId);
    } else {
      unmatchedTokens.push(token);
    }
  }

  return {
    matchedIds: Array.from(matchedSet),
    unmatchedTokens,
  };
}
