'use client'

import React, { useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isRtl = locale === 'ar'
  const isDev = process.env.NODE_ENV === 'development'

  useEffect(() => {
    console.error('GeoRecherche Error Boundary caught:', error)
  }, [error])

  return (
    <div className="dark min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute -top-40 -end-40 h-96 w-96 rounded-full bg-red-950/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -start-40 h-96 w-96 rounded-full bg-amber-950/20 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-lg w-full text-center space-y-6">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-red-950/40 border border-red-800 text-red-400 shadow-xl shadow-red-950/50">
          <AlertTriangle className="h-10 w-10" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {isRtl ? 'حدث خطأ غير متوقع' : "Une secousse inattendue s'est produite"}
          </h1>
          <p className="text-xs uppercase tracking-widest font-semibold text-amber-400">
            {isRtl ? 'خلل في معالجة البيانات' : 'Anomalie Technique Détectée'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-sm space-y-3 text-start">
          <p className="text-xs text-slate-300 leading-relaxed text-center">
            {isRtl
              ? 'واجه النظام مشكلة أثناء تحميل الموارد. يرجى إعادة المحاولة أو العودة إلى الصفحة الرئيسية.'
              : 'Notre système géologique a rencontré une instabilité temporaire lors du traitement de votre requête.'}
          </p>

          {isDev && error?.message && (
            <div className="rounded-lg border border-red-900/40 bg-red-950/20 p-2.5 text-[11px] font-mono text-red-300 break-words">
              {error.message}
            </div>
          )}

          {error?.digest && (
            <p className="text-[11px] text-slate-400 font-mono text-center">
              {isRtl ? `رمز الخطأ : ${error.digest}` : `Code d'incident : ${error.digest}`}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs h-10 px-6"
          >
            <RefreshCw className="me-2 h-4 w-4" aria-hidden="true" />
            {isRtl ? 'إعادة المحاولة' : 'Réessayer'}
          </Button>

          <Button
            asChild
            variant="outline"
            className="w-full sm:w-auto border-slate-700 bg-slate-900 text-slate-200 hover:text-white hover:bg-slate-800 text-xs h-10 px-6"
          >
            <Link href={locale === 'ar' ? '/ar' : '/'}>
              <Home className="me-2 h-4 w-4 text-emerald-400" aria-hidden="true" />
              {isRtl ? 'الرئيسية' : "Retour à l'accueil"}
            </Link>
          </Button>
        </div>

        <p className="text-xs text-slate-400 pt-4">
          {isRtl
            ? 'الدعم الفني : contact@georecherche.mr • جامعة نواكشوط'
            : 'Support technique : contact@georecherche.mr • Université de Nouakchott'}
        </p>
      </div>
    </div>
  )
}
