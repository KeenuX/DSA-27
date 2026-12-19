import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Java Data Structures Lab (13 Structures)',
  description:
    'DSA27 interactive lab to implement and track 13 core Java data structures from scratch for competitive programming and technical interviews.',
  alternates: {
    canonical: '/lab',
  },
  openGraph: {
    title: 'Java Data Structures Lab | DSA27',
    description:
      'Build and track 13 core data structures from scratch in Java to strengthen DSA fundamentals.',
    url: '/lab',
  },
};

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return children;
}
