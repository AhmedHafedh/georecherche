'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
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
  Mountain,
  Pickaxe,
  Flame,
  FlaskConical,
  Tent,
  Folder,
  Map as MapIcon,
  MonitorPlay,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SearchBar } from '@/components/search/SearchBar'
import { DocumentCard } from '@/components/documents/DocumentCard'
import { AnnouncementBanner } from '@/components/public/AnnouncementBanner'
import { useCategories } from '@/hooks/useCategories'
import { useFavorites } from '@/hooks/useFavorites'
import { toast } from 'sonner'
import {
  FORMATION_CATEGORY_SLUGS,
  getCategoryGradient,
  getCategoryPublicHref,
  getFormationBadgeCode,
} from '@/lib/categories'
import type { PublicPlatformStats } from '@/lib/admin-data'
import type { Announcement, Document } from '@/types/database'
import { cn } from '@/lib/utils'

function Counter({ value, locale = 'fr' }: { value: number; locale?: string }) {
  const [count, setCount] = React.useState(value)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
    if (
      value <= 0 ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setCount(value)
      return
    }

    let frameId = 0
    const duration = 700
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

  return <span suppressHydrationWarning>{formatted}</span>
}

function renderCategoryIcon(iconName: string | null | undefined) {
  switch (iconName) {
    case 'BookOpen':
      return BookOpen
    case 'Compass':
      return Compass
    case 'GraduationCap':
      return GraduationCap
    case 'Layers':
      return Layers
    case 'Mountain':
      return Mountain
    case 'Pickaxe':
      return Pickaxe
    case 'Award':
      return Award
    case 'FileText':
      return FileText
    case 'Map':
      return MapIcon
    case 'MapPin':
      return MapPin
    case 'Presentation':
      return Presentation
    case 'MonitorPlay':
      return MonitorPlay
    case 'Flame':
      return Flame
    case 'FlaskConical':
      return FlaskConical
    case 'Tent':
      return Tent
    case 'Globe':
      return Globe
    default:
      return Folder
  }
}

