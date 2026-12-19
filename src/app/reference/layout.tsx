import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Java DSA Reference Sheet & Fast I/O Cheat Sheet',
  description:
    'DSA27 quick reference for Java Collections, Fast I/O competitive programming template, Disjoint Set Union (DSU), basic math, and Java fundamentals for DSA interviews.',
  alternates: {
    canonical: '/reference',
  },
  openGraph: {
    title: 'Java DSA Reference Sheet & Fast I/O Cheat Sheet | DSA27',
    description:
      'Copy-ready Java Collections cheat sheet, Fast I/O template, DSU reference code, and math formulas for LeetCode & Codeforces.',
    url: '/reference',
  },
};

export default function ReferenceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
