'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getSupabaseClient } from '@/lib/storage/supabase';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = React.useState<'loading' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const ranRef = React.useRef(false);

  React.useEffect(() => {
    // Prevent React Strict Mode in dev from exchanging the single-use PKCE code twice
    if (ranRef.current) return;
    ranRef.current = true;
    let active = true;

    async function completeAuth() {
      const sb = getSupabaseClient();
      if (!sb) {
        router.replace('/roadmap');
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const urlError = params.get('error_description') ?? params.get('error');
      if (urlError) {
        if (active) {
          setStatus('error');
          setErrorMsg(decodeURIComponent(urlError.replace(/\+/g, ' ')));
        }
        return;
      }

      const code = params.get('code');
      if (code) {
        const { error } = await sb.auth.exchangeCodeForSession(code);
        if (error) {
          // If the user is already signed in (e.g. code exchanged in another tab or reload),
          // continue straight into the app instead of showing a misleading PKCE error.
          const { data: existing } = await sb.auth.getSession();
          if (!existing.session) {
            if (active) {
              setStatus('error');
              setErrorMsg(
                error.message.includes('PKCE code verifier')
                  ? 'Your email was likely confirmed, or the link opened in a different browser. Please sign in with your email and password.'
                  : error.message
              );
            }
            return;
          }
        }
      } else {
        // Trigger session check for hash/magic-link/implicit callbacks
        const { error } = await sb.auth.getSession();
        if (error) {
          if (active) {
            setStatus('error');
            setErrorMsg(error.message);
          }
          return;
        }
      }

      const rawNext = params.get('next');
      let storedNext: string | null = null;
      try {
        storedNext = sessionStorage.getItem('dsa27:post-auth-next');
        sessionStorage.removeItem('dsa27:post-auth-next');
      } catch {
        // Ignore storage errors
      }

      const explicitNext = rawNext ?? storedNext;
      const safeNext =
        explicitNext && explicitNext.startsWith('/') && !explicitNext.startsWith('//')
          ? explicitNext
          : null;

      // Confirm session exists before redirecting
      const { data: sessionData } = await sb.auth.getSession();
      const session = sessionData.session;
      if (!session) {
        if (active) {
          setStatus('error');
          setErrorMsg('No active session was returned. Please try signing in again.');
        }
        return;
      }

      let target = safeNext ?? '/dashboard';
      // Only check onboarding status when coming from /signup or an email confirmation link
      // (Never override an explicit return page saved before clicking Log In)
      if (!safeNext || safeNext === '/onboarding') {
        try {
          const { data: profileRow } = await sb
            .from('profiles')
            .select('username')
            .eq('id', session.user.id)
            .maybeSingle();
          if (profileRow?.username) {
            target = '/dashboard';
          } else {
            target = '/onboarding';
          }
        } catch {
          // Keep safeNext or fall back to dashboard
        }
      }

      if (active) {
        setStatus('success');
        setTimeout(() => router.replace(target), 200);
      }
    }

    void completeAuth();
    return () => {
      active = false;
    };
  }, [router]);

  if (status === 'error') {
    return (
      <div className="mx-auto max-w-md py-12">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#ff375f]">
              <AlertTriangle className="h-4 w-4" />
              Sign-in failed
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-zinc-600 dark:text-zinc-400">
              {errorMsg ?? 'Could not complete authentication.'}
            </p>
            <Link href="/login" className="block">
              <Button className="w-full">Back to Sign in</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <Card className="p-6 space-y-3">
        {status === 'success' ? (
          <div className="flex items-center justify-center gap-2 text-sm font-medium text-[#00b8a3]">
            <CheckCircle2 className="h-4 w-4" />
            Signed in! Redirecting…
          </div>
        ) : (
          <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
            Completing sign-in…
          </p>
        )}
      </Card>
    </div>
  );
}