export default function HomePage() {
  const params = useParams()
  const router = useRouter()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  const {
    categories,
    isLoading: isCategoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useCategories()
  const { isFavorite } = useFavorites()

  const [stats, setStats] = React.useState<PublicPlatformStats | null>(null)
  const [statsLoading, setStatsLoading] = React.useState(true)
  const [statsError, setStatsError] = React.useState<string | null>(null)

  const [recentDocuments, setRecentDocuments] = React.useState<Document[]>([])
  const [popularDocuments, setPopularDocuments] = React.useState<Document[]>([])
  const [announcements, setAnnouncements] = React.useState<Announcement[]>([])
  const [contentLoading, setContentLoading] = React.useState(true)
  const [contentError, setContentError] = React.useState<string | null>(null)
  const [popularError, setPopularError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    if (sp.get('error') === 'unauthorized') {
      toast.error(
        isAr
          ? 'غير مصرح لك بالوصول إلى لوحة الإدارة.'
          : "Accès non autorisé : vous n'avez pas les permissions requises pour cette section."
      )
      sp.delete('error')
      const remaining = sp.toString()
      const cleanUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}`
      router.replace(cleanUrl, { scroll: false })
    }
  }, [isAr, router])

  const loadLiveHomeData = React.useCallback(async (signal?: AbortSignal) => {
    setStatsLoading(true)
    setContentLoading(true)
    setStatsError(null)
    setContentError(null)
    setPopularError(null)

    try {
      const [statsRes, recRes, popRes, annRes] = await Promise.all([
        fetch('/api/stats', { cache: 'no-store', signal }).catch(() => null),
        fetch('/api/documents?limit=6&sortBy=created_at&sortOrder=desc', {
          cache: 'no-store',
          signal,
        }).catch(() => null),
        fetch('/api/documents?limit=6&sortBy=download_count&sortOrder=desc', {
          cache: 'no-store',
          signal,
        }).catch(() => null),
        fetch('/api/announcements', { cache: 'no-store', signal }).catch(() => null),
      ])

      if (signal?.aborted) return

      if (statsRes?.ok) {
        const statsJson = await statsRes.json().catch(() => ({}))
        if (statsJson?.success && statsJson.data) {
          setStats(statsJson.data as PublicPlatformStats)
        } else {
          setStatsError(
            isAr
              ? 'تعذر تحميل الإحصائيات حالياً'
              : 'Impossible de charger les statistiques pour le moment'
          )
        }
      } else {
        setStatsError(
          isAr
            ? 'تعذر تحميل الإحصائيات من قاعدة البيانات'
            : 'Impossible de charger les statistiques depuis la base de données'
        )
      }

      if (recRes?.ok) {
        const recJson = await recRes.json().catch(() => ({}))
        if (recJson?.success && Array.isArray(recJson.data)) {
          setRecentDocuments(recJson.data as Document[])
        } else {
          setContentError(
            isAr
              ? 'تعذر تحميل الوثائق الحديثة'
              : 'Impossible de charger les ressources récentes'
          )
        }
      } else {
        setContentError(
          isAr ? 'تعذر تحميل الوثائق الحديثة' : 'Impossible de charger les ressources depuis le serveur'
        )
      }

      if (popRes?.ok) {
        const popJson = await popRes.json().catch(() => ({}))
        if (popJson?.success && Array.isArray(popJson.data)) {
          setPopularDocuments(popJson.data as Document[])
        } else {
          setPopularError(
            isAr
              ? 'تعذر تحميل المستندات الأكثر تحميلاً'
              : 'Impossible de charger les documents les plus populaires'
          )
        }
      } else {
        setPopularError(
          isAr
            ? 'تعذر تحميل المستندات الأكثر تحميلاً'
            : 'Impossible de charger les documents les plus populaires'
        )
      }

      if (annRes?.ok) {
        const annJson = await annRes.json().catch(() => ({}))
        if (annJson?.success && Array.isArray(annJson.data)) {
          setAnnouncements((annJson.data as Announcement[]).slice(0, 3))
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return
      setStatsError(
        isAr ? 'خطأ في الاتصال بقاعدة البيانات' : 'Erreur de connexion à la base de données'
      )
      setContentError(
        isAr ? 'خطأ في الاتصال بالخادم' : 'Erreur de connexion au serveur'
      )
      setPopularError(
        isAr ? 'خطأ في الاتصال بالخادم' : 'Erreur de connexion au serveur'
      )
    } finally {
      if (!signal?.aborted) {
        setStatsLoading(false)
        setContentLoading(false)
      }
    }
  }, [isAr])

  React.useEffect(() => {
    const controller = new AbortController()
    loadLiveHomeData(controller.signal)
    return () => controller.abort()
  }, [loadLiveHomeData])

  // Academic LMD formations derived strictly from live DB categories
  const formationCategories = React.useMemo(
    () => categories.filter((c) => FORMATION_CATEGORY_SLUGS.has(c.slug)),
    [categories]
  )

  const softwareTools = [
    {
      slug: 'qgis',
      name: 'QGIS',
      version: 'SIG Libre',
      desc: 'Système d’Information Géographique open-source. Géoréférencement, numérisation de failles et cartes géologiques.',
      desc_ar: 'نظام معلومات جغرافي مفتوح المصدر. إسقاط الخرائط، ورقمنة الصدوع والطبقات.',
      icon: Globe,
      color: 'bg-emerald-600',
    },
    {
      slug: 'arcgis',
      name: 'ArcGIS Pro / Desktop',
      version: 'ESRI Geo',
      desc: 'Outil de référence pour la cartographie des concessions minières et la gestion spatiale des forages.',
      desc_ar: 'المنظومة الاحترافية لإدارة رخص التعدين والتخطيط المكاني لآبار التنقيب.',
      icon: Layers,
      color: 'bg-geo-600',
    },
    {
      slug: 'envi',
      name: 'ENVI & Télédétection',
      version: 'Spectrale',
      desc: 'Traitement avancé d’images satellites multispectrales (Landsat, ASTER, Sentinel) pour l’exploration des minéraux.',
      desc_ar:
        'المعالجة الطيفية المتقدمة لصور الأقمار الصناعية لاستكشاف مؤشرات المعادن السطحية.',
      icon: Tv,
      color: 'bg-purple-600',
    },
  ]

  const getAnnouncementBadge = (type: Announcement['type']) => {
    switch (type) {
      case 'warning':
        return {
          fr: 'Important',
          ar: 'هام',
          className: 'text-earth-600 dark:text-earth-400 bg-earth-50 dark:bg-earth-950',
        }
      case 'success':
        return {
          fr: 'Nouveauté',
          ar: 'جديد',
          className: 'text-mineral-600 dark:text-mineral-400 bg-mineral-50 dark:bg-mineral-950',
        }
      case 'error':
        return {
          fr: 'Urgent',
          ar: 'عاجل',
          className: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950',
        }
      default:
        return {
          fr: 'Actualité',
          ar: 'مستجدات',
          className: 'text-geo-600 dark:text-geo-400 bg-geo-50 dark:bg-geo-950',
        }
    }
  }

  return (
    <div className="flex flex-col pb-20 overflow-x-clip">
      {/* 0. ACTIVE ANNOUNCEMENT BANNERS */}
      <AnnouncementBanner locale={locale} />

      <div className="flex flex-col space-y-20">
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

      {/* 2. REAL-TIME DATABASE STATS SECTION */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 -mt-10 sm:-mt-14 relative z-20">
        {statsError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-red-500/40 bg-card/95 p-6 shadow-xl backdrop-blur-xl text-sm text-red-600 dark:text-red-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{statsError}</span>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => loadLiveHomeData()}>
              {isAr ? 'إعادة المحاولة' : 'Réessayer'}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 rounded-3xl border border-border/80 bg-card/95 p-5 sm:p-8 shadow-2xl backdrop-blur-xl md:grid-cols-4">
            <div className="flex flex-col items-center justify-center text-center p-3 md:border-e border-border/40">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-geo-50 text-geo-700 dark:bg-geo-950/80 dark:text-geo-300 mb-2">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
                {statsLoading ? '—' : <Counter value={stats?.totalDocuments ?? 0} locale={locale} />}
              </div>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                {isAr ? 'مستند ومرجع منشور' : 'Documents publiés'}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center text-center p-3 md:border-e border-border/40">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mineral-50 text-mineral-700 dark:bg-mineral-950/80 dark:text-mineral-300 mb-2">
                <Layers className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
                {statsLoading ? '—' : <Counter value={stats?.totalCategories ?? 0} locale={locale} />}
              </div>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                {isAr ? 'تصنيف ومسار نشط' : 'Catégories actives'}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center text-center p-3 md:border-e border-border/40">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-earth-50 text-earth-700 dark:bg-earth-950/80 dark:text-earth-300 mb-2">
                <Users className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
                {statsLoading ? '—' : <Counter value={stats?.totalUsers ?? 0} locale={locale} />}
              </div>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                {isAr ? 'مستخدم مسجل' : 'Utilisateurs inscrits'}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center text-center p-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 mb-2">
                <Download className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
                {statsLoading ? '—' : <Counter value={stats?.totalDownloads ?? 0} locale={locale} />}
              </div>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                {isAr ? 'تحميل مسجل' : 'Téléchargements'}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 3. CATÉGORIES (SYNCHRONISÉES EN DIRECT DEPUIS SUPABASE) */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-geo-600 dark:text-geo-400 mb-1">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'استكشف حسب القسم' : 'Architecture thématique'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {isAr
                ? `أقسام ومجالات GeoRecherche${!isCategoriesLoading ? ` (${categories.length})` : ''}`
                : `Catégories de Ressources${!isCategoriesLoading ? ` (${categories.length})` : ''}`}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md">
            {isAr
              ? 'تصنيفات محدثة مباشرة من قاعدة البيانات المركزية لمنصة GeoRecherche.'
              : 'Organisation thématique synchronisée directement depuis la base de données.'}
          </p>
        </div>

        {categoriesError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-600 dark:text-red-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? 'تعذر تحميل التصنيفات حالياً. يرجى إعادة المحاولة.'
                  : 'Impossible de charger les catégories pour le moment.'}
              </span>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => refetchCategories()}>
              {isAr ? 'إعادة المحاولة' : 'Réessayer'}
            </Button>
          </div>
        ) : isCategoriesLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-48 rounded-2xl border border-border/60 bg-card/60 animate-pulse"
              />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            {isAr
              ? 'لا توجد تصنيفات متاحة حالياً.'
              : 'Aucune catégorie disponible pour le moment.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {categories.map((cat) => {
              const Icon = renderCategoryIcon(cat.icon)
              const gradient = getCategoryGradient(cat.slug, cat.color)
              const docCount = Number(cat.document_count ?? 0)
              const href = getCategoryPublicHref(cat.slug, prefix)

              return (
                <div key={cat.id} className="transition-transform duration-200 hover:-translate-y-1">
                  <Link
                    href={href}
                    className="group flex flex-col justify-between h-full rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition-all duration-200 hover:border-geo-500/80 hover:shadow-lg dark:bg-card/80"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={cn(
                            'flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-md shrink-0',
                            gradient ? `bg-gradient-to-br ${gradient}` : ''
                          )}
                          style={!gradient ? { backgroundColor: cat.color || '#0284c7' } : undefined}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <Badge variant="outline" className="text-[11px] font-mono text-muted-foreground">
                          {docCount} {isAr ? 'مستند' : 'doc(s)'}
                        </Badge>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-foreground group-hover:text-geo-600 dark:group-hover:text-geo-400 transition-colors">
                          {isAr ? cat.name_ar || cat.name_fr : cat.name_fr}
                        </h3>
                        <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {isAr
                            ? cat.description_ar || cat.description_fr || ''
                            : cat.description_fr || cat.description_ar || ''}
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
        )}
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
            <Link
              href={`${prefix}/recherche?sort=recent`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{isAr ? 'مشاهدة الكل' : 'Voir tout'}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {contentLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin text-geo-600" aria-hidden="true" />
            <span>{isAr ? 'جاري التحميل...' : 'Chargement des ressources...'}</span>
          </div>
        ) : contentError ? (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 flex flex-wrap items-center justify-between gap-3 text-xs text-red-600 dark:text-red-300">
            <span>{contentError}</span>
            <Button type="button" size="sm" variant="outline" onClick={() => loadLiveHomeData()}>
              {isAr ? 'إعادة المحاولة' : 'Réessayer'}
            </Button>
          </div>
        ) : recentDocuments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {isAr
              ? 'لا توجد وثائق منشورة حتى الآن.'
              : 'Aucun document publié pour le moment.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentDocuments.map((doc) => (
              <DocumentCard
                key={doc.id}
                locale={locale}
                document={{
                  ...doc,
                  is_favorited: Boolean(doc.is_favorited) || isFavorite(doc.id),
                  category_name: isAr
                    ? doc.category?.name_ar || doc.category?.name_fr
                    : doc.category?.name_fr,
                }}
              />
            ))}
          </div>
        )}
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

          {contentLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <RefreshCw className="h-5 w-5 animate-spin text-geo-600" aria-hidden="true" />
              <span>{isAr ? 'جاري التحميل...' : 'Chargement...'}</span>
            </div>
          ) : popularError ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 flex flex-wrap items-center justify-between gap-3 text-xs text-red-600 dark:text-red-300">
              <span>{popularError}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => loadLiveHomeData()}>
                {isAr ? 'إعادة المحاولة' : 'Réessayer'}
              </Button>
            </div>
          ) : popularDocuments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              {isAr
                ? 'لا توجد بيانات شعبية متاحة حالياً.'
                : 'Aucun document disponible pour le classement.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {popularDocuments.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  locale={locale}
                  document={{
                    ...doc,
                    is_favorited: Boolean(doc.is_favorited) || isFavorite(doc.id),
                    category_name: isAr
                      ? doc.category?.name_ar || doc.category?.name_fr
                      : doc.category?.name_fr,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. FORMATIONS UNIVERSITAIRES (SYNCHRONISÉES AVEC LES CATÉGORIES EN BASE) */}
      {formationCategories.length > 0 && (
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-geo-700 dark:text-geo-300 bg-geo-50 dark:bg-geo-950 px-3.5 py-1 rounded-full border border-geo-200 dark:border-geo-800 shadow-sm">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'المسارات التكوينية' : 'Cursus LMD & Spécialisations'}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              {isAr ? 'التكوينات الجامعية المشمولة بالمنصة' : 'Formations Universitaires'}
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
              {isAr
                ? 'تدرج بيداغوجي كامل من السنة التحضيرية الأولى وحتى التخرج بالماستر والبحث الميداني.'
                : 'Programmes dispensés au Département de Géologie de l’Université de Nouakchott.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {formationCategories.map((prog) => {
              const code = getFormationBadgeCode(prog.slug)
              const href = getCategoryPublicHref(prog.slug, prefix)
              const docCount = Number(prog.document_count ?? 0)

              return (
                <div
                  key={prog.id}
                  className="group relative flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-card/90 border-t-4 border-t-geo-500"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4 gap-2">
                      <span className="flex h-8 px-2.5 items-center justify-center rounded-lg border font-mono text-xs font-bold tracking-wider bg-geo-50 text-geo-800 dark:bg-geo-950 dark:text-geo-300 border-geo-200 dark:border-geo-800">
                        {code}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        {docCount} {isAr ? 'مستند' : 'document(s)'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-foreground group-hover:text-geo-600 dark:group-hover:text-geo-400 transition-colors leading-snug">
                      {isAr ? prog.name_ar || prog.name_fr : prog.name_fr}
                    </h3>

                    <p className="mt-2.5 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {isAr
                        ? prog.description_ar || prog.description_fr || ''
                        : prog.description_fr || prog.description_ar || ''}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-end">
                    <Link
                      href={href}
                      className="text-xs font-semibold text-geo-700 dark:text-geo-300 hover:text-geo-900 dark:hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>{isAr ? 'عرض المقررات' : 'Voir les ressources'}</span>
                      <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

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
                : 'Cours pratiques et supports pédagogiques pour maîtriser la cartographie numérique et le traitement spectral.'}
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

                  <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-end">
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

      {/* 8. ANNONCES / ACTUALITÉS (RÉELLES DEPUIS SUPABASE) */}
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

        {contentLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-36 rounded-2xl border border-border bg-card/60 animate-pulse" />
            ))}
          </div>
        ) : announcements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {isAr
              ? 'لا توجد إعلانات نشطة حالياً.'
              : 'Aucune annonce active publiée pour le moment.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {announcements.map((ann) => {
              const badge = getAnnouncementBadge(ann.type)
              return (
                <div key={ann.id} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                  <span className={cn('text-[11px] font-semibold px-2.5 py-1 rounded-md', badge.className)}>
                    {isAr ? badge.ar : badge.fr}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-foreground">
                    {isAr ? ann.title_ar || ann.title_fr : ann.title_fr}
                  </h3>
                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                    {isAr ? ann.content_ar || ann.content_fr : ann.content_fr}
                  </p>
                </div>
              )
            })}
          </div>
        )}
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
                  ? 'تم تأسيس GeoRecherche كمبادرة أكاديمية لتسهيل الوصول إلى المراجع المتخصصة والخرائط الجيولوجية والدروس الجامعية مجاناً للطلاب والباحثين.'
                  : 'Née au sein du campus de l’Université de Nouakchott, GeoRecherche est une bibliothèque numérique mutualisée dédiée à l’accès libre aux manuels, cartes géologiques et données de terrain.'}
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
    </div>
  )
}
