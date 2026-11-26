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
  Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useCategories } from '@/hooks/useCategories'

interface Suggestion {
  id: string
  title: string
  title_ar?: string | null
  category_name: string
  format: 'pdf' | 'ppt' | 'doc' | 'map'
}

interface SearchBarProps {
  className?: string
  variant?: 'hero' | 'compact' | 'overlay'
  onClose?: () => void
  locale?: string
}

function inferFormat(fileType?: string | null, fileName?: string | null): Suggestion['format'] {
  const ft = (fileType || '').toLowerCase()
  const fn = (fileName || '').toLowerCase()
  if (ft.includes('presentation') || ft.includes('powerpoint') || fn.endsWith('.ppt') || fn.endsWith('.pptx')) {
    return 'ppt'
  }
  if (ft.includes('image') || fn.endsWith('.jpg') || fn.endsWith('.jpeg') || fn.endsWith('.png')) {
    return 'map'
  }
  if (ft.includes('pdf') || fn.endsWith('.pdf')) {
    return 'pdf'
  }
  return 'doc'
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
  const { categories: liveCategories } = useCategories()

  const [query, setQuery] = React.useState('')
  const [selectedCategory, setSelectedCategory] = React.useState('all')
  const [selectedFormat, setSelectedFormat] = React.useState('all')
  const [showFilters, setShowFilters] = React.useState(false)
  const [isFocused, setIsFocused] = React.useState(false)
  const [suggestions, setSuggestions] = React.useState<Suggestion[]>([])
  const [isLoadingSuggestions, setIsLoadingSuggestions] = React.useState(false)
  const [activeIndex, setActiveIndex] = React.useState(-1)

  const searchContainerRef = React.useRef<HTMLDivElement>(null)
  const listboxId = React.useId()

  // Live debounced suggestions from /api/search
  React.useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([])
      setActiveIndex(-1)
      setIsLoadingSuggestions(false)
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setIsLoadingSuggestions(true)
      try {
        const sp = new URLSearchParams({ q: query.trim(), limit: '5' })
        if (selectedCategory !== 'all') sp.set('category', selectedCategory)
        if (selectedFormat !== 'all') sp.set('format', selectedFormat)

        const res = await fetch(`/api/search?${sp.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (controller.signal.aborted) return

        const json = await res.json().catch(() => ({}))
        if (res.ok && json?.success && Array.isArray(json.data)) {
          setSuggestions(
            json.data.map((doc: Record<string, unknown>) => {
              const cat = doc.category as { name_fr?: string; name_ar?: string } | null | undefined
              return {
                id: String(doc.id),
                title: String(doc.title || ''),
                title_ar: (doc.title_ar as string | null) ?? null,
                category_name: isAr
                  ? cat?.name_ar || cat?.name_fr || 'مستند'
                  : cat?.name_fr || 'Document',
                format: inferFormat(doc.file_type as string | null, doc.file_name as string | null),
              }
            })
          )
        } else {
          setSuggestions([])
        }
        setActiveIndex(-1)
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return
        setSuggestions([])
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingSuggestions(false)
        }
      }
    }, 250)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, selectedCategory, selectedFormat, isAr])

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
      params.set('category', selectedCategory)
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
      if (query.trim().length >= 2) {
        e.preventDefault()
        e.stopPropagation()
      }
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

  const showDropdown = isFocused && query.trim().length >= 2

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

      {/* Hero Collapsible Filters Bar (live categories from DB) */}
      {variant === 'hero' && showFilters && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card/95 p-3 shadow-md backdrop-blur-md animate-in fade-in-50 slide-in-from-top-1 text-start">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1 me-1">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />{' '}
            {isAr ? 'التصنيف :' : 'Rubrique :'}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={cn(
                'rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all',
                selectedCategory === 'all'
                  ? 'bg-geo-700 text-white dark:bg-geo-600 shadow-sm'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {isAr ? 'الكل' : 'Tous'}
            </button>
            {liveCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all',
                  selectedCategory === cat.slug
                    ? 'bg-geo-700 text-white dark:bg-geo-600 shadow-sm'
                    : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {isAr ? cat.name_ar || cat.name_fr : cat.name_fr}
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
              { id: 'image', fr: 'Cartes & Images', ar: 'خرائط وصور' },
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

      {/* Live suggestions dropdown */}
      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-popover/95 shadow-2xl backdrop-blur-md"
        >
          {isLoadingSuggestions ? (
            <div className="p-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-geo-600" aria-hidden="true" />
              <span>{isAr ? 'جاري البحث...' : 'Recherche en cours...'}</span>
            </div>
          ) : suggestions.length > 0 ? (
            <div className="py-2">
              <div className="flex items-center justify-between px-4 py-1.5 text-xs font-semibold text-muted-foreground">
                <span>{isAr ? 'اقتراحات سريعة' : 'Suggestions en direct'}</span>
                <span>
                  {suggestions.length} {isAr ? 'نتائج' : 'résultat(s)'}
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
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSuggestionClick(item)}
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
                          <span>{item.category_name}</span>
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
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSearchSubmit()}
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
          ) : (
            <div className="p-6 text-center text-sm text-muted-foreground">
              <p>
                {isAr
                  ? `لا توجد نتائج مطابقة لـ "${query}"`
                  : `Aucun document correspondant à "${query}"`}
              </p>
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => handleSearchSubmit()}
                className="mt-2 text-geo-600"
              >
                {isAr ? 'البحث في جميع الأقسام' : 'Lancer la recherche globale'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
