import { notFound } from 'next/navigation'
import { CategoryPage, categoryMetadata } from '@/components/documents/CategoryPage'
import type { StrataPalette } from '@/components/documents/StrataCover'
import { getCategoryView } from '@/lib/public-data'

const PALETTE_BY_SLUG: Record<string, StrataPalette> = {
  'bg-s1-s2': 'mineral',
  'geologie-s3-s4': 'geo',
  'geosciences-s5-s6': 'geo',
  geomine: 'terracotta',
  master1: 'earth',
  master2: 'rock',
}

interface PageProps {
  params: Promise<{ locale: string; slug: string }>
}

export const generateStaticParams = () => Object.keys(PALETTE_BY_SLUG).map((slug) => ({ slug }))

export async function generateMetadata({ params }: PageProps) {
  const { locale, slug } = await params
  return categoryMetadata(locale, { slug })
}

export default async function FormationDetailPage({ params }: PageProps) {
  const { locale, slug } = await params
  const view = await getCategoryView(slug)
  if (view && !view.category) notFound()
  return <CategoryPage slug={slug} locale={locale} palette={PALETTE_BY_SLUG[slug]} />
}
