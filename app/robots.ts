import type { MetadataRoute } from 'next'
import { absoluteUrl } from '@/lib/seo'

// Rendered per request so the sitemap address follows SITE_URL at run time. A static robots.txt would keep
// the address the application was built with.
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/en/preview', '/th/preview', '/lang-redirect'] }],
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
