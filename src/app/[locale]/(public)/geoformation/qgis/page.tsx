'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Globe, ArrowLeft, ArrowRight, Presentation, Tv } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export default function QgisFormationPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  const videos = [
    {
      id: 'gPC9C9Ld9LE',
      title: 'كورس QGIS 1 | Introduction et prise en main',
      title_ar: 'الدرس الأول : مدخل إلى برنامج QGIS وضبط الواجهة',
      desc: 'Découverte de l’environnement de travail QGIS, chargement des modules de cartographie et paramétrage du projet.',
      desc_ar: 'اكتشاف بيئة العمل في برنامج QGIS وتحميل وحدات رسم الخرائط وضبط إعدادات المشروع.',
    },
    {
      id: 'xQHPx9WUOmU',
      title: 'كورس QGIS 2 | Ajout de couches et géoréférencement',
      title_ar: 'الدرس الثاني : إضافة الطبقات المكانية والتصحيح الهندسي',
      desc: 'Méthodes de géoréférencement sur cartes raster scannées, calage avec points de contrôle GCP et vectorisation.',
      desc_ar: 'طرق التصحيح الهندسي للخرائط الممسوحة ضوئياً وضبط نقاط التحكم الأرضية والرقمنة.',
    },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <Link
        href={`${prefix}/geoformation`}
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
      >
        {isAr ? (
          <>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة إلى فهرس التكوينات</span>
          </>
        ) : (
          <>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Retour aux formations SIG</span>
          </>
        )}
      </Link>

      <div className="rounded-3xl border border-border bg-gradient-to-br from-card via-card to-emerald-500/10 p-6 sm:p-10 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shrink-0">
            <Globe className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <Badge variant="mineral" className="text-xs font-mono">
              QGIS 3.34 LTR
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-1">
              {isAr ? 'دورة QGIS 3 التطبيقية للجيولوجيين' : 'Formation QGIS 3 pour Géologues'}
            </h1>
          </div>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
          {isAr
            ? 'تتضمن هذه الدورة عروضاً تقديمية ودورات فيديو تطبيقية تشرح كيفية استيراد الخرائط الطبوغرافية والجيولوجية، وإسقاطها مكانياً بنظام UTM الخاص بموريتانيا.'
            : 'Ce module comprend des supports de présentation et 2 leçons vidéo interactives pour débuter sur le SIG libre.'}
        </p>

        {/* Link to real PPTX resources section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-background p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-300 shrink-0">
              <Presentation className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">
                {isAr
                  ? 'عروض ومرفقات الدورة التقديمية (PPTX)'
                  : 'Supports de présentation & diaporamas du cours'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {isAr
                  ? 'تصفح مكتبة العروض الجاهزة والتمارين الموجهة'
                  : 'Accédez aux présentations complètes avec exercices guidés'}
              </p>
            </div>
          </div>

          <Button asChild variant="geo" size="sm" className="rounded-xl font-medium">
            <Link
              href={`${prefix}/fichiers-ppt`}
              className="whitespace-nowrap inline-flex items-center gap-2"
            >
              <span>{isAr ? 'عرض ملفات PPTX' : 'Voir les supports PPTX'}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="space-y-8">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Tv className="h-5 w-5 text-geo-600" aria-hidden="true" />
          <span>{isAr ? 'الدروس المرئية المدمجة' : 'Leçons Vidéo YouTube'}</span>
        </h2>

        <div className="grid grid-cols-1 gap-8">
          {videos.map((vid, index) => (
            <div
              key={vid.id}
              className="rounded-3xl border border-border bg-card overflow-hidden shadow-lg space-y-4 p-6"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-geo-700 text-white font-mono text-xs font-bold shrink-0">
                    0{index + 1}
                  </span>
                  <h3 className="text-base font-bold text-foreground">
                    {isAr ? vid.title_ar : vid.title}
                  </h3>
                </div>
                <Badge variant="outline" className="text-xs font-mono shrink-0">
                  YouTube
                </Badge>
              </div>

              <p className="text-xs text-muted-foreground">{isAr ? vid.desc_ar : vid.desc}</p>

              <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
                <iframe
                  src={`https://www.youtube.com/embed/${vid.id}`}
                  title={isAr ? vid.title_ar : vid.title}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
