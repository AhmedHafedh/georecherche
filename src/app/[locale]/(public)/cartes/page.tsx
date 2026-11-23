'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function CartesPage() {
  return (
    <CategoryCatalogView
      slug="cartes"
      fallbackTitleFr="Cartes Géologiques"
      fallbackTitleAr="خرائط جيولوجية"
      badgeFr="Cartothèque Numérique"
      badgeAr="المكتبة الخرائطية"
      heroGradient="from-mineral-950 via-slate-900 to-geo-950"
    />
  )
}
