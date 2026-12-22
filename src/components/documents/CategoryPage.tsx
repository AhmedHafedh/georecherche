import type { Metadata } from 'next'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'
import type { StrataPalette } from '@/components/documents/StrataCover'
import { getCategoryPublicHref } from '@/lib/categories'
import { getCategoryView } from '@/lib/public-data'
import { publicMetadata } from '@/lib/seo'

interface CategoryPageOptions {
  slug: string
  /** Title to show when the database does not answer */
  fallbackTitle?: { fr: string; ar: string }
  palette?: StrataPalette
}

type LocaleProps = { params: Promise<{ locale: string }> }

export async function categoryMetadata(locale: string, { slug, fallbackTitle }: CategoryPageOptions): Promise<Metadata> {
  const category = (await getCategoryView(slug))?.category
  const isAr = locale === 'ar'
  const metadata = publicMetadata({
    locale,
    path: getCategoryPublicHref(category?.slug ?? slug),
    title: (isAr && category?.name_ar) || category?.name_fr || fallbackTitle?.[isAr ? 'ar' : 'fr'] || slug,
    description: (isAr && category?.description_ar) || category?.description_fr,
  })
  return category ? metadata : { ...metadata, robots: { index: false } }
}

export async function CategoryPage({ locale, ...options }: CategoryPageOptions & { locale: string }) {
  return <CategoryCatalogView {...options} locale={locale} initial={await getCategoryView(options.slug)} />
}

/** Page and metadata of a category that has its own address, such as /cartes */
export function dedicatedCategoryPage(options: CategoryPageOptions) {
  return {
    generateMetadata: async ({ params }: LocaleProps) => categoryMetadata((await params).locale, options),
    Page: async ({ params }: LocaleProps) => <CategoryPage {...options} locale={(await params).locale} />,
  }
}
