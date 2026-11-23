'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function DynamicCategoryPage() {
  const params = useParams()
  const slug = String(params?.slug || '')

  return (
    <CategoryCatalogView
      slug={slug}
      badgeFr="Catégorie"
      badgeAr="تصنيف علمي"
    />
  )
}
