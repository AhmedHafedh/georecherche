'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import {
  BookOpen,
  Filter,
  Search,
  ArrowUpDown,
  GraduationCap,
  FileText,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'

const BOOKS_CATALOG = [
  {
    id: 'liv-1',
    title: 'Pétrologie Magmatique et Métamorphique : Processus et Équilibres',
    title_ar: 'علم الصخور الصهارية والمتحولة : التفاعلات والتوازنات',
    description:
      'Manuel fondamental de pétrologie couvrant la cristallisation fractionnée, les diagrammes de phase ternaires et les séries magmatiques.',
    description_ar:
      'المرجع الأكاديمي الشامل في التبلور التجزيئي وسلاسل الصهارة ومخططات التوازن المعدني.',
    file_type: 'application/pdf',
    file_size: 38500000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'Licence Géologie',
    semester_name: 'Semestre 3 & 4',
    download_count: 845,
    view_count: 2140,
    year: 2023,
    level: 'L2',
    created_at: '2024-03-12',
  },
  {
    id: 'liv-2',
    title: 'Sédimentologie et Environnements de Dépôt Sahariens',
    title_ar: 'علم الترسيب والبيئات الترسيبية الصحراوية',
    description:
      'Analyse des faciès terrigènes, carbonates et évaporites. Étude de cas sur les bassins de Taoudeni et du Sahara occidental.',
    description_ar:
      'دراسة سحنات الترسيب الفتاتي والكربوني مع تطبيقات على حوض تاودني والصحراء الكبرى.',
    file_type: 'application/pdf',
    file_size: 44200000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'Licence Géosciences',
    semester_name: 'Semestre 5',
    download_count: 960,
    view_count: 2890,
    year: 2022,
    level: 'L3',
    created_at: '2024-02-18',
  },
  {
    id: 'liv-3',
    title: 'Tectonique Globale et Déformation Crustale',
    title_ar: 'التكتونيات العامة وتشوهات القشرة الأرضية',
    description:
      'Mécanique des failles, plissement, cinématique des plaques et orogenèses panafricaines et hercyniennes.',
    description_ar: 'ميكانيكا الصدوع والطي وحركية الصفائح وبناء السلاسل الجبلية القديمة.',
    file_type: 'application/pdf',
    file_size: 29800000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'Licence Géologie',
    semester_name: 'Semestre 4',
    download_count: 730,
    view_count: 1820,
    year: 2021,
    level: 'L2',
    created_at: '2024-01-25',
  },
  {
    id: 'liv-4',
    title: 'Gîtologie et Métallogénie des Gisements Minéraux',
    title_ar: 'علم المكامن وميتالوجينيا الرواسب المعدنية',
    description:
      'Processus hydrothermaux, magmatiques et sédimentaires de concentration des métaux précieux et de base (Or, Cuivre, Fer, Terres Rares).',
    description_ar:
      'آليات تركيز المعادن الثمينة والصناعية (ذهب، نحاس، حديد) في سياق الدرع الإفريقي.',
    file_type: 'application/pdf',
    file_size: 52100000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'Géomine',
    semester_name: 'Semestre 6',
    download_count: 1420,
    view_count: 4100,
    year: 2024,
    level: 'L3',
    created_at: '2024-04-02',
  },
  {
    id: 'liv-5',
    title: 'Atlas Pratique de Minéralogie Optique en Lame Mince',
    title_ar: 'أطلس عملي لعلم المعادن البصري في الشرائح الرقيقة',
    description:
      'Photographies couleur et critères diagnostiques des silicates, carbonates et minéraux d’altération au microscope polarisant.',
    description_ar: 'دليل تصويري كامل للتعرف على المعادن الصخرية تحت الضوء المستقطب والمستعرض.',
    file_type: 'application/pdf',
    file_size: 61000000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'BG & Géologie',
    semester_name: 'Semestre 2 & 3',
    download_count: 1890,
    view_count: 5300,
    year: 2023,
    level: 'L1',
    created_at: '2024-02-01',
  },
  {
    id: 'liv-6',
    title: 'Hydrogéologie des Milieux Fracturés et Zonations Arides',
    title_ar: 'هيدروجيولوجيا الأوساط المتشققة والمناطق الجافة',
    description:
      'Prospection des aquifères discontinus, pompages d’essai, piézométrie et chimie des eaux souterraines en Mauritanie.',
    description_ar:
      'طرق استكشاف المياه الجوفية في الصخور الصلبة وتفسير ضخ التجارب ونوعية المياه.',
    file_type: 'application/pdf',
    file_size: 27500000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'Master Géosciences',
    semester_name: 'Master 1',
    download_count: 610,
    view_count: 1670,
    year: 2022,
    level: 'M1',
    created_at: '2023-11-14',
  },
  {
    id: 'liv-7',
    title: 'Géochimie Fondamentale et Appliquée à l’Exploration',
    title_ar: 'الجيوكيمياء الأساسية والتطبيقية في التنقيب المعدني',
    description:
      'Dispersion secondaire dans les régolithes désertiques, anomalies de sols et méthodes analytiques ICP-MS.',
    description_ar:
      'تشتت العناصر في التربة الصحراوية وطرق التحليل الكيميائي للكشف عن الشذوذات المنجمية.',
    file_type: 'application/pdf',
    file_size: 34000000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'Géomine',
    semester_name: 'Master 1 & 2',
    download_count: 520,
    view_count: 1380,
    year: 2023,
    level: 'M2',
    created_at: '2023-12-08',
  },
  {
    id: 'liv-8',
    title: 'Géologie Générale : Cristallographie et Terre Interne',
    title_ar: 'الجيولوجيا العامة : علم البلورات وبنية الأرض',
    description:
      'Cours de base complet avec exercices résolus pour les étudiants débutants en première année.',
    description_ar: 'دروس وتمارين محلولة في النظم البلورية والفيزياء الأرضية لطلاب السنة الأولى.',
    file_type: 'application/pdf',
    file_size: 19500000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'BG S1-S2',
    semester_name: 'Semestre 1',
    download_count: 1150,
    view_count: 3200,
    year: 2024,
    level: 'L1',
    created_at: '2024-01-10',
  },
  {
    id: 'liv-9',
    title: 'Stratigraphie Sismique et Diagraphies de Sondage Pétrolier',
    title_ar: 'علم الطبقات الزلزالي والتسجيلات الجيوفيزيائية للآبار',
    description:
      'Interprétation des profils de réflexion 2D/3D et logs de porosité/résistivité dans la marge côtière atlantique.',
    description_ar:
      'تفسير المسوحات الزلزالية وتسجيلات الآبار في الحوض الرسوبي الساحلي الموريتاني.',
    file_type: 'application/pdf',
    file_size: 48000000,
    category_id: 'livres',
    category_name: 'Livres',
    program_name: 'Master Géologie',
    semester_name: 'Master 2',
    download_count: 480,
    view_count: 1220,
    year: 2023,
    level: 'M2',
    created_at: '2023-10-30',
  },
]

