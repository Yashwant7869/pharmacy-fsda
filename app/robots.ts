import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      // Public pages load their data from /api/public/, so crawlers need it.
      allow: ['/', '/api/public/', '/api/upload'],
      disallow: ['/admin', '/superadmin', '/api/'],
    },
  };
}
