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
            <strong>Cookies &amp; Session Persistence:</strong> Essential cookies mirror your
            Supabase auth session across chunked cookies (<code>sb-*-auth-token</code>) alongside{' '}
            <code>localStorage</code> so you stay signed in across browser restarts, plus{' '}
            <code>dsa27_cookie_consent</code> to save your cookie preference. Optional preference
            cookies (<code>dsa27_theme</code>, <code>dsa27_accent</code>, and{' '}
            <code>dsa27_return_to</code>) remember your theme, accent color, and last visited page.
            You can change this anytime from the <strong>Cookies</strong> button in the footer.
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
