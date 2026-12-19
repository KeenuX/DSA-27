'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

/**
 * YouTube-style top loading bar tuned to the Doherty Threshold (<400ms):
 * - Bar appears in 0ms on click so input is acknowledged immediately.
 * - Full-route skeleton waits 120ms so fast/cached routes never flash a skeleton,
 *   while slower routes still reveal structure well inside the 400ms threshold.
 */
export function TopNavigationProgress({
  onPendingRoute,
}: {
  onPendingRoute?: (path: string | null) => void;
}) {
  const pathname = usePathname();
  const [visible, setVisible] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const currentPathRef = React.useRef(pathname);
  const trickleRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const skeletonRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = React.useCallback(() => {
    if (trickleRef.current) {
      clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (skeletonRef.current) {
      clearTimeout(skeletonRef.current);
      skeletonRef.current = null;
    }
    if (hideRef.current) {
      clearTimeout(hideRef.current);
      hideRef.current = null;
    }
  }, []);

  const startBar = React.useCallback(
    (targetPath: string) => {
      clearTimers();
      setVisible(true);
      setProgress(24);
      // Anti-flicker Doherty window: show skeleton only if navigation exceeds 120ms
      skeletonRef.current = setTimeout(() => {
        onPendingRoute?.(targetPath);
      }, 120);
      trickleRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) return prev;
          const step = prev < 55 ? 14 : prev < 78 ? 6 : 2;
          return Math.min(90, prev + step);
        });
      }, 110);
    },
    [clearTimers, onPendingRoute]
  );

  const finishBar = React.useCallback(() => {
    clearTimers();
    onPendingRoute?.(null);
    setProgress(100);
    hideRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 140);
  }, [clearTimers, onPendingRoute]);

  // Finish bar when route changes
  React.useEffect(() => {
    if (pathname !== currentPathRef.current) {
      currentPathRef.current = pathname;
      finishBar();
    }
  }, [pathname, finishBar]);

  // Start bar immediately on internal link clicks
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:')) {
        return;
      }

      const targetPath = href.split('?')[0]?.split('#')[0] ?? href;
      if (targetPath && targetPath !== currentPathRef.current) {
        startBar(targetPath);
      }
    };

    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      clearTimers();
    };
  }, [startBar, clearTimers]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[1.8px] bg-transparent no-print"
    >
      <div
        className="h-full w-full origin-left bg-[var(--accent)] shadow-[0_0_8px_var(--accent-glow),0_0_3px_var(--accent-glow)] transition-transform duration-100 ease-out will-change-transform"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
