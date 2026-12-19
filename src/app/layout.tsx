import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { AppShell } from '@/components/layout/AppShell';
import { Providers } from '@/components/layout/Providers';
import { LiquidGlassDefs } from '@/components/ui/LiquidGlassDefs';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dsa-27.vercel.app').replace(/\/+$/, ''),
  ),
  alternates: {
    canonical: '/',
  },
  verification: {
    google: '6cxsC-l3u5CgP639HY3YRYvs0Os6UAlpUKVYQ9uN_BI',
  },
  title: {
    default: 'DSA in Java — 27-Step Mastery Roadmap Tracker',
    template: '%s | DSA 27-Step',
  },
  description:
    'Interactive progress tracker for the 27-Step Java DSA & Competitive Programming Curriculum: 171 LeetCode & 66 Codeforces problems, D0/D3/D7/D14/D30 spaced repetition, study timelines, and 13-structure Java Lab.',
  manifest: '/manifest.json',
  icons: {
    icon: [{ url: '/icon.svg?v=2', type: 'image/svg+xml' }],
    shortcut: '/icon.svg?v=2',
    apple: '/icon.svg?v=2',
  },
  openGraph: {
    title: 'DSA in Java — 27-Step Mastery Roadmap Tracker',
    description:
      'Track 237 curated LeetCode & Codeforces problems across 28 steps with spaced repetition, study timelines, contest logs, and offline-first local storage.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased">
        <LiquidGlassDefs />
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
