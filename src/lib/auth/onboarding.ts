import type { SupabaseClient } from '@supabase/supabase-js';

const SKIP_KEY_PREFIX = 'dsa27:onboarding-skipped:';

const AUTH_EXCLUDED_PATHS = new Set(['/', '/login', '/signup', '/forgot-password', '/onboarding']);

export function getSafeReturnPath(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return fallback;
  const pathname = raw.split('?')[0]?.split('#')[0] ?? raw;
  if (AUTH_EXCLUDED_PATHS.has(pathname) || pathname.startsWith('/auth/')) {
    return fallback;
  }
  return raw;
}

export function hasSkippedOnboarding(userId: string): boolean {
  if (typeof window === 'undefined' || !userId) return false;
  try {
    return window.localStorage.getItem(`${SKIP_KEY_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

export function markOnboardingSkipped(userId: string): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(`${SKIP_KEY_PREFIX}${userId}`, '1');
  } catch {
    // Ignore storage errors
  }
}

export function clearOnboardingSkipped(userId: string): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.removeItem(`${SKIP_KEY_PREFIX}${userId}`);
  } catch {
    // Ignore storage errors
  }
}

export async function shouldShowOnboarding(
  sb: SupabaseClient,
  userId: string
): Promise<boolean> {
  if (!userId || hasSkippedOnboarding(userId)) return false;
  try {
    const { data, error } = await sb
      .from('profiles')
      .select('username')
      .eq('id', userId)
      .maybeSingle();
    if (error) return false;
    return !data?.username?.trim();
  } catch {
    return false;
  }
}
