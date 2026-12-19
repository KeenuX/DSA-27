'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Download } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { createExportBundle } from '@/lib/storage/stateHelpers';
import { downloadTextFile } from '@/lib/utils';
import { useTrackerStore } from '@/store/useTrackerStore';

export function GuestMergeModal() {
  const pathname = usePathname();
  const { pendingGuestMerge, resolveGuestMerge } = useTrackerStore(
    useShallow((s) => ({
      pendingGuestMerge: s.pendingGuestMerge,
      resolveGuestMerge: s.resolveGuestMerge,
    }))
  );
  const [busy, setBusy] = React.useState(false);

  if (!pendingGuestMerge || pathname === '/onboarding') return null;

  const solvedCount = Object.values(pendingGuestMerge.guestState.progress).filter(
    (p) => p.status === 'solved' || p.status === 'solved_hint'
  ).length;

  const handleBackup = () => {
    const bundle = createExportBundle(pendingGuestMerge.guestState);
    downloadTextFile(
      `dsa27-premerge-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
  };

  const choose = async (choice: 'merge' | 'replace' | 'separate') => {
    setBusy(true);
    try {
      await resolveGuestMerge(choice);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={true}
      onClose={() => void choose('separate')}
      title="We found progress on this device"
      description={`Signed in as ${pendingGuestMerge.email}. You have ${solvedCount} solved problems saved locally in guest mode.`}
    >
      <div className="space-y-4">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Merge it into your account (union, newest timestamp wins), replace account data, or keep
          them separate?
        </p>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleBackup}
          className="w-full justify-center"
        >
          <Download className="h-4 w-4" />
          Download pre-merge local backup (.json)
        </Button>

        <div className="flex flex-col-reverse gap-2 border-t border-zinc-900/12 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-white/12">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => void choose('separate')}
            className="w-full sm:w-auto"
          >
            Keep separate
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void choose('replace')}
              className="w-full sm:w-auto"
            >
              Replace account
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => void choose('merge')}
              className="w-full sm:w-auto"
            >
              Merge (Recommended)
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
