'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Crossfades between icons/glyphs with a crisp blur + scale transition.
 */
export function BlurCrossfadeIcon({
  iconKey,
  className,
  children,
}: {
  iconKey: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={cn('relative inline-flex items-center justify-center', className)}>
      <span key={iconKey} className="icon-blur-enter inline-flex items-center justify-center">
        {children}
      </span>
    </span>
  );
}

/**
 * Asymptotic rubber-band curve: responsive from the very first pixel of swipe,
 * then smoothly resists further pull.
 */
function dampPull(offset: number, maxPull: number, resistance = 0.25): number {
  const sign = offset < 0 ? -1 : 1;
  const x = Math.abs(offset) * resistance;
  return sign * (maxPull * x) / (maxPull + x);
}

/**
 * Wraps a scrollable element (like a drawer body) and adds a single subtle,
 * immediate elastic rubber-band pull when swiping past the top or bottom edge.
 */
export function RubberBandScroll({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = containerRef.current;
    const content = contentRef.current;
    if (!el || !content) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let pull = 0;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    let touchStartY: number | null = null;
    let activeEdge: 'top' | 'bottom' | null = null;

    const apply = (px: number, spring: boolean) => {
      content.style.transition = spring
        ? 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'transform 60ms ease-out';
      content.style.transform = px === 0 ? '' : `translate3d(0, ${px.toFixed(2)}px, 0)`;
    };

    const scheduleReturn = () => {
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        pull = 0;
        activeEdge = null;
        apply(0, true);
      }, 110);
    };

    const onWheel = (e: WheelEvent) => {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      const swipingUpPastTop = atTop && e.deltaY < 0;
      const swipingDownPastBottom = atBottom && e.deltaY > 0;

      if (swipingUpPastTop || swipingDownPastBottom) {
        // Immediate single subtle pull from the first swipe — no multi-swipe buildup
        pull = Math.max(-24, Math.min(24, dampPull(pull - e.deltaY, 22, 0.32)));
        apply(pull, false);
        scheduleReturn();
      } else if (pull !== 0) {
        if (resetTimer) clearTimeout(resetTimer);
        pull = 0;
        apply(0, true);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? null;
      activeEdge = null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartY === null) return;
      const dy = (e.touches[0]?.clientY ?? touchStartY) - touchStartY;
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if (atTop && dy > 0) activeEdge = 'top';
      else if (atBottom && dy < 0) activeEdge = 'bottom';

      if (activeEdge) {
        apply(dampPull(dy, 32, 0.38), false);
      }
    };

    const onTouchEnd = () => {
      touchStartY = null;
      activeEdge = null;
      pull = 0;
      apply(0, true);
    };

    el.addEventListener('wheel', onWheel, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      if (resetTimer) clearTimeout(resetTimer);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  return (
    <div ref={containerRef} className={cn('overscroll-contain', className)} {...props}>
      <div ref={contentRef} className="rubber-band-target">
        {children}
      </div>
    </div>
  );
}

/**
 * Adds a subtle, immediate elastic pull when swiping slightly past the top or bottom
 * edge of the main page window (single gentle bounce back, no stacked multi-swipes).
 */
export function useWindowRubberBand(targetRef: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    let touchStartY: number | null = null;
    let pulling = false;

    const apply = (px: number, spring: boolean) => {
      el.style.transition = spring
        ? 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'transform 70ms ease-out';
      el.style.transform = px === 0 ? '' : `translate3d(0, ${px.toFixed(2)}px, 0)`;
    };

    const scheduleReturn = () => {
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        pulling = false;
        apply(0, true);
      }, 120);
    };

    const onWheel = (e: WheelEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest('[role="dialog"]')) return;

      const atTop = window.scrollY <= 0;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const atBottom = window.scrollY >= maxScroll - 1;

      if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
        // Clamp directly from the current swipe impulse so a single swipe gives one clean rubber-band tug
        const targetPull = dampPull(-e.deltaY, 18, 0.35);
        pulling = true;
        apply(targetPull, false);
        scheduleReturn();
      } else if (pulling) {
        if (resetTimer) clearTimeout(resetTimer);
        pulling = false;
        apply(0, true);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartY === null) return;
      const dy = (e.touches[0]?.clientY ?? touchStartY) - touchStartY;
      const atTop = window.scrollY <= 0;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const atBottom = window.scrollY >= maxScroll - 1;

      if ((atTop && dy > 0) || (atBottom && dy < 0)) {
        pulling = true;
        apply(dampPull(dy, 28, 0.35), false);
      }
    };

    const onTouchEnd = () => {
      touchStartY = null;
      if (pulling) {
        pulling = false;
        apply(0, true);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      if (resetTimer) clearTimeout(resetTimer);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [targetRef]);
}
