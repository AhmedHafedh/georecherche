'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function FichiersPptPage() {
  return (
    <CategoryCatalogView
      slug="fichiers-ppt"
      fallbackTitleFr="Fichiers PPT"
      fallbackTitleAr="عروض تقديمية PPT"
      badgeFr="PowerPoint (.pptx)"
      badgeAr="عروض تقديمية"
      heroGradient="from-orange-950 via-slate-900 to-geo-950"
    />
  )
}
