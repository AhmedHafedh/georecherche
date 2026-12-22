'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { PageHero } from '@/components/public/PageHero'

export default function ArcGisFormationPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  const arcgisVideos = [
    {
      id: 'm9rV9E0452M',
      title: 'Géoréférencement précis dans ArcMap',
      title_ar: 'التصحيح الهندسي وإسقاط الخرائط في ArcMap',
      desc: 'Méthodologie de calage des cartes géologiques scannées sur les grilles géographiques et UTM WGS84.',
      desc_ar: 'منهجية ضبط الخرائط الجيولوجية الممسوحة على الشبكات الجغرافية وإسقاط UTM WGS84.',
    },
    {
      id: 'jEjpFUlzxTA',
      title: 'Traitement d’images satellitaires multispectrales sous ArcGIS',
      title_ar: 'معالجة الصور الفضائية ونمذجة التضاريس الرقمية',
      desc: 'Compositions colorées, ratios de bandes minérales et création de Modèles Numériques de Terrain (MNT).',
      desc_ar: 'التركيبات اللونية ونسب النطاقات المعدنية وإنشاء نماذج الارتفاع الرقمية (MNT).',
    },
    {
      id: 'ktts7R81c6g',
      title: 'Systèmes de coordonnées et projections cartographiques ArcMap',
      title_ar: 'أنظمة الإحداثيات والإسقاطات المكانية في موريتانيا',
      desc: 'Gestion des zones UTM 28N et 29N, conversion de coordonnées géographiques décimales en degrés-minutes-secondes.',
      desc_ar: 'إدارة نطاقات UTM 28N و 29N وتحويل الإحداثيات الجغرافية العشرية إلى درجات ودقائق وثوانٍ.',
    },
    {
      id: 'RsjjWq4gu-I',
      title: 'Création et mise en page d’une carte géologique pour débutants',
      title_ar: 'إنشاء وإخراج خريطة جيولوجية متكاملة للمبتدئين',
      desc: 'Création de la légende lithostratigraphique, orientation nord, échelle graphique et export haute résolution.',
      desc_ar: 'إعداد المفتاح الطبقي واتجاه الشمال والمقياس الرسومي وتصدير الخريطة بدقة عالية.',
    },
    {
      id: 'kgV-AENc1hQ',
      title: 'Cours ArcGIS Pro complet : Nouvelle génération SIG',
      title_ar: 'دورة ArcGIS Pro المتكاملة : الجيل الحديث لنظم المعلومات',
      desc: 'Prise en main d’ArcGIS Pro, gestion des géodatabases géologiques et analyses spatiales 3D des forages.',
      desc_ar: 'التحكم في بيئة ArcGIS Pro وإدارة قواعد البيانات الجيولوجية والتحليل المكاني ثلاثي الأبعاد للآبار.',
    },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <Link
        href={`${prefix}/geoformation`}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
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

      <PageHero
        seed="arcgis"
        palette="geo"
        title={isAr ? 'دورة ArcGIS الاحترافية لعلوم الأرض' : 'Formation Complète ArcGIS & ArcMap'}
        description={isAr
            ? 'سلسلة متكاملة من 5 دروس تغطي من الصفر وحتى الاحتراف العمليات الأساسية لمعالجة وتصميم الخرائط الجيولوجية وإدارة قواعد البيانات المكانية.'
            : '5 cours magistraux couvrant les workflows indispensables dans les cabinets géologiques et l’industrie minière.'}
      />

      <div className="space-y-8">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <span>{isAr ? 'قائمة المحاضرات المرئية (5 دروس)' : 'Les 5 cours en vidéo'}</span>
        </h2>

        <div className="grid grid-cols-1 gap-8">
          {arcgisVideos.map((vid, index) => (
            <div
              key={vid.id}
              className="overflow-hidden rounded-2xl border border-border bg-card space-y-4 p-4 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-geo-700 text-white text-sm font-bold shrink-0">
                    {index + 1}
                  </span>
                  <h3 className="text-base font-semibold text-foreground sm:text-lg" dir="auto">
                    {isAr ? vid.title_ar : vid.title}
                  </h3>
                </div>
              </div>

              <p className="text-base text-muted-foreground">{isAr ? vid.desc_ar : vid.desc}</p>

              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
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
