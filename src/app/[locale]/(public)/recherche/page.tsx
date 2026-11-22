'use client'

import * as React from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import {
  Search,
  Filter,
  SlidersHorizontal,
  Layers,
  GraduationCap,
  FileText,
  ArrowUpDown,
  X,
  Check,
  RefreshCw,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'

const FORMATION_SLUGS = new Set([
  'bg-s1-s2',
  'geologie-s3-s4',
  'geosciences-s5-s6',
  'geomine',
  'master1',
  'master2',
])

function normalizeCategorySlug(raw: string | null): string {
  if (!raw || raw === 'all') return 'all'
  if (raw === 'fichiers-ppt') return 'ppt'
  if (raw === 'ecole-de-terrain' || raw === 'ecole-terrain') return 'terrain'
  if (raw === 'manara-al-muqawama') return 'manara'
  return raw
}

const ALL_CATALOG = [
  {
    id: 'res-1',
    title: 'Pétrologie Magmatique et Métamorphique : Processus et Équilibres',
    title_ar: 'علم الصخور الصهارية والمتحولة : التفاعلات والتوازنات',
    description:
      'Manuel fondamental de pétrologie couvrant la cristallisation fractionnée et les séries magmatiques.',
    file_type: 'application/pdf',
    file_size: 38500000,
    category_id: 'livres',
    category_name: 'Livres',
    program_id: 'geologie-s3-s4',
    program_name: 'Licence 2 Géologie',
    semester_id: 's3',
    semester_name: 'Semestre 3',
    download_count: 845,
    year: 2023,
    created_at: '2024-03-12',
  },
  {
    id: 'res-2',
    title: 'Carte Géologique d’Akjoujt au 1/200 000 (Notice explicative et coupe)',
    title_ar: 'الخريطة الجيولوجية لأكجوجت مقياس 1/200 000 والمقطع البنيوي',
    description:
      'Feuille officielle haute résolution des minéralisations de fer-cuivre-or d’Oum Agrein et Guelb Moghrein.',
    file_type: 'image/jpeg',
    file_size: 34200000,
    category_id: 'cartes',
    category_name: 'Cartes Géologiques',
    program_id: 'geomine',
    program_name: 'Géomine',
    semester_id: 's5',
    semester_name: 'Semestre 5',
    download_count: 1420,
    year: 2024,
    created_at: '2024-02-10',
  },
  {
    id: 'res-3',
    title: 'Carte Géologique d’Aleg au 1/200 000 (Feuille ND-28-XX)',
    title_ar: 'الخريطة الجيولوجية لألاك مقياس 1/200 000',
    description:
      'Zone de transition entre les Mauritanides et le bassin sédimentaire côtier mauritanien.',
    file_type: 'image/jpeg',
    file_size: 31800000,
    category_id: 'cartes',
    category_name: 'Cartes Géologiques',
    program_id: 'geosciences-s5-s6',
    program_name: 'Géosciences',
    semester_id: 's6',
    semester_name: 'Semestre 6',
    download_count: 980,
    year: 2023,
    created_at: '2024-01-15',
  },
  {
    id: 'res-4',
    title: 'Support Diaporama : Cristallographie géométrique et systèmes cristallins',
    title_ar: 'عرض المحاضرة : علم البلورات الهندسي والأنظمة البلورية',
    description:
      'Présentation PPT officielle du cours de BG S1 : indices de Miller, éléments de symétrie et réseaux de Bravais.',
    file_type: 'application/vnd.ms-powerpoint',
    file_size: 15400000,
    category_id: 'ppt',
    category_name: 'Fichiers PPT',
    program_id: 'bg-s1-s2',
    program_name: 'BG (S1-S2)',
    semester_id: 's1',
    semester_name: 'Semestre 1',
    download_count: 670,
    year: 2024,
    created_at: '2024-03-01',
  },
  {
    id: 'res-5',
    title: 'Mémoire de Master : Évolution structurale de la boutonnière d’Amsaga',
    title_ar: 'مذكرة ماستر : التطور البنيوي لنافذة أمساقا بالدرع الريباتي',
    description:
      'Étude pétro-structurale des ceintures de roches vertes archéennes et du complexe granulitique.',
    file_type: 'application/pdf',
    file_size: 26500000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    program_id: 'master2',
    program_name: 'Master 2 Recherche',
    semester_id: 's4',
    semester_name: 'Semestre 4',
    download_count: 530,
    year: 2023,
    created_at: '2023-12-10',
  },
  {
    id: 'res-6',
    title: 'Rapport de stage : Levés géologiques de la série sédimentaire de l’Adrar',
    title_ar: 'تقرير المدرسة الحقلية : الرفع الجيولوجي لتتابعات آدرار الرسوبية',
    description:
      'Compte-rendu d’excursion géologique FST Nouakchott-Atar-Chinguetti avec coupes lithostratigraphiques.',
    file_type: 'application/pdf',
    file_size: 21200000,
    category_id: 'terrain',
    category_name: 'École de terrain',
    program_id: 'geologie-s3-s4',
    program_name: 'Licence 2 Géologie',
    semester_id: 's4',
    semester_name: 'Semestre 4',
    download_count: 780,
    year: 2024,
    created_at: '2024-02-28',
  },
  {
    id: 'res-7',
    title: 'Tutoriel QGIS 3 : Numérisation des linéaments tectoniques et failles',
    title_ar: 'دليل تدريبي QGIS : رقمنة الفوالق والانكسارات التكتونية',
    description:
      'Guide pratique avec données d’exercices pour les étudiants en génie minier et géologie.',
    file_type: 'application/pdf',
    file_size: 18400000,
    category_id: 'geoformation',
    category_name: 'GeoFormation',
    program_id: 'geomine',
    program_name: 'Géomine',
    semester_id: 's5',
    semester_name: 'Semestre 5',
    download_count: 1120,
    year: 2023,
    created_at: '2023-11-20',
  },
  {
    id: 'res-8',
    title: 'Gîtologie des Minéralisations Aurifères de Tasiast et Tijirit',
    title_ar: 'مكامن الذهب في تازيازت وتيجيريت - دراسة جيتولوجية',
    description:
      'Thèse de doctorat soutenue à l’Université de Nouakchott en collaboration avec les compagnies minières.',
    file_type: 'application/pdf',
    file_size: 48900000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    program_id: 'geomine',
    program_name: 'Géomine',
    semester_id: 's6',
    semester_name: 'Semestre 6',
    download_count: 1650,
    year: 2024,
    created_at: '2024-01-05',
  },
]

function SearchPageContent() {
  const params = useParams()
  const searchParams = useSearchParams()

  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [query, setQuery] = React.useState('')
  const [selectedCategory, setSelectedCategory] = React.useState('all')
  const [selectedFormat, setSelectedFormat] = React.useState('all')
  const [selectedProgram, setSelectedProgram] = React.useState('all')
  const [sortBy, setSortBy] = React.useState<'relevance' | 'downloads' | 'date'>('relevance')
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false)

  const [liveResults, setLiveResults] = React.useState<any[] | null>(null)
  const [isSearchingApi, setIsSearchingApi] = React.useState(false)

  // Sync state whenever URL searchParams change
  React.useEffect(() => {
    const qParam = searchParams?.get('q') || ''
    const rawCat = searchParams?.get('category')
    const rawProg = searchParams?.get('program')
    const fmtParam = searchParams?.get('format') || 'all'
    const sortParam = searchParams?.get('sort')

    setQuery(qParam)
    if (rawCat && FORMATION_SLUGS.has(rawCat)) {
      setSelectedCategory('all')
      setSelectedProgram(rawCat)
    } else {
      setSelectedCategory(normalizeCategorySlug(rawCat))
      setSelectedProgram(rawProg || 'all')
    }
    setSelectedFormat(fmtParam)
    if (sortParam === 'downloads' || sortParam === 'popular') {
      setSortBy('downloads')
    } else if (sortParam === 'date' || sortParam === 'recent') {
      setSortBy('date')
    } else {
      setSortBy('relevance')
    }
  }, [searchParams])

  // Query live /api/search with graceful fallback to local catalog when API returns no rows / unavailable
  React.useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setIsSearchingApi(true)
      try {
        const sp = new URLSearchParams()
        if (query.trim()) sp.set('q', query.trim())
        if (selectedCategory !== 'all') sp.set('category', selectedCategory)
        if (selectedProgram !== 'all') sp.set('program', selectedProgram)
        if (selectedFormat !== 'all') sp.set('format', selectedFormat)
        if (sortBy === 'downloads') sp.set('sort', 'downloads')
        if (sortBy === 'date') sp.set('sort', 'recent')
        sp.set('limit', '24')

        const res = await fetch(`/api/search?${sp.toString()}`, {
          signal: controller.signal,
        })
        if (controller.signal.aborted) return

        if (res.ok) {
          const json = await res.json()
          if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
            setLiveResults(
              json.data.map((d: any) => ({
                ...d,
                category_name: isAr
                  ? d.category?.name_ar || d.category?.name_fr
                  : d.category?.name_fr,
              }))
            )
            return
          }
        }
        setLiveResults(null)
      } catch (err: any) {
        if (err?.name === 'AbortError') return
        setLiveResults(null)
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
  }, [query, selectedCategory, selectedProgram, selectedFormat, sortBy, isAr])

  const localResults = React.useMemo(() => {
    return ALL_CATALOG.filter((item) => {
      const q = query.toLowerCase().trim()
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.title_ar && item.title_ar.toLowerCase().includes(q)) ||
        item.description.toLowerCase().includes(q)

      const matchesCat =
        selectedCategory === 'all' || item.category_id === selectedCategory
      const matchesFormat =
        selectedFormat === 'all' ||
        (selectedFormat === 'pdf' && item.file_type?.includes('pdf')) ||
        (selectedFormat === 'ppt' && item.file_type?.includes('powerpoint')) ||
        (selectedFormat === 'map' &&
          (item.file_type?.includes('image') || item.category_id === 'cartes'))
      const matchesProgram =
        selectedProgram === 'all' || item.program_id === selectedProgram

      return matchesQuery && matchesCat && matchesFormat && matchesProgram
    }).sort((a, b) => {
      if (sortBy === 'downloads') {
        return (b.download_count || 0) - (a.download_count || 0)
      }
      if (sortBy === 'date') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }
      return 0
    })
  }, [query, selectedCategory, selectedFormat, selectedProgram, sortBy])

  const results = liveResults ?? localResults

  const handleResetFilters = () => {
    setQuery('')
    setSelectedCategory('all')
    setSelectedFormat('all')
    setSelectedProgram('all')
    setSortBy('relevance')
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
              ? 'ابحث عبر كافة الكتب، الخرائط، عروض المحاضرات، الأطروحات وتكوينات نظم المعلومات الجغرافية.'
              : 'Filtrez par cycle universitaire, format de fichier et mot-clé.'}
          </p>

          <div className="relative pt-2">
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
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
                onClick={() => setQuery('')}
                aria-label={isAr ? 'مسح البحث' : 'Effacer la recherche'}
                className="absolute end-4 top-5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Toolbar: Stats & Sort */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-sm font-semibold text-foreground">
            {results.length} {isAr ? 'مستند مطابق' : 'ressource(s) trouvée(s)'}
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

          <div className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs bg-card">
            <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="search-sort" className="text-muted-foreground">
              {isAr ? 'الترتيب :' : 'Trier :'}
            </label>
            <select
              id="search-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent font-medium text-foreground outline-none cursor-pointer"
            >
              <option value="relevance">{isAr ? 'الافتراضي' : 'Pertinence'}</option>
              <option value="downloads">{isAr ? 'الأكثر تحميلاً' : 'Téléchargements'}</option>
              <option value="date">{isAr ? 'الأحدث' : 'Date d’ajout'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4 items-start">
        {/* SIDEBAR FILTERS */}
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
            {(selectedCategory !== 'all' ||
              selectedFormat !== 'all' ||
              selectedProgram !== 'all' ||
              query) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs text-geo-600 hover:underline dark:text-geo-400 font-medium"
              >
                {isAr ? 'تفريغ' : 'Réinitialiser'}
              </button>
            )}
          </div>

          {/* Categories */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'القسم' : 'Rubrique'}</span>
            </h4>
            <div className="space-y-1 text-xs">
              {[
                { id: 'all', fr: 'Toutes les rubriques', ar: 'كافة الأقسام' },
                { id: 'livres', fr: 'Livres', ar: 'كتب ومراجع' },
                { id: 'cartes', fr: 'Cartes Géologiques', ar: 'خرائط جيولوجية' },
                { id: 'ppt', fr: 'Fichiers PPT', ar: 'عروض PowerPoint' },
                { id: 'recherches', fr: 'Recherches & Thèses', ar: 'أبحاث وأطروحات' },
                { id: 'terrain', fr: 'École de terrain', ar: 'مدرسة حقلية' },
                { id: 'geoformation', fr: 'GeoFormation (SIG)', ar: 'تكوينات SIG' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    'flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-start transition-colors font-medium',
                    selectedCategory === cat.id
                      ? 'bg-geo-50 text-geo-800 dark:bg-geo-950 dark:text-geo-200 font-bold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span>{isAr ? cat.ar : cat.fr}</span>
                  {selectedCategory === cat.id && (
                    <Check className="h-3 w-3 text-geo-600 shrink-0" aria-hidden="true" />
                  )}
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
                { id: 'map', fr: 'Cartes & Images', ar: 'خرائط وصور عالية الدقة' },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setSelectedFormat(fmt.id)}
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

          {/* Academic program */}
          <div className="space-y-2 border-t border-border pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'التكوين الجامعي' : 'Formation'}</span>
            </h4>
            <div className="space-y-1 text-xs">
              {[
                { id: 'all', fr: 'Toutes les filières', ar: 'كافة المسارات' },
                { id: 'bg-s1-s2', fr: 'BG (S1 - S2)', ar: 'بيولوجيا وجيولوجيا' },
                { id: 'geologie-s3-s4', fr: 'Géologie (S3 - S4)', ar: 'جيولوجيا عامة' },
                { id: 'geosciences-s5-s6', fr: 'Géosciences (S5 - S6)', ar: 'جيوعلوم وبيئة' },
                { id: 'geomine', fr: 'Géomine (S5 - S6)', ar: 'هندسة المناجم' },
                { id: 'master1', fr: 'Master 1', ar: 'ماستر 1' },
                { id: 'master2', fr: 'Master 2', ar: 'ماستر 2' },
              ].map((prog) => (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => setSelectedProgram(prog.id)}
                  className={cn(
                    'flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-start transition-colors font-medium',
                    selectedProgram === prog.id
                      ? 'bg-earth-50 text-earth-800 dark:bg-earth-950 dark:text-earth-200 font-bold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span>{isAr ? prog.ar : prog.fr}</span>
                  {selectedProgram === prog.id && (
                    <Check className="h-3 w-3 text-earth-600 shrink-0" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* RESULTS GRID */}
        <div className="lg:col-span-3">
          {results.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((doc) => (
                <DocumentCard key={doc.id} document={doc} locale={locale} />
              ))}
            </div>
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
