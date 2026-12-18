'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTrackerStore } from '@/store/useTrackerStore';

/**
 * Shows "Continue your Journey →" for signed-in users,
 * or Sign Up / Log In / discreet local link for guests.
 */
export function LandingCtas() {
  const initialized = useTrackerStore((s) => s.initialized);
  const authUser = useTrackerStore((s) => s.authUser);

  if (initialized && authUser) {
    return (
      <div style={{ animationDelay: '190ms' }} className="unlock-fly-center mt-8 flex justify-center">
        <Link href="/dashboard">
          <Button size="lg" className="min-w-[230px]">
            Continue your Journey
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <div
        style={{ animationDelay: '190ms' }}
        className="unlock-fly-center mt-8 flex flex-wrap items-center justify-center gap-3"
      >
        <Link href="/signup">
          <Button size="lg" className="min-w-[168px]">
            Sign Up Free
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link href="/login">
          <Button variant="outline" size="lg" className="min-w-[144px]">
            Log In
          </Button>
        </Link>
      </div>

      <div style={{ animationDelay: '250ms' }} className="unlock-fly-center mt-6">
        <Link
          href="/roadmap"
          className="font-mono text-[11px] tracking-wide text-zinc-400 underline-offset-4 transition-colors hover:text-zinc-700 hover:underline dark:text-zinc-500 dark:hover:text-zinc-300"
        >
          or continue locally without an account →
        </Link>
      </div>
    </>
  );
}
