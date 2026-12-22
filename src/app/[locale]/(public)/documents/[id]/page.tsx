import type { Metadata } from 'next'
import { DocumentView } from '@/components/documents/DocumentView'
import { getDocument, getSimilarDocuments } from '@/lib/public-data'
import { publicMetadata } from '@/lib/seo'

interface PageProps {
  params: Promise<{ locale: string; id: string }>
}

// No document is built in advance: each one is, then cached, at its first visit.
// With `next start`, only the /ar addresses are cached: Next.js 15 looks up the French ones as they
// were before the middleware added the language.
export const generateStaticParams = () => []

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, id } = await params
  const isAr = locale === 'ar'
  const document = await getDocument(id)
  if (!document) {
    return { title: isAr ? 'الوثيقة غير موجودة' : 'Ressource introuvable', robots: { index: false } }
  }
  return publicMetadata({
    locale,
    path: `/documents/${document.id}`,
    title: (isAr && document.title_ar) || document.title,
    description: (isAr && document.description_ar) || document.description,
  })
}

export default async function DocumentDetailPage({ params }: PageProps) {
  const { locale, id } = await params
  const document = await getDocument(id)
  return (
    <DocumentView
      key={id}
      id={id}
      locale={locale}
      initialDocument={document}
      initialSimilar={document ? await getSimilarDocuments(document) : []}
    />
  )
}
