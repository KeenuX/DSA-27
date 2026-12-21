'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Code2, Trophy } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AppLogo } from '@/components/ui/logo';
import { clearOnboardingSkipped, markOnboardingSkipped } from '@/lib/auth/onboarding';
import { getSupabaseClient } from '@/lib/storage/supabase';
import { cn } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';
import type { PlanType } from '@/types';

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, plan, settings, updateProfile, updatePlan, updateSettings, flushSync, addToast } =
    useTrackerStore(
      useShallow((s) => ({
        profile: s.state.profile,
        plan: s.state.plan,
        settings: s.state.settings,
        updateProfile: s.updateProfile,
        updatePlan: s.updatePlan,
        updateSettings: s.updateSettings,
        flushSync: s.flushSync,
        addToast: s.addToast,
      }))
    );

  const [name, setName] = React.useState(profile.username || '');
  const [lcUsername, setLcUsername] = React.useState(profile.lcUsername || '');
  const [cfHandle, setCfHandle] = React.useState(profile.cfHandle || '');
  const [selectedPlan, setSelectedPlan] = React.useState<PlanType>(plan.plan);
  const [platformFocus, setPlatformFocus] = React.useState<'both' | 'lc' | 'cf'>(
    settings.defaultPlatform
  );
  const [showOptional, setShowOptional] = React.useState(settings.showOptional);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Please enter your username or display name.');
      return;
    }
    setError(null);
    setSaving(true);

    const nextProfile = {
      username: cleanName,
      lcUsername: lcUsername.trim(),
      cfHandle: cfHandle.trim(),
    };

    // Persist profile immediately to Supabase and surface conflicts (e.g. duplicate username)
    const sb = getSupabaseClient();
    if (sb) {
      let userId = useTrackerStore.getState().authUser?.id ?? null;
      if (!userId) {
        try {
          const { data } = await sb.auth.getSession();
          userId = data.session?.user?.id ?? null;
        } catch {
          userId = null;
        }
      }
      if (userId) {
        const { error: upsertErr } = await sb.from('profiles').upsert({
          id: userId,
          username: cleanName,
          lc_username: nextProfile.lcUsername,
          cf_handle: nextProfile.cfHandle,
          plan: selectedPlan,
        });
        if (upsertErr) {
          setSaving(false);
          if (upsertErr.code === '23505') {
            setError('That username is already taken. Please choose another one.');
          } else {
            setError(upsertErr.message || 'Could not save your profile. Please try again.');
          }
          return;
        }
        clearOnboardingSkipped(userId);
      }
    }

    updateProfile(nextProfile);
    updatePlan({ plan: selectedPlan });
    updateSettings({
      defaultPlatform: platformFocus,
      showOptional,
    });
    await flushSync();

    const hasHandles = Boolean(lcUsername.trim() || cfHandle.trim());
    addToast({
      title: `Welcome, ${cleanName}!`,
      description: hasHandles
        ? 'Handles saved — click Sync on your Dashboard anytime to pull your stats.'
        : 'Your roadmap is ready to start.',
      variant: 'success',
    });

    try {
      sessionStorage.setItem('dsa27:start-tour', '1');
    } catch {
      // Ignore storage errors
    }
    router.replace('/dashboard');
  };

  return (
    <div className="mx-auto max-w-xl py-8 sm:py-12">
      <Card>
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AppLogo size={30} />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffa116]">
                Quick Setup
              </span>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Takes 20 sec
            </span>
          </div>
          <CardTitle className="text-xl sm:text-2xl">Set up your profile</CardTitle>
          <CardDescription>
            Tell us your name, coding handles, and preferred pace. You can change these anytime in
            Profile.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Display Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="onboard-name"
                className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
              >
                Your Name <span className="text-[#ff375f]">*</span>
              </label>
              <Input
                id="onboard-name"
                type="text"
                placeholder="e.g. Alex"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>

            {/* Platform Handles */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="onboard-lc"
                  className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
                >
                  <Code2 className="h-3.5 w-3.5 text-[#ffa116]" />
                  LeetCode ID
                  <span className="font-normal text-zinc-400">(optional)</span>
                </label>
                <Input
                  id="onboard-lc"
                  type="text"
                  placeholder="username"
                  value={lcUsername}
                  onChange={(e) => setLcUsername(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboard-cf"
                  className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
                >
                  <Trophy className="h-3.5 w-3.5 text-[#3b82f6]" />
                  Codeforces ID
                  <span className="font-normal text-zinc-400">(optional)</span>
                </label>
                <Input
                  id="onboard-cf"
                  type="text"
                  placeholder="handle"
                  value={cfHandle}
                  onChange={(e) => setCfHandle(e.target.value)}
                />
              </div>
            </div>

            {/* Study Pace */}
            <div className="space-y-2">
              <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Study Pace
              </span>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'beginner' as const,
                      title: 'Beginner',
                      desc: '25 weeks · steady daily rhythm',
                    },
                    {
                      id: 'accelerated' as const,
                      title: 'Accelerated',
                      desc: '16 weeks · interview sprint',
                    },
                  ] as const
                ).map((option) => {
                  const active = selectedPlan === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setSelectedPlan(option.id)}
                      className={cn(
                        'doherty-press flex items-start justify-between rounded-md border p-3 text-left transition-colors cursor-pointer',
                        active
                          ? 'border-[#ffa116] bg-[#ffa116]/12 text-zinc-950 dark:text-zinc-50'
                          : 'border-zinc-900/18 bg-white/50 text-zinc-700 hover:bg-white/80 dark:border-white/16 dark:bg-white/4 dark:text-zinc-300 dark:hover:bg-white/8'
                      )}
                    >
                      <div>
                        <div className="font-mono text-xs font-bold uppercase tracking-wider">
                          {option.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                          {option.desc}
                        </div>
                      </div>
                      {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ffa116]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Default Focus */}
            <div className="space-y-2">
              <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Default Problem Focus
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 'both' as const, label: 'Both (LC + CF)' },
                    { value: 'lc' as const, label: 'LeetCode' },
                    { value: 'cf' as const, label: 'Codeforces' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPlatformFocus(opt.value)}
                    className={cn(
                      'doherty-press rounded-md border px-2 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                      platformFocus === opt.value
                        ? 'border-zinc-950 bg-zinc-950 text-[#ffa116] dark:border-[#ffa116] dark:bg-[#ffa116] dark:text-zinc-950'
                        : 'border-zinc-900/18 bg-white/50 text-zinc-700 hover:bg-white/80 dark:border-white/16 dark:bg-white/4 dark:text-zinc-300 dark:hover:bg-white/8'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional problems checkbox */}
            <label className="flex items-center gap-2.5 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={showOptional}
                onChange={(e) => setShowOptional(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-400 accent-[#ffa116]"
              />
              Show optional bonus problems alongside mandatory ones
            </label>

            {error && <p className="text-xs font-medium text-[#ff375f]">{error}</p>}

            <div className="flex flex-col gap-3 border-t border-zinc-900/12 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/12">
              <Link
                href="/dashboard"
                onClick={() => {
                  const uid = useTrackerStore.getState().authUser?.id;
                  if (uid) markOnboardingSkipped(uid);
                  try {
                    sessionStorage.setItem('dsa27:start-tour', '1');
                  } catch {
                    // Ignore storage errors
                  }
                }}
                className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 hover:text-zinc-800 hover:underline dark:hover:text-zinc-200"
              >
                Skip for now
              </Link>
              <Button type="submit" size="lg" disabled={saving} className="w-full sm:w-auto">
                {saving ? 'Saving…' : 'Save & Start Roadmap'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
