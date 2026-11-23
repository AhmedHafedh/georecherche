'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { CategoryCatalogView } from '@/components/documents/CategoryCatalogView'
import { getFormationBadgeCode } from '@/lib/categories'

const GRADIENT_BY_SLUG: Record<string, string> = {
  'bg-s1-s2': 'from-emerald-950 via-slate-900 to-geo-950',
  'geologie-s3-s4': 'from-geo-950 via-slate-900 to-mineral-950',
  'geosciences-s5-s6': 'from-cyan-950 via-slate-900 to-geo-950',
  geomine: 'from-orange-950 via-slate-900 to-amber-950',
  master1: 'from-purple-950 via-slate-900 to-indigo-950',
  master2: 'from-rose-950 via-slate-900 to-purple-950',
}

export default function FormationDetailPage() {
  const params = useParams()
  const slug = String(params?.slug || '')
  const code = getFormationBadgeCode(slug)

  return (
    <CategoryCatalogView
      slug={slug}
      badgeFr={`Cursus LMD • ${code}`}
      badgeAr={`المسار الأكاديمي • ${code}`}
      heroGradient={GRADIENT_BY_SLUG[slug] || 'from-geo-950 via-slate-900 to-mineral-950'}
    />
  )
}
