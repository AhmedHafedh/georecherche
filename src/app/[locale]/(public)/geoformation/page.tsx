'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Tv, Globe, Layers, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'
import type { Category, Document } from '@/types/database'

export default function GeoFormationHubPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  const [category, setCategory] = React.useState<Category | null>(null)
  const [documents, setDocuments] = React.useState<Document[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setIsLoading(true)
      try {
        const [catRes, docsRes] = await Promise.all([
          fetch('/api/categories?slug=geoformation', { cache: 'no-store', signal: controller.signal }),
          fetch('/api/documents?categorySlug=geoformation&includeChildren=true&limit=24', {
            cache: 'no-store',
            signal: controller.signal,
          }),
        ])
        if (controller.signal.aborted) return
        if (catRes.ok) {
          const catJson = await catRes.json().catch(() => ({}))
          if (catJson?.success && Array.isArray(catJson.flat) && catJson.flat[0]) {
            setCategory(catJson.flat[0] as Category)
          }
        }
        if (docsRes.ok) {
          const docsJson = await docsRes.json().catch(() => ({}))
          if (docsJson?.success && Array.isArray(docsJson.data)) {
            setDocuments(docsJson.data as Document[])
          }
        }
      } catch {
        // Non-fatal
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }
    load()
    return () => controller.abort()
  }, [])

  const softwareTracks = [
    {
      id: 'qgis',
      name: 'QGIS 3 — Cartographie & SIG Libre',
      name_ar: 'دورة QGIS 3 — نظم المعلومات الجغرافية المفتوحة',
      slug: 'qgis',
      desc: 'Apprenez à géoréférencer des cartes géologiques scannées, créer des couches vectorielles de failles et concevoir des mises en page professionnelles.',
      desc_ar:
        'تعلم إسقاط الخرائط الجيولوجية، رقمنة الطبقات والصدوع وإخراج الخرائط بجودة طباعة عالية.',
      level: isAr ? 'مبتدئ إلى متوسط' : 'Débutant à Intermédiaire',
      color: 'from-emerald-700 to-teal-800',
      badgeColor: 'mineral' as const,
      icon: Globe,
      modules: [
        isAr ? 'مدخل وأساسيات واجهة QGIS 3' : 'Introduction et interface QGIS',
        isAr ? 'إضافة الطبقات المكانية وإسقاط الإحداثيات' : 'Ajout de couches et systèmes de coordonnées',
        isAr ? 'ملفات العروض التقديمية PPTX' : 'Supports de présentation PPTX',
      ],
    },
    {
      id: 'arcgis',
      name: 'ArcGIS / ArcMap — Standard Industriel',
      name_ar: 'دورة ArcGIS و ArcMap — التطبيق المنجمي الاحترافي',
      slug: 'arcgis',
      desc: 'Le standard mondial utilisé par les compagnies minières opérant en Mauritanie (SNIM, Kinross Tasiast, MCM).',
      desc_ar: 'المنظومة الاحترافية المعتمدة لدى شركات التعدين في موريتانيا لإدارة الرخص والتنقيب.',
      level: isAr ? 'متوسط إلى متقدم' : 'Intermédiaire à Avancé',
      color: 'from-geo-700 to-blue-900',
      badgeColor: 'geo' as const,
      icon: Layers,
      modules: [
        isAr ? 'التصحيح الهندسي وإسقاط الخرائط في ArcMap' : 'Géoréférencement précis dans ArcMap',
        isAr ? 'معالجة الصور الفضائية ونمذجة الارتفاعات' : 'Traitement d’images satellitaires',
        isAr ? 'أنظمة الإحداثيات وإسقاط UTM موريتانيا' : 'Systèmes de coordonnées et projections UTM',
      ],
    },
    {
      id: 'envi',
      name: 'ENVI & Télédétection Spectrale',
      name_ar: 'دورة ENVI والاستشعار عن بعد',
      slug: 'envi',
      desc: 'Traitement d’images multispectrales Landsat et Sentinel pour la recherche de minéraux et l’analyse géologique.',
      desc_ar:
        'المعالجة الطيفية لصور الأقمار الصناعية للكشف عن مؤشرات المعادن والتغيرات الميدانية.',
      level: isAr ? 'متقدم / ماستر' : 'Avancé / Master',
      color: 'from-purple-700 to-indigo-900',
      badgeColor: 'earth' as const,
      icon: Tv,
      modules: [
        isAr ? 'مقدمة في برنامج ENVI 5 ومعالجة الصور' : 'Introduction à ENVI 5 et données spatiales',
        isAr ? 'الخصائص العامة والتحليل الطيفي' : 'Propriétés générales des bandes spectrales',
        isAr ? 'التصنيف غير الخاضع للإشراف (Unsupervised)' : 'Classification non supervisée des roches',
      ],
    },
  ]

  const heroTitle = category
    ? isAr
      ? category.name_ar || category.name_fr
      : category.name_fr
    : 'GeoFormation'

  const heroDesc = category
    ? isAr
      ? category.description_ar || category.description_fr || ''
      : category.description_fr || category.description_ar || ''
    : isAr
    ? 'دورات تدريبية عملية في برمجيات نظم المعلومات الجغرافية والاستشعار عن بعد (QGIS, ArcGIS, ENVI).'
    : 'Maîtrisez les logiciels incontournables de la géologie moderne : QGIS, ArcGIS et ENVI.'

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-geo-950 to-slate-900 border border-slate-800 p-8 sm:p-14 text-white shadow-2xl">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="mineral" className="font-mono text-xs uppercase">
              {isAr ? 'تكوينات البرمجيات' : 'Formations Pratiques SIG'}
            </Badge>
            {!isLoading && (
              <Badge variant="outline" className="border-white/20 text-white/90 text-xs font-mono">
                {documents.length} {isAr ? 'مورد متاح' : 'ressource(s)'}
              </Badge>
            )}
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {heroTitle}
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">{heroDesc}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {softwareTracks.map((track) => {
          const Icon = track.icon
          return (
            <div
              key={track.id}
              className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm hover:border-geo-500 hover:shadow-xl transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${track.color} text-white shadow-md shrink-0`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <Badge variant={track.badgeColor} className="text-xs">
                    {track.level}
                  </Badge>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    {isAr ? track.name_ar : track.name}
                  </h2>
                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                    {isAr ? track.desc_ar : track.desc}
                  </p>
                </div>

                <div className="border-t border-border/60 pt-4 space-y-2">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                    {isAr ? 'محتوى الدورة :' : 'Programme :'}
                  </span>
                  {track.modules.map((m, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-foreground/80">
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{m}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-border flex items-center justify-end">
                <Button asChild variant="geo" size="sm" className="rounded-xl">
                  <Link
                    href={`${prefix}/geoformation/${track.slug}`}
                    className="whitespace-nowrap inline-flex items-center gap-2"
                  >
                    <span>{isAr ? 'دخول الدورة' : 'Accéder'}</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Real DB documents in GeoFormation */}
      {!isLoading && documents.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">
            {isAr ? 'موارد ووثائق التكوين المتاحة' : 'Ressources & Supports GeoFormation'}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => (
              <DocumentCard
                key={doc.id}
                locale={locale}
                document={{
                  ...doc,
                  category_name: isAr
                    ? doc.category?.name_ar || doc.category?.name_fr || heroTitle
                    : doc.category?.name_fr || heroTitle,
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
