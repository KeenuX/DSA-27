import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/roadmap', '/reference', '/lab', '/privacy'],
        disallow: [
          '/api/',
          '/auth/',
          '/dashboard',
          '/profile',
          '/today',
          '/revision',
          '/contests',
          '/assessments',
          '/checklist',
          '/onboarding',
          '/login',
          '/signup',
          '/forgot-password',
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
