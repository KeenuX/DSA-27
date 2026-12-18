'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';

const TOUR_DONE_KEY = 'dsa27:tour-done';
const TOUR_START_FLAG = 'dsa27:start-tour';
export const LAUNCH_TOUR_EVENT = 'dsa27:launch-tour';

interface TourStep {
  id: string;
  selector?: string;
  title: string;
  description: string;
  tip?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to DSA 27-Step',
    description:
      'Let’s take a quick 30-second tour so you know where everything lives. You can skip anytime or replay this later from Profile.',
    tip: 'Use ← / → arrow keys or Esc to control the tour.',
  },
  {
    id: 'dashboard',
    selector: '[data-tour="nav-dashboard"]',
    title: 'Dashboard',
    description:
      'Your command center. Track overall progress, streaks, phase breakdown, and dual 180D/365D LeetCode & DSA study heatmaps.',
  },
  {
    id: 'roadmap',
    selector: '[data-tour="nav-roadmap"]',
    title: '27-Step Roadmap',
    description:
      'All 28 curriculum steps and 237 problems (171 LC + 66 CF). Pick a step on the left, click any row to open notes, Java code, and a timer.',
    tip: 'Tip: Press / to search, j / k to move rows, and x to toggle solved.',
  },
  {
    id: 'today',
    selector: '[data-tour="nav-today"]',
    title: 'Today’s Plan',
    description:
      'Shows your next recommended problems, 1-click study time buttons (+15m / +30m / +60m), and a Pause Plan mode for busy weeks.',
  },
  {
    id: 'revision',
    selector: '[data-tour="nav-revision"]',
    title: 'Revision Queue',
    description:
      'Problems you enroll automatically return on a D3 → D7 → D14 → D30 spaced-repetition schedule so patterns stay sharp.',
  },
  {
    id: 'lab',
    selector: '[data-tour="nav-lab"]',
    title: 'Lab, Contests & Assessments',
    description:
      'Build 13 Java data structures from scratch in Lab, log LC/CF contests, and practice timed 45-minute mock interviews in Assessments.',
  },
  {
    id: 'profile',
    selector: '[data-tour="nav-profile"]',
    title: 'Profile & Cloud Sync',
    description:
      'Connect your LeetCode and Codeforces handles, edit your profile, and export backups. Changes save locally instantly and sync to cloud every 2.5 min.',
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PADDING = 6;
const CARD_WIDTH = 336;

export function ProductTour() {
  const pathname = usePathname();
  const router = useRouter();
  const initialized = useTrackerStore((s) => s.initialized);

  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [stepIdx, setStepIdx] = React.useState(0);
  const [targetRect, setTargetRect] = React.useState<RectBox | null>(null);
  const [viewport, setViewport] = React.useState({ w: 1280, h: 720 });

  React.useEffect(() => {
    setMounted(true);
    setViewport({ w: window.innerWidth, h: window.innerHeight });
  }, []);

  const startTour = React.useCallback(() => {
    setStepIdx(0);
    setOpen(true);
  }, []);

  const closeTour = React.useCallback((markDone = true) => {
    setOpen(false);
    setTargetRect(null);
    if (markDone) {
      try {
        localStorage.setItem(TOUR_DONE_KEY, '1');
        sessionStorage.removeItem(TOUR_START_FLAG);
      } catch {
        // Ignore storage errors in private browsing
      }
    }
  }, []);

  const finishTour = React.useCallback(() => {
    closeTour(true);
    if (pathname !== '/roadmap') {
      router.push('/roadmap');
    }
  }, [closeTour, pathname, router]);

  // Listen for manual replay trigger from Profile
  React.useEffect(() => {
    const onLaunch = () => startTour();
    window.addEventListener(LAUNCH_TOUR_EVENT, onLaunch);
    return () => window.removeEventListener(LAUNCH_TOUR_EVENT, onLaunch);
  }, [startTour]);

  // Auto-launch once after onboarding or first signed-in landing on /dashboard
  React.useEffect(() => {
    if (!initialized || !mounted) return;
    const isAuthOrLanding =
      pathname === '/' ||
      pathname === '/login' ||
      pathname === '/signup' ||
      pathname === '/onboarding' ||
      pathname === '/forgot-password' ||
      pathname.startsWith('/auth/');
    if (isAuthOrLanding) return;

    let shouldLaunch = false;
    try {
      const explicitFlag = sessionStorage.getItem(TOUR_START_FLAG) === '1';
      const alreadyDone = localStorage.getItem(TOUR_DONE_KEY) === '1';
      if (explicitFlag) {
        shouldLaunch = true;
        sessionStorage.removeItem(TOUR_START_FLAG);
      } else if (!alreadyDone && (pathname === '/dashboard' || pathname === '/roadmap')) {
        shouldLaunch = true;
      }
    } catch {
      return;
    }

    if (!shouldLaunch) return;
    const t = window.setTimeout(() => startTour(), 420);
    return () => window.clearTimeout(t);
  }, [initialized, mounted, pathname, startTour]);

  // Measure target element cleanly without layout thrash
  const currentStep = TOUR_STEPS[stepIdx] ?? TOUR_STEPS[0]!;

  const measureTarget = React.useCallback(() => {
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    if (!currentStep.selector) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(currentStep.selector) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    // Hidden elements (e.g. desktop nav on narrow mobile viewports) report 0x0
    if (r.width === 0 || r.height === 0) {
      setTargetRect(null);
      return;
    }
    setTargetRect({
      top: r.top - PADDING,
      left: r.left - PADDING,
      width: r.width + PADDING * 2,
      height: r.height + PADDING * 2,
    });
  }, [currentStep.selector]);

  React.useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(measureTarget);
    const onResize = () => window.requestAnimationFrame(measureTarget);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize);
    };
  }, [open, measureTarget]);

  // Keyboard navigation
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTour(true);
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        if (stepIdx < TOUR_STEPS.length - 1) setStepIdx((i) => i + 1);
        else finishTour();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (stepIdx > 0) setStepIdx((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, stepIdx, closeTour, finishTour]);

  if (!mounted || !open) return null;

  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  // Always anchor at (0,0) and move strictly with translate3d so Step 1 -> Step 2 glides smoothly
  const cardWidth = targetRect ? Math.min(CARD_WIDTH, viewport.w - 32) : Math.min(390, viewport.w - 32);
  const cardLeft = targetRect
    ? Math.max(
        16,
        Math.min(
          viewport.w - cardWidth - 16,
          targetRect.left + targetRect.width / 2 - cardWidth / 2
        )
      )
    : Math.max(16, (viewport.w - cardWidth) / 2);
  const cardTop = targetRect
    ? targetRect.top + targetRect.height + 14
    : Math.max(24, (viewport.h - 240) / 2);

  const cardStyle: React.CSSProperties = {
    width: cardWidth,
    transform: `translate3d(${Math.round(cardLeft)}px, ${Math.round(cardTop)}px, 0)`,
  };

  const arrowLeft = targetRect
    ? Math.max(18, Math.min(cardWidth - 24, targetRect.left + targetRect.width / 2 - cardLeft))
    : 0;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Product Tour"
      className="fixed inset-0 z-[120] overflow-hidden"
    >
      {/* Dim backdrop when centered (no spotlight target) */}
      {!targetRect && (
        <div
          onClick={() => closeTour(true)}
          className="fixed inset-0 bg-black/62 transition-opacity duration-300 ease-out"
        />
      )}

      {/* GPU-smooth spotlight cutout using giant shadow ring (zero clip-path repaint cost) */}
      {targetRect && (
        <>
          <div
            onClick={() => closeTour(true)}
            className="fixed inset-0 cursor-pointer"
          />
          <div
            aria-hidden="true"
            style={{
              width: targetRect.width,
              height: targetRect.height,
              transform: `translate3d(${Math.round(targetRect.left)}px, ${Math.round(targetRect.top)}px, 0)`,
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.62)',
            }}
            className="pointer-events-none fixed left-0 top-0 rounded-[7px] border-2 border-[#ffa116] transition-[transform,width,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          />
        </>
      )}

      {/* Floating Tour Card */}
      <div
        style={cardStyle}
        className={cn(
          'apple-glass-overlay fixed left-0 top-0 z-10 rounded-[10px] border p-5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform'
        )}
      >
        {/* Subtle top pointer caret when anchored to a navbar element */}
        {targetRect && (
          <span
            aria-hidden="true"
            style={{ left: arrowLeft - 6 }}
            className="absolute -top-[6px] h-2.5 w-2.5 rotate-45 border-l border-t border-zinc-900/24 bg-[#f4f3ef] dark:border-white/22 dark:bg-[#1a1a1e]"
          />
        )}

        {/* Top row: Step count + close */}
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffa116]">
            <Sparkles className="h-3 w-3" />
            Step {stepIdx + 1} of {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => closeTour(true)}
            aria-label="Skip tour"
            className="rounded-[5px] p-1 text-zinc-400 transition-colors hover:bg-zinc-900/8 hover:text-zinc-900 dark:hover:bg-white/10 dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Content */}
        <div key={currentStep.id} className="yt-reveal space-y-2">
          <h3 className="text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {currentStep.title}
          </h3>
          <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
            {currentStep.description}
          </p>
          {currentStep.tip && (
            <p className="border-l-2 border-[#ffa116]/70 pl-2.5 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
              {currentStep.tip}
            </p>
          )}
        </div>

        {/* Progress dots */}
        <div className="my-4 flex items-center gap-1.5">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Go to tour step ${idx + 1}`}
              className={cn(
                'h-1.5 rounded-full transition-all duration-200 cursor-pointer',
                idx === stepIdx
                  ? 'w-5 bg-[#ffa116]'
                  : idx < stepIdx
                    ? 'w-1.5 bg-[#00b8a3]'
                    : 'w-1.5 bg-zinc-400/40 hover:bg-zinc-400/70'
              )}
            />
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            )}
            <button
              type="button"
              onClick={() => closeTour(true)}
              className="px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              Skip
            </button>
          </div>

          {isLast ? (
            <Button type="button" size="sm" onClick={finishTour}>
              Start Solving
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
            >
              {isFirst ? 'Start Tour' : 'Next'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
