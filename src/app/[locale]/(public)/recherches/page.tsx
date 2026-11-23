'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function RecherchesPage() {
  return (
    <CategoryCatalogView
      slug="recherches"
      fallbackTitleFr="Travaux de Recherche"
      fallbackTitleAr="أبحاث وأطروحات"
      badgeFr="Recherche Scientifique"
      badgeAr="البحث العلمي"
      heroGradient="from-sky-950 via-slate-900 to-geo-950"
    />
  )
}
