'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'
import type { StrataPalette } from '@/components/documents/StrataCover'

const PALETTE_BY_SLUG: Record<string, StrataPalette> = {
  'bg-s1-s2': 'mineral',
  'geologie-s3-s4': 'geo',
  'geosciences-s5-s6': 'geo',
  geomine: 'terracotta',
  master1: 'earth',
  master2: 'rock',
}

export default function FormationDetailPage() {
  const params = useParams()
  const slug = String(params?.slug || '')

  return (
    <CategoryCatalogView
      slug={slug}
      palette={PALETTE_BY_SLUG[slug]}
    />
  )
}
