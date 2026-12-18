export interface CfUserInfo {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
}

export interface CfRatingChange {
  contestId: number;
  contestName: string;
  rank: number;
  oldRating: number;
  newRating: number;
  ratingUpdateTimeSeconds: number;
}

export interface CfSyncResult {
  user: CfUserInfo;
  ratingHistory: CfRatingChange[];
  acceptedProblemIds: string[]; // e.g., ['cf-4A', 'cf-231A']
  solvedAtByProblemId?: Record<string, string>;
  totalAcceptedSubmissions?: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const MIN_REQUEST_GAP_MS = 2100;

let lastFetchAt = 0;
const responseCache = new Map<string, { at: number; data: unknown }>();

async function throttledCfFetch<T>(url: string): Promise<T> {
  const cached = responseCache.get(url);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.data as T;
  }

  const elapsed = Date.now() - lastFetchAt;
  if (elapsed < MIN_REQUEST_GAP_MS) {
    await new Promise((r) => setTimeout(r, MIN_REQUEST_GAP_MS - elapsed));
  }
  lastFetchAt = Date.now();

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Codeforces API HTTP ${res.status}`);
  }
  const json = (await res.json()) as { status: string; comment?: string; result: T };
  if (json.status !== 'OK') {
    throw new Error(json.comment ?? 'Codeforces API returned an error');
  }

  responseCache.set(url, { at: Date.now(), data: json.result });
  return json.result;
}

const cfInFlight = new Map<string, Promise<CfSyncResult>>();

export async function syncCodeforcesHandle(
  handle: string,
  options?: { force?: boolean }
): Promise<CfSyncResult> {
  const clean = handle.trim();
  if (!clean) throw new Error('Please enter a valid Codeforces handle.');

  const key = `cf:${clean.toLowerCase()}`;
  if (!options?.force) {
    const cached = responseCache.get(key);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      return cached.data as CfSyncResult;
    }
    const pending = cfInFlight.get(key);
    if (pending) return pending;
  }

  // Prefer server-side connector route when running in the browser to avoid CORS/ad-blocker issues
  if (typeof window !== 'undefined') {
    const promise = (async () => {
      try {
        const res = await fetch(`/api/connectors/codeforces?handle=${encodeURIComponent(clean)}`);
        const json = (await res.json()) as CfSyncResult & { error?: string };
        if (!res.ok) {
          throw new Error(json.error ?? `Codeforces sync failed (HTTP ${res.status})`);
        }
        responseCache.set(key, { at: Date.now(), data: json });
        return json;
      } catch (err) {
        // If local static/offline fallback, try direct public fetch only if network error
        if (err instanceof Error && !err.message.includes('Failed to fetch')) {
          throw err;
        }
        return fetchCfDirect(clean);
      }
    })().finally(() => {
      cfInFlight.delete(key);
    });
    cfInFlight.set(key, promise);
    return promise;
  }

  return fetchCfDirect(clean);
}

async function fetchCfDirect(clean: string): Promise<CfSyncResult> {

  const encoded = encodeURIComponent(clean);
  const users = await throttledCfFetch<CfUserInfo[]>(
    `https://codeforces.com/api/user.info?handles=${encoded}`
  );
  const user = users[0];
  if (!user) throw new Error('Codeforces user not found.');

  let ratingHistory: CfRatingChange[] = [];
  try {
    ratingHistory = await throttledCfFetch<CfRatingChange[]>(
      `https://codeforces.com/api/user.rating?handle=${encoded}`
    );
  } catch {
    ratingHistory = [];
  }

  interface CfSubmission {
    verdict?: string;
    creationTimeSeconds?: number;
    problem: { contestId?: number; index?: string };
  }
  const submissions = await throttledCfFetch<CfSubmission[]>(
    `https://codeforces.com/api/user.status?handle=${encoded}&from=1&count=1500`
  );

  const accepted = new Set<string>();
  const solvedAtByProblemId: Record<string, string> = {};
  for (const sub of submissions) {
    if (sub.verdict === 'OK' && sub.problem.contestId && sub.problem.index) {
      const pid = `cf-${sub.problem.contestId}${sub.problem.index}`;
      accepted.add(pid);
      if (sub.creationTimeSeconds && !solvedAtByProblemId[pid]) {
        solvedAtByProblemId[pid] = new Date(sub.creationTimeSeconds * 1000).toISOString();
      }
    }
  }

  return {
    user,
    ratingHistory,
    acceptedProblemIds: Array.from(accepted),
    solvedAtByProblemId,
  };
}
