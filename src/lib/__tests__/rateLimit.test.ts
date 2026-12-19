import { beforeEach, describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimitBuckets } from '@/lib/rateLimit';

describe('rateLimit', () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it('allows requests up to the limit and blocks afterwards until window resets', () => {
    const t0 = 1_000_000;
    const opts = { namespace: 'auth:signup', limit: 3, windowMs: 60_000 };

    expect(checkRateLimit('1.2.3.4', opts, t0)).toMatchObject({ allowed: true, remaining: 2 });
    expect(checkRateLimit('1.2.3.4', opts, t0 + 1000)).toMatchObject({
      allowed: true,
      remaining: 1,
    });
    expect(checkRateLimit('1.2.3.4', opts, t0 + 2000)).toMatchObject({
      allowed: true,
      remaining: 0,
    });

    const blocked = checkRateLimit('1.2.3.4', opts, t0 + 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBe(57);

    // Different IP is unaffected
    expect(checkRateLimit('5.6.7.8', opts, t0 + 3000).allowed).toBe(true);

    // After window expires, resets cleanly
    expect(checkRateLimit('1.2.3.4', opts, t0 + 60_001)).toMatchObject({
      allowed: true,
      remaining: 2,
    });
  });

  it('isolates different namespaces for the same IP', () => {
    const t0 = 2_000_000;
    expect(checkRateLimit('1.2.3.4', { namespace: 'a', limit: 1, windowMs: 10_000 }, t0).allowed).toBe(true);
    expect(checkRateLimit('1.2.3.4', { namespace: 'a', limit: 1, windowMs: 10_000 }, t0).allowed).toBe(false);
    expect(checkRateLimit('1.2.3.4', { namespace: 'b', limit: 1, windowMs: 10_000 }, t0).allowed).toBe(true);
  });
});
