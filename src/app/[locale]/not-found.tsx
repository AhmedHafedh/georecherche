'use client'

import React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Compass, Home, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isRtl = locale === 'ar'
  const homeHref = locale === 'ar' ? '/ar' : '/'
  const searchHref = locale === 'ar' ? '/ar/recherche' : '/recherche'

  return (
    <div className="dark min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute -top-40 -start-40 h-96 w-96 rounded-full bg-sky-900/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -end-40 h-96 w-96 rounded-full bg-emerald-900/20 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-xl w-full text-center space-y-6">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-950 via-slate-900 to-emerald-950 border border-slate-800 shadow-2xl">
          <Compass className="h-12 w-12 text-sky-400 animate-spin-slow" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <div className="text-7xl md:text-8xl font-black tracking-widest bg-gradient-to-r from-sky-400 via-emerald-300 to-amber-400 bg-clip-text text-transparent">
            404
          </div>
          <p className="text-xs uppercase tracking-widest font-semibold text-sky-400">
            {isRtl ? 'طبقة جيولوجية مفقودة' : 'Faille Sédimentaire Introuvable'}
          </p>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-800/80 bg-slate-900/50 p-6 backdrop-blur-sm shadow-inner">
          <h1 className="text-lg md:text-xl font-bold text-slate-100">
            {isRtl
              ? 'عذراً، هذه الصفحة غير موجودة أو تم نقلها'
              : 'Oups ! Cette ressource semble introuvable'}
          </h1>
          <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
            {isRtl
              ? 'الصفحة التي تحاول الوصول إليها ليست ضمن خرائطنا ومراجعنا الحالية في منصة GeoRecherche. يمكنك العودة إلى الصفحة الرئيسية أو البحث في المكتبة الجامعية.'
              : "La page ou le document géoscientifique que vous recherchez n'existe pas ou a changé d'affleurement. Ne vous perdez pas dans les Mauritanides !"}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button
            asChild
            className="w-full sm:w-auto bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs h-10 px-6"
          >
            <Link href={homeHref}>
              <Home className="me-2 h-4 w-4" aria-hidden="true" />
              {isRtl ? 'الرئيسية' : "Retour à l'accueil"}
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            className="w-full sm:w-auto border-slate-700 bg-slate-900/80 text-slate-200 hover:text-white hover:bg-slate-800 text-xs h-10 px-6"
          >
            <Link href={searchHref}>
              <Search className="me-2 h-4 w-4 text-emerald-400" aria-hidden="true" />
              {isRtl ? 'البحث في المكتبة' : 'Explorer la bibliothèque'}
            </Link>
          </Button>
        </div>

        <p className="text-xs text-slate-400 pt-6">
          {isRtl
            ? 'GeoRecherche • جامعة نواكشوط (كلية العلوم والتقنيات) • موريتانيا'
            : 'GeoRecherche • Université de Nouakchott (FST) • Mauritanie'}
        </p>
      </div>
    </div>
  )
}
