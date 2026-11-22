'use client'

import * as React from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  Search,
  X,
  Filter,
  FileText,
  Presentation,
  Map,
  ArrowRight,
  Layers,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

interface Suggestion {
  id: string
  title: string
  title_ar?: string
  category: string
  format: 'pdf' | 'ppt' | 'doc' | 'map'
  date: string
}

const SAMPLE_SUGGESTIONS: Suggestion[] = [
  {
    id: '1',
    title: 'Géologie Générale - Principes et Fondements',
    title_ar: 'الجيولوجيا العامة - المبادئ والأسس',
    category: 'bg-s1-s2',
    format: 'pdf',
    date: '2024-03-15',
  },
  {
    id: '2',
    title: 'Cartographie géologique de la dorsale Reguibat',
    title_ar: 'الخرائط الجيولوجية لسلسلة الركيبات',
    category: 'cartes',
    format: 'map',
    date: '2024-02-10',
  },
  {
    id: '3',
    title: 'Pétrologie magmatique et métamorphique S3',
    title_ar: 'علم الصخور الصهارية والمتحولة',
    category: 'geologie-s3-s4',
    format: 'ppt',
    date: '2024-01-20',
  },
  {
    id: '4',
    title: 'Télédétection et SIG appliqués aux ressources minières',
    title_ar: 'الاستشعار عن بعد ونظم المعلومات الجغرافية',
    category: 'geomine',
    format: 'pdf',
    date: '2023-11-05',
  },
  {
    id: '5',
    title: 'Hydrogéologie du bassin sédimentaire côtier mauritanien',
    title_ar: 'الهيدروجيولوجيا للحوض الرسوبي الساحلي الموريتاني',
    category: 'recherches',
    format: 'pdf',
    date: '2023-12-14',
  },
]

const PROGRAM_SLUGS = new Set([
  'bg-s1-s2',
  'geologie-s3-s4',
  'geosciences-s5-s6',
  'geomine',
  'master1',
  'master2',
])

interface SearchBarProps {
  className?: string
  variant?: 'hero' | 'compact' | 'overlay'
  onClose?: () => void
  locale?: string
}

