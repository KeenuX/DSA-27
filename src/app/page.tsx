import Link from 'next/link';
import { ArrowRight, Code2, Cpu, Repeat2, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppLogo } from '@/components/ui/logo';

const COVERAGE_ITEMS = [
  { label: '28 STEPS', accent: 'text-[#ffa116]' },
  { label: '171 LEETCODE', accent: 'text-zinc-800 dark:text-zinc-200' },
  { label: '66 CODEFORCES', accent: 'text-zinc-800 dark:text-zinc-200' },
  { label: '13 LAB DS', accent: 'text-[#00b8a3]' },
  { label: '5 ASSESSMENTS', accent: 'text-zinc-800 dark:text-zinc-200' },
  { label: 'D3–D30 SRS', accent: 'text-zinc-800 dark:text-zinc-200' },
  { label: 'OFFLINE READY', accent: 'text-[#00b8a3]' },
];

export default function LandingPage() {
  return (
    <div className="relative flex min-h-[calc(100vh-9rem)] flex-col justify-between py-2 sm:py-4">
      {/* Main Hero Canvas (fills first viewport so coverage strip sits below the fold) */}
      <section className="relative mx-auto flex min-h-[calc(100vh-7.5rem)] w-full max-w-5xl flex-col items-center justify-center px-2 py-2 sm:py-4">
        {/* Top Floating Brand Node */}
        <div className="unlock-fly-top mb-6 flex flex-col items-center gap-2 sm:mb-7">
          <div className="apple-glass flex h-16 w-16 items-center justify-center rounded-2xl border p-2.5 sm:h-[72px] sm:w-[72px]">
            <AppLogo size={46} />
          </div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-600 dark:text-zinc-400">
            Java · 27-Step
          </span>
        </div>

        {/* Left Upper Floating Badge (desktop) */}
        <div
          aria-hidden="true"
          className="unlock-fly-left-up pointer-events-none hidden lg:flex lg:flex-col lg:items-center lg:gap-1.5 absolute left-2 top-[24%] xl:left-4"
        >
          <div className="apple-glass flex h-14 w-14 items-center justify-center rounded-xl border text-[#ffa116]">
            <Code2 className="h-7 w-7 stroke-[2]" />
          </div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            LeetCode
          </span>
        </div>

        {/* Right Upper Floating Badge (desktop) */}
        <div
          aria-hidden="true"
          className="unlock-fly-right-up pointer-events-none hidden lg:flex lg:flex-col lg:items-center lg:gap-1.5 absolute right-2 top-[24%] xl:right-4"
        >
          <div className="apple-glass flex h-14 w-14 items-center justify-center rounded-xl border text-[#3b82f6]">
            <Trophy className="h-7 w-7 stroke-[2]" />
          </div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Codeforces
          </span>
        </div>

        {/* Left Lower Floating Badge (desktop) */}
        <div
          aria-hidden="true"
          className="unlock-fly-left-low pointer-events-none hidden lg:flex lg:flex-col lg:items-center lg:gap-1.5 absolute left-10 bottom-[14%] xl:left-14"
        >
          <div className="apple-glass flex h-13 w-13 items-center justify-center rounded-xl border text-[#ff375f]">
            <Repeat2 className="h-6 w-6 stroke-[2]" />
          </div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            D3–D30 SRS
          </span>
        </div>

        {/* Right Lower Floating Badge (desktop) */}
        <div
          aria-hidden="true"
          className="unlock-fly-right-low pointer-events-none hidden lg:flex lg:flex-col lg:items-center lg:gap-1.5 absolute right-10 bottom-[14%] xl:right-14"
        >
          <div className="apple-glass flex h-13 w-13 items-center justify-center rounded-xl border text-[#00b8a3]">
            <Cpu className="h-6 w-6 stroke-[2]" />
          </div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            13-DS Lab
          </span>
        </div>

        {/* Centered Headline with tilted sticker highlights + gliding unlock lines */}
        <h1 className="max-w-3xl text-center text-4xl font-black leading-[1.15] tracking-tight text-zinc-950 sm:text-5xl md:text-6xl dark:text-zinc-50">
          <span className="unlock-glide-left">
            Master{' '}
            <span className="inline-block -rotate-2 rounded-md border border-zinc-950 bg-[#ffa116] px-3 py-0.5 text-zinc-950 shadow-[3px_3px_0_0_#0e0e10] dark:border-[#ffa116] dark:shadow-[3px_3px_0_0_rgba(255,255,255,0.2)]">
              DSA
            </span>{' '}
            in Java
          </span>
          <br />
          <span className="unlock-glide-right">
            and track your{' '}
            <span className="inline-block rotate-1 rounded-md border border-zinc-950 bg-[#00b8a3] px-3 py-0.5 text-white shadow-[3px_3px_0_0_#0e0e10] dark:border-[#00b8a3] dark:shadow-[3px_3px_0_0_rgba(255,255,255,0.2)]">
              progress
            </span>
          </span>
          <br />
          <span className="unlock-glide-up text-zinc-900 dark:text-zinc-100">step by step</span>
        </h1>

        <p
          style={{ animationDelay: '130ms' }}
          className="unlock-fly-center mt-6 max-w-xl text-center text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400"
        >
          One focused ledger for all 28 curriculum steps, LeetCode &amp; Codeforces syncing, spaced
          repetition reviews, and your 13-structure Java Lab.
        </p>

        {/* Primary Auth CTAs */}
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

        {/* Subtle, discreet local mode option */}
        <div style={{ animationDelay: '250ms' }} className="unlock-fly-center mt-6">
          <Link
            href="/roadmap"
            className="font-mono text-[11px] tracking-wide text-zinc-400 underline-offset-4 transition-colors hover:text-zinc-700 hover:underline dark:text-zinc-500 dark:hover:text-zinc-300"
          >
            or continue locally without an account →
          </Link>
        </div>
      </section>

      {/* Bottom Coverage Strip (mirroring reference template's footer trust row) */}
      <section className="mx-auto mt-10 w-full max-w-5xl border-t border-zinc-900/14 pt-8 text-center dark:border-white/14">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-900 dark:text-zinc-100">
          Everything Inside The Tracker
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-zinc-500 dark:text-zinc-400">
          Curated problems, live platform stats, timed assessments, and daily review queues.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-mono text-xs font-bold tracking-[0.1em]">
          {COVERAGE_ITEMS.map((item) => (
            <span key={item.label} className={item.accent}>
              {item.label}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
