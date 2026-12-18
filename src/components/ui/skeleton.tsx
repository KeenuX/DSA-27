import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('yt-shimmer rounded-[7px]', className)} aria-hidden="true" />;
}

export function PageHeaderSkeleton() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-7 w-52 rounded-lg" />
        <Skeleton className="h-4 w-72 rounded-md" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-9 w-28 rounded-xl" />
        <Skeleton className="h-9 w-28 rounded-xl" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="apple-glass rounded-2xl border p-4 space-y-2.5">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-7 w-28 rounded-lg" />
            <Skeleton className="h-3 w-20 rounded" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="apple-glass rounded-2xl border p-5 lg:col-span-7 space-y-4">
          <Skeleton className="h-5 w-40 rounded" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
        <div className="apple-glass rounded-2xl border p-5 lg:col-span-5 space-y-4">
          <Skeleton className="h-5 w-44 rounded" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-full rounded" />
          <div className="grid grid-cols-3 gap-2 pt-2">
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      </div>
      <div className="apple-glass rounded-2xl border p-5 space-y-3">
        <Skeleton className="h-5 w-36 rounded" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function RoadmapSkeleton() {
  return (
    <div className="space-y-6">
      <div className="apple-glass rounded-2xl border p-5 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-52 rounded-lg" />
              <Skeleton className="h-4 w-64 rounded" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-56 rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <Skeleton className="h-9 rounded-xl lg:col-span-2" />
          <Skeleton className="h-9 rounded-xl" />
          <Skeleton className="h-9 rounded-xl" />
          <Skeleton className="h-9 rounded-xl" />
          <Skeleton className="h-9 rounded-xl" />
        </div>
      </div>
      <Skeleton className="h-20 w-full rounded-2xl" />
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="apple-glass rounded-2xl border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-60 rounded" />
            <Skeleton className="h-3 w-28 rounded-full" />
          </div>
          {i === 1 && (
            <div className="space-y-2 pt-2">
              {[1, 2, 3, 4, 5].map((r) => (
                <Skeleton key={r} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="apple-glass rounded-2xl border p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-36 rounded" />
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-4/5 rounded" />
            <div className="flex gap-2 pt-2">
              <Skeleton className="h-8 w-24 rounded-lg" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TablePageSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <div className="flex gap-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-9 w-28 rounded-xl" />
        ))}
      </div>
      <div className="apple-glass rounded-2xl border p-5 space-y-3">
        <Skeleton className="h-5 w-48 rounded" />
        {[1, 2, 3, 4, 5, 6].map((r) => (
          <Skeleton key={r} className="h-11 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function AuthCardSkeleton() {
  return (
    <div className="mx-auto max-w-md py-10">
      <div className="apple-glass rounded-2xl border p-6 space-y-4">
        <Skeleton className="h-6 w-40 rounded-lg" />
        <Skeleton className="h-4 w-64 rounded" />
        <div className="grid grid-cols-2 gap-2 pt-2">
          <Skeleton className="h-9 rounded-xl" />
          <Skeleton className="h-9 rounded-xl" />
        </div>
        <Skeleton className="h-9 w-full rounded-xl" />
        <Skeleton className="h-9 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function RouteSkeletonForPath(path: string) {
  if (path.startsWith('/dashboard')) return <DashboardSkeleton />;
  if (path.startsWith('/roadmap')) return <RoadmapSkeleton />;
  if (
    path.startsWith('/revision') ||
    path.startsWith('/checklist') ||
    path.startsWith('/reference')
  ) {
    return <TablePageSkeleton />;
  }
  if (
    path.startsWith('/login') ||
    path.startsWith('/signup') ||
    path.startsWith('/forgot-password') ||
    path.startsWith('/auth')
  ) {
    return <AuthCardSkeleton />;
  }
  if (path.startsWith('/lab')) return <CardGridSkeleton cards={6} />;
  return <CardGridSkeleton cards={4} />;
}
