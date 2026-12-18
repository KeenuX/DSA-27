'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useShallow } from 'zustand/react/shallow';
import { LogIn, Menu, Moon, Sun, User, X } from 'lucide-react';
import { AppLogo } from '@/components/ui/logo';
import { BlurCrossfadeIcon } from '@/components/ui/motion';
import { UI_STRINGS } from '@/data/i18n';
import { classifyReviewBucket } from '@/lib/srs/scheduler';
import { cn } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';

const NAV_ITEMS = [
  { href: '/dashboard', label: UI_STRINGS.nav.dashboard },
  { href: '/roadmap', label: UI_STRINGS.nav.roadmap },
  { href: '/today', label: UI_STRINGS.nav.today },
  { href: '/revision', label: UI_STRINGS.nav.revision },
  { href: '/contests', label: UI_STRINGS.nav.contests },
  { href: '/lab', label: UI_STRINGS.nav.lab },
  { href: '/assessments', label: UI_STRINGS.nav.assessments },
  { href: '/checklist', label: UI_STRINGS.nav.checklist },
  { href: '/reference', label: UI_STRINGS.nav.reference },
  { href: '/profile', label: UI_STRINGS.nav.profile },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const prefetchedRef = React.useRef<Set<string>>(new Set());

  const warmRoute = React.useCallback(
    (href: string) => {
      if (href === pathname || prefetchedRef.current.has(href)) return;
      prefetchedRef.current.add(href);
      router.prefetch(href);
    },
    [pathname, router]
  );

  React.useEffect(() => {
    const targets = NAV_ITEMS.map((item) => item.href).filter((h) => h !== pathname);
    const timers: ReturnType<typeof setTimeout>[] = [];
    targets.forEach((href, idx) => {
      const t = setTimeout(() => warmRoute(href), 1200 + idx * 450);
      timers.push(t);
    });
    return () => timers.forEach(clearTimeout);
  }, [pathname, warmRoute]);

  const { progress, theme, username, avatar, authUser, updateSettings } = useTrackerStore(
    useShallow((s) => ({
      progress: s.state.progress,
      theme: s.state.settings.theme,
      username: s.state.profile.username,
      avatar: s.state.settings.avatar,
      authUser: s.authUser,
      updateSettings: s.updateSettings,
    }))
  );

  const dueCount = React.useMemo(() => {
    let count = 0;
    for (const p of Object.values(progress)) {
      const b = classifyReviewBucket(p);
      if (b === 'due_today' || b === 'overdue') count += 1;
    }
    return count;
  }, [progress]);

  const cycleTheme = () => {
    const order: Array<'system' | 'light' | 'dark'> = ['system', 'light', 'dark'];
    const idx = order.indexOf(theme);
    const next = order[(idx + 1) % order.length] ?? 'system';
    updateSettings({ theme: next });
  };

  return (
    <header className="apple-glass-bar sticky top-0 z-40 border-b border-zinc-900/18 dark:border-white/16 no-print">
      <div className="mx-auto flex h-13 max-w-[1440px] items-center justify-between gap-3 px-4">
        {/* Pure SVG brand mark */}
        <Link href="/" className="doherty-press flex shrink-0 items-center gap-2">
          <AppLogo size={28} />
          <span className="hidden sm:block font-mono text-xs font-bold uppercase tracking-[0.14em] text-zinc-950 dark:text-zinc-50">
            {UI_STRINGS.appName}
          </span>
        </Link>

        {/* Minimal uppercase mono nav */}
        <nav aria-label="Primary" className="hidden xl:flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                data-tour={`nav-${item.href.slice(1)}`}
                onMouseEnter={() => warmRoute(item.href)}
                onFocus={() => warmRoute(item.href)}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors',
                  active
                    ? 'bg-zinc-950 text-[#ffa116] dark:bg-[#ffa116] dark:text-zinc-950'
                    : 'text-zinc-600 hover:bg-zinc-900/8 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-50'
                )}
              >
                <span>{item.label}</span>
                {item.href === '/revision' && dueCount > 0 && (
                  <span
                    className={cn(
                      'inline-flex h-4 min-w-4 items-center justify-center rounded-[5px] px-1 font-mono text-[9px] font-bold',
                      active
                        ? 'bg-[#ffa116] text-zinc-950 dark:bg-zinc-950 dark:text-[#ffa116]'
                        : 'bg-[#ffa116] text-zinc-950'
                    )}
                  >
                    {dueCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Toggle theme (current: ${theme})`}
            title={`Theme: ${theme}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-zinc-900/20 bg-white/45 text-zinc-800 hover:bg-white/80 dark:border-white/18 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10 cursor-pointer"
          >
            <BlurCrossfadeIcon iconKey={theme}>
              {theme === 'dark' ? (
                <Moon className="h-3.5 w-3.5" />
              ) : theme === 'light' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <span className="font-mono text-[9px] font-bold uppercase">Auto</span>
              )}
            </BlurCrossfadeIcon>
          </button>

          {authUser ? (
            <Link
              href="/profile"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-[5px] border border-zinc-900/22 bg-white/50 px-2.5 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-zinc-900 transition-colors hover:bg-white/85 dark:border-white/18 dark:bg-white/5 dark:text-zinc-100 dark:hover:bg-white/12 dark:hover:text-white"
            >
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatar}
                  alt={username?.trim() || 'Profile'}
                  className="h-4 w-4 shrink-0 rounded-full object-cover"
                />
              ) : (
                <User className="h-3.5 w-3.5" />
              )}
              <span className="max-w-[96px] truncate">
                {username?.trim() || authUser.email.split('@')[0]}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-[5px] border border-zinc-950 bg-[#ffa116] px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-950 shadow-[2px_2px_0_0_#0e0e10] hover:-translate-x-[1px] hover:-translate-y-[1px] dark:border-[#ffa116]"
            >
              <LogIn className="h-3 w-3" />
              <span>Sign in</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-zinc-900/20 text-zinc-800 xl:hidden dark:border-white/18 dark:text-zinc-200"
          >
            <BlurCrossfadeIcon iconKey={mobileOpen ? 'close' : 'menu'}>
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </BlurCrossfadeIcon>
          </button>
        </div>
      </div>

      {/* Mobile / tablet drawer */}
      {mobileOpen && (
        <div className="expand-accordion xl:hidden">
          <nav
            aria-label="Mobile navigation"
            className="border-t border-zinc-900/18 px-4 py-3 dark:border-white/16"
          >
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onMouseEnter={() => warmRoute(item.href)}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center justify-between rounded-[5px] border px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider',
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-[#ffa116] dark:border-[#ffa116] dark:bg-[#ffa116] dark:text-zinc-950'
                      : 'border-zinc-900/12 text-zinc-700 hover:bg-zinc-900/6 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/8'
                  )}
                >
                  <span>{item.label}</span>
                  {item.href === '/revision' && dueCount > 0 && (
                    <span className="rounded-[5px] bg-[#ffa116] px-1.5 py-0.5 text-[9px] font-bold text-zinc-950">
                      {dueCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
          </nav>
        </div>
      )}
    </header>
  );
}
