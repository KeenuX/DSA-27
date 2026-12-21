'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp, Cookie, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  ACCENT_COOKIE_NAME,
  FONT_COOKIE_NAME,
  getCookieConsent,
  setCookieConsent,
  setPreferenceCookie,
  THEME_COOKIE_NAME,
  type CookieConsentValue,
} from '@/lib/storage/cookies';
import { useTrackerStore } from '@/store/useTrackerStore';

interface CookieBoxProps {
  open?: boolean;
  onClose?: () => void;
}

export function CookieBox({ open = false, onClose }: CookieBoxProps) {
  const [mounted, setMounted] = React.useState(false);
  const [consent, setConsent] = React.useState<CookieConsentValue | null>(null);
  const [expanded, setExpanded] = React.useState(false);

  const theme = useTrackerStore((s) => s.state.settings.theme);
  const accentTheme = useTrackerStore((s) => s.state.settings.accentTheme);
  const appFont = useTrackerStore((s) => s.state.settings.font);

  React.useEffect(() => {
    setMounted(true);
    setConsent(getCookieConsent());
  }, []);

  const visible = mounted && (open || consent === null);
  if (!visible) return null;

  const saveChoice = (choice: CookieConsentValue) => {
    setCookieConsent(choice);
    setConsent(choice);
    if (choice === 'all') {
      if (theme) setPreferenceCookie(THEME_COOKIE_NAME, theme);
      if (accentTheme) setPreferenceCookie(ACCENT_COOKIE_NAME, accentTheme);
      if (appFont) setPreferenceCookie(FONT_COOKIE_NAME, appFont);
    }
    setExpanded(false);
    onClose?.();
  };

  return (
    <aside
      role="dialog"
      aria-label="Cookie and session storage preferences"
      className="no-print fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-zinc-900/18 bg-white/95 p-4 text-zinc-900 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-[#17171a]/95 dark:text-zinc-100"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <Cookie className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold leading-tight">Cookie &amp; Session Storage</h2>
            <p className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
              {consent === 'all'
                ? 'All cookies enabled'
                : consent === 'essential'
                  ? 'Essential cookies only'
                  : 'Keep you signed in'}
            </p>
          </div>
        </div>
        {open && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cookie preferences"
            className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-900/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
        We use essential cookies to keep you signed in reliably across restarts, and optional
        preference cookies for your theme, accent color, font, and last visited page. No ads or tracking
        cookies.
      </p>

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="mt-2 flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--accent-text)] hover:underline"
      >
        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        {expanded ? 'Hide details' : 'View stored cookies'}
      </button>

      {expanded && (
        <div className="mt-2.5 space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/90 p-2.5 text-[11px] dark:border-white/10 dark:bg-black/25">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00b8a3]" />
            <div>
              <p className="font-semibold text-zinc-800 dark:text-zinc-100">
                Essential (Always on)
              </p>
              <p className="text-zinc-600 dark:text-zinc-400">
                <code>sb-*-auth-token</code> (persistent login backup),{' '}
                <code>dsa27_cookie_consent</code> (your choice here).
              </p>
            </div>
          </div>
          <div className="border-t border-zinc-200/80 pt-2 dark:border-white/10">
            <p className="font-semibold text-zinc-800 dark:text-zinc-100">
              Preferences (Optional)
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              <code>dsa27_theme</code>, <code>dsa27_accent</code>, <code>dsa27_font</code>, and{' '}
              <code>dsa27_return_to</code> (last visited page). Progress stays in{' '}
              <code>localStorage</code> / <code>IndexedDB</code> and Supabase.
            </p>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <Link
          href="/privacy"
          prefetch={false}
          className="font-mono text-[10px] text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Privacy
        </Link>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => saveChoice('essential')}
          >
            Essential Only
          </Button>
          <Button type="button" size="sm" onClick={() => saveChoice('all')}>
            Accept All
          </Button>
        </div>
      </div>
    </aside>
  );
}
