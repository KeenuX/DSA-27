'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, Info, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { CookieBox } from '@/components/layout/CookieBox';
import { GuestMergeModal } from '@/components/layout/GuestMergeModal';
import { Navbar } from '@/components/layout/Navbar';
import { ToastContainer } from '@/components/layout/ToastContainer';
import { TopNavigationProgress } from '@/components/layout/TopNavigationProgress';
import { ProductTour } from '@/components/tour/ProductTour';
import { AppLogo } from '@/components/ui/logo';
import { useWindowRubberBand } from '@/components/ui/motion';
import { RouteSkeletonForPath } from '@/components/ui/skeleton';
import { UI_STRINGS } from '@/data/i18n';
import { RETURN_TO_COOKIE_NAME, setPreferenceCookie } from '@/lib/storage/cookies';
import { useTrackerStore } from '@/store/useTrackerStore';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [pendingRoute, setPendingRoute] = React.useState<string | null>(null);
  const [cookieBoxOpen, setCookieBoxOpen] = React.useState(false);
  const mainRef = React.useRef<HTMLElement>(null);
  useWindowRubberBand(mainRef);
  const {
    initialized,
    authUser,
    storageWarning,
    guestBannerDismissed,
    dismissStorageWarning,
    updateSettings,
  } = useTrackerStore(
    useShallow((s) => ({
      initialized: s.initialized,
      authUser: s.authUser,
      storageWarning: s.storageWarning,
      guestBannerDismissed: s.state.settings.guestBannerDismissed,
      dismissStorageWarning: s.dismissStorageWarning,
      updateSettings: s.updateSettings,
    }))
  );

  const isPublicAuthPage =
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password' ||
    pathname.startsWith('/auth/');
  const showGuestBanner = initialized && !authUser && !guestBannerDismissed && !isPublicAuthPage;

  // Remember the last non-auth page so logging in returns the user right where they were
  React.useEffect(() => {
    const isAuthRoute =
      pathname === '/' ||
      pathname === '/onboarding' ||
      pathname === '/login' ||
      pathname === '/signup' ||
      pathname === '/forgot-password' ||
      pathname.startsWith('/auth/');
    if (!isAuthRoute) {
      setPreferenceCookie(RETURN_TO_COOKIE_NAME, pathname);
      try {
        sessionStorage.setItem('dsa27:return-to', pathname);
      } catch {
        // Ignore storage errors
      }
    }
  }, [pathname]);

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--background)] text-[var(--foreground)]">
      {/* Architectural drafting grid backdrop for liquid glass refraction */}
      <div aria-hidden="true" className="lg-ambient-bg pointer-events-none fixed inset-0 z-0" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <TopNavigationProgress onPendingRoute={setPendingRoute} />
        <Navbar />

        {storageWarning && (
          <div
            role="alert"
            className="border-b border-zinc-900/20 bg-[var(--accent-soft)] px-4 py-2 font-mono text-[11px] text-zinc-950 dark:border-white/15 dark:text-zinc-100 no-print"
          >
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                {storageWarning}
              </span>
              <button
                type="button"
                onClick={dismissStorageWarning}
                aria-label="Dismiss storage warning"
                className="rounded-[5px] p-1 hover:bg-black/10 dark:hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {showGuestBanner && (
          <div className="border-b border-zinc-900/14 bg-white/85 px-4 py-1.5 font-mono text-[11px] text-zinc-700 dark:border-white/12 dark:bg-[#17171a] dark:text-zinc-300 no-print">
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Info className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                <span>
                  {UI_STRINGS.guestBanner}{' '}
                  <Link
                    href="/login"
                    className="font-bold text-[var(--accent-text)] underline underline-offset-2"
                  >
                    Sign in
                  </Link>
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ guestBannerDismissed: true })}
                aria-label="Dismiss guest mode banner"
                className="rounded-[5px] p-0.5 hover:bg-zinc-900/10 dark:hover:bg-white/10"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        <main ref={mainRef} className="rubber-band-target mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:py-8">
          {pendingRoute ? RouteSkeletonForPath(pendingRoute) : children}
        </main>

        <footer className="apple-glass-bar border-t border-zinc-900/18 px-4 py-4 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:border-white/16 dark:text-zinc-400 no-print">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <AppLogo size={20} />
              <span className="font-bold text-zinc-900 dark:text-zinc-100">
                {UI_STRINGS.appName}
              </span>{' '}
              / 28 Steps / 171 LC / 66 CF / 13 Lab
            </div>
            <div className="flex items-center gap-5">
              <Link href="/roadmap" prefetch={false} className="hover:text-[var(--accent-text)]">
                Roadmap
              </Link>
              <Link href="/reference" prefetch={false} className="hover:text-[var(--accent-text)]">
                Reference
              </Link>
              <button
                type="button"
                onClick={() => setCookieBoxOpen(true)}
                className="uppercase tracking-wider hover:text-[var(--accent-text)]"
              >
                Cookies
              </button>
              <Link href="/privacy" prefetch={false} className="hover:text-[var(--accent-text)]">
                Privacy
              </Link>
            </div>
          </div>
        </footer>

        <CookieBox open={cookieBoxOpen} onClose={() => setCookieBoxOpen(false)} />
        <GuestMergeModal />
        <ProductTour />
        <ToastContainer />
      </div>
    </div>
  );
}
