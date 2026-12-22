import type { MetadataRoute } from 'next'
import { getCategoryPublicHref } from '@/lib/categories'
import { getCategories, getPublishedDocumentDates } from '@/lib/public-data'
import { STATIC_PAGES, localizedPath, siteUrl } from '@/lib/seo'

export const revalidate = 3600

/** Every public page, once per language */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, documents] = await Promise.all([getCategories(), getPublishedDocumentDates()])

  const pages = new Map<string, string | undefined>(['/', ...Object.keys(STATIC_PAGES)].map((path) => [path, undefined]))
  for (const category of categories?.flat ?? []) pages.set(getCategoryPublicHref(category.slug), category.updated_at)
  for (const document of documents) pages.set(`/documents/${document.id}`, document.updated_at)

  const address = (locale: string, path: string) => `${siteUrl()}${localizedPath(locale, path)}`
  return [...pages].flatMap(([path, lastModified]) =>
    ['fr', 'ar'].map((locale) => ({
      url: address(locale, path),
      lastModified,
      alternates: { languages: { fr: address('fr', path), ar: address('ar', path) } },
    }))
  )
}
