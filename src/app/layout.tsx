import type { Metadata } from 'next';
import { Inter, Itim, JetBrains_Mono } from 'next/font/google';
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

const itim = Itim({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-itim',
  display: 'swap',
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dsa-27.vercel.app').replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: 'DSA27',
  alternates: {
    canonical: '/',
  },
  verification: {
    google: '6cxsC-l3u5CgP639HY3YRYvs0Os6UAlpUKVYQ9uN_BI',
  },
  title: {
    default: 'DSA27 — DSA in Java 27-Step Mastery Roadmap & Tracker',
    template: '%s | DSA27',
  },
  description:
    'DSA27 (DSA-27) is an interactive progress tracker for the 27-Step Java DSA & Competitive Programming Curriculum: 171 LeetCode & 66 Codeforces problems, D0/D3/D7/D14/D30 spaced repetition, study timelines, Java reference sheet, and 13-structure Java Lab.',
  keywords: [
    'DSA27',
    'DSA-27',
    'DSA 27',
    'DSA 27-Step',
    'DSA in Java',
    'Java DSA roadmap',
    '27-step DSA roadmap',
    'data structures and algorithms in Java',
    'LeetCode Java tracker',
    'Codeforces Java tracker',
    'competitive programming Java',
    'DSA progress tracker',
    'spaced repetition DSA',
    'DSA checklist',
    'Java collections cheat sheet',
    'Java DSA lab',
    'FAANG interview prep Java',
    'coding interview roadmap Java',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    icon: [{ url: '/icon.svg?v=2', type: 'image/svg+xml' }],
    shortcut: '/icon.svg?v=2',
    apple: '/icon.svg?v=2',
  },
  openGraph: {
    siteName: 'DSA27',
    title: 'DSA27 — DSA in Java 27-Step Mastery Roadmap & Tracker',
    description:
      'Track 237 curated LeetCode & Codeforces problems across 28 steps with spaced repetition, study timelines, contest logs, Java reference, and offline-first storage.',
    url: SITE_URL,
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary',
    title: 'DSA27 — DSA in Java 27-Step Roadmap Tracker',
    description:
      'Interactive Java DSA & Competitive Programming tracker: 171 LeetCode & 66 Codeforces problems, spaced repetition, and 13-structure Java Lab.',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'DSA27',
      alternateName: ['DSA-27', 'DSA 27', 'DSA 27-Step', 'DSA in Java'],
      url: SITE_URL,
      description:
        'Interactive progress tracker for the 27-Step Java DSA & Competitive Programming Curriculum.',
    },
    {
      '@type': 'WebApplication',
      name: 'DSA27 — DSA in Java 27-Step Roadmap Tracker',
      alternateName: ['DSA27', 'DSA-27', 'DSA 27'],
      url: SITE_URL,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      featureList: [
        '27-Step Java DSA & Competitive Programming Roadmap (28 steps)',
        '171 curated LeetCode problems and 66 Codeforces problems',
        'D0/D3/D7/D14/D30 spaced repetition tracker',
        'Java Collections, Fast I/O, and DSU reference sheet',
        '13-structure Java Data Structures Lab',
      ],
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-font="itim"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} ${itim.variable}`}
    >
      <body className="antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=document.cookie.match(/(?:^|;\\s*)dsa27_font=([^;]+)/);if(m&&decodeURIComponent(m[1])==='classic'){document.documentElement.dataset.font='classic';}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LiquidGlassDefs />
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