export function SearchBar({
  className,
  variant = 'hero',
  onClose,
  locale = 'fr',
}: SearchBarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const isAr = locale === 'ar' || pathname === '/ar' || pathname?.startsWith('/ar/')

  const [query, setQuery] = React.useState('')
  const [selectedCategory, setSelectedCategory] = React.useState('all')
  const [selectedFormat, setSelectedFormat] = React.useState('all')
  const [showFilters, setShowFilters] = React.useState(false)
  const [isFocused, setIsFocused] = React.useState(false)
  const [suggestions, setSuggestions] = React.useState<Suggestion[]>([])
  const [activeIndex, setActiveIndex] = React.useState(-1)

  const searchContainerRef = React.useRef<HTMLDivElement>(null)
  const listboxId = React.useId()

  // Debounced search suggestions
  React.useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([])
      setActiveIndex(-1)
      return
    }

    const timer = setTimeout(() => {
      const q = query.toLowerCase()
      const filtered = SAMPLE_SUGGESTIONS.filter((s) => {
        const matchesQuery =
          s.title.toLowerCase().includes(q) ||
          (s.title_ar && s.title_ar.includes(q))
        const matchesCat =
          selectedCategory === 'all' ||
          s.category === selectedCategory ||
          (selectedCategory === 'fichiers-ppt' && s.format === 'ppt')
        const matchesFormat =
          selectedFormat === 'all' || s.format === selectedFormat
        return matchesQuery && matchesCat && matchesFormat
      })
      setSuggestions(filtered)
      setActiveIndex(-1)
    }, 200)

    return () => clearTimeout(timer)
  }, [query, selectedCategory, selectedFormat])

  // Click outside to close dropdown
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const searchBasePath = isAr ? '/ar/recherche' : '/recherche'
  const documentsBasePath = isAr ? '/ar/documents' : '/documents'

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!query.trim() && selectedCategory === 'all' && selectedFormat === 'all') return

    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (selectedCategory !== 'all') {
      if (PROGRAM_SLUGS.has(selectedCategory)) {
        params.set('program', selectedCategory)
      } else {
        params.set('category', selectedCategory === 'fichiers-ppt' ? 'ppt' : selectedCategory)
      }
    }
    if (selectedFormat !== 'all') params.set('format', selectedFormat)

    setIsFocused(false)
    if (onClose) onClose()
    router.push(`${searchBasePath}?${params.toString()}`)
  }

  const handleSuggestionClick = (item: Suggestion) => {
    setIsFocused(false)
    if (onClose) onClose()
    router.push(`${documentsBasePath}/${item.id}`)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isFocused) return

    if (e.key === 'Escape') {
      setIsFocused(false)
      setActiveIndex(-1)
      return
    }

    if (suggestions.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault()
      handleSuggestionClick(suggestions[activeIndex])
    }
  }

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'ppt':
        return <Presentation className="h-4 w-4 text-orange-500" aria-hidden="true" />
      case 'map':
        return <Map className="h-4 w-4 text-emerald-600" aria-hidden="true" />
      default:
        return <FileText className="h-4 w-4 text-geo-600" aria-hidden="true" />
    }
  }

  const showDropdown = isFocused && (suggestions.length > 0 || query.trim().length >= 2)

  return (
    <div ref={searchContainerRef} className={cn('relative w-full', className)}>
      <form onSubmit={handleSearchSubmit} className="relative w-full" role="search">
        <div
          className={cn(
            'flex items-center gap-1 rounded-2xl border bg-background/95 backdrop-blur-md shadow-sm transition-all duration-300',
            isFocused
              ? 'border-geo-500 ring-4 ring-geo-500/15 shadow-lg'
              : 'border-border/80 hover:border-geo-400',
            variant === 'hero' ? 'p-1.5 sm:p-2.5' : 'p-1.5'
          )}
        >
          <div className="flex items-center justify-center ps-2 pe-1 sm:ps-3 sm:pe-2 text-muted-foreground shrink-0">
            <Search
              className={cn(
                'transition-colors',
                isFocused ? 'text-geo-600 dark:text-geo-400' : 'text-muted-foreground',
                variant === 'hero' ? 'h-5 w-5 sm:h-6 sm:w-6' : 'h-4 w-4 sm:h-5 sm:w-5'
              )}
              aria-hidden="true"
            />
          </div>

          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-expanded={showDropdown}
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-activedescendant={
              activeIndex >= 0 && suggestions[activeIndex]
                ? `${listboxId}-opt-${suggestions[activeIndex].id}`
                : undefined
            }
            aria-label={
              isAr
                ? 'البحث في المستودع الجيولوجي'
                : 'Rechercher une ressource géoscientifique'
            }
            placeholder={
              isAr
                ? 'ابحث عن كتب، دورات، خرائط، أبحاث...'
                : 'Rechercher un livre, cours, carte...'
            }
            className="flex-1 min-w-0 border-0 bg-transparent px-1.5 sm:px-2 text-foreground shadow-none placeholder:text-muted-foreground/80 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm sm:text-base"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setSuggestions([])
                setActiveIndex(-1)
              }}
              aria-label={isAr ? 'مسح البحث' : 'Effacer la recherche'}
              className="p-1.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors me-0.5 shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {variant === 'hero' && (
            <Button
              type="button"
              variant={showFilters ? 'geo' : 'outline'}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
              aria-label={isAr ? 'خيارات الفلترة' : 'Afficher les filtres'}
              className="inline-flex items-center gap-1.5 rounded-xl border-border px-2.5 sm:px-3 me-0.5 sm:me-1 shrink-0 h-9"
            >
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isAr ? 'فلترة' : 'Filtres'}</span>
              {(selectedCategory !== 'all' || selectedFormat !== 'all') && (
                <span className="h-2 w-2 rounded-full bg-earth-500" aria-hidden="true" />
              )}
            </Button>
          )}

          <Button
            type="submit"
            variant="geo"
            size={variant === 'hero' ? 'default' : 'sm'}
            className="rounded-xl px-3 sm:px-5 font-medium transition-transform active:scale-95 shrink-0 h-9 sm:h-10 text-xs sm:text-sm"
          >
            {isAr ? 'بحث' : 'Explorer'}
          </Button>
        </div>
      </form>

      {/* Hero Collapsible Filters Bar */}
      {variant === 'hero' && showFilters && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card/95 p-3 shadow-md backdrop-blur-md animate-in fade-in-50 slide-in-from-top-1 text-start">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1 me-1">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />{' '}
            {isAr ? 'التصنيف :' : 'Rubrique :'}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', fr: 'Tous', ar: 'الكل' },
              { id: 'livres', fr: 'Livres', ar: 'كتب' },
              { id: 'bg-s1-s2', fr: 'BG (S1-S2)', ar: 'بيولوجيا جيولوجيا' },
              { id: 'geologie-s3-s4', fr: 'Géologie (S3-S4)', ar: 'جيولوجيا' },
              { id: 'geomine', fr: 'Géomine', ar: 'جيومين' },
              { id: 'cartes', fr: 'Cartes', ar: 'خرائط' },
              { id: 'ppt', fr: 'Présentations PPT', ar: 'عروض' },
              { id: 'terrain', fr: 'École de terrain', ar: 'المدرسة الحقلية' },
              { id: 'geoformation', fr: 'GeoFormation', ar: 'تكوينات SIG' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all',
                  selectedCategory === cat.id
                    ? 'bg-geo-700 text-white dark:bg-geo-600 shadow-sm'
                    : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {isAr ? cat.ar : cat.fr}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-border mx-1 hidden sm:block" aria-hidden="true" />

          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1 me-1">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />{' '}
            {isAr ? 'الصيغة :' : 'Format :'}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', fr: 'Tous formats', ar: 'جميع الصيغ' },
              { id: 'pdf', fr: 'PDF', ar: 'PDF' },
              { id: 'ppt', fr: 'PowerPoint', ar: 'PowerPoint' },
              { id: 'map', fr: 'Cartes', ar: 'خرائط' },
            ].map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setSelectedFormat(fmt.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all',
                  selectedFormat === fmt.id
                    ? 'bg-mineral-700 text-white shadow-sm'
                    : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {isAr ? fmt.ar : fmt.fr}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Real-time suggestions dropdown */}
      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-popover/95 shadow-2xl backdrop-blur-md"
        >
          {suggestions.length > 0 ? (
            <div className="py-2">
              <div className="flex items-center justify-between px-4 py-1.5 text-xs font-semibold text-muted-foreground">
                <span>{isAr ? 'اقتراحات سريعة' : 'Suggestions instantanées'}</span>
                <span>
                  {suggestions.length} {isAr ? 'نتائج' : 'résultats'}
                </span>
              </div>
              <div className="divide-y divide-border/40">
                {suggestions.map((item, idx) => (
                  <button
                    key={item.id}
                    id={`${listboxId}-opt-${item.id}`}
                    role="option"
                    aria-selected={idx === activeIndex}
                    type="button"
                    onMouseDown={() => handleSuggestionClick(item)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 px-4 py-3 text-start transition-colors hover:bg-accent/60 group',
                      idx === activeIndex && 'bg-accent/80'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-geo-50 text-geo-700 dark:bg-geo-950/60 dark:text-geo-300">
                        {getFormatIcon(item.format)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate group-hover:text-geo-600 dark:group-hover:text-geo-400">
                          {isAr && item.title_ar ? item.title_ar : item.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                          <span className="capitalize">{item.category}</span>
                          <span aria-hidden="true">•</span>
                          <span className="uppercase font-mono text-[10px]">{item.format}</span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>

              <div className="border-t border-border px-4 py-2.5 bg-muted/30">
                <button
                  type="button"
                  onMouseDown={() => handleSearchSubmit()}
                  className="flex items-center justify-center gap-2 w-full text-xs font-medium text-geo-600 dark:text-geo-400 hover:underline"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isAr
                      ? `عرض كافة النتائج لـ "${query}"`
                      : `Voir tous les résultats pour "${query}"`}
                  </span>
                </button>
              </div>
            </div>
          ) : query.trim().length >= 2 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              <p>
                {isAr
                  ? `لا توجد نتائج مطابقة لـ "${query}"`
                  : `Aucun document correspondant à "${query}"`}
              </p>
              <Button
                variant="link"
                size="sm"
                onClick={() => handleSearchSubmit()}
                className="mt-2 text-geo-600"
              >
                {isAr ? 'البحث على أي حال' : 'Rechercher quand même'}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
