import Link from 'next/link';
import { Compass, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/15 to-rose-600/15 text-2xl font-bold text-orange-600 dark:text-orange-400">
        404
      </div>
      <h1 className="text-2xl font-bold tracking-tight">Route not found</h1>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        The curriculum step or page you requested doesn&apos;t exist. Jump back to the 27-step
        roadmap or home page.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/roadmap">
          <Button>
            <Compass className="h-4 w-4" />
            Open Roadmap
          </Button>
        </Link>
        <Link href="/">
          <Button variant="outline">
            <Home className="h-4 w-4" />
            Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
