'use client'

import * as React from 'react'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'

export default function EcoleDeTerrainPage() {
  return (
    <CategoryCatalogView
      slug="ecole-terrain"
      fallbackTitleFr="École de Terrain"
      fallbackTitleAr="المدرسة الميدانية"
      palette="earth"
    />
  )
}
