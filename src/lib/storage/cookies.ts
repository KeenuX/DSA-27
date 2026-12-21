export const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 400; // 400 days (browser max)
export const CONSENT_COOKIE_NAME = 'dsa27_cookie_consent';
export const THEME_COOKIE_NAME = 'dsa27_theme';
export const ACCENT_COOKIE_NAME = 'dsa27_accent';
export const FONT_COOKIE_NAME = 'dsa27_font';
export const RETURN_TO_COOKIE_NAME = 'dsa27_return_to';

export type CookieConsentValue = 'all' | 'essential';

const CHUNK_SIZE = 3000;
const MAX_CHUNKS = 32;
const COOKIE_NAME_SAFE_RE = /[^a-zA-Z0-9._-]/g;

function canUseDocumentCookie(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function cookieSecurityAttr(): string {
  if (typeof window === 'undefined') return '';
  return window.location.protocol === 'https:' ? '; Secure' : '';
}

function sanitizeCookieName(name: string): string {
  return name.replace(COOKIE_NAME_SAFE_RE, '_');
}

function readRawCookie(name: string): string | null {
  if (!canUseDocumentCookie()) return null;
  const target = `${name}=`;
  const parts = document.cookie ? document.cookie.split(';') : [];
  for (const rawPart of parts) {
    const part = rawPart.trimStart();
    if (part.startsWith(target)) {
      return part.slice(target.length);
    }
  }
  return null;
}

function writeRawCookie(name: string, rawValue: string, maxAgeSec: number): void {
  if (!canUseDocumentCookie()) return;
  const expires =
    maxAgeSec <= 0
      ? 'Thu, 01 Jan 1970 00:00:00 GMT'
      : new Date(Date.now() + maxAgeSec * 1000).toUTCString();
  document.cookie = `${name}=${rawValue}; Path=/; Max-Age=${maxAgeSec}; Expires=${expires}; SameSite=Lax${cookieSecurityAttr()}`;
}

export function getCookie(name: string): string | null {
  const safeName = sanitizeCookieName(name);
  const raw = readRawCookie(safeName);
  if (raw === null) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function setCookie(name: string, value: string, maxAgeSec: number = COOKIE_MAX_AGE_SEC): void {
  const safeName = sanitizeCookieName(name);
  writeRawCookie(safeName, encodeURIComponent(value), maxAgeSec);
}

export function deleteCookie(name: string): void {
  const safeName = sanitizeCookieName(name);
  writeRawCookie(safeName, '', 0);
}

/**
 * Stores potentially large values (such as Supabase auth sessions) across
 * indexed cookies so every individual cookie stays safely below the 4 KB limit.
 * The value is URI-encoded first, then sliced into fixed-size chunks.
 */
export function setChunkedCookie(
  name: string,
  value: string,
  maxAgeSec: number = COOKIE_MAX_AGE_SEC
): void {
  if (!canUseDocumentCookie()) return;
  const safeName = sanitizeCookieName(name);
  const encoded = encodeURIComponent(value);

  if (encoded.length <= CHUNK_SIZE) {
    writeRawCookie(safeName, encoded, maxAgeSec);
    // Clean up any leftover chunked keys from an earlier larger value
    for (let i = 0; i < MAX_CHUNKS; i++) {
      if (readRawCookie(`${safeName}.${i}`) !== null) {
        writeRawCookie(`${safeName}.${i}`, '', 0);
      } else if (i > 0) {
        break;
      }
    }
    return;
  }

  // Remove single-cookie representation if migrating from small to chunked
  if (readRawCookie(safeName) !== null) {
    writeRawCookie(safeName, '', 0);
  }

  const chunkCount = Math.ceil(encoded.length / CHUNK_SIZE);
  for (let i = 0; i < chunkCount; i++) {
    const slice = encoded.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    writeRawCookie(`${safeName}.${i}`, slice, maxAgeSec);
  }
  // Remove any stale trailing chunks from a previous larger payload
  for (let i = chunkCount; i < MAX_CHUNKS; i++) {
    if (readRawCookie(`${safeName}.${i}`) !== null) {
      writeRawCookie(`${safeName}.${i}`, '', 0);
    } else {
      break;
    }
  }
}

export function getChunkedCookie(name: string): string | null {
  if (!canUseDocumentCookie()) return null;
  const safeName = sanitizeCookieName(name);

  const single = readRawCookie(safeName);
  if (single !== null) {
    try {
      return decodeURIComponent(single);
    } catch {
      return single;
    }
  }

  const chunks: string[] = [];
  for (let i = 0; i < MAX_CHUNKS; i++) {
    const part = readRawCookie(`${safeName}.${i}`);
    if (part === null) break;
    chunks.push(part);
  }
  if (chunks.length === 0) return null;

  const joined = chunks.join('');
  try {
    return decodeURIComponent(joined);
  } catch {
    return null;
  }
}

export function deleteChunkedCookie(name: string): void {
  if (!canUseDocumentCookie()) return;
  const safeName = sanitizeCookieName(name);
  writeRawCookie(safeName, '', 0);
  for (let i = 0; i < MAX_CHUNKS; i++) {
    if (readRawCookie(`${safeName}.${i}`) !== null) {
      writeRawCookie(`${safeName}.${i}`, '', 0);
    } else if (i > 0) {
      break;
    }
  }
}

export function getCookieConsent(): CookieConsentValue | null {
  const value = getCookie(CONSENT_COOKIE_NAME);
  if (value === 'all' || value === 'essential') return value;
  return null;
}

export function setCookieConsent(value: CookieConsentValue): void {
  setCookie(CONSENT_COOKIE_NAME, value, COOKIE_MAX_AGE_SEC);
  if (value === 'essential') {
    clearPreferenceCookies();
  }
}

export function canStorePreferenceCookies(): boolean {
  // Preferences are stored by default until a user explicitly selects Essential Only
  return getCookieConsent() !== 'essential';
}

export function setPreferenceCookie(name: string, value: string): void {
  if (!canStorePreferenceCookies()) return;
  setCookie(name, value, COOKIE_MAX_AGE_SEC);
}

export function getPreferenceCookie(name: string): string | null {
  if (!canStorePreferenceCookies()) return null;
  return getCookie(name);
}

export function clearPreferenceCookies(): void {
  deleteCookie(THEME_COOKIE_NAME);
  deleteCookie(ACCENT_COOKIE_NAME);
  deleteCookie(FONT_COOKIE_NAME);
  deleteCookie(RETURN_TO_COOKIE_NAME);
}

export interface AuthStorageAdapter {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function parseAuthExpiry(raw: string): { validJson: boolean; expiresAt: number | null } {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const expiresAt = (parsed as { expires_at?: unknown }).expires_at;
      if (typeof expiresAt === 'number' && Number.isFinite(expiresAt)) {
        return { validJson: true, expiresAt };
      }
    }
    return { validJson: true, expiresAt: null };
  } catch {
    return { validJson: false, expiresAt: null };
  }
}

/**
 * Dual-backed storage for Supabase Auth sessions.
 * Writes every auth value to both localStorage and a persistent chunked cookie
 * (400-day Max-Age + Expires, SameSite=Lax, Secure on HTTPS). If localStorage is
 * cleared, unavailable, corrupted, or stale relative to a rotated token saved in
 * the cookie, the fresher valid session is restored and re-mirrored.
 */
export function createDualAuthStorage(): AuthStorageAdapter {
  const safeSetLocal = (key: string, value: string) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore localStorage quota/privacy errors; cookie remains source of truth
    }
  };

  return {
    getItem(key: string): string | null {
      if (typeof window === 'undefined') return null;

      let fromLocal: string | null = null;
      try {
        fromLocal = window.localStorage.getItem(key);
      } catch {
        fromLocal = null;
      }
      const fromCookie = getChunkedCookie(key);

      if (fromLocal !== null && fromCookie === null) {
        // Mirror pre-existing localStorage sessions into cookies on first read
        setChunkedCookie(key, fromLocal);
        return fromLocal;
      }

      if (fromLocal === null && fromCookie !== null) {
        safeSetLocal(key, fromCookie);
        return fromCookie;
      }

      if (fromLocal !== null && fromCookie !== null) {
        if (fromLocal === fromCookie) return fromLocal;

        const localMeta = parseAuthExpiry(fromLocal);
        const cookieMeta = parseAuthExpiry(fromCookie);

        // Recover if localStorage holds corrupted JSON while cookie is intact
        if (!localMeta.validJson && cookieMeta.validJson) {
          safeSetLocal(key, fromCookie);
          return fromCookie;
        }

        // If cookie holds a newer rotated session (e.g. localStorage write failed on quota),
        // prefer cookie so we do not submit a revoked refresh token.
        if (
          cookieMeta.validJson &&
          cookieMeta.expiresAt !== null &&
          (localMeta.expiresAt === null || cookieMeta.expiresAt > localMeta.expiresAt)
        ) {
          safeSetLocal(key, fromCookie);
          return fromCookie;
        }

        // Otherwise keep localStorage as source of truth and update stale cookie
        setChunkedCookie(key, fromLocal);
        return fromLocal;
      }

      return null;
    },

    setItem(key: string, value: string): void {
      if (typeof window === 'undefined') return;
      safeSetLocal(key, value);
      setChunkedCookie(key, value);
    },

    removeItem(key: string): void {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore
      }
      deleteChunkedCookie(key);
    },
  };
}