function LivresContent() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [searchTerm, setSearchTerm] = React.useState('')
  const [selectedLevel, setSelectedLevel] = React.useState('all')
  const [sortBy, setSortBy] = React.useState<'downloads' | 'date' | 'title'>('downloads')
  const [currentPage, setCurrentPage] = React.useState(1)
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false)

  const itemsPerPage = 6

  const filteredBooks = React.useMemo(() => {
    return BOOKS_CATALOG.filter((book) => {
      const q = searchTerm.toLowerCase().trim()
      const matchesSearch =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.title_ar?.toLowerCase().includes(q) ||
        book.description.toLowerCase().includes(q) ||
        book.description_ar?.toLowerCase().includes(q)

      const matchesLevel = selectedLevel === 'all' || book.level === selectedLevel

      return matchesSearch && matchesLevel
    }).sort((a, b) => {
      if (sortBy === 'downloads') {
        return (b.download_count || 0) - (a.download_count || 0)
      }
      if (sortBy === 'date') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title)
      }
      return 0
    })
  }, [searchTerm, selectedLevel, sortBy])

  const totalPages = Math.ceil(filteredBooks.length / itemsPerPage) || 1
  const paginatedBooks = filteredBooks.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedLevel('all')
    setSortBy('downloads')
    setCurrentPage(1)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* 1. CATEGORY HERO HEADER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-geo-950 via-slate-900 to-mineral-950 border border-border/80 p-8 sm:p-12 text-white shadow-xl">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-geo-500/20 border border-geo-400/30 px-3 py-1 text-xs font-semibold text-geo-300">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'المستودع المرجعي' : 'Section Bibliothèque'}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              {isAr ? 'الكتب والمراجع الأكاديمية' : 'Livres & Manuels de Référence'}
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              {isAr
                ? 'استعرض وقم بتحميل أكثر من 30 مرجعاً أساسياً في علم الصخور، الترسيب، الجيولوجيا البنيوية، التعدين وعلم البلورات.'
                : 'Consultez et téléchargez les ouvrages majeurs couvrant l’ensemble du cursus géologique universitaire de Nouakchott.'}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 text-xs text-slate-300">
            <Badge
              variant="outline"
              className="border-geo-400/40 text-geo-200 bg-geo-950/60 px-3 py-1 text-xs font-mono"
            >
              {filteredBooks.length} {isAr ? 'مستند متاح' : 'ouvrages répertoriés'}
            </Badge>
            <span>{isAr ? 'جامعة نواكشوط • كلية العلوم' : 'Université de Nouakchott • FST'}</span>
          </div>
        </div>
      </div>

      {/* 2. SEARCH & CONTROLS TOOLBAR */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
            aria-label={isAr ? 'ابحث في كتب الجيولوجيا' : 'Filtrer les livres'}
            placeholder={
              isAr
                ? 'ابحث بالعنوان أو الموضوع في كتب الجيولوجيا...'
                : 'Filtrer par titre, auteur, matière...'
            }
            className="ps-10 pe-9 h-10 rounded-xl"
          />
          <Search
            className="absolute start-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label={isAr ? 'مسح البحث' : 'Effacer la recherche'}
              className="absolute end-3 top-3 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            aria-expanded={mobileFiltersOpen}
            className="lg:hidden rounded-xl border-border flex items-center gap-1.5"
          >
            <SlidersHorizontal className="h-4 w-4 text-geo-600" aria-hidden="true" />
            <span>{isAr ? 'الفلاتر' : 'Filtres'}</span>
            {selectedLevel !== 'all' && <span className="h-2 w-2 rounded-full bg-geo-600" />}
          </Button>

          <div className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs bg-background">
            <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="livres-sort" className="text-muted-foreground hidden sm:inline">
              {isAr ? 'الترتيب :' : 'Trier par :'}
            </label>
            <select
              id="livres-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent font-medium text-foreground outline-none cursor-pointer text-xs"
            >
              <option value="downloads">{isAr ? 'الأكثر تحميلاً' : 'Téléchargements'}</option>
              <option value="date">{isAr ? 'الأحدث تاريخاً' : 'Date d’ajout'}</option>
              <option value="title">{isAr ? 'أبجدياً (A-Z)' : 'Titre (A-Z)'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. MAIN CONTENT */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4 items-start">
        <aside
          className={cn(
            'lg:block rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6',
            mobileFiltersOpen ? 'block' : 'hidden'
          )}
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Filter className="h-4 w-4 text-geo-600" aria-hidden="true" />
              <span>{isAr ? 'تصفية النتائج' : 'Filtres'}</span>
            </h2>
            {(selectedLevel !== 'all' || searchTerm) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs text-geo-600 hover:underline dark:text-geo-400 font-medium"
              >
                {isAr ? 'إعادة ضبط' : 'Réinitialiser'}
              </button>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'المستوى الدراسي' : 'Cycle d’Étude'}</span>
            </h3>
            <div className="space-y-1.5 text-sm">
              {[
                { id: 'all', fr: 'Tous les niveaux', ar: 'جميع المستويات' },
                { id: 'L1', fr: 'Licence 1 (BG)', ar: 'السنة الأولى (L1)' },
                { id: 'L2', fr: 'Licence 2 (Géologie)', ar: 'السنة الثانية (L2)' },
                { id: 'L3', fr: 'Licence 3 (Géomine / Géosciences)', ar: 'السنة الثالثة (L3)' },
                { id: 'M1', fr: 'Master 1', ar: 'ماستر 1' },
                { id: 'M2', fr: 'Master 2 / Recherche', ar: 'ماستر 2 وبحوث' },
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => {
                    setSelectedLevel(lvl.id)
                    setCurrentPage(1)
                  }}
                  className={cn(
                    'flex items-center justify-between w-full px-3 py-2 rounded-xl text-start transition-colors text-xs font-medium',
                    selectedLevel === lvl.id
                      ? 'bg-geo-50 text-geo-800 dark:bg-geo-950 dark:text-geo-200 font-bold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span>{isAr ? lvl.ar : lvl.fr}</span>
                  {selectedLevel === lvl.id && (
                    <Check className="h-3.5 w-3.5 text-geo-600 shrink-0" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'الصيغة المتاحة' : 'Format'}</span>
            </h3>
            <div className="flex items-center gap-2">
              <Badge variant="pdf" className="font-mono text-xs">
                PDF (100%)
              </Badge>
              <span className="text-xs text-muted-foreground">
                {isAr ? 'نص كامل' : 'Texte intégral'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-geo-200 dark:border-geo-900 bg-geo-50/50 dark:bg-geo-950/40 p-4 text-xs space-y-2">
            <p className="font-bold text-geo-900 dark:text-geo-200 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-geo-600" aria-hidden="true" />
              <span>{isAr ? 'إرشادات التحميل' : 'Usage académique'}</span>
            </p>
            <p className="text-muted-foreground leading-relaxed">
              {isAr
                ? 'جميع المراجع موجهة حصراً للدراسة الشخصية وإنجاز البحوث الميدانية لطلاب جامعة نواكشوط.'
                : 'Les livres sont mis à disposition pour les besoins exclusifs de l’enseignement supérieur et de la recherche.'}
            </p>
          </div>
        </aside>

        <div className="lg:col-span-3 space-y-8">
          {paginatedBooks.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedBooks.map((book) => (
                <DocumentCard key={book.id} document={book} locale={locale} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-border p-12 text-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted mx-auto text-muted-foreground">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-foreground">
                {isAr ? 'لم يتم العثور على مراجع مطابقة' : 'Aucun livre trouvé'}
              </h2>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {isAr
                  ? 'جرب تغيير معايير البحث أو إعادة ضبط فلاتر المستوى الدراسي.'
                  : 'Essayez de modifier votre mot-clé de recherche ou réinitialisez les filtres sélectionnés.'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="rounded-xl"
              >
                {isAr ? 'إعادة ضبط كل الفلاتر' : 'Réinitialiser les filtres'}
              </Button>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/80 pt-6">
              <div className="text-xs text-muted-foreground font-medium">
                {isAr
                  ? `عرض الصفحة ${currentPage} من أصل ${totalPages}`
                  : `Page ${currentPage} sur ${totalPages}`}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="rounded-xl h-9 px-3 gap-1"
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  <span className="hidden sm:inline">{isAr ? 'السابق' : 'Précédent'}</span>
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setCurrentPage(pageNumber)}
                      aria-current={currentPage === pageNumber ? 'page' : undefined}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-xl text-xs font-semibold transition-colors',
                        currentPage === pageNumber
                          ? 'bg-geo-700 text-white shadow-sm dark:bg-geo-600'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      {pageNumber}
                    </button>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="rounded-xl h-9 px-3 gap-1"
                >
                  <span className="hidden sm:inline">{isAr ? 'التالي' : 'Suivant'}</span>
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function LivresPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-geo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LivresContent />
    </React.Suspense>
  )
}
