'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CloudOff } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AppLogo } from '@/components/ui/logo';
import { UI_STRINGS } from '@/data/i18n';
import { getSafeReturnPath, shouldShowOnboarding } from '@/lib/auth/onboarding';
import { getPreferenceCookie, RETURN_TO_COOKIE_NAME } from '@/lib/storage/cookies';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/storage/supabase';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  const configured = isSupabaseConfigured();
  const sb = getSupabaseClient();

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Invalid credentials');
      return;
    }
    if (!sb) return;
    setPending(true);
    try {
      const { data, error: authErr } = await sb.auth.signInWithPassword(parsed.data);
      if (authErr) throw authErr;
      if (data.user && (await shouldShowOnboarding(sb, data.user.id))) {
        router.replace('/onboarding');
        return;
      }
      let saved: string | null = null;
      try {
        saved = sessionStorage.getItem('dsa27:return-to');
      } catch {
        // Ignore storage errors
      }
      if (!saved) {
        saved = getPreferenceCookie(RETURN_TO_COOKIE_NAME);
      }
      router.push(getSafeReturnPath(saved, '/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setPending(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    if (!sb) return;
    setError(null);
    setPending(true);
    try {
      try {
        const saved =
          sessionStorage.getItem('dsa27:return-to') ?? getPreferenceCookie(RETURN_TO_COOKIE_NAME);
        sessionStorage.setItem('dsa27:post-auth-next', getSafeReturnPath(saved, '/dashboard'));
      } catch {
        // Ignore storage errors
      }
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error: authErr } = await sb.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      if (authErr) throw authErr;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OAuth sign-in failed');
      setPending(false);
    }
  };

  const handleMagicLink = async () => {
    if (!sb) return;
    setError(null);
    const check = z.string().email().safeParse(email);
    if (!check.success) {
      setError('Enter your email first to receive a magic link.');
      return;
    }
    setPending(true);
    try {
      const { error: authErr } = await sb.auth.signInWithOtp({
        email: check.data,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (authErr) throw authErr;
      setInfo('Magic link sent! Check your inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send magic link');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <AppLogo size={28} />
            Sign in to DSA 27-Step
          </CardTitle>
          <CardDescription>
            Sync your progress, notes, and revision queue across devices.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!configured ? (
            <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 font-semibold">
                <CloudOff className="h-4 w-4 text-zinc-500" />
                {UI_STRINGS.cloudUnavailable}
              </div>
              <p className="text-xs text-zinc-500">
                Supabase environment variables are not set. Everything works in Guest / Local mode
                using your browser&apos;s localStorage and IndexedDB.
              </p>
              <Link href="/roadmap" className="block">
                <Button className="w-full">Continue in Guest Mode</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => void handleOAuth('google')}
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => void handleOAuth('github')}
                >
                  <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
                  </svg>
                  GitHub
                </Button>
              </div>

              <div className="relative flex items-center py-1 text-xs text-zinc-400">
                <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
                <span className="mx-3">or with email</span>
                <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
              </div>

              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="login-email" className="text-xs font-medium">
                    Email
                  </label>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="login-password" className="text-xs font-medium">
                    Password
                  </label>
                  <Input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>

                {error && <p className="text-xs text-rose-600">{error}</p>}
                {info && <p className="text-xs text-emerald-600">{info}</p>}

                <Button type="submit" disabled={pending} className="w-full">
                  {pending ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() => void handleMagicLink()}
                className="w-full text-xs"
              >
                Send one-time magic link instead
              </Button>

              <div className="flex justify-between text-xs text-zinc-500 pt-2">
                <Link href="/forgot-password" className="hover:underline">
                  Forgot password?
                </Link>
                <Link href="/signup" className="text-[#ffa116] hover:underline">
                  Create account
                </Link>
              </div>
              <div className="pt-1 text-center">
                <Link
                  href="/roadmap"
                  className="font-mono text-[10px] text-zinc-400 hover:text-zinc-700 hover:underline dark:text-zinc-500 dark:hover:text-zinc-300"
                >
                  or continue locally without an account →
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
