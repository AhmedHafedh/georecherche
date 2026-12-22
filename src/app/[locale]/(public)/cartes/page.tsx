'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function CartesPage() {
  return (
    <CategoryCatalogView
      slug="cartes"
      fallbackTitleFr="Cartes Géologiques"
      fallbackTitleAr="خرائط جيولوجية"
      palette="mineral"
    />
  )
}
