'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function LivresPage() {
  return (
    <CategoryCatalogView
      slug="livres"
      fallbackTitleFr="Livres & Manuels"
      fallbackTitleAr="كتب ومراجع علمية"
      palette="geo"
    />
  )
}
