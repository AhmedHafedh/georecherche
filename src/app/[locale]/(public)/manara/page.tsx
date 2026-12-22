'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function ManaraPage() {
  return (
    <CategoryCatalogView
      slug="manara-al-muqawama"
      fallbackTitleFr="منارة المقاومة"
      fallbackTitleAr="منارة المقاومة"
      palette="earth"
    />
  )
}
