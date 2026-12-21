'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DEFAULT_ACCENT_THEME, DEFAULT_APP_FONT } from '@/data/themes';
import {
  ACCENT_COOKIE_NAME,
  FONT_COOKIE_NAME,
  setPreferenceCookie,
  THEME_COOKIE_NAME,
} from '@/lib/storage/cookies';
import { useTrackerStore } from '@/store/useTrackerStore';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(() => new QueryClient());
  const init = useTrackerStore((s) => s.init);
  const theme = useTrackerStore((s) => s.state.settings.theme);
  const accentTheme = useTrackerStore((s) => s.state.settings.accentTheme ?? DEFAULT_ACCENT_THEME);
  const appFont = useTrackerStore((s) => s.state.settings.font ?? DEFAULT_APP_FONT);

  React.useEffect(() => {
    void init();
  }, [init]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark = theme === 'dark' || (theme === 'system' && mq.matches);
      root.classList.toggle('dark', isDark);
    };

    applyTheme();
    setPreferenceCookie(THEME_COOKIE_NAME, theme);
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [theme]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    document.documentElement.dataset.accent = accentTheme;
    setPreferenceCookie(ACCENT_COOKIE_NAME, accentTheme);
  }, [accentTheme]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    document.documentElement.dataset.font = appFont;
    setPreferenceCookie(FONT_COOKIE_NAME, appFont);
  }, [appFont]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
