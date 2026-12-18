import type { Metadata } from 'next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Privacy & Data Storage',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Privacy &amp; Data Storage</h1>
      <Card>
        <CardHeader>
          <CardTitle>What is stored and where</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
          <p>
            <strong>Guest / Local mode (default):</strong> All problem statuses, timers, study
            plans, contest logs, implementation lab checkboxes, and assessments are stored locally
            in your browser&apos;s <code>localStorage</code> under namespaced keys (
            <code>dsa27:v1:guest:*</code>). Markdown notes and saved solution code are stored in{' '}
            <code>IndexedDB</code> so larger snippets do not hit localStorage size limits.
          </p>
          <p>
            <strong>Cloud Sync (optional):</strong> If you sign in with an account when Supabase
            credentials are configured, your progress syncs to your own Row-Level-Security (RLS)
            protected Postgres rows. No other user can read or write your private data.
          </p>
          <p>
            <strong>Third-party requests:</strong> No analytics trackers or ads are loaded. If you
            explicitly click &ldquo;Sync CF&rdquo; on the Contests page, the browser queries the
            public Codeforces API directly for your public handle&apos;s rating and accepted
            submissions. We never ask for or store LeetCode or Codeforces passwords.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
