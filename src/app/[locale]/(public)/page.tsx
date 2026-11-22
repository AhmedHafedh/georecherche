'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  BookOpen,
  Compass,
  MapPin,
  Layers,
  GraduationCap,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Download,
  Users,
  FileText,
  Presentation,
  Award,
  CheckCircle2,
  Tv,
  Globe,
  Bell,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SearchBar } from '@/components/search/SearchBar'
import { DocumentCard } from '@/components/documents/DocumentCard'
import { isSupabaseConfiguredClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

function Counter({
  value,
  suffix = '',
  locale = 'fr',
}: {
  value: number
  suffix?: string
  locale?: string
}) {
  const [count, setCount] = React.useState(value)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setCount(value)
      return
    }

    let frameId = 0
    const duration = 900
    const startTime = performance.now()
    const startVal = Math.floor(value * 0.65)

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.round(startVal + (value - startVal) * eased))
      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [value])

  const formatted = mounted
    ? count.toLocaleString(locale === 'ar' ? 'ar-MR' : 'fr-FR')
    : String(value)

  return (
    <span suppressHydrationWarning>
      {formatted}
      {suffix}
    </span>
  )
}

export default function HomePage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  const defaultRecentDocuments = React.useMemo(
    () => [
      {
        id: 'rec-1',
        title: 'Guide méthodologique de cartographie géologique de terrain',
        title_ar: 'الدليل المنهجي للخرائطية الجيولوجية الميدانية',
        description:
          'Techniques de levé structural, boussole de géologue, échantillonnage et confection de coupes.',
        description_ar:
          'تقنيات الرفع البنيوي، استخدام بوصلة الجيولوجي، أخذ العينات ورسم المقاطع الجيولوجية.',
        file_type: 'application/pdf',
        file_size: 14500000,
        category_name: isAr ? 'المدرسة الحقلية' : 'École de terrain',
        semester_name: isAr ? 'L2 - L3' : 'L2 - L3',
        download_count: 142,
        created_at: '2025-01-14',
      },
      {
        id: 'rec-2',
        title: 'Notice explicative de la carte géologique d’Akjoujt au 1/200 000',
        title_ar: 'الدليل التوضيحي لخريطة أكجوجت الجيولوجية مقياس 1/200 000',
        description:
          'Cadre lithostratigraphique, minéralisations aurifères et cuprifères de la province d’Inchiri.',
        description_ar:
          'الإطار الليثوستراتيغرافي والتمعدنات الذهبية والنحاسية في ولاية إينشيري.',
        file_type: 'application/pdf',
        file_size: 28400000,
        category_name: isAr ? 'الخرائط' : 'Cartes',
        semester_name: isAr ? 'جيولوجيا المناجم' : 'Géomine',
        download_count: 310,
        created_at: '2025-01-10',
      },
      {
        id: 'rec-3',
        title: 'Cours magistral : Pétrologie endogène et métamorphisme de contact',
        title_ar: 'المحاضرة الرسمية : علم الصخور الداخلية والتحول التماسي',
        description:
          'Diaporama complet avec diagrammes de phase, textures et réactions minéralogiques.',
        description_ar:
          'عرض متكامل مع مخططات الأطوار والنسيج الصخري والتفاعلات المعدنية.',
        file_type: 'application/vnd.ms-powerpoint',
        file_size: 9800000,
        category_name: isAr ? 'عروض PPT' : 'Fichiers PPT',
        semester_name: 'S3 - S4',
        download_count: 228,
        created_at: '2025-01-05',
      },
      {
        id: 'rec-4',
        title: 'Télédétection spatiale appliquée aux ceintures de roches vertes',
        title_ar: 'الاستشعار عن بعد المطبق على أحزمة الصخور الخضراء بالدرع الريباتي',
        description:
          'Analyse spectrale Landsat 8 et Sentinel 2 pour l’identification des altérations hydrothermales.',
        description_ar:
          'التحليل الطيفي لصور لاندسات 8 وسنتينل 2 لتحديد التغيرات الحرارية المائية.',
        file_type: 'application/pdf',
        file_size: 18200000,
        category_name: isAr ? 'تكوينات SIG' : 'GeoFormation',
        semester_name: isAr ? 'ماستر 1' : 'Master 1',
        download_count: 189,
        created_at: '2024-12-28',
      },
      {
        id: 'rec-5',
        title: 'Géologie Générale S1 : Dynamique interne du globe et tectonique',
        title_ar: 'الجيولوجيا العامة الفصل الأول : الديناميكا الباطنية والتكتونيات',
        description: 'Support de cours officiel pour les étudiants inscrits en tronc commun BG.',
        description_ar: 'الدعم الدراسي الرسمي لطلبة الجذع المشترك بيولوجيا وجيولوجيا.',
        file_type: 'application/pdf',
        file_size: 12100000,
        category_name: isAr ? 'بيولوجيا جيولوجيا' : 'BG S1-S2',
        semester_name: isAr ? 'الفصل 1' : 'Semestre 1',
        download_count: 512,
        created_at: '2024-12-20',
      },
      {
        id: 'rec-6',
        title: 'Atlas des minéraux en lames minces au microscope polarisant',
        title_ar: 'أطلس المعادن في الشرائح الرقيقة تحت المجهر المستقطب',
        description:
          'Ouvrage de référence indispensable pour les séances de travaux pratiques de pétrologie.',
        description_ar: 'مرجع أساسي لا غنى عنه لحصص الأعمال التطبيقية في علم الصخور.',
        file_type: 'application/pdf',
        file_size: 34500000,
        category_name: isAr ? 'الكتب والمراجع' : 'Livres',
        semester_name: isAr ? 'جميع المستويات' : 'Tous niveaux',
        download_count: 674,
        created_at: '2024-12-15',
      },
    ],
    [isAr]
  )

  const defaultPopularDocuments = React.useMemo(
    () => [
      {
        id: 'pop-1',
        title: 'Carte Géologique de Mauritanie et Notice Synthétique BRGM',
        title_ar: 'الخريطة الجيولوجية لموريتانيا والمذكرة التركيبية العامة',
        description:
          'La carte géologique de référence du territoire mauritanien avec légende tectonostratigraphique.',
        description_ar:
          'الخريطة الجيولوجية المرجعية للتراب الموريتاني مع الدليل البنيوي والطبقي.',
        file_type: 'application/pdf',
        file_size: 42000000,
        category_name: isAr ? 'الخرائط' : 'Cartes',
        semester_name: isAr ? 'وطني' : 'National',
        download_count: 1850,
        created_at: '2024-09-01',
      },
      {
        id: 'pop-2',
        title: 'Précis de Sédimentologie et Stratigraphie séquentielle',
        title_ar: 'ملخص الترسيبية وعلم الطبقات التتابعي',
        description:
          'Manuel de référence pour la compréhension des bassins de Taoudeni et du bassin côtier.',
        description_ar: 'مرجع أساسي لفهم حوض تاودني والحوض الرسوبي الساحلي.',
        file_type: 'application/pdf',
        file_size: 21500000,
        category_name: isAr ? 'الكتب والمراجع' : 'Livres',
        semester_name: isAr ? 'ليسانس 2 و 3' : 'Licence 2 & 3',
        download_count: 1420,
        created_at: '2024-09-15',
      },
      {
        id: 'pop-3',
        title: 'Introduction au SIG avec QGIS pour géologues (Exercices pratiques)',
        title_ar: 'مدخل إلى نظم المعلومات الجغرافية QGIS للجيولوجيين (تمارين عملية)',
        description:
          'Création de projets, géoréférencement de cartes scannées et vectorisation géologique.',
        description_ar: 'إنشاء المشاريع، التصحيح الهندسي للخرائط الممسوحة ورقمنة الطبقات.',
        file_type: 'application/pdf',
        file_size: 16800000,
        category_name: isAr ? 'تكوينات SIG' : 'GeoFormation',
        semester_name: isAr ? 'جميع المسارات' : 'Tous cycles',
        download_count: 1390,
        created_at: '2024-10-02',
      },
      {
        id: 'pop-4',
        title: 'Les Gisements de Fer de la Kedia d’Idjill et du Guelb El Rhein',
        title_ar: 'مكامن الحديد في كدية الجل وقلب الغين - دراسة جيتولوجية',
        description: 'Monographie détaillée sur les minerais de fer BIF de la région de Zouerate.',
        description_ar: 'دراسة مفصلة لخامات الحديد في منطقة ازويرات.',
        file_type: 'application/pdf',
        file_size: 19400000,
        category_name: isAr ? 'جيولوجيا المناجم' : 'Géomine',
        semester_name: isAr ? 'الفصل 6' : 'Semestre 6',
        download_count: 1240,
        created_at: '2024-10-18',
      },
      {
        id: 'pop-5',
        title: 'Diaporama complet : Géophysique appliquée (Gravimétrie et Magnétométrie)',
        title_ar: 'عرض متكامل : الجيوفيزياء التطبيقية (المغناطيسية والجاذبية)',
        description:
          'Méthodes de prospection appliquées à l’exploration minière et aux eaux souterraines.',
        description_ar: 'طرق الاستكشاف الجيوفيزيائي المطبقة في التعدين والمياه الجوفية.',
        file_type: 'application/vnd.ms-powerpoint',
        file_size: 11200000,
        category_name: isAr ? 'عروض PPT' : 'Fichiers PPT',
        semester_name: isAr ? 'ليسانس 3' : 'Licence 3',
        download_count: 1180,
        created_at: '2024-11-04',
      },
      {
        id: 'pop-6',
        title:
          'Mémoire de Master : Étude structurale et métallogénique de la chaîne des Mauritanides',
        title_ar: 'مذكرة ماستر : دراسة بنيوية وميتالوجينية لسلسلة الموريتانيد',
        description:
          'Thèse de fin d’études primée par la Faculté des Sciences et Techniques de Nouakchott.',
        description_ar: 'أطروحة تخرج متميزة بكلية العلوم والتقنيات بجامعة نواكشوط.',
        file_type: 'application/pdf',
        file_size: 31000000,
        category_name: isAr ? 'البحوث والرسائل' : 'Recherches',
        semester_name: isAr ? 'ماستر 2' : 'Master 2',
        download_count: 980,
        created_at: '2024-11-20',
      },
    ],
    [isAr]
  )

  const defaultAnnouncements = React.useMemo(
    () => [
      {
        id: 'ann-default-1',
        badge_fr: 'Campagne 2025',
        badge_ar: 'المدرسة الحقلية',
        badgeClass: 'text-earth-600 dark:text-earth-400 bg-earth-50 dark:bg-earth-950',
        title_fr: 'Lancement des inscriptions pour le stage de terrain dans l’Adrar',
        title_ar: 'انطلاق التسجيل في الحملة الميدانية السنوية لطلاب ليسانس 3',
        content_fr:
          'Stage de levé cartographique et structural d’une durée de 10 jours sous l’encadrement des enseignants chercheurs.',
        content_ar:
          'رحلة استكشافية تدريبية لمدة 10 أيام تشمل دراسة تتابعات كدية إيدجيل وتراكيب شنقيط.',
      },
      {
        id: 'ann-default-2',
        badge_fr: 'Fonds Cartographique',
        badge_ar: 'خرائط جديدة',
        badgeClass: 'text-geo-600 dark:text-geo-400 bg-geo-50 dark:bg-geo-950',
        title_fr: 'Numérisation haute fidélité des feuilles cartographiques Aleg et Akjoujt',
        title_ar: 'رقمنة خريطة ألاك الجيولوجية بدقة عالية 300 DPI',
        content_fr:
          'Les scans haute résolution restaurés et géoréférencés sont désormais consultables et téléchargeables.',
        content_ar: 'إتاحة التحميل المباشر للخرائط الجيولوجية مع مقاطعها التفسيرية للعموم.',
      },
      {
        id: 'ann-default-3',
        badge_fr: 'Partenariat Industriel',
        badge_ar: 'شراكات وتدريب',
        badgeClass: 'text-mineral-600 dark:text-mineral-400 bg-mineral-50 dark:bg-mineral-950',
        title_fr: 'Offres de stages de fin d’études pour les majors de promotion Géomine',
        title_ar: 'فرص تدريب ميداني مع شركات التعدين الوطنية (SNIM & Kinross Tasiast)',
        content_fr:
          'Accueil de stagiaires en métallogénie et contrôle de teneur sur les sites d’extraction minière.',
        content_ar: 'فتح باب الترشح لمشاريع التخرج المدعومة في المواقع المنجمية.',
      },
    ],
    []
  )

  const [recentDocuments, setRecentDocuments] = React.useState<any[]>(defaultRecentDocuments)
  const [popularDocuments, setPopularDocuments] = React.useState<any[]>(defaultPopularDocuments)
  const [announcements, setAnnouncements] = React.useState<any[]>(defaultAnnouncements)

  React.useEffect(() => {
    setRecentDocuments((prev) => (prev[0]?.id?.startsWith('rec-') ? defaultRecentDocuments : prev))
    setPopularDocuments((prev) => (prev[0]?.id?.startsWith('pop-') ? defaultPopularDocuments : prev))
  }, [defaultRecentDocuments, defaultPopularDocuments])

  // Background hydration from live API only when Supabase is configured
  React.useEffect(() => {
    if (!isSupabaseConfiguredClient()) return
    const controller = new AbortController()

    async function loadLiveContent() {
      try {
        const [recRes, popRes, annRes] = await Promise.all([
          fetch('/api/documents?limit=6&sortBy=created_at&sortOrder=desc', {
            signal: controller.signal,
          }).catch(() => null),
          fetch('/api/documents?limit=6&sortBy=download_count&sortOrder=desc', {
            signal: controller.signal,
          }).catch(() => null),
          fetch('/api/announcements?activeOnly=true&limit=3', {
            signal: controller.signal,
          }).catch(() => null),
        ])

        if (controller.signal.aborted) return

        if (recRes?.ok) {
          const recJson = await recRes.json()
          if (recJson?.success && Array.isArray(recJson.data) && recJson.data.length > 0) {
            setRecentDocuments(
              recJson.data.map((d: any) => ({
                ...d,
                category_name: isAr
                  ? d.category?.name_ar || d.category?.name_fr
                  : d.category?.name_fr,
              }))
            )
          }
        }

        if (popRes?.ok) {
          const popJson = await popRes.json()
          if (popJson?.success && Array.isArray(popJson.data) && popJson.data.length > 0) {
            setPopularDocuments(
              popJson.data.map((d: any) => ({
                ...d,
                category_name: isAr
                  ? d.category?.name_ar || d.category?.name_fr
                  : d.category?.name_fr,
              }))
            )
          }
        }

        if (annRes?.ok) {
          const annJson = await annRes.json()
          if (annJson?.success && Array.isArray(annJson.data) && annJson.data.length > 0) {
            setAnnouncements(
              annJson.data.slice(0, 3).map((a: any) => ({
                id: a.id,
                badge_fr:
                  a.type === 'warning'
                    ? 'Important'
                    : a.type === 'success'
                    ? 'Nouveauté'
                    : a.type === 'error'
                    ? 'Urgent'
                    : 'Actualité',
                badge_ar:
                  a.type === 'warning'
                    ? 'هام'
                    : a.type === 'success'
                    ? 'جديد'
                    : a.type === 'error'
                    ? 'عاجل'
                    : 'مستجدات',
                badgeClass:
                  a.type === 'warning'
                    ? 'text-earth-600 dark:text-earth-400 bg-earth-50 dark:bg-earth-950'
                    : a.type === 'success'
                    ? 'text-mineral-600 dark:text-mineral-400 bg-mineral-50 dark:bg-mineral-950'
                    : 'text-geo-600 dark:text-geo-400 bg-geo-50 dark:bg-geo-950',
                title_fr: a.title_fr,
                title_ar: a.title_ar || a.title_fr,
                content_fr: a.content_fr,
                content_ar: a.content_ar || a.content_fr,
              }))
            )
          }
        }
      } catch {
        // Keep static fallback gracefully
      }
    }

    loadLiveContent()
    return () => controller.abort()
  }, [isAr])

  const categoriesList = [
    {
      id: 'livres',
      slug: 'livres',
      name: 'Livres & Manuels',
      name_ar: 'الكتب والمراجع',
      desc: 'Ouvrages fondamentaux en pétrologie, sédimentologie, géologie structurale et minéralogie.',
      desc_ar: 'مراجع أكاديمية أساسية في علم الصخور، الترسيب، الجيولوجيا البنيوية وعلم المعادن.',
      icon: BookOpen,
      count: '34 docs',
      count_ar: '34 مرجعاً',
      color: 'from-blue-600 to-indigo-700',
    },
    {
      id: 'manara',
      slug: 'manara-al-muqawama',
      name: 'Manara Al-Muqawama',
      name_ar: 'منارة المقاومة',
      desc: 'Publications scientifiques, articles historiques et culture géoscientifique nationale.',
      desc_ar: 'منشورات علمية ومقالات تاريخية وثقافة الجيوعلوم الوطنية.',
      icon: Award,
      count: '12 docs',
      count_ar: '12 وثيقة',
      color: 'from-amber-600 to-earth-700',
    },
    {
      id: 'bg-s1-s2',
      slug: 'formations/bg-s1-s2',
      name: 'BG (S1 - S2)',
      name_ar: 'بيولوجيا جيولوجيا (S1-S2)',
      desc: 'Biologie et Géologie : Tronc commun Licence 1. Cristallographie, mathématiques et chimie.',
      desc_ar: 'الجذع المشترك للسنة الأولى ليسانس : بلورات، رياضيات، وكيمياء.',
      icon: GraduationCap,
      count: '28 docs',
      count_ar: '28 وثيقة',
      color: 'from-emerald-600 to-teal-700',
    },
    {
      id: 'geologie-s3-s4',
      slug: 'formations/geologie-s3-s4',
      name: 'Géologie (S3 - S4)',
      name_ar: 'الجيولوجيا (S3-S4)',
      desc: 'Licence 2 Géologie : Stratigraphie, magmatisme, géodynamique et géomorphologie.',
      desc_ar: 'السنة الثانية ليسانس : علم الطبقات، الصهارة، الديناميكا الأرضية والتضاريس.',
      icon: Layers,
      count: '31 docs',
      count_ar: '31 وثيقة',
      color: 'from-geo-700 to-blue-800',
    },
    {
      id: 'geosciences-s5-s6',
      slug: 'formations/geosciences-s5-s6',
      name: 'Géosciences (S5 - S6)',
      name_ar: 'الجيوعلوم (S5-S6)',
      desc: 'Licence 3 Géosciences : Géophysique, hydrogéologie, géologie de l’environnement.',
      desc_ar: 'السنة الثالثة ليسانس : الجيوفيزياء، الهيدروجيولوجيا وجيولوجيا البيئة.',
      icon: Globe,
      count: '25 docs',
      count_ar: '25 وثيقة',
      color: 'from-cyan-600 to-blue-700',
    },
    {
      id: 'geomine',
      slug: 'formations/geomine',
      name: 'Géomine (S5 - S6)',
      name_ar: 'جيولوجيا المناجم',
      desc: 'Licence 3 Génie Minier : Gîtologie, prospection minière, géostatistique et exploitation.',
      desc_ar: 'هندسة المناجم : دراسة المكامن، الاستكشاف المنجمي والإحصاء الجغرافي.',
      icon: Compass,
      count: '22 docs',
      count_ar: '22 وثيقة',
      color: 'from-orange-600 to-amber-700',
    },
    {
      id: 'master1',
      slug: 'formations/master1',
      name: 'Master 1',
      name_ar: 'ماستر 1',
      desc: 'Master Géologie Appliquée : Bassins sédimentaires, pétroliers et métallogénie avancée.',
      desc_ar: 'ماستر الجيولوجيا التطبيقية : الأحواض الرسوبية، النفط، والتعدين المتقدم.',
      icon: GraduationCap,
      count: '16 docs',
      count_ar: '16 وثيقة',
      color: 'from-purple-600 to-indigo-800',
    },
    {
      id: 'master2',
      slug: 'formations/master2',
      name: 'Master 2',
      name_ar: 'ماستر 2',
      desc: 'Spécialisations de recherche, projets de fin d’études et préparation au doctorat.',
      desc_ar: 'التخصصات البحثية، مشاريع التخرج والتحضير لسلك الدكتوراه.',
      icon: Award,
      count: '14 docs',
      count_ar: '14 وثيقة',
      color: 'from-rose-600 to-purple-800',
    },
    {
      id: 'cartes',
      slug: 'cartes',
      name: 'Cartes Géologiques',
      name_ar: 'الخرائط الجيولوجية',
      desc: 'Cartes haute résolution de la dorsale Reguibat, Mauritanides, feuille Aleg et Akjoujt.',
      desc_ar: 'خرائط عالية الدقة للركيبات، الموريتانيد، ورقات ألاك وأكجوجت.',
      icon: MapPin,
      count: '18 cartes',
      count_ar: '18 خريطة',
      color: 'from-emerald-700 to-mineral-800',
    },
    {
      id: 'ppt',
      slug: 'ppt',
      name: 'Fichiers PPT',
      name_ar: 'عروض PowerPoint',
      desc: 'Diaporamas de cours complets, présentations de séminaires et synthèses visuelles.',
      desc_ar: 'عروض دراسية كاملة، عروض الندوات العلمية والمحاضرات المصورة.',
      icon: Presentation,
      count: '37 PPT',
      count_ar: '37 عرضاً',
      color: 'from-orange-600 to-red-700',
    },
    {
      id: 'recherches',
      slug: 'recherches',
      name: 'Recherches & Thèses',
      name_ar: 'البحوث والرسائل',
      desc: 'Mémoires de Licence, thèses de Master et publications sur le sous-sol mauritanien.',
      desc_ar: 'رسائل التخرج، أطروحات الماستر والدراسات الميدانية للمكامن الموريتانية.',
      icon: FileText,
      count: '24 thèses',
      count_ar: '24 أطروحة',
      color: 'from-sky-700 to-geo-900',
    },
    {
      id: 'terrain',
      slug: 'terrain',
      name: 'École de terrain',
      name_ar: 'المدرسة الحقلية',
      desc: 'Rapports des stages de terrain en Adrar, Tiris Zemmour, Inchiri et zone côtière.',
      desc_ar: 'تقارير الرحلات الميدانية في آدرار، تيرس زمور، إينشيري والشريط الساحلي.',
      icon: Compass,
      count: '19 rapports',
      count_ar: '19 تقريراً',
      color: 'from-earth-600 to-yellow-800',
    },
    {
      id: 'geoformation',
      slug: 'geoformation',
      name: 'GeoFormation (SIG)',
      name_ar: 'تكوينات البرمجيات',
      desc: 'Tutoriels pas à pas et cours vidéo sur QGIS, ArcGIS, ENVI et télédétection spatiale.',
      desc_ar: 'دروس تطبيقية وفيديوهات تعليمية لبرمجيات QGIS و ArcGIS و ENVI والاستشعار.',
      icon: Tv,
      count: '11 cours',
      count_ar: '11 دورة',
      color: 'from-mineral-600 to-emerald-800',
    },
  ]

  const universityPrograms = [
    {
      id: 'bg',
      code: 'L1',
      title: 'Licence 1 — Biologie Géologie (BG)',
      title_ar: 'ليسانس 1 — بيولوجيا وجيولوجيا',
      semesters: 'Semestres 1 & 2',
      semesters_ar: 'الفصلان 1 و 2',
      desc: 'Acquisition des bases scientifiques fondamentales : sciences de la terre, chimie minérale, physique pour la géologie et biologie végétale.',
      desc_ar: 'اكتساب المعارف العلمية الأساسية : علوم الأرض، الكيمياء المعدنية، والفيزياء العامة.',
      modulesCount: '12 modules',
      modulesCount_ar: '12 وحدة',
      href: `${prefix}/formations/bg-s1-s2`,
    },
    {
      id: 'geo-l2',
      code: 'L2',
      title: 'Licence 2 — Géologie Fondamentale',
      title_ar: 'ليسانس 2 — الجيولوجيا الأساسية',
      semesters: 'Semestres 3 & 4',
      semesters_ar: 'الفصلان 3 و 4',
      desc: 'Pétrologie sédimentaire et endogène, stratigraphie, paléontologie, géomorphologie et géologie structurale.',
      desc_ar: 'علم الصخور الرسوبية والمتحولة، علم المستحثات، الطبقات، والجيولوجيا البنيوية.',
      modulesCount: '12 modules',
      modulesCount_ar: '12 وحدة',
      href: `${prefix}/formations/geologie-s3-s4`,
    },
    {
      id: 'geo-l3',
      code: 'L3',
      title: 'Licence 3 — Géosciences & Environnement',
      title_ar: 'ليسانس 3 — الجيوعلوم والبيئة',
      semesters: 'Semestres 5 & 6',
      semesters_ar: 'الفصلان 5 و 6',
      desc: 'Hydrogéologie, géophysique de sub-surface, risques naturels, gestion des ressources en eau sahariennes.',
      desc_ar: 'الهيدروجيولوجيا، الجيوفيزياء، المخاطر البيئية، وتسيير المياه الجوفية الصحراوية.',
      modulesCount: '10 modules',
      modulesCount_ar: '10 وحدات',
      href: `${prefix}/formations/geosciences-s5-s6`,
    },
    {
      id: 'mine-l3',
      code: 'L3',
      title: 'Licence 3 — Géomine (Génie Minier)',
      title_ar: 'ليسانس 3 — جيولوجيا المناجم والمعادن',
      semesters: 'Semestres 5 & 6',
      semesters_ar: 'الفصلان 5 و 6',
      desc: 'Gîtologie métallifère, exploration minière (or, fer, cuivre), diagraphies de sondage et droit minier mauritanien.',
      desc_ar: 'دراسة الخامات المعدنية، طرق التنقيب عن الذهب والحديد والنحاس، وقانون المعادن.',
      modulesCount: '10 modules',
      modulesCount_ar: '10 وحدات',
      href: `${prefix}/formations/geomine`,
    },
    {
      id: 'm1-geo',
      code: 'M1',
      title: 'Master 1 — Géologie Appliquée & Bassins',
      title_ar: 'ماستر 1 — الجيولوجيا التطبيقية والأحواض',
      semesters: 'Semestres 1 & 2',
      semesters_ar: 'الفصلان 1 و 2',
      desc: 'Modélisation des bassins pétroliers, géochimie isotopique, analyse séquentielle haute résolution.',
      desc_ar: 'نمذجة الأحواض الهيدروكربونية، الجيوكيمياء النظائرية والتحليل التتابعي المتقدم.',
      modulesCount: '8 modules',
      modulesCount_ar: '8 وحدات',
      href: `${prefix}/formations/master1`,
    },
    {
      id: 'm2-geo',
      code: 'M2',
      title: 'Master 2 — Recherche & Métallogénie',
      title_ar: 'ماستر 2 — بحوث وميتالوجينيا متقدمة',
      semesters: 'Semestres 3 & 4',
      semesters_ar: 'الفصلان 3 و 4',
      desc: 'Spécialisation avancée en gisements minéraux, microsonde électronique, préparation des thèses et stages.',
      desc_ar: 'تخصص معمق في مكامن المعادن، المجهر الإلكتروني، والتحضير لمشاريع الدكتوراه.',
      modulesCount: '6 modules + Thèse',
      modulesCount_ar: '6 وحدات + أطروحة',
      href: `${prefix}/formations/master2`,
    },
    {
      id: 'field-school',
      code: 'FIELD',
      title: 'École Pratique de Terrain (FST)',
      title_ar: 'المدرسة التطبيقية الحقلية',
      semesters: 'Campagnes annuelles',
      semesters_ar: 'حملات سنوية',
      desc: 'Stages immersifs en situation réelle : relevés de coupes géologiques dans l’Adrar et cartographie sur le socle précambrien.',
      desc_ar: 'تدريبات ميدانية مكثفة : رفع المقاطع الجيولوجية في آدرار ورسم خرائط صخور القاعدة.',
      modulesCount: 'Stages pratiques',
      modulesCount_ar: 'تدريبات ميدانية',
      href: `${prefix}/terrain`,
    },
    {
      id: 'sig-cert',
      code: 'SIG',
      title: 'GeoFormation — SIG & Logiciels Spécialisés',
      title_ar: 'تكوينات البرمجيات ونظم المعلومات',
      semesters: 'Auto-formation continue',
      semesters_ar: 'تكوين ذاتي مستمر',
      desc: 'Modules certifiants en QGIS, ArcGIS Pro, ENVI et traitement d’images satellites multispectrales.',
      desc_ar: 'وحدات تعليمية متكاملة لبرمجيات QGIS و ArcGIS ومعالجة الصور الفضائية.',
      modulesCount: '11 cours vidéo',
      modulesCount_ar: '11 درساً مرئياً',
      href: `${prefix}/geoformation`,
    },
  ]

  const softwareTools = [
    {
      slug: 'qgis',
      name: 'QGIS',
      version: '3.34 LTR',
      desc: 'Système d’Information Géographique open-source complet. Géoréférencement, numérisation de failles et cartes géologiques.',
      desc_ar: 'نظام معلومات جغرافي مفتوح المصدر. إسقاط الخرائط، ورقمنة الصدوع والطبقات.',
      lessonsCount: '4 modules vidéo',
      lessonsCount_ar: '4 وحدات مرئية',
      icon: Globe,
      color: 'bg-emerald-600',
    },
    {
      slug: 'arcgis',
      name: 'ArcGIS Pro / Desktop',
      version: 'ESRI Geo',
      desc: 'Outil de référence industrielle pour la cartographie des concessions minières et la gestion spatiale des forages.',
      desc_ar: 'المنظومة الاحترافية لإدارة رخص التعدين والتخطيط المكاني لآبار التنقيب.',
      lessonsCount: '5 modules vidéo',
      lessonsCount_ar: '5 وحدات مرئية',
      icon: Layers,
      color: 'bg-geo-600',
    },
    {
      slug: 'envi',
      name: 'ENVI & Télédétection',
      version: 'Spectrale',
      desc: 'Traitement avancé d’images satellites multispectrales (Landsat, ASTER, Sentinel) pour l’exploration des minéraux d’altération.',
      desc_ar:
        'المعالجة الطيفية المتقدمة لصور الأقمار الصناعية لاستكشاف مؤشرات المعادن السطحية.',
      lessonsCount: '4 modules vidéo',
      lessonsCount_ar: '4 وحدات مرئية',
      icon: Tv,
      color: 'bg-purple-600',
    },
  ]

  return (
    <div className="flex flex-col space-y-20 pb-20 overflow-x-clip">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[580px] sm:min-h-[640px] w-full flex items-center justify-center bg-gradient-to-b from-geo-950 via-slate-900 to-background pt-14 sm:pt-16 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#0284c7_1px,transparent_1px)] [background-size:28px_28px] pointer-events-none" />
        <div className="absolute -top-40 start-1/4 h-96 w-96 rounded-full bg-geo-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 end-1/4 h-96 w-96 rounded-full bg-mineral-600/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 mx-auto max-w-5xl text-center space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-geo-400/30 bg-geo-950/70 px-4 py-1.5 text-xs font-semibold text-geo-200 backdrop-blur-md shadow-lg">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              <span aria-hidden="true">🇲🇷 </span>
              {isAr
                ? 'المنصة الأكاديمية لعلوم الأرض في موريتانيا'
                : 'Plateforme Nationale des Géosciences en Mauritanie'}
            </span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-tight">
              Geo<span className="text-mineral-400">Recherche</span>
            </h1>
            <p className="text-base sm:text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
              {isAr
                ? 'المستودع الرقمي المفتوح لجامعة نواكشوط : كتب جيولوجية، خرائط عالية الدقة، محاضرات، وعروض موجهة لطلبة ومهندسي علوم الأرض.'
                : 'Accédez librement aux mémoires, cartes géologiques haute résolution, cours magistraux et tutoriels SIG de la Faculté des Sciences de Nouakchott.'}
            </p>
          </div>

          <div className="max-w-3xl mx-auto w-full pt-2">
            <SearchBar variant="hero" locale={locale} />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Button
              asChild
              size="lg"
              variant="geo"
              className="rounded-xl px-6 font-semibold shadow-lg shadow-geo-900/30 hover:shadow-geo-800/50 transition-all text-sm"
            >
              <Link href={`${prefix}/livres`}>
                <BookOpen className="h-4 w-4 me-2" aria-hidden="true" />
                <span>{isAr ? 'تصفح مكتبة الكتب' : 'Explorer les Livres'}</span>
              </Link>
            </Button>

            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-xl border-slate-700 bg-slate-900/80 text-white hover:bg-slate-800 hover:text-white px-6 font-semibold text-sm backdrop-blur-sm"
            >
              <Link href={`${prefix}/cartes`}>
                <MapPin className="h-4 w-4 me-2 text-emerald-400" aria-hidden="true" />
                <span>{isAr ? 'الخرائط الجيولوجية' : 'Cartes & Coupes'}</span>
              </Link>
            </Button>

            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-xl border-slate-700 bg-slate-900/80 text-white hover:bg-slate-800 hover:text-white px-6 font-semibold text-sm backdrop-blur-sm"
            >
              <Link href={`${prefix}/geoformation`}>
                <Tv className="h-4 w-4 me-2 text-amber-400" aria-hidden="true" />
                <span>{isAr ? 'دروس QGIS و ArcGIS' : 'Formations SIG'}</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 2. STATS SECTION */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 -mt-10 sm:-mt-14 relative z-20">
        <div className="grid grid-cols-2 gap-4 rounded-3xl border border-border/80 bg-card/95 p-5 sm:p-8 shadow-2xl backdrop-blur-xl md:grid-cols-4">
          <div className="flex flex-col items-center justify-center text-center p-3 md:border-e border-border/40">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-geo-50 text-geo-700 dark:bg-geo-950/80 dark:text-geo-300 mb-2">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
              <Counter value={188} suffix="+" locale={locale} />
            </div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              {isAr ? 'مستند ومرجع أكاديمي' : 'Documents & Thèses'}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center text-center p-3 md:border-e border-border/40">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mineral-50 text-mineral-700 dark:bg-mineral-950/80 dark:text-mineral-300 mb-2">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
              <Counter value={8} locale={locale} />
            </div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              {isAr ? 'مسارات وتكوينات جامعية' : 'Formations & Cycles'}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center text-center p-3 md:border-e border-border/40">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-earth-50 text-earth-700 dark:bg-earth-950/80 dark:text-earth-300 mb-2">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
              <Counter value={1250} suffix="+" locale={locale} />
            </div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              {isAr ? 'طالب وباحث مسجل' : 'Étudiants & Chercheurs'}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center text-center p-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 mb-2">
              <Download className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
              <Counter value={15400} suffix="+" locale={locale} />
            </div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              {isAr ? 'تحميل منذ الإطلاق' : 'Téléchargements'}
            </p>
          </div>
        </div>
      </section>

      {/* 3. CATÉGORIES (13 GRILLES) */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-geo-600 dark:text-geo-400 mb-1">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'استكشف حسب القسم' : 'Architecture thématique'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {isAr ? 'أقسام ومجالات GeoRecherche' : 'Les 13 Catégories de Ressources'}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md">
            {isAr
              ? 'تغطي المنصة كافة التخصصات بدءاً من الجذع المشترك وحتى الماستر المتخصص والمدرسة الحقلية.'
              : 'Organisation rigoureuse alignée sur les cursus de l’Université de Nouakchott.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categoriesList.map((cat) => {
            const Icon = cat.icon
            return (
              <div
                key={cat.id}
                className="transition-transform duration-200 hover:-translate-y-1"
              >
                <Link
                  href={`${prefix}/${cat.slug}`}
                  className="group flex flex-col justify-between h-full rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition-all duration-200 hover:border-geo-500/80 hover:shadow-lg dark:bg-card/80"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${cat.color} text-white shadow-md shrink-0`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <Badge variant="outline" className="text-[11px] font-mono text-muted-foreground">
                        {isAr ? cat.count_ar : cat.count}
                      </Badge>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-foreground group-hover:text-geo-600 dark:group-hover:text-geo-400 transition-colors">
                        {isAr ? cat.name_ar : cat.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {isAr ? cat.desc_ar : cat.desc}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center text-xs font-semibold text-geo-600 dark:text-geo-400 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform">
                    <span>{isAr ? 'عرض الوثائق' : 'Accéder'}</span>
                    <ChevronRight className="h-3.5 w-3.5 ms-1 rtl:rotate-180" aria-hidden="true" />
                  </div>
                </Link>
              </div>
            )
          })}
        </div>
      </section>

      {/* 4. DOCUMENTS RÉCENTS */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-geo-600 dark:text-geo-400 mb-1">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'أحدث الإضافات' : 'Nouveautés académiques'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {isAr ? 'آخر الموارد والوثائق المضافة' : 'Dernières Ressources Publiées'}
            </h2>
          </div>

          <Button asChild variant="outline" size="sm" className="rounded-xl border-border">
            <Link href={`${prefix}/livres`} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span>{isAr ? 'مشاهدة الكل' : 'Voir tout'}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {recentDocuments.map((doc) => (
            <DocumentCard key={doc.id} document={doc} locale={locale} />
          ))}
        </div>
      </section>

      {/* 5. DOCUMENTS POPULAIRES */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="rounded-3xl border border-border/80 bg-muted/30 p-5 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-earth-600 dark:text-earth-400 mb-1">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'الأكثر طلباً' : 'Ressources les plus consultées'}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {isAr ? 'أعلى المستندات تحميلاً' : 'Documents les Plus Populaires'}
              </h2>
            </div>

            <Button asChild variant="outline" size="sm" className="rounded-xl border-border bg-background">
              <Link
                href={`${prefix}/recherche?sort=downloads`}
                className="inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>{isAr ? 'كل الشائع' : 'Classement'}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {popularDocuments.map((doc) => (
              <DocumentCard key={doc.id} document={doc} locale={locale} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. LES 8 FORMATIONS UNIVERSITAIRES */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-geo-700 dark:text-geo-300 bg-geo-50 dark:bg-geo-950 px-3.5 py-1 rounded-full border border-geo-200 dark:border-geo-800 shadow-sm">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'المسارات التكوينية' : 'Cursus LMD & Spécialisations'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {isAr ? 'التكوينات الجامعية المشمولة بالمنصة' : 'Les 8 Formations Universitaires'}
          </h2>
          <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
            {isAr
              ? 'تدرج بيداغوجي كامل من السنة التحضيرية الأولى وحتى التخرج بالماستر والبحث الميداني.'
              : 'Programmes officiels dispensés au Département de Géologie de l’Université de Nouakchott.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {universityPrograms.map((prog) => {
            const getAccentStyle = (code: string) => {
              switch (code) {
                case 'L1':
                case 'L2':
                  return {
                    badge:
                      'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
                    border: 'hover:border-emerald-500/70 border-t-emerald-500',
                  }
                case 'L3':
                  return prog.id === 'mine-l3'
                    ? {
                        badge:
                          'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800',
                        border: 'hover:border-amber-500/70 border-t-amber-500',
                      }
                    : {
                        badge:
                          'bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border-sky-200 dark:border-sky-800',
                        border: 'hover:border-sky-500/70 border-t-sky-500',
                      }
                case 'M1':
                  return {
                    badge:
                      'bg-indigo-50 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
                    border: 'hover:border-indigo-500/70 border-t-indigo-500',
                  }
                case 'M2':
                  return {
                    badge:
                      'bg-purple-50 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-200 dark:border-purple-800',
                    border: 'hover:border-purple-500/70 border-t-purple-500',
                  }
                case 'FIELD':
                  return {
                    badge:
                      'bg-earth-50 text-earth-800 dark:bg-earth-950 dark:text-earth-300 border-earth-200 dark:border-earth-800',
                    border: 'hover:border-earth-500/70 border-t-earth-500',
                  }
                case 'SIG':
                default:
                  return {
                    badge:
                      'bg-mineral-50 text-mineral-800 dark:bg-mineral-950 dark:text-mineral-300 border-mineral-200 dark:border-mineral-800',
                    border: 'hover:border-mineral-500/70 border-t-mineral-500',
                  }
              }
            }

            const style = getAccentStyle(prog.code)

            return (
              <div
                key={prog.id}
                className={cn(
                  'group relative flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-card/90 border-t-4',
                  style.border
                )}
              >
                <div>
                  <div className="flex items-center justify-between mb-4 gap-2">
                    <span
                      className={cn(
                        'flex h-8 px-2.5 items-center justify-center rounded-lg border font-mono text-xs font-bold tracking-wider',
                        style.badge
                      )}
                    >
                      {prog.code}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {isAr ? prog.semesters_ar : prog.semesters}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-foreground group-hover:text-geo-600 dark:group-hover:text-geo-400 transition-colors leading-snug">
                    {isAr ? prog.title_ar : prog.title}
                  </h3>

                  <p className="mt-2.5 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {isAr ? prog.desc_ar : prog.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <FileText className="h-3.5 w-3.5 text-geo-600 dark:text-geo-400" aria-hidden="true" />
                    <span>{isAr ? prog.modulesCount_ar : prog.modulesCount}</span>
                  </span>
                  <Link
                    href={prog.href}
                    className="text-xs font-semibold text-geo-700 dark:text-geo-300 hover:text-geo-900 dark:hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>{isAr ? 'المقررات' : 'Voir cours'}</span>
                    <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 7. GEOFORMATION (LOGICIELS SIG) */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-geo-950 to-slate-900 border border-slate-800 p-6 sm:p-12 text-white">
          <div className="relative z-10 max-w-3xl mb-10 space-y-3">
            <Badge variant="mineral" className="uppercase font-mono text-xs">
              GeoFormation
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {isAr
                ? 'ورشات التكوين في البرمجيات والـ SIG'
                : 'Formations Logiciels : QGIS, ArcGIS & ENVI'}
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              {isAr
                ? 'تعلم التطبيقات العملية لنظم المعلومات الجغرافية والاستشعار الفضائي لمعالجة الخرائط الموريتانية وإعداد مشاريع التنقيب.'
                : '11 cours vidéo complets intégrés avec données d’exercices pratiques pour maîtriser la cartographie numérique et le traitement spectral.'}
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {softwareTools.map((tool) => {
              const Icon = tool.icon
              return (
                <div
                  key={tool.slug}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-md flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${tool.color} text-white`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-mono font-medium text-slate-400">
                        {tool.version}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white">{tool.name}</h3>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {isAr ? tool.desc_ar : tool.desc}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-emerald-400">
                      {isAr ? tool.lessonsCount_ar : tool.lessonsCount}
                    </span>
                    <Button asChild size="sm" variant="mineral" className="rounded-lg text-xs">
                      <Link
                        href={`${prefix}/geoformation/${tool.slug}`}
                        className="whitespace-nowrap inline-flex items-center gap-1.5"
                      >
                        {isAr ? 'بدء التكوين' : 'Suivre le cours'}
                      </Link>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 8. ANNONCES / ACTUALITÉS */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-geo-600 dark:text-geo-400 mb-1">
              <Bell className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'المستجدات والإعلانات' : 'Actualités & Vie Universitaire'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {isAr ? 'إعلانات القسم والرحلات الميدانية' : 'Annonces Récentes'}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {announcements.map((ann) => (
            <div key={ann.id} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <span className={cn('text-[11px] font-semibold px-2.5 py-1 rounded-md', ann.badgeClass)}>
                {isAr ? ann.badge_ar : ann.badge_fr}
              </span>
              <h3 className="mt-3 text-base font-bold text-foreground">
                {isAr ? ann.title_ar : ann.title_fr}
              </h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                {isAr ? ann.content_ar : ann.content_fr}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. À PROPOS DE GEORECHERCHE */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="rounded-3xl border border-border bg-gradient-to-br from-card via-card to-geo-50/30 dark:to-geo-950/20 p-6 sm:p-14 shadow-sm">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 items-center">
            <div className="space-y-4">
              <Badge variant="geo" className="font-semibold text-xs">
                {isAr ? 'عن مبادرة GeoRecherche' : 'Notre Mission Universitaire'}
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                {isAr
                  ? 'منصة وطنية لخدمة أجيال الجيولوجيين الموريتانيين'
                  : 'Démocratiser le Savoir Géologique en Mauritanie'}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? 'تم تأسيس GeoRecherche كمبادرة أكاديمية لتجاوز صعوبة الوصول إلى المراجع المتخصصة، حيث تجمع أزيد من 180 وثيقة ومرجعاً نادراً، وتضعها في متناول الطلاب والباحثين مجاناً.'
                  : 'Née au sein du campus de l’Université de Nouakchott, GeoRecherche est une bibliothèque numérique mutualisée qui répond au défi de l’accès aux manuels rares, cartes géologiques et données de terrain sahariennes.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-xs text-foreground font-medium">
                    {isAr ? 'وصول أكاديمي حر 100%' : 'Accès 100% libre et gratuit'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-xs text-foreground font-medium">
                    {isAr ? 'توافق كامل مع نظام LMD' : 'Conformité stricte cursus LMD'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-xs text-foreground font-medium">
                    {isAr ? 'واجهة ثنائية اللغة (عربي / فرنسي)' : 'Bilinguisme intégral FR / AR'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-xs text-foreground font-medium">
                    {isAr ? 'حفظ دائم للتراث الجيولوجي' : 'Sauvegarde du patrimoine minier'}
                  </span>
                </div>
              </div>

              <div className="pt-4">
                <Button asChild variant="geo" className="rounded-xl">
                  <Link href={`${prefix}/a-propos`}>
                    {isAr ? 'اقرأ المزيد عن المشروع' : 'En savoir plus sur GeoRecherche'}
                  </Link>
                </Button>
              </div>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl">
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-geo-800 to-mineral-700 text-white shadow-md shrink-0">
                    <Compass className="h-6 w-6 text-emerald-300" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">
                      {isAr
                        ? 'كلية العلوم والتقنيات (FST)'
                        : 'Faculté des Sciences & Techniques'}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {isAr
                        ? 'قسم الجيولوجيا — جامعة نواكشوط'
                        : 'Département de Géologie — Nouakchott'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed border-t border-border pt-4">
                  {isAr
                    ? '« تزخر الأرض الموريتانية، من درع الركيبات إلى سلسلة الموريتانيد والحوض الساحلي، بثروات جيولوجية استثنائية. مهمتنا هي نقل مفاتيح هذه المعرفة للأجيال القادمة. »'
                    : '« La terre mauritanienne, de la dorsale Reguibat aux confins de la chaîne des Mauritanides et du bassin côtier, recèle des richesses géologiques exceptionnelles. Notre mission est d’en transmettre la clé aux générations futures. »'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
