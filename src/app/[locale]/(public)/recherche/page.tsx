'use client'

import * as React from 'react'
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Search,
  Filter,
  SlidersHorizontal,
  Layers,
  FileText,
  ArrowUpDown,
  X,
  Check,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'
import { useCategories } from '@/hooks/useCategories'
import { useFavorites } from '@/hooks/useFavorites'
import { resolveCanonicalCategorySlug } from '@/lib/categories'
import type { Document } from '@/types/database'

function SearchPageContent() {
  const params = useParams()
  const router = useRouter()
  const pathname = usePathname() || '/recherche'
  const searchParams = useSearchParams()

  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const { categories: liveCategories } = useCategories()
  const { isFavorite } = useFavorites()

  const parseFormat = (raw: string | null) => {
    if (!raw || raw === 'all') return 'all'
    if (raw === 'jpg' || raw === 'jpeg' || raw === 'png') return 'image'
    return raw
  }

  const parseSort = (raw: string | null): 'recent' | 'downloads' | 'title' => {
    if (raw === 'downloads' || raw === 'popular') return 'downloads'
    if (raw === 'title') return 'title'
    return 'recent'
  }

  const [query, setQuery] = React.useState(() => searchParams?.get('q') || '')
  const [selectedCategory, setSelectedCategory] = React.useState(() => {
    const rawCat = searchParams?.get('category') || searchParams?.get('program')
    return rawCat ? resolveCanonicalCategorySlug(rawCat) : 'all'
  })
  const [selectedFormat, setSelectedFormat] = React.useState(() =>
    parseFormat(searchParams?.get('format') ?? null)
  )
  const [sortBy, setSortBy] = React.useState<'recent' | 'downloads' | 'title'>(() =>
    parseSort(searchParams?.get('sort') ?? null)
  )
  const [page, setPage] = React.useState(() => {
    const p = Number.parseInt(searchParams?.get('page') || '1', 10)
    return Number.isFinite(p) && p >= 1 ? p : 1
  })
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false)

  const [results, setResults] = React.useState<Document[]>([])
  const [total, setTotal] = React.useState(0)
  const [totalPages, setTotalPages] = React.useState(1)
  const [isSearchingApi, setIsSearchingApi] = React.useState(true)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)

  const lastUrlQueryRef = React.useRef<string>(searchParams?.toString() || '')

  // Sync state whenever URL searchParams change externally (e.g. from Header search or Back button)
  React.useEffect(() => {
    const currentUrlStr = searchParams?.toString() || ''
    if (currentUrlStr === lastUrlQueryRef.current) return
    lastUrlQueryRef.current = currentUrlStr

    const qParam = searchParams?.get('q') || ''
    const rawCat = searchParams?.get('category') || searchParams?.get('program')
    const fmtParam = parseFormat(searchParams?.get('format') ?? null)
    const sortParam = parseSort(searchParams?.get('sort') ?? null)
    const pageParam = Number.parseInt(searchParams?.get('page') || '1', 10)

    setQuery(qParam)
    setSelectedCategory(rawCat ? resolveCanonicalCategorySlug(rawCat) : 'all')
    setSelectedFormat(fmtParam)
    setSortBy(sortParam)
    setPage(Number.isFinite(pageParam) && pageParam >= 1 ? pageParam : 1)
  }, [searchParams])

  // Sync active filters/search/sort/page back to URL (debounced with query)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const nextParams = new URLSearchParams()
      if (query.trim()) nextParams.set('q', query.trim())
      if (selectedCategory !== 'all') nextParams.set('category', selectedCategory)
      if (selectedFormat !== 'all') nextParams.set('format', selectedFormat)
      if (sortBy !== 'recent') nextParams.set('sort', sortBy)
      if (page > 1) nextParams.set('page', String(page))

      const nextStr = nextParams.toString()
      if (nextStr !== lastUrlQueryRef.current) {
        lastUrlQueryRef.current = nextStr
        router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false })
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [query, selectedCategory, selectedFormat, sortBy, page, pathname, router])

  // Query live /api/search strictly from centralized DB (never fallback to fake catalog)
  React.useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setIsSearchingApi(true)
      setErrorMessage(null)
      try {
        const sp = new URLSearchParams({
          page: String(page),
          limit: '18',
          sort: sortBy,
        })
        if (query.trim()) sp.set('q', query.trim())
        if (selectedCategory !== 'all') sp.set('category', selectedCategory)
        if (selectedFormat !== 'all') sp.set('format', selectedFormat)

        const res = await fetch(`/api/search?${sp.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (controller.signal.aborted) return

        const json = await res.json().catch(() => ({}))
        if (!res.ok || !json?.success) {
          setErrorMessage(
            isAr ? 'تعذر تنفيذ البحث حالياً' : 'Erreur lors de la recherche dans la base de données'
          )
          setResults([])
          setTotal(0)
          setTotalPages(1)
          return
        }

        setResults(Array.isArray(json.data) ? (json.data as Document[]) : [])
        setTotal(Number(json.total ?? 0))
        setTotalPages(Math.max(1, Number(json.totalPages ?? 1)))
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return
        setErrorMessage(
          isAr ? 'خطأ في الاتصال بالخادم' : 'Erreur réseau lors de la recherche'
        )
        setResults([])
        setTotal(0)
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingApi(false)
        }
      }
    }, 250)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, selectedCategory, selectedFormat, sortBy, page, isAr])

  const handleResetFilters = () => {
    setQuery('')
    setSelectedCategory('all')
    setSelectedFormat('all')
    setSortBy('recent')
    setPage(1)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header Search Box */}
      <div className="rounded-3xl border border-border bg-gradient-to-br from-card via-card to-muted/40 p-6 sm:p-10 shadow-sm">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-geo-600 dark:text-geo-400">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'محرك البحث المتقدم' : 'Recherche Globale'}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {isAr ? 'البحث في المستودع الأكاديمي' : 'Explorez les Ressources Géoscientifiques'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAr
              ? 'ابحث مباشرة داخل قاعدة البيانات المركزية لـ GeoRecherche.'
              : 'Filtrez en temps réel par catégorie, format de fichier et mot-clé.'}
          </p>

          <div className="relative pt-2">
            <Input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              aria-label={isAr ? 'البحث بالكلمات المفتاحية' : 'Rechercher par mot-clé'}
              placeholder={
                isAr
                  ? 'ابحث باسم الموضوع، المعدن، الخريطة أو التخصص...'
                  : 'Rechercher par mot-clé (ex: pétrologie, akjoujt, QGIS, or, fer)...'
              }
              className="h-12 rounded-2xl ps-11 pe-10 text-base shadow-sm bg-background border-border"
            />
            <Search
              className="absolute start-4 top-5 h-5 w-5 text-muted-foreground pointer-events-none"
              aria-hidden="true"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setPage(1)
                }}
                aria-label={isAr ? 'مسح البحث' : 'Effacer la recherche'}
                className="absolute end-4 top-5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Toolbar: Stats & Sort */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-sm font-semibold text-foreground">
            {total} {isAr ? 'مستند مطابق' : 'ressource(s) trouvée(s)'}
          </h2>
          {isSearchingApi && (
            <RefreshCw className="h-3.5 w-3.5 text-geo-600 animate-spin" aria-hidden="true" />
          )}
          {query && (
            <Badge variant="outline" className="text-xs">
              « {query} »
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            aria-expanded={mobileFiltersOpen}
            className="lg:hidden rounded-xl"
          >
            <SlidersHorizontal className="h-4 w-4 me-1.5" aria-hidden="true" />
            <span>{isAr ? 'الفلاتر' : 'Filtres'}</span>
          </Button>

          <div className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
            <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="search-sort" className="text-muted-foreground">
              {isAr ? 'الترتيب :' : 'Trier :'}
            </label>
            <select
              id="search-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as 'recent' | 'downloads' | 'title')
                setPage(1)
              }}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium outline-none cursor-pointer"
            >
              <option value="recent" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                {isAr ? 'الأحدث' : 'Plus récents'}
              </option>
              <option value="downloads" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                {isAr ? 'الأكثر تحميلاً' : 'Téléchargements'}
              </option>
              <option value="title" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                {isAr ? 'أبجدياً' : 'Alphabétique (A-Z)'}
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4 items-start">
        {/* SIDEBAR FILTERS (100% live categories from Supabase) */}
        <aside
          className={cn(
            'lg:block rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6',
            mobileFiltersOpen ? 'block' : 'hidden'
          )}
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Filter className="h-4 w-4 text-geo-600" aria-hidden="true" />
              <span>{isAr ? 'معايير الفلترة' : 'Filtres de recherche'}</span>
            </h3>
            {(selectedCategory !== 'all' || selectedFormat !== 'all' || query) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs text-geo-600 hover:underline dark:text-geo-400 font-medium"
              >
                {isAr ? 'تفريغ' : 'Réinitialiser'}
              </button>
            )}
          </div>

          {/* Live Categories from DB */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'التصنيفات' : 'Catégories'}</span>
            </h4>
            <div className="space-y-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all')
                  setPage(1)
                }}
                className={cn(
                  'flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-start transition-colors font-medium',
                  selectedCategory === 'all'
                    ? 'bg-geo-50 text-geo-800 dark:bg-geo-950 dark:text-geo-200 font-bold'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <span>{isAr ? 'كافة التصنيفات' : 'Toutes les catégories'}</span>
                {selectedCategory === 'all' && (
                  <Check className="h-3 w-3 text-geo-600 shrink-0" aria-hidden="true" />
                )}
              </button>

              {liveCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug)
                    setPage(1)
                  }}
                  className={cn(
                    'flex items-center justify-between gap-2 w-full px-2.5 py-1.5 rounded-lg text-start transition-colors font-medium',
                    selectedCategory === cat.slug
                      ? 'bg-geo-50 text-geo-800 dark:bg-geo-950 dark:text-geo-200 font-bold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span className="truncate">{isAr ? cat.name_ar || cat.name_fr : cat.name_fr}</span>
                  <span className="shrink-0 text-[10px] font-mono text-muted-foreground">
                    {cat.document_count ?? 0}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Format */}
          <div className="space-y-2 border-t border-border pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'الصيغة' : 'Format'}</span>
            </h4>
            <div className="space-y-1 text-xs">
              {[
                { id: 'all', fr: 'Tous les formats', ar: 'كل الصيغ' },
                { id: 'pdf', fr: 'Documents PDF', ar: 'مستندات PDF' },
                { id: 'ppt', fr: 'Diaporamas PPT', ar: 'عروض PowerPoint' },
                { id: 'image', fr: 'Cartes & Images', ar: 'خرائط وصور' },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    setSelectedFormat(fmt.id)
                    setPage(1)
                  }}
                  className={cn(
                    'flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-start transition-colors font-medium',
                    selectedFormat === fmt.id
                      ? 'bg-mineral-50 text-mineral-800 dark:bg-mineral-950 dark:text-mineral-200 font-bold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span>{isAr ? fmt.ar : fmt.fr}</span>
                  {selectedFormat === fmt.id && (
                    <Check className="h-3 w-3 text-mineral-600 shrink-0" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* RESULTS GRID */}
        <div className="lg:col-span-3 space-y-6">
          {isSearchingApi ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <RefreshCw className="h-7 w-7 text-geo-600 animate-spin" aria-hidden="true" />
              <p className="text-xs">{isAr ? 'جاري البحث...' : 'Recherche en cours...'}</p>
            </div>
          ) : results.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((doc) => (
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

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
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
                <Search className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-foreground">
                {isAr
                  ? 'لم يتم العثور على أي مورد يطابق معاييرك'
                  : 'Aucun document correspondant trouvé'}
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {isAr
                  ? 'يرجى مراجعة صياغة الكلمات المفتاحية أو تخفيف فلاتر التصفية الجانبية.'
                  : 'Vérifiez l’orthographe de vos termes de recherche ou réinitialisez les filtres actifs.'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="rounded-xl"
              >
                {isAr ? 'إعادة ضبط كل الفلاتر' : 'Réinitialiser tous les filtres'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function SearchPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 flex items-center justify-center">
          <RefreshCw className="h-7 w-7 text-geo-600 animate-spin" />
        </div>
      }
    >
      <SearchPageContent />
    </React.Suspense>
  )
}
