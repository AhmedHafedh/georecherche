import type { MetadataRoute } from 'next'
import { ADMIN_ROUTE_PREFIXES, STUDENT_ROUTE_PREFIXES } from '@/lib/routes'
import { siteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  const privatePages = [...ADMIN_ROUTE_PREFIXES, ...STUDENT_ROUTE_PREFIXES]
  return {
    rules: { userAgent: '*', disallow: ['/api/', ...privatePages, ...privatePages.map((path) => `/ar${path}`)] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
