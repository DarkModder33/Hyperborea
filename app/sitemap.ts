import type { MetadataRoute } from 'next';
import { insights } from '../lib/content';
import { SITE_URL } from '../lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    '',
    '/services',
    '/care',
    '/portfolio',
    '/about',
    '/contact',
    '/insights',
    '/mail-in',
    '/website-design-south-jersey',
    '/website-design-philadelphia',
    '/privacy',
    '/terms',
    '/intelligence'
  ].map((path) => ({
    url: `${SITE_URL}${path || '/'}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority:
      path === ''
        ? 1
        : path.includes('website-design')
          ? 0.9
          : 0.8
  }));

  const posts = insights.map((p) => ({
    url: `${SITE_URL}/insights/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: 'monthly' as const,
    priority: 0.7
  }));

  return [...staticRoutes, ...posts];
}
