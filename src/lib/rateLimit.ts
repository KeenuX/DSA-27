import { NextRequest, NextResponse } from 'next/server';

export interface RateLimitOptions {
  /** Logical bucket name (e.g. 'auth:signup') so routes never share counters */
  namespace: string;
  /** Maximum allowed requests within `windowMs` */
  limit: number;
  /** Sliding/fixed window duration in milliseconds */
  windowMs: number;
  /** User-friendly message returned on HTTP 429 */
  message?: string;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 5000;
const buckets = new Map<string, BucketEntry>();

export function getClientIp(req: NextRequest): string {
  // Prefer Vercel's platform-set header first so clients cannot spoof x-forwarded-for.
  const vercelIp = req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  if (vercelIp) return vercelIp;

  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;

  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  return 'unknown';
}

function pruneExpired(now: number): void {
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
  while (buckets.size >= MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (!oldest) break;
    buckets.delete(oldest);
  }
}

export function checkRateLimit(
  identifier: string,
  options: Pick<RateLimitOptions, 'namespace' | 'limit' | 'windowMs'>,
  now = Date.now()
): RateLimitResult {
  const key = `${options.namespace}:${identifier}`;
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      pruneExpired(now);
    }
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return {
      allowed: true,
      limit: options.limit,
      remaining: Math.max(0, options.limit - 1),
      retryAfterSec: Math.ceil(options.windowMs / 1000),
    };
  }

  existing.count += 1;
  const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  const remaining = Math.max(0, options.limit - existing.count);

  return {
    allowed: existing.count <= options.limit,
    limit: options.limit,
    remaining,
    retryAfterSec,
  };
}

/**
 * Returns a 429 NextResponse when the caller exceeds the configured limit, or null if allowed.
 */
export function enforceRateLimit(req: NextRequest, options: RateLimitOptions): NextResponse | null {
  const ip = getClientIp(req);
  const result = checkRateLimit(ip, options);
  if (result.allowed) return null;

  return NextResponse.json(
    {
      error:
        options.message ??
        'Too many requests right now. Please wait a moment and try again.',
    },
    {
      status: 429,
      headers: {
        'Cache-Control': 'no-store',
        'Retry-After': String(result.retryAfterSec),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
      },
    }
  );
}

/** Test-only helper to clear in-memory buckets between unit tests */
export function resetRateLimitBuckets(): void {
  buckets.clear();
}
