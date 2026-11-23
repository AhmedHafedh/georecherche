'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function EcoleDeTerrainPage() {
  return (
    <CategoryCatalogView
      slug="ecole-terrain"
      fallbackTitleFr="École de Terrain"
      fallbackTitleAr="المدرسة الميدانية"
      badgeFr="Stages de Terrain FST"
      badgeAr="الميدان الصحراوي"
      heroGradient="from-earth-950 via-slate-900 to-mineral-950"
    />
  )
}
