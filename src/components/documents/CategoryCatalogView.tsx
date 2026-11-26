'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  Search,
  RefreshCw,
  AlertCircle,
  FolderOpen,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  FileText,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'
import { useFavorites } from '@/hooks/useFavorites'
import { resolveCanonicalCategorySlug } from '@/lib/categories'
import type { Category, Document } from '@/types/database'

interface CategoryCatalogViewProps {
  slug: string
  fallbackTitleFr?: string
  fallbackTitleAr?: string
  fallbackDescFr?: string
  fallbackDescAr?: string
  badgeFr?: string
  badgeAr?: string
  heroGradient?: string
}

export function CategoryCatalogView({
  slug,
  fallbackTitleFr,
  fallbackTitleAr,
  fallbackDescFr,
  fallbackDescAr,
  badgeFr,
  badgeAr,
  heroGradient = 'from-geo-950 via-slate-900 to-mineral-950',
}: CategoryCatalogViewProps) {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''
  const canonicalSlug = resolveCanonicalCategorySlug(slug)
  const { isFavorite } = useFavorites()

  const [category, setCategory] = React.useState<Category | null>(null)
  const [categoryNotFound, setCategoryNotFound] = React.useState(false)
  const [documents, setDocuments] = React.useState<Document[]>([])
  const [total, setTotal] = React.useState(0)
  const [page, setPage] = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)
  const [search, setSearch] = React.useState('')
  const [sortBy, setSortBy] = React.useState<'created_at' | 'download_count' | 'title'>('created_at')
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const pageSize = 12

  const loadData = React.useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true)
      setError(null)
      try {
        const docParams = new URLSearchParams({
          categorySlug: canonicalSlug,
          includeChildren: 'true',
          page: String(page),
          limit: String(pageSize),
          sortBy,
          sortOrder: sortBy === 'title' ? 'asc' : 'desc',
        })
        if (search.trim()) {
          docParams.set('q', search.trim())
        }

        const [catRes, docsRes] = await Promise.all([
          fetch(`/api/categories?slug=${encodeURIComponent(canonicalSlug)}`, {
            cache: 'no-store',
            signal,
          }),
          fetch(`/api/documents?${docParams.toString()}`, {
            cache: 'no-store',
            signal,
          }),
        ])

        if (signal?.aborted) return

        const catJson = await catRes.json().catch(() => ({}))
        const docsJson = await docsRes.json().catch(() => ({}))

        if (!catRes.ok || !catJson.success) {
          setError(
            isAr
              ? 'تعذر تحميل بيانات التصنيف من قاعدة البيانات'
              : 'Impossible de charger cette catégorie depuis la base de données'
          )
          return
        }

        const catList = Array.isArray(catJson.flat) ? (catJson.flat as Category[]) : []
        const foundCat = catList.find((c) => c.slug === canonicalSlug) || catList[0] || null
        setCategory(foundCat)
        setCategoryNotFound(!foundCat)

        if (!docsRes.ok || !docsJson.success) {
          setError(
            isAr
              ? 'تعذر تحميل الوثائق من قاعدة البيانات'
              : 'Impossible de charger les documents depuis la base de données'
          )
          return
        }

        setDocuments(Array.isArray(docsJson.data) ? (docsJson.data as Document[]) : [])
        setTotal(Number(docsJson.total ?? 0))
        setTotalPages(Math.max(1, Number(docsJson.totalPages ?? 1)))
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return
        setError(
          isAr
            ? 'خطأ في الاتصال بالخادم أثناء تحميل البيانات'
            : 'Erreur réseau lors du chargement des ressources'
        )
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false)
        }
      }
    },
    [canonicalSlug, page, sortBy, search, isAr]
  )

  React.useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      loadData(controller.signal)
    }, search ? 250 : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [loadData, search])

  const title = category
    ? isAr
      ? category.name_ar || category.name_fr
      : category.name_fr
    : isAr
    ? fallbackTitleAr || slug
    : fallbackTitleFr || slug

  const description = category
    ? isAr
      ? category.description_ar || category.description_fr || ''
      : category.description_fr || category.description_ar || ''
    : isAr
    ? fallbackDescAr || ''
    : fallbackDescFr || ''

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Link
        href={prefix || '/'}
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
      >
        {isAr ? (
          <>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة إلى الرئيسية</span>
          </>
        ) : (
          <>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Retour à l&apos;accueil</span>
          </>
        )}
      </Link>

      {/* Hero Header */}
      <div
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${heroGradient} border border-border/80 p-8 sm:p-12 text-white shadow-xl`}
      >
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="geo" className="font-mono text-xs uppercase">
              {isAr ? badgeAr || 'قسم أكاديمي' : badgeFr || 'Catégorie'}
            </Badge>
            {!isLoading && !categoryNotFound && (
              <Badge variant="outline" className="border-white/20 text-white/90 text-xs font-mono">
                {total} {isAr ? 'مورد متاح' : 'document(s)'}
              </Badge>
            )}
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {isLoading && !category ? (isAr ? 'جاري التحميل...' : 'Chargement...') : title}
          </h1>
          {description && (
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">{description}</p>
          )}
        </div>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => loadData()}>
            {isAr ? 'إعادة المحاولة' : 'Réessayer'}
          </Button>
        </div>
      )}

      {categoryNotFound && !isLoading && !error ? (
        <div className="rounded-3xl border border-dashed border-border p-12 text-center space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted mx-auto text-muted-foreground">
            <FolderOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'هذا التصنيف غير متوفر حالياً' : 'Cette catégorie n’est plus disponible'}
          </h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {isAr
              ? 'قد يكون تم حذف هذا التصنيف أو تعطيله من طرف الإدارة.'
              : 'Cette catégorie a peut-être été supprimée ou désactivée par un administrateur.'}
          </p>
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href={prefix || '/'}>{isAr ? 'العودة للرئيسية' : "Retour à l'accueil"}</Link>
          </Button>
        </div>
      ) : (
        <>
          {/* Filter / Sort Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="relative w-full sm:max-w-md">
              <Input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                aria-label={isAr ? 'بحث في هذا القسم' : 'Rechercher dans cette catégorie'}
                placeholder={isAr ? 'بحث في هذا القسم...' : 'Filtrer par titre ou mot-clé...'}
                className="ps-10 h-10 rounded-xl text-start"
              />
              <Search
                className="absolute start-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <select
                  aria-label={isAr ? 'الترتيب' : 'Trier par'}
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as 'created_at' | 'download_count' | 'title')
                    setPage(1)
                  }}
                  className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium outline-none cursor-pointer"
                >
                  <option value="created_at" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                    {isAr ? 'الأحدث' : 'Plus récents'}
                  </option>
                  <option value="download_count" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                    {isAr ? 'الأكثر تحميلاً' : 'Plus téléchargés'}
                  </option>
                  <option value="title" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                    {isAr ? 'أبجدياً' : 'Alphabétique (A-Z)'}
                  </option>
                </select>
              </div>

              <span className="text-xs text-muted-foreground font-medium whitespace-nowrap">
                {total} {isAr ? 'مستند' : 'document(s)'}
              </span>
            </div>
          </div>

          {/* Documents Grid */}
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <RefreshCw className="h-7 w-7 text-geo-600 animate-spin" aria-hidden="true" />
              <p className="text-xs">
                {isAr ? 'جاري تحميل الموارد من قاعدة البيانات...' : 'Chargement des ressources...'}
              </p>
            </div>
          ) : documents.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {documents.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    locale={locale}
                    document={{
                      ...doc,
                      is_favorited: Boolean(doc.is_favorited) || isFavorite(doc.id),
                      category_name: isAr
                        ? doc.category?.name_ar || doc.category?.name_fr || title
                        : doc.category?.name_fr || title,
                    }}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-xl"
                  >
                    <ChevronLeft className="h-4 w-4 me-1 rtl:rotate-180" aria-hidden="true" />
                    {isAr ? 'السابق' : 'Précédent'}
                  </Button>
                  <span className="text-xs text-muted-foreground font-medium">
                    {page} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-xl"
                  >
                    {isAr ? 'التالي' : 'Suivant'}
                    <ChevronRight className="h-4 w-4 ms-1 rtl:rotate-180" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-3xl border border-dashed border-border p-12 text-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted mx-auto text-muted-foreground">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-foreground">
                {search
                  ? isAr
                    ? 'لا توجد وثائق مطابقة للبحث'
                    : 'Aucun document correspondant à votre recherche'
                  : isAr
                  ? 'لا توجد وثائق منشورة في هذا التصنيف حالياً'
                  : 'Aucun document publié dans cette catégorie pour le moment'}
              </h2>
              {search && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSearch('')}
                  className="rounded-xl"
                >
                  {isAr ? 'إعادة ضبط البحث' : 'Réinitialiser la recherche'}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
