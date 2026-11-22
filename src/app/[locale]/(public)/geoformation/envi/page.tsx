'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Tv, ArrowLeft, ArrowRight, Award } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export default function EnviFormationPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  const enviVideos = [
    {
      id: 'C3aQQ7m5BKo',
      title: 'Introduction au logiciel ENVI 5 et ouverture des scènes spatiales',
      title_ar: 'الدرس الأول : مقدمة برنامج ENVI 5 وفتح الصور الفضائية',
      desc: 'Présentation de l’architecture du logiciel ENVI 5, chargement des fichiers radiométriques et organisation des bandes.',
      desc_ar: 'عرض بنية برنامج ENVI 5 وتحميل الملفات الراديومترية وتنظيم النطاقات الطيفية.',
    },
    {
      id: 'y3e-Z0PIXyU',
      title: 'ENVI 5 — Propriétés spectrales et histogrammes des bandes',
      title_ar: 'الدرس الثاني : الخصائص الطيفية ومخططات التوزيع التكراري',
      desc: 'Étude de la réponse spectrale des minéraux, étirement de contraste et inspection au pixel près.',
      desc_ar: 'دراسة الاستجابة الطيفية للمعادن وتحسين التباين وفحص قيم البكسل بدقة.',
    },
    {
      id: 'Ou-t0ZGw-Yg',
      title: 'ENVI 5 — Découpage spatial (Spatial Subset) et masquage',
      title_ar: 'الدرس الثالث : اقتطاع الصور الفضائية وتحديد منطقة الدراسة',
      desc: 'Extraction de sous-ensembles d’images satellites sur la zone d’intérêt géologique et exclusion des zones non pertinentes.',
      desc_ar: 'استخلاص نطاقات الدراسة الجيولوجية من صور الأقمار الصناعية وعزل المناطق غير المعنية.',
    },
    {
      id: 'L0dJb9xEisM',
      title: 'ENVI 5 — Classification non supervisée (K-Means & IsoData)',
      title_ar: 'الدرس الرابع : التصنيف غير الخاضع للإشراف للوحدات الصخرية',
      desc: 'Algorithmes de regroupement spectral automatique pour cartographier les différentes lithologies et altérations hydrothermales.',
      desc_ar: 'خوارزميات التجميع الطيفي التلقائي لرسم خرائط الليثولوجيا والتغيرات الحرارية المائية.',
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

      <div className="rounded-3xl border border-border bg-gradient-to-br from-card via-card to-purple-500/10 p-6 sm:p-10 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-700 text-white shadow-md shrink-0">
            <Tv className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="earth" className="text-xs font-mono">
                ENVI 5 Spectral
              </Badge>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                <span>{isAr ? 'د. رشا صابر نوفل' : 'Dr. Rasha Saber Naoufal'}</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-1">
              {isAr
                ? 'دورة معالجة الصور الفضائية والاستشعار ENVI'
                : 'Formation Télédétection & Traitement d’Images ENVI 5'}
            </h1>
          </div>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
          {isAr
            ? 'دورة تطبيقية احترافية من تقديم الدكتورة رشا صابر نوفل تشرح المعالجة الطيفية المتقدمة لصور الأقمار الصناعية (Landsat, Sentinel, ASTER) للكشف عن الشذوذات المعدنية والتحليل الجيولوجي.'
            : 'Série de 4 cours magistraux universitaires dispensés par le Dr. Rasha Saber Naoufal sur le traitement d’images satellitaires multispectrales appliqué aux géosciences.'}
        </p>
      </div>

      <div className="space-y-8">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Tv className="h-5 w-5 text-purple-600" aria-hidden="true" />
          <span>
            {isAr ? 'محاضرات الدكتورة رشا صابر نوفل (4 أجزاء)' : 'Les 4 Cours Magistraux Vidéo'}
          </span>
        </h2>

        <div className="grid grid-cols-1 gap-8">
          {enviVideos.map((vid, index) => (
            <div
              key={vid.id}
              className="rounded-3xl border border-border bg-card overflow-hidden shadow-lg space-y-4 p-6"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-700 text-white font-mono text-xs font-bold shrink-0">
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
