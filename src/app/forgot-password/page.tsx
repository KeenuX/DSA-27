'use client';

import * as React from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { UI_STRINGS } from '@/data/i18n';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/storage/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState('');
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  const configured = isSupabaseConfigured();
  const sb = getSupabaseClient();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = z.string().email().safeParse(email);
    if (!parsed.success) {
      setError('Enter a valid email address');
      return;
    }
    if (!sb) return;
    setPending(true);
    try {
      const { error: err } = await sb.auth.resetPasswordForEmail(parsed.data, {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset email');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <Card>
        <CardHeader>
          <CardTitle>Reset Password</CardTitle>
          <CardDescription>Receive a password reset link via email.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!configured ? (
            <p className="text-sm text-zinc-500">{UI_STRINGS.cloudUnavailable}</p>
          ) : sent ? (
            <p className="text-sm text-emerald-600">
              Password reset link sent to {email}. Check your inbox.
            </p>
          ) : (
            <form onSubmit={handleReset} className="space-y-3">
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <Button type="submit" disabled={pending} className="w-full">
                {pending ? 'Sending…' : 'Send Reset Link'}
              </Button>
            </form>
          )}
          <Link href="/login" className="block text-center text-xs text-orange-600 hover:underline">
            Back to Sign in
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
