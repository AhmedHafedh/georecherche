'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  AlertCircle,
  Award,
  BookOpen,
  Compass,
  FileText,
  Flame,
  FlaskConical,
  Folder,
  Globe,
  GraduationCap,
  Layers,
  Map as MapIcon,
  MapPin,
  MonitorPlay,
  Mountain,
  Pickaxe,
  Presentation,
  Search,
  Tent,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SearchBar } from '@/components/search/SearchBar'
import { DocumentCard } from '@/components/documents/DocumentCard'
import { AnnouncementBanner } from '@/components/public/AnnouncementBanner'
import { MauritaniaSection } from '@/components/public/MauritaniaSection'
import { SectionHeading } from '@/components/public/SectionHeading'
import { useCategories } from '@/hooks/useCategories'
import { toast } from 'sonner'
import {
  FORMATION_CATEGORY_SLUGS,
  getCategoryGradient,
  getCategoryPublicHref,
  getFormationBadgeCode,
} from '@/lib/categories'
import type { PublicPlatformStats } from '@/lib/admin-data'
import type { Announcement, Document } from '@/types/database'
import { cn, countFr } from '@/lib/utils'

const CONTAINER = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8'

function LoadError({ message, retryLabel, onRetry }: { message: string; retryLabel: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-700 dark:text-red-300"
    >
      <span className="flex items-center gap-2">
        <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        {message}
      </span>
      <Button type="button" size="sm" variant="outline" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  )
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

  const [stats, setStats] = React.useState<PublicPlatformStats | null>(null)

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
    setContentLoading(true)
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
        }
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
      setContentError(
        isAr ? 'خطأ في الاتصال بالخادم' : 'Erreur de connexion au serveur'
      )
      setPopularError(
        isAr ? 'خطأ في الاتصال بالخادم' : 'Erreur de connexion au serveur'
      )
    } finally {
      if (!signal?.aborted) {
        setContentLoading(false)
      }
    }
  }, [isAr])

  React.useEffect(() => {
    const controller = new AbortController()
    loadLiveHomeData(controller.signal)
    return () => controller.abort()
  }, [loadLiveHomeData])

  const formationCategories = React.useMemo(
    () => categories.filter((c) => FORMATION_CATEGORY_SLUGS.has(c.slug)),
    [categories]
  )
  const resourceCategories = React.useMemo(
    () => categories.filter((c) => !FORMATION_CATEGORY_SLUGS.has(c.slug)),
    [categories]
  )

  const retryLabel = isAr ? 'إعادة المحاولة' : 'Réessayer'
  const formatCount = (count: number) => (isAr ? `${count} مستند` : countFr(count, 'document'))

  const softwareTools = [
    {
      slug: 'qgis',
      name: 'QGIS',
      desc: 'Logiciel libre. Géoréférencer une carte, numériser des failles et mettre en page une carte géologique.',
      desc_ar: 'برنامج حر. إسقاط الخرائط ورقمنة الصدوع وإخراج خريطة جيولوجية.',
      action: 'Suivre le cours QGIS',
      action_ar: 'ابدأ دورة QGIS',
    },
    {
      slug: 'arcgis',
      name: 'ArcGIS',
      desc: 'Le logiciel le plus répandu dans les mines. Cartographier des permis et gérer des forages.',
      desc_ar: 'البرنامج الأكثر استعمالاً في المناجم. رسم خرائط الرخص وإدارة آبار التنقيب.',
      action: 'Suivre le cours ArcGIS',
      action_ar: 'ابدأ دورة ArcGIS',
    },
    {
      slug: 'envi',
      name: 'ENVI',
      desc: 'Télédétection. Traiter des images Landsat, ASTER et Sentinel pour repérer des minéraux.',
      desc_ar: 'الاستشعار عن بعد. معالجة صور Landsat و ASTER و Sentinel لتحديد المعادن.',
      action: 'Suivre le cours ENVI',
      action_ar: 'ابدأ دورة ENVI',
    },
  ]

  const getAnnouncementBadge = (type: Announcement['type']) => {
    switch (type) {
      case 'warning':
        return { fr: 'Important', ar: 'هام', className: 'text-earth-700 dark:text-earth-400' }
      case 'success':
        return { fr: 'Nouveauté', ar: 'جديد', className: 'text-mineral-700 dark:text-mineral-400' }
      case 'error':
        return { fr: 'Urgent', ar: 'عاجل', className: 'text-red-700 dark:text-red-400' }
      default:
        return { fr: 'Actualité', ar: 'مستجدات', className: 'text-geo-700 dark:text-geo-400' }
    }
  }

  const withCategoryName = (doc: Document) => ({
    ...doc,
    category_name: isAr ? doc.category?.name_ar || doc.category?.name_fr : doc.category?.name_fr,
  })

  return (
    <div className="flex flex-col">
      <AnnouncementBanner locale={locale} />

      <section className="pt-10 sm:pt-16">
        <div className={CONTAINER}>
          <h1 className="max-w-4xl text-balance text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl rtl:leading-[1.3] rtl:tracking-normal">
            {isAr ? 'دروس وخرائط ومذكرات في الجيولوجيا' : 'Cours, cartes et mémoires de géologie'}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {isAr
              ? `المكتبة الرقمية لقسم الجيولوجيا بجامعة نواكشوط${
                  stats ? `: ${stats.totalDocuments} مستنداً متاحاً للتصفح` : ''
                }.`
              : `La bibliothèque numérique du Département de Géologie de l’Université de Nouakchott${
                  stats ? ` : ${countFr(stats.totalDocuments, 'document')} à consulter en ligne` : ''
                }.`}
          </p>
          <div className="relative z-30 mt-7 max-w-3xl">
            <SearchBar variant="hero" locale={locale} />
          </div>
        </div>
        <MauritaniaSection isAr={isAr} className="mt-10 sm:mt-6" />
      </section>

      <div className="flex flex-col gap-16 py-14 sm:gap-24 sm:py-20">
        {categoriesError ? (
          <section className={CONTAINER}>
            <LoadError
              message={
                isAr ? 'تعذر تحميل التصنيفات.' : 'Les catégories n’ont pas pu être chargées.'
              }
              retryLabel={retryLabel}
              onRetry={() => refetchCategories()}
            />
          </section>
        ) : (
          <>
            {(isCategoriesLoading || formationCategories.length > 0) && (
              <section className={CONTAINER}>
                <SectionHeading
                  title={isAr ? 'حسب السنة الدراسية' : 'Par année d’études'}
                  description={
                    isAr
                      ? 'من السنة الأولى في الليسانس إلى الماستر.'
                      : 'De la première année de licence au master.'
                  }
                />
                {isCategoriesLoading ? (
                  <div className="h-80 animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none" />
                ) : (
                  <ul className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
                    {formationCategories.map((prog) => {
                      const description = isAr
                        ? prog.description_ar || prog.description_fr
                        : prog.description_fr || prog.description_ar
                      return (
                        <li key={prog.id} className="bg-card">
                          <Link
                            href={getCategoryPublicHref(prog.slug, prefix)}
                            className="group flex h-full gap-5 p-5 transition-colors hover:bg-geo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring dark:hover:bg-geo-950/50 sm:p-6"
                          >
                            <span
                              dir="ltr"
                              className="w-14 shrink-0 text-4xl font-bold leading-none tracking-tight text-geo-700 dark:text-geo-300"
                            >
                              {getFormationBadgeCode(prog.slug)}
                            </span>
                            <span className="flex min-w-0 flex-col">
                              <span className="text-base font-semibold text-foreground">
                                {isAr ? prog.name_ar || prog.name_fr : prog.name_fr}
                              </span>
                              {description && (
                                <span className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                  {description}
                                </span>
                              )}
                              <span className="mt-auto pt-3 text-sm font-medium text-foreground">
                                {formatCount(Number(prog.document_count ?? 0))}
                              </span>
                            </span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )}

            <section className={CONTAINER}>
              <SectionHeading title={isAr ? 'حسب نوع المورد' : 'Par type de ressource'} />
              {isCategoriesLoading ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-32 animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none"
                    />
                  ))}
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ...resourceCategories.map((cat) => ({
                      key: cat.id,
                      href: getCategoryPublicHref(cat.slug, prefix),
                      Icon: renderCategoryIcon(cat.icon),
                      gradient: getCategoryGradient(cat.slug, cat.color),
                      color: cat.color || '#0284c7',
                      name: isAr ? cat.name_ar || cat.name_fr : cat.name_fr,
                      count: Number(cat.document_count ?? 0) as number | undefined,
                    })),
                    {
                      key: 'all',
                      href: `${prefix}/recherche`,
                      Icon: Search,
                      gradient: null,
                      color: '#334155',
                      name: isAr ? 'كل الموارد' : 'Toutes les ressources',
                      count: stats?.totalDocuments,
                    },
                  ].map(({ key, href, Icon, gradient, color, name, count }) => (
                    <li key={key}>
                      <Link
                        href={href}
                        className="group flex h-full items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-geo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:border-geo-400 sm:flex-col sm:items-start sm:p-5"
                      >
                        <span
                          className={cn(
                            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white',
                            gradient && `bg-gradient-to-br ${gradient}`
                          )}
                          style={gradient ? undefined : { backgroundColor: color }}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-base font-semibold leading-snug text-foreground group-hover:text-geo-700 dark:group-hover:text-geo-300">
                            {name}
                          </span>
                          {count !== undefined && (
                            <span className="mt-0.5 block text-sm text-muted-foreground">{formatCount(count)}</span>
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        <section className={CONTAINER}>
          <SectionHeading
            title={isAr ? 'أحدث الإضافات' : 'Derniers ajouts'}
            link={{
              href: `${prefix}/recherche?sort=recent`,
              label: isAr ? 'عرض كل الإضافات' : 'Voir tous les ajouts',
            }}
          />
          {contentLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-80 animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none"
                />
              ))}
            </div>
          ) : contentError ? (
            <LoadError message={contentError} retryLabel={retryLabel} onRetry={() => loadLiveHomeData()} />
          ) : recentDocuments.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
              {isAr ? 'لا توجد وثائق منشورة حتى الآن.' : 'Aucun document publié pour le moment.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recentDocuments.map((doc) => (
                <DocumentCard key={doc.id} locale={locale} document={withCategoryName(doc)} />
              ))}
            </div>
          )}
        </section>

        {(contentLoading || popularError || popularDocuments.length > 0) && (
          <section className={CONTAINER}>
            <SectionHeading
              title={isAr ? 'الأكثر تحميلاً' : 'Les plus téléchargés'}
              link={{
                href: `${prefix}/recherche?sort=downloads`,
                label: isAr ? 'عرض الترتيب الكامل' : 'Voir tout le classement',
              }}
            />
            {contentLoading ? (
              <div className="h-60 animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none" />
            ) : popularError ? (
              <LoadError message={popularError} retryLabel={retryLabel} onRetry={() => loadLiveHomeData()} />
            ) : (
              <ol className="grid gap-x-12 md:grid-flow-col md:grid-cols-2 md:grid-rows-3">
                {popularDocuments.map((doc, index) => {
                  const title = isAr && doc.title_ar ? doc.title_ar : doc.title
                  const downloads = Number(doc.download_count ?? 0)
                  return (
                    <li key={doc.id} className="border-b border-border">
                      <Link
                        href={`${prefix}/documents/${doc.id}`}
                        className="group flex items-center gap-4 rounded-lg py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="w-8 shrink-0 text-2xl font-bold tabular-nums text-geo-700 dark:text-geo-300">
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            dir="auto"
                            className="line-clamp-2 text-base font-semibold text-foreground group-hover:text-geo-700 dark:group-hover:text-geo-300"
                          >
                            {title}
                          </span>
                          <span className="mt-0.5 block text-sm text-muted-foreground">
                            {withCategoryName(doc).category_name}
                          </span>
                        </span>
                        <span className="shrink-0 text-end text-sm text-muted-foreground">
                          <span className="block text-base font-semibold tabular-nums text-foreground">
                            {downloads.toLocaleString('fr-FR')}
                          </span>
                          {isAr ? 'تحميل' : downloads > 1 ? 'téléchargements' : 'téléchargement'}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        )}

        <section className="border-y border-border bg-card py-12 sm:py-16">
          <div className={CONTAINER}>
            <SectionHeading
              title={isAr ? 'تعلّم رسم الخرائط الرقمية' : 'Apprendre la cartographie numérique'}
              description={
                isAr
                  ? 'دروس بالفيديو ومواد تطبيقية في ثلاثة برامج.'
                  : 'Des leçons en vidéo et des supports pratiques sur trois logiciels.'
              }
              link={{
                href: `${prefix}/geoformation`,
                label: isAr ? 'عرض كل التكوينات' : 'Voir toutes les formations',
              }}
            />
            <ul className="grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border rtl:md:divide-x-reverse">
              {softwareTools.map((tool) => (
                <li key={tool.slug} className="flex flex-col md:px-8 md:first:ps-0 md:last:pe-0">
                  <h3 className="text-xl font-bold text-foreground">{tool.name}</h3>
                  <p className="mt-2 max-w-prose text-base leading-relaxed text-muted-foreground">
                    {isAr ? tool.desc_ar : tool.desc}
                  </p>
                  <div className="mt-auto pt-5">
                    <Button asChild variant="outline">
                      <Link href={`${prefix}/geoformation/${tool.slug}`}>
                        {isAr ? tool.action_ar : tool.action}
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {announcements.length > 0 && (
          <section className={CONTAINER}>
            <SectionHeading title={isAr ? 'إعلانات القسم' : 'Annonces du département'} />
            <ul className="grid gap-x-12 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
              {announcements.map((ann) => {
                const badge = getAnnouncementBadge(ann.type)
                return (
                  <li key={ann.id} className="border-t-2 border-border pt-4">
                    <p className={cn('text-sm font-semibold', badge.className)}>{isAr ? badge.ar : badge.fr}</p>
                    <h3 className="mt-1 text-lg font-semibold text-foreground">
                      {isAr ? ann.title_ar || ann.title_fr : ann.title_fr}
                    </h3>
                    <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                      {isAr ? ann.content_ar || ann.content_fr : ann.content_fr}
                    </p>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <section className={cn(CONTAINER, 'grid items-start gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16')}>
          <div>
            <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {isAr ? 'مكتبة يبنيها القسم لطلابه' : 'Une bibliothèque faite par le département, pour ses étudiants'}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              {isAr
                ? 'يجمع GeoRecherche الكتب والخرائط الجيولوجية والدروس وتقارير الميدان، بالعربية والفرنسية، ومجاناً للطلاب والباحثين.'
                : 'GeoRecherche rassemble manuels, cartes géologiques, cours et rapports de terrain, en français et en arabe, gratuitement pour les étudiants et les chercheurs.'}
            </p>
            <Button asChild variant="geo" className="mt-6">
              <Link href={`${prefix}/a-propos`}>{isAr ? 'تعرّف على المشروع' : 'Découvrir le projet'}</Link>
            </Button>
          </div>
          <figure className="border-s-4 border-earth-500 ps-6 sm:ps-8">
            <blockquote className="text-pretty text-xl font-medium leading-relaxed text-foreground sm:text-2xl sm:leading-relaxed">
              {isAr
                ? '« تزخر الأرض الموريتانية، من درع الركيبات إلى سلسلة الموريتانيد والحوض الساحلي، بثروات جيولوجية استثنائية. مهمتنا هي نقل مفاتيح هذه المعرفة للأجيال القادمة. »'
                : '« La terre mauritanienne, de la dorsale Reguibat aux confins de la chaîne des Mauritanides et du bassin côtier, recèle des richesses géologiques exceptionnelles. Notre mission est d’en transmettre la clé aux générations futures. »'}
            </blockquote>
            <figcaption className="mt-4 text-sm text-muted-foreground">
              {isAr
                ? 'قسم الجيولوجيا، كلية العلوم والتقنيات، جامعة نواكشوط'
                : 'Département de Géologie, Faculté des Sciences et Techniques, Université de Nouakchott'}
            </figcaption>
          </figure>
        </section>
      </div>
    </div>
  )
}
