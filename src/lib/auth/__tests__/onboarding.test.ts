import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  clearOnboardingSkipped,
  getSafeReturnPath,
  hasSkippedOnboarding,
  markOnboardingSkipped,
  shouldShowOnboarding,
} from '@/lib/auth/onboarding';

function mockSupabase(result: { data: { username: string | null } | null; error: unknown }) {
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue(result),
        }),
      }),
    }),
  } as unknown as SupabaseClient;
}

describe('auth onboarding helpers', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('sanitizes post-auth return paths and never bounces back to landing/auth pages', () => {
    expect(getSafeReturnPath('/roadmap')).toBe('/roadmap');
    expect(getSafeReturnPath('/roadmap#step-9')).toBe('/roadmap#step-9');
    expect(getSafeReturnPath('/contests?tab=ladder')).toBe('/contests?tab=ladder');
    expect(getSafeReturnPath('/')).toBe('/dashboard');
    expect(getSafeReturnPath('/login')).toBe('/dashboard');
    expect(getSafeReturnPath('/signup')).toBe('/dashboard');
    expect(getSafeReturnPath('/onboarding')).toBe('/dashboard');
    expect(getSafeReturnPath('/auth/callback?code=123')).toBe('/dashboard');
    expect(getSafeReturnPath('https://evil.example')).toBe('/dashboard');
    expect(getSafeReturnPath('//evil.example')).toBe('/dashboard');
    expect(getSafeReturnPath(null)).toBe('/dashboard');
  });

  it('requests onboarding when profile has no username', async () => {
    const sbNull = mockSupabase({ data: { username: null }, error: null });
    const sbEmpty = mockSupabase({ data: { username: '   ' }, error: null });
    const sbMissing = mockSupabase({ data: null, error: null });

    expect(await shouldShowOnboarding(sbNull, 'u-1')).toBe(true);
    expect(await shouldShowOnboarding(sbEmpty, 'u-1')).toBe(true);
    expect(await shouldShowOnboarding(sbMissing, 'u-1')).toBe(true);
  });

  it('skips onboarding when username is set or query fails', async () => {
    const sbNamed = mockSupabase({ data: { username: 'alex' }, error: null });
    const sbErr = mockSupabase({ data: null, error: { message: 'boom' } });

    expect(await shouldShowOnboarding(sbNamed, 'u-1')).toBe(false);
    expect(await shouldShowOnboarding(sbErr, 'u-1')).toBe(false);
  });

  it('respects skip flag per user and clears it cleanly', async () => {
    const sb = mockSupabase({ data: { username: null }, error: null });

    expect(hasSkippedOnboarding('u-1')).toBe(false);
    markOnboardingSkipped('u-1');
    expect(hasSkippedOnboarding('u-1')).toBe(true);
    expect(await shouldShowOnboarding(sb, 'u-1')).toBe(false);
    expect(await shouldShowOnboarding(sb, 'u-2')).toBe(true);

    clearOnboardingSkipped('u-1');
    expect(hasSkippedOnboarding('u-1')).toBe(false);
    expect(await shouldShowOnboarding(sb, 'u-1')).toBe(true);
  });
});
