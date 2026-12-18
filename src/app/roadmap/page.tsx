import * as React from 'react';
import type { Metadata } from 'next';
import { RoadmapTracker } from '@/components/roadmap/RoadmapTracker';

export const metadata: Metadata = {
  title: '27-Step Roadmap Tracker',
  description:
    'Interactive tracker for all 28 steps, 171 LeetCode problems, and 66 Codeforces problems in the Java DSA & CP Curriculum.',
};

function RoadmapFallback() {
  return (
    <div className="space-y-4">
      <div className="h-36 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-24 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-24 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export default function RoadmapPage() {
  return (
    <React.Suspense fallback={<RoadmapFallback />}>
      <RoadmapTracker />
    </React.Suspense>
  );
}
