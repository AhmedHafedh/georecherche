'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function ManaraPage() {
  return (
    <CategoryCatalogView
      slug="manara-al-muqawama"
      fallbackTitleFr="منارة المقاومة"
      fallbackTitleAr="منارة المقاومة"
      badgeFr="Section Spéciale"
      badgeAr="قسم توثيقي خاص"
      heroGradient="from-amber-950 via-slate-900 to-geo-950"
    />
  )
}
