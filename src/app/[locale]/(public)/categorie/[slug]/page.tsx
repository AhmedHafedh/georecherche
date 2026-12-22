import { notFound } from 'next/navigation'
import { CategoryPage, categoryMetadata } from '@/components/documents/CategoryPage'
import { getCategoryView } from '@/lib/public-data'

interface PageProps {
  params: Promise<{ locale: string; slug: string }>
}

// No category is built in advance: each one is, then cached, at its first visit
export const generateStaticParams = () => []

export async function generateMetadata({ params }: PageProps) {
  const { locale, slug } = await params
  return categoryMetadata(locale, { slug })
}

export default async function DynamicCategoryPage({ params }: PageProps) {
  const { locale, slug } = await params
  const view = await getCategoryView(slug)
  if (view && !view.category) notFound()
  return <CategoryPage slug={slug} locale={locale} />
}
