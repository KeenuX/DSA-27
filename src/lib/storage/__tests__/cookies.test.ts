import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACCENT_COOKIE_NAME,
  createDualAuthStorage,
  deleteChunkedCookie,
  FONT_COOKIE_NAME,
  getChunkedCookie,
  getCookie,
  getCookieConsent,
  getPreferenceCookie,
  RETURN_TO_COOKIE_NAME,
  setChunkedCookie,
  setCookieConsent,
  setPreferenceCookie,
  THEME_COOKIE_NAME,
} from '@/lib/storage/cookies';

function clearAllCookies() {
  if (!document.cookie) return;
  for (const part of document.cookie.split('; ')) {
    const eqIdx = part.indexOf('=');
    const name = eqIdx >= 0 ? part.slice(0, eqIdx) : part;
    document.cookie = `${name}=; Path=/; Max-Age=0`;
  }
}

describe('cookies & dual auth storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearAllCookies();
  });

  it('stores and retrieves small chunked cookies', () => {
    setChunkedCookie('sb-test-auth', '{"access_token":"abc"}');
    expect(getChunkedCookie('sb-test-auth')).toBe('{"access_token":"abc"}');
    deleteChunkedCookie('sb-test-auth');
    expect(getChunkedCookie('sb-test-auth')).toBeNull();
  });

  it('splits large payloads across multiple cookies and cleans stale chunks', () => {
    const large = JSON.stringify({ token: 'x'.repeat(7500), user: { email: 'a@b.com' } });
    setChunkedCookie('sb-large-auth', large);
    expect(getChunkedCookie('sb-large-auth')).toBe(large);
    expect(getCookie('sb-large-auth')).toBeNull();
    expect(document.cookie).toContain('sb-large-auth.0=');
    expect(document.cookie).toContain('sb-large-auth.1=');

    // Shrinking back to a small payload should remove chunked remnants
    setChunkedCookie('sb-large-auth', 'small');
    expect(getChunkedCookie('sb-large-auth')).toBe('small');
    expect(document.cookie).not.toContain('sb-large-auth.0=');
    expect(document.cookie).not.toContain('sb-large-auth.1=');

    // Re-growing then deleting should remove every chunk
    setChunkedCookie('sb-large-auth', large);
    deleteChunkedCookie('sb-large-auth');
    expect(getChunkedCookie('sb-large-auth')).toBeNull();
    expect(document.cookie).not.toContain('sb-large-auth.0=');
  });

  it('dual auth storage mirrors to cookies and recovers when localStorage is cleared', () => {
    const storage = createDualAuthStorage();
    const payload = JSON.stringify({ access_token: 'tok-123', refresh_token: 'ref-456' });

    storage.setItem('sb-proj-auth-token', payload);
    expect(window.localStorage.getItem('sb-proj-auth-token')).toBe(payload);
    expect(getChunkedCookie('sb-proj-auth-token')).toBe(payload);

    // Simulate localStorage being cleared while cookie survives
    window.localStorage.removeItem('sb-proj-auth-token');
    expect(storage.getItem('sb-proj-auth-token')).toBe(payload);
    // Re-hydrated back into localStorage
    expect(window.localStorage.getItem('sb-proj-auth-token')).toBe(payload);

    // Removing deletes both
    storage.removeItem('sb-proj-auth-token');
    expect(window.localStorage.getItem('sb-proj-auth-token')).toBeNull();
    expect(getChunkedCookie('sb-proj-auth-token')).toBeNull();
  });

  it('mirrors pre-existing localStorage session into cookies on first read', () => {
    const storage = createDualAuthStorage();
    window.localStorage.setItem('sb-legacy-auth-token', 'legacy-session');
    expect(getChunkedCookie('sb-legacy-auth-token')).toBeNull();

    expect(storage.getItem('sb-legacy-auth-token')).toBe('legacy-session');
    expect(getChunkedCookie('sb-legacy-auth-token')).toBe('legacy-session');
  });

  it('respects essential-only cookie consent for preference cookies', () => {
    expect(getCookieConsent()).toBeNull();
    setPreferenceCookie(THEME_COOKIE_NAME, 'dark');
    setPreferenceCookie(ACCENT_COOKIE_NAME, 'amber');
    setPreferenceCookie(FONT_COOKIE_NAME, 'classic');
    setPreferenceCookie(RETURN_TO_COOKIE_NAME, '/roadmap');
    expect(getPreferenceCookie(THEME_COOKIE_NAME)).toBe('dark');
    expect(getPreferenceCookie(FONT_COOKIE_NAME)).toBe('classic');

    setCookieConsent('essential');
    expect(getCookieConsent()).toBe('essential');
    expect(getCookie(THEME_COOKIE_NAME)).toBeNull();
    expect(getCookie(ACCENT_COOKIE_NAME)).toBeNull();
    expect(getCookie(FONT_COOKIE_NAME)).toBeNull();
    expect(getCookie(RETURN_TO_COOKIE_NAME)).toBeNull();

    // New preference writes are skipped while essential-only is selected
    setPreferenceCookie(THEME_COOKIE_NAME, 'light');
    expect(getPreferenceCookie(THEME_COOKIE_NAME)).toBeNull();

    // Switching back to 'all' re-enables preference cookies
    setCookieConsent('all');
    setPreferenceCookie(THEME_COOKIE_NAME, 'light');
    expect(getPreferenceCookie(THEME_COOKIE_NAME)).toBe('light');
  });

  it('prefers fresher rotated auth session from cookie over stale localStorage', () => {
    const storage = createDualAuthStorage();
    const stale = JSON.stringify({
      access_token: 'old',
      refresh_token: 'old-ref',
      expires_at: 1700000000,
    });
    const fresh = JSON.stringify({
      access_token: 'new',
      refresh_token: 'new-ref',
      expires_at: 1800000000,
    });

    window.localStorage.setItem('sb-proj-auth-token', stale);
    setChunkedCookie('sb-proj-auth-token', fresh);

    expect(storage.getItem('sb-proj-auth-token')).toBe(fresh);
    expect(window.localStorage.getItem('sb-proj-auth-token')).toBe(fresh);
  });

  it('recovers valid cookie session when localStorage holds corrupted JSON', () => {
    const storage = createDualAuthStorage();
    const valid = JSON.stringify({
      access_token: 'tok-ok',
      refresh_token: 'ref-ok',
      expires_at: 1800000000,
    });

    window.localStorage.setItem('sb-proj-auth-token', '{corrupted');
    setChunkedCookie('sb-proj-auth-token', valid);

    expect(storage.getItem('sb-proj-auth-token')).toBe(valid);
    expect(window.localStorage.getItem('sb-proj-auth-token')).toBe(valid);
  });

  it('updates stale cookie when localStorage holds a newer session', () => {
    const storage = createDualAuthStorage();
    const stale = JSON.stringify({
      access_token: 'old',
      refresh_token: 'old-ref',
      expires_at: 1700000000,
    });
    const fresh = JSON.stringify({
      access_token: 'new',
      refresh_token: 'new-ref',
      expires_at: 1800000000,
    });

    window.localStorage.setItem('sb-proj-auth-token', fresh);
    setChunkedCookie('sb-proj-auth-token', stale);

    expect(storage.getItem('sb-proj-auth-token')).toBe(fresh);
    expect(getChunkedCookie('sb-proj-auth-token')).toBe(fresh);
  });
});
