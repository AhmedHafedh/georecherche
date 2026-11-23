'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function LivresPage() {
  return (
    <CategoryCatalogView
      slug="livres"
      fallbackTitleFr="Livres & Manuels"
      fallbackTitleAr="كتب ومراجع علمية"
      badgeFr="Bibliothèque Numérique"
      badgeAr="المكتبة الرقمية"
      heroGradient="from-blue-950 via-slate-900 to-indigo-950"
    />
  )
}
