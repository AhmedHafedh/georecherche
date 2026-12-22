'use client'

import { DocumentCard } from '@/components/documents/DocumentCard'
import { useFavorites } from '@/hooks/useFavorites'
import type { Document } from '@/types/database'

interface DocumentGridProps {
  documents: Document[]
  locale: string
  /** Shown on a card whose document has no category */
  fallbackCategory?: string
}

/** Document cards of a cached page, completed with the reader's own favourites */
export function DocumentGrid({ documents, locale, fallbackCategory }: DocumentGridProps) {
  const { isFavorite } = useFavorites()
  const isAr = locale === 'ar'

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {documents.map((doc) => (
        <DocumentCard
          key={doc.id}
          locale={locale}
          document={{
            ...doc,
            is_favorited: isFavorite(doc.id),
            category_name:
              (isAr && doc.category?.name_ar) || doc.category?.name_fr || fallbackCategory,
          }}
        />
      ))}
    </div>
  )
}
