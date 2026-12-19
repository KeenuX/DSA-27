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
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/storage/supabase';

const signupSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  const configured = isSupabaseConfigured();
  const sb = getSupabaseClient();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = signupSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Invalid input');
      return;
    }
    if (!sb) return;
    setPending(true);
    try {
      // Create the account confirmed on the server when configured so users go straight
      // from signup -> onboarding -> app without a separate email-verify + login loop.
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        created?: boolean;
        fallback?: boolean;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(payload.error ?? 'Sign-up failed');
      }

      if (payload.created) {
        const { error: signInErr } = await sb.auth.signInWithPassword(parsed.data);
        if (signInErr) throw signInErr;
        router.replace('/onboarding');
        return;
      }

      // Fallback when SUPABASE_SERVICE_ROLE_KEY is not set in this environment
      const { data, error: authErr } = await sb.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding` },
      });
      if (authErr) throw authErr;
      if (data.session) {
        router.replace('/onboarding');
        return;
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-up failed');
    } finally {
      setPending(false);
    }
  };

  const handleGoogleSignup = async () => {
    if (!sb) return;
    setError(null);
    setPending(true);
    try {
      try {
        sessionStorage.setItem('dsa27:post-auth-next', '/onboarding');
      } catch {
        // Ignore storage errors
      }
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error: authErr } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (authErr) throw authErr;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
      setPending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <AppLogo size={28} />
            Create an Account
          </CardTitle>
          <CardDescription>
            Your local guest progress can be merged automatically after signing in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!configured ? (
            <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 font-semibold">
                <CloudOff className="h-4 w-4 text-zinc-500" />
                {UI_STRINGS.cloudUnavailable}
              </div>
              <Link href="/roadmap" className="block">
                <Button className="w-full">Start in Guest Mode</Button>
              </Link>
            </div>
          ) : done ? (
            <div className="space-y-3 text-sm">
              <p className="text-emerald-600 font-medium">
                Verification email sent to {email}. Confirm your email, then sign in!
              </p>
              <Link href="/login">
                <Button className="w-full">Go to Sign in</Button>
              </Link>
            </div>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => void handleGoogleSignup()}
                className="w-full"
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
                Continue with Google
              </Button>

              <div className="relative flex items-center py-1 text-xs text-zinc-400">
                <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
                <span className="mx-3 shrink">or with email</span>
                <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
              </div>

              <form onSubmit={handleSignup} className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="signup-email" className="text-xs font-medium">
                  Email
                </label>
                <Input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="signup-password" className="text-xs font-medium">
                  Password (min 6 characters)
                </label>
                <Input
                  id="signup-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <Button type="submit" disabled={pending} className="w-full">
                {pending ? 'Creating account…' : 'Create account'}
              </Button>
              <div className="space-y-2 pt-1 text-center text-xs text-zinc-500">
                <div>
                  Already have an account?{' '}
                  <Link href="/login" className="text-[#ffa116] hover:underline">
                    Sign in
                  </Link>
                </div>
                <div>
                  <Link
                    href="/roadmap"
                    className="font-mono text-[10px] text-zinc-400 hover:text-zinc-700 hover:underline dark:text-zinc-500 dark:hover:text-zinc-300"
                  >
                    or continue locally without an account →
                  </Link>
                </div>
              </div>
            </form>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
