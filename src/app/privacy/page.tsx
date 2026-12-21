import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Privacy & Data Storage',
  description:
    'How DSA27 stores your progress, notes, session cookies, optional Supabase cloud sync, and public LeetCode/Codeforces connector requests.',
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: 'Privacy & Data Storage | DSA27',
    description:
      'Transparent overview of local storage, IndexedDB, cookies, Supabase cloud sync, and third-party API requests in DSA27.',
    url: '/privacy',
  },
};

const COOKIE_ROWS = [
  {
    name: 'sb-*-auth-token',
    type: 'Essential',
    purpose:
      'Dual-backed Supabase login session mirrored in chunked cookies alongside localStorage so you stay signed in across browser restarts.',
    duration: 'Up to 400 days (cleared on sign-out)',
  },
  {
    name: 'dsa27_cookie_consent',
    type: 'Essential',
    purpose: 'Remembers whether you chose Accept All or Essential Only in the Cookie Box.',
    duration: 'Up to 400 days',
  },
  {
    name: 'dsa27_theme',
    type: 'Preference',
    purpose: 'Remembers your light, dark, or system theme preference.',
    duration: 'Up to 400 days',
  },
  {
    name: 'dsa27_accent',
    type: 'Preference',
    purpose: 'Remembers your selected accent color theme.',
    duration: 'Up to 400 days',
  },
  {
    name: 'dsa27_font',
    type: 'Preference',
    purpose: 'Remembers your selected typography preference (Itim or Inter & Mono).',
    duration: 'Up to 400 days',
  },
  {
    name: 'dsa27_return_to',
    type: 'Preference',
    purpose: 'Remembers the last non-auth page you visited so signing in returns you there.',
    duration: 'Up to 400 days',
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Privacy &amp; Data Storage</h1>
        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
          Last updated: December 19, 2026
        </p>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          DSA27 is built to be offline-first and privacy-respecting. No ads, marketing pixels, or
          third-party analytics trackers are loaded anywhere on this site.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>1. Local Browser Storage</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
          <p>
            <strong>Guest / Local mode (default):</strong> All problem statuses, spaced-repetition
            schedules, timers, study plans, contest logs, lab checkboxes, assessments, mock
            interviews, checklist overrides, and settings are stored locally in your browser&apos;s{' '}
            <code>localStorage</code> under namespaced keys (<code>dsa27:v1:guest:*</code>, or{' '}
            <code>dsa27:v1:&lt;userId&gt;:*</code> when signed in).
          </p>
          <p>
            <strong>Notes &amp; solution code:</strong> Markdown notes and saved code snippets are
            stored in <code>IndexedDB</code> so larger files do not hit <code>localStorage</code>{' '}
            size limits.
          </p>
          <p>
            <strong>UI flags &amp; cross-tab sync:</strong> Small flags such as{' '}
            <code>dsa27:tour-done</code> and <code>dsa27:onboarding-skipped:&lt;userId&gt;</code>{' '}
            stay in <code>localStorage</code>. Short-lived navigation flags (
            <code>dsa27:return-to</code>, <code>dsa27:post-auth-next</code>,{' '}
            <code>dsa27:start-tour</code>) use <code>sessionStorage</code>. Open tabs on the same
            device stay synchronized using the browser&apos;s <code>BroadcastChannel</code> API (
            <code>dsa27:sync</code>).
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Cookies &amp; Session Persistence</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-zinc-600 dark:text-zinc-300">
          <p>
            Cookies are written with <code>Path=/</code>, <code>SameSite=Lax</code>, and{' '}
            <code>Secure</code> on HTTPS. You can switch between <strong>Accept All</strong> and{' '}
            <strong>Essential Only</strong> at any time using the <strong>Cookies</strong> button in
            the footer. Choosing Essential Only stops new preference cookies and deletes existing
            ones.
          </p>

          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-300">
                <tr>
                  <th className="px-3 py-2 font-semibold">Cookie</th>
                  <th className="px-3 py-2 font-semibold">Category</th>
                  <th className="px-3 py-2 font-semibold">Purpose</th>
                  <th className="px-3 py-2 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {COOKIE_ROWS.map((row) => (
                  <tr key={row.name} className="align-top">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-zinc-900 dark:text-zinc-100">
                      {row.name}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={
                          row.type === 'Essential'
                            ? 'rounded-md bg-[#00b8a3]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#008f7e] dark:text-[#00d4bd]'
                            : 'rounded-md bg-zinc-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                        }
                      >
                        {row.type}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-300">{row.purpose}</td>
                    <td className="px-3 py-2.5 text-zinc-500 dark:text-zinc-400">{row.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Note: In private/incognito browsing or browsers configured to clear site data on exit,
            cookies and <code>localStorage</code> are wiped when you close the window, so you will
            need to sign in again.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Accounts &amp; Cloud Sync (Supabase)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
          <p>
            Creating an account is completely optional. If you sign in (using email/password, magic
            link, Google OAuth, or GitHub OAuth), Supabase Auth manages your identity and email
            address, and your tracker data syncs to your own Row-Level-Security (RLS) protected
            Postgres rows. No other user can read or modify your private data.
          </p>
          <p>
            Synced data includes your profile metadata (display name, optional LeetCode/Codeforces
            handles, and fetched public stats), problem progress, notes/code, review events,
            contests, lab progress, assessments, mock interviews, checklist overrides, daily
            activity counts, achievements, and preferences.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>4. External APIs &amp; Third-Party Requests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
          <p>
            <strong>No tracking or ads:</strong> DSA27 does not load advertising networks, session
            replay scripts, or third-party analytics trackers.
          </p>
          <p>
            <strong>Codeforces &amp; LeetCode connectors:</strong> Only when you trigger a profile
            or contest sync does DSA27 request public data from Codeforces (
            <code>codeforces.com/api</code>, directly or via <code>/api/connectors/codeforces</code>
            ) and LeetCode (<code>leetcode.com/graphql</code> via{' '}
            <code>/api/connectors/leetcode</code>) using the public handle/username you provide.
          </p>
          <p>
            <strong>Upcoming contests schedule:</strong> When viewing upcoming contests,{' '}
            <code>/api/connectors/upcoming-contests</code> fetches and temporarily caches public
            contest schedules from Codeforces and LeetCode. No personal account data is sent.
          </p>
          <p>
            <strong>Credentials:</strong> We never ask for, accept, or store your LeetCode or
            Codeforces passwords.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>5. Your Controls &amp; Data Deletion</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Export &amp; import:</strong> Download a full JSON backup or import/replace
              your data anytime from the{' '}
              <Link href="/profile" className="font-medium text-[var(--accent-text)] underline underline-offset-2">
                Profile
              </Link>{' '}
              page.
            </li>
            <li>
              <strong>Reset progress:</strong> Wipe stored tracker progress from your Profile
              settings whenever you want a fresh start.
            </li>
            <li>
              <strong>Sign-out cleanup:</strong> When signing out, you can optionally tick{' '}
              <em>Clear local browser cache when signing out</em> to remove cached account data from
              the current browser. Signing out always clears your session from both{' '}
              <code>localStorage</code> and cookies.
            </li>
            <li>
              <strong>Cookie choices:</strong> Reopen the Cookie Box anytime from the{' '}
              <strong>Cookies</strong> button in the footer to change or revoke preference cookies.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
