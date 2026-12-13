'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Search,
  Menu,
  X,
  Moon,
  Sun,
  Globe,
  ChevronDown,
  BookOpen,
  MapPin,
  Presentation,
  GraduationCap,
  Layers,
  User,
  LogOut,
  Shield,
  FileText,
  Bookmark,
  Download,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useTheme } from '@/components/providers/ThemeProvider'
import { SearchBar } from '@/components/search/SearchBar'
import { useAuth } from '@/hooks/useAuth'
import { useCategories } from '@/hooks/useCategories'
import {
  FORMATION_CATEGORY_SLUGS,
  getCategoryPublicHref,
  getFormationBadgeCode,
} from '@/lib/categories'

interface HeaderUser {
  id: string
  name: string
  email: string
  avatar_url?: string | null
  role?: 'student' | 'admin'
}

interface HeaderProps {
  user?: HeaderUser | null
}

export function Header({ user: propUser }: HeaderProps) {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const { user: authUser, profile, signOut } = useAuth()
  const { categories: liveCategories } = useCategories()

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [formationsOpen, setFormationsOpen] = React.useState(false)
  const [resourcesOpen, setResourcesOpen] = React.useState(false)
  const [searchOverlayOpen, setSearchOverlayOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)

  const isAr = pathname === '/ar' || pathname.startsWith('/ar/')
  const locale = isAr ? 'ar' : 'fr'
  const normalizedPath = pathname.replace(/^\/(fr|ar)(?=\/|$)/, '') || '/'

  const effectiveUser: HeaderUser | null = React.useMemo(() => {
    if (propUser !== undefined) return propUser
    if (!authUser) return null
    return {
      id: authUser.id,
      name:
        profile?.full_name ||
        (authUser.user_metadata?.full_name as string | undefined) ||
        authUser.email?.split('@')[0] ||
        (isAr ? 'طالب' : 'Étudiant'),
      email: authUser.email || '',
      avatar_url: profile?.avatar_url || null,
      role: profile?.role || 'student',
    }
  }, [propUser, authUser, profile, isAr])

  // Detect scroll for dynamic border and elevation
  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close menus on route change
  React.useEffect(() => {
    setMobileMenuOpen(false)
    setSearchOverlayOpen(false)
  }, [pathname])

  // Close mobile menu on Escape key
  React.useEffect(() => {
    if (!mobileMenuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileMenuOpen])

  // Language switch helper compatible with localePrefix: 'as-needed' and NEXT_LOCALE cookie
  const handleLocaleChange = (targetLocale: 'fr' | 'ar') => {
    if (targetLocale === locale) return
    document.cookie = `NEXT_LOCALE=${targetLocale}; path=/; max-age=31536000; samesite=lax`
    const cleanPath = normalizedPath === '/' ? '' : normalizedPath
    const search = typeof window !== 'undefined' ? window.location.search : ''
    const newPath = targetLocale === 'ar' ? `/ar${cleanPath}${search}` : `${cleanPath || '/'}${search}`
    router.push(newPath)
    router.refresh()
  }

  const handleLogout = async () => {
    await signOut()
    setMobileMenuOpen(false)
    router.push(isAr ? '/ar' : '/')
    router.refresh()
  }

  const localePrefix = isAr ? '/ar' : ''
  const homeHref = localePrefix || '/'

  // Dynamic LMD formation categories from centralized DB
  const formationItems = React.useMemo(() => {
    const badgeColorForCode = (code: string, slug: string) => {
      if (code === 'L1' || code === 'L2') {
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
      }
      if (slug === 'geomine') {
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
      }
      if (code === 'L3') {
        return 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
      }
      if (code === 'M1') {
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
      }
      return 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
    }

    return liveCategories
      .filter((cat) => FORMATION_CATEGORY_SLUGS.has(cat.slug))
      .map((cat) => {
        const code = getFormationBadgeCode(cat.slug)
        return {
          href: getCategoryPublicHref(cat.slug, localePrefix),
          code,
          label: isAr ? cat.name_ar || cat.name_fr : cat.name_fr,
          desc: isAr
            ? cat.description_ar || cat.description_fr || ''
            : cat.description_fr || cat.description_ar || '',
          badgeColor: badgeColorForCode(code, cat.slug),
        }
      })
  }, [liveCategories, isAr, localePrefix])

  // Dynamic non-formation resource categories from centralized DB (includes custom categories added by admin!)
  const resourceItems = React.useMemo(() => {
    const excludedTopNav = new Set(['ecole-terrain', 'geoformation'])
    const iconForSlug = (slug: string) => {
      if (slug === 'livres') return BookOpen
      if (slug === 'cartes') return MapPin
      if (slug === 'fichiers-ppt') return Presentation
      return FileText
    }
    const colorForSlug = (slug: string) => {
      if (slug === 'livres') return 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400'
      if (slug === 'cartes')
        return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400'
      if (slug === 'fichiers-ppt')
        return 'text-orange-600 bg-orange-50 dark:bg-orange-950/60 dark:text-orange-400'
      return 'text-sky-600 bg-sky-50 dark:bg-sky-950/60 dark:text-sky-400'
    }

    return liveCategories
      .filter((cat) => !FORMATION_CATEGORY_SLUGS.has(cat.slug) && !excludedTopNav.has(cat.slug))
      .map((cat) => {
        const count = Number(cat.document_count ?? 0)
        return {
          href: getCategoryPublicHref(cat.slug, localePrefix),
          icon: iconForSlug(cat.slug),
          label: isAr ? cat.name_ar || cat.name_fr : cat.name_fr,
          desc: isAr
            ? cat.description_ar || cat.description_fr || ''
            : cat.description_fr || cat.description_ar || '',
          badge: isAr ? `${count} مستند` : `${count} doc(s)`,
          color: colorForSlug(cat.slug),
        }
      })
  }, [liveCategories, isAr, localePrefix])

  const isHomeActive = normalizedPath === '/'
  const isFormationsActive = normalizedPath.startsWith('/formations')
  const isResourcesActive = [
    '/livres',
    '/cartes',
    '/ppt',
    '/fichiers-ppt',
    '/recherches',
    '/manara',
    '/manara-al-muqawama',
    '/categorie/',
  ].some((p) => normalizedPath.startsWith(p))
  const isTerrainActive =
    normalizedPath.startsWith('/terrain') || normalizedPath.startsWith('/ecole-de-terrain')
  const isGeoFormationActive = normalizedPath.startsWith('/geoformation')
  const isAboutActive =
    normalizedPath.startsWith('/a-propos') || normalizedPath.startsWith('/about')

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 w-full transition-all duration-300',
          scrolled
            ? 'border-b border-border/80 bg-background/95 backdrop-blur-md shadow-sm'
            : 'border-b border-border/40 bg-background/85 backdrop-blur-sm'
        )}
      >
        <div className="mx-auto flex h-16 sm:h-20 w-full max-w-7xl items-center justify-between gap-1.5 sm:gap-2 2xl:gap-3 px-2.5 sm:px-5 xl:px-4 2xl:px-8">
          {/* Logo Brand */}
          <Link
            href={homeHref}
            className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink sm:shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-geo-500 rounded-xl"
          >
            {/* Geology Crest Emblem */}
            <div className="relative flex h-8 w-8 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-to-br from-geo-800 via-geo-700 to-mineral-700 text-white shadow-md shadow-geo-900/10 transition-transform duration-300 group-hover:scale-105">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 sm:h-6 sm:w-6 text-emerald-300"
                aria-hidden="true"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
              <span
                aria-hidden="true"
                className="hidden sm:flex absolute -bottom-1 -end-1 h-4 w-4 items-center justify-center rounded-full bg-earth-500 text-[9px] font-bold text-white ring-2 ring-background"
              >
                MR
              </span>
            </div>

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="truncate text-sm min-[360px]:text-base sm:text-xl font-extrabold tracking-tight text-geo-950 dark:text-geo-100">
                  Geo<span className="text-mineral-600 dark:text-mineral-400">Recherche</span>
                </span>
              </div>
              <span className="hidden sm:block text-[11px] font-medium text-muted-foreground tracking-wide whitespace-nowrap">
                {isAr ? 'جامعة نواكشوط • الجيوعلوم' : 'Univ. Nouakchott • Géosciences'}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Menu */}
          <nav
            aria-label={isAr ? 'التنقل الرئيسي' : 'Navigation principale'}
            className="hidden xl:flex items-center gap-0.5 2xl:gap-1"
          >
            {/* 1. Accueil */}
            <Link
              href={homeHref}
              className={cn(
                'whitespace-nowrap rounded-xl px-2 2xl:px-3 py-2 text-[13px] 2xl:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isHomeActive
                  ? 'bg-geo-50 text-geo-800 dark:bg-geo-950/80 dark:text-geo-200 font-semibold shadow-sm'
                  : 'text-foreground/80 hover:bg-accent/80 hover:text-geo-700 dark:hover:text-geo-300'
              )}
            >
              {isAr ? 'الرئيسية' : 'Accueil'}
            </Link>

            {/* 2. Formations Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'flex items-center gap-1 whitespace-nowrap rounded-xl px-2 2xl:px-3 py-2 text-[13px] 2xl:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isFormationsActive
                      ? 'bg-geo-50 text-geo-800 dark:bg-geo-950/80 dark:text-geo-200 font-semibold'
                      : 'text-foreground/80 hover:bg-accent/80 hover:text-geo-700 dark:hover:text-geo-300'
                  )}
                >
                  <span>{isAr ? 'المسارات الأكاديمية' : 'Formations'}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-80 p-2.5 border-border/80 shadow-2xl rounded-2xl bg-popover/95 backdrop-blur-md"
              >
                <DropdownMenuLabel className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground px-2 py-1.5">
                  <GraduationCap className="h-4 w-4 text-geo-600 dark:text-geo-400" aria-hidden="true" />
                  <span>{isAr ? 'مسارات التعليم العالي LMD' : 'Cursus Universitaires LMD'}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="space-y-1 pt-1">
                  {formationItems.map((child) => (
                    <DropdownMenuItem key={child.href} asChild>
                      <Link
                        href={child.href}
                        className="flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-accent cursor-pointer group"
                      >
                        <span
                          className={cn(
                            'flex h-7 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold',
                            child.badgeColor
                          )}
                        >
                          {child.code}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-semibold text-foreground group-hover:text-geo-600 transition-colors">
                            {child.label}
                          </span>
                          <span className="text-xs text-muted-foreground line-clamp-1">
                            {child.desc}
                          </span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* 3. Ressources Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'flex items-center gap-1 whitespace-nowrap rounded-xl px-2 2xl:px-3 py-2 text-[13px] 2xl:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isResourcesActive
                      ? 'bg-geo-50 text-geo-800 dark:bg-geo-950/80 dark:text-geo-200 font-semibold'
                      : 'text-foreground/80 hover:bg-accent/80 hover:text-geo-700 dark:hover:text-geo-300'
                  )}
                >
                  <span>{isAr ? 'الموارد والوثائق' : 'Ressources'}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-80 p-2.5 border-border/80 shadow-2xl rounded-2xl bg-popover/95 backdrop-blur-md"
              >
                <DropdownMenuLabel className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground px-2 py-1.5">
                  <Layers className="h-4 w-4 text-mineral-600 dark:text-mineral-400" aria-hidden="true" />
                  <span>{isAr ? 'المستودع العلمي والوثائقي' : 'Fonds Documentaire Universitaire'}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="space-y-1 pt-1">
                  {resourceItems.map((item) => {
                    const ItemIcon = item.icon
                    return (
                      <DropdownMenuItem key={item.href} asChild>
                        <Link
                          href={item.href}
                          className="flex items-center justify-between gap-2 rounded-xl p-2.5 transition-colors hover:bg-accent cursor-pointer group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={cn(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                                item.color
                              )}
                            >
                              <ItemIcon className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm font-semibold text-foreground group-hover:text-geo-600 transition-colors">
                                {item.label}
                              </span>
                              <span className="text-xs text-muted-foreground line-clamp-1">
                                {item.desc}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 text-[11px] font-mono text-muted-foreground px-2 py-0.5 rounded-full bg-muted/80">
                            {item.badge}
                          </span>
                        </Link>
                      </DropdownMenuItem>
                    )
                  })}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* 4. École de terrain */}
            <Link
              href={`${localePrefix}/ecole-de-terrain`}
              className={cn(
                'whitespace-nowrap rounded-xl px-2 2xl:px-3 py-2 text-[13px] 2xl:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isTerrainActive
                  ? 'bg-geo-50 text-geo-800 dark:bg-geo-950/80 dark:text-geo-200 font-semibold'
                  : 'text-foreground/80 hover:bg-accent/80 hover:text-geo-700 dark:hover:text-geo-300'
              )}
            >
              {isAr ? 'المدرسة الحقلية' : 'École de terrain'}
            </Link>

            {/* 5. GeoFormation (SIG) */}
            <Link
              href={`${localePrefix}/geoformation`}
              className={cn(
                'flex items-center gap-1 whitespace-nowrap rounded-xl px-2 2xl:px-3 py-2 text-[13px] 2xl:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isGeoFormationActive
                  ? 'bg-geo-50 text-geo-800 dark:bg-geo-950/80 dark:text-geo-200 font-semibold'
                  : 'text-foreground/80 hover:bg-accent/80 hover:text-geo-700 dark:hover:text-geo-300'
              )}
            >
              <span>{isAr ? 'تكوينات SIG' : 'GeoFormation'}</span>
              <span className="rounded-md bg-mineral-100 dark:bg-mineral-950 px-1.5 py-0.5 text-[10px] font-bold text-mineral-700 dark:text-mineral-300">
                SIG
              </span>
            </Link>

            {/* 6. À propos */}
            <Link
              href={`${localePrefix}/a-propos`}
              className={cn(
                'whitespace-nowrap rounded-xl px-2 2xl:px-3 py-2 text-[13px] 2xl:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isAboutActive
                  ? 'bg-geo-50 text-geo-800 dark:bg-geo-950/80 dark:text-geo-200 font-semibold'
                  : 'text-foreground/80 hover:bg-accent/80 hover:text-geo-700 dark:hover:text-geo-300'
              )}
            >
              {isAr ? 'عن المنصة' : 'À propos'}
            </Link>
          </nav>

          {/* Action Tools & Auth Group */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            {/* Search Trigger */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchOverlayOpen(true)}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl text-foreground/80 hover:text-geo-600 hover:bg-accent"
              title={isAr ? 'البحث السريع' : 'Recherche rapide'}
              aria-label={isAr ? 'فتح البحث السريع' : 'Ouvrir la recherche rapide'}
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </Button>

            {/* Language Switcher */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={isAr ? 'تغيير اللغة' : 'Changer de langue'}
                  className="h-8 sm:h-9 gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 rounded-xl font-medium text-foreground/80 hover:bg-accent"
                >
                  <Globe
                    className="hidden min-[360px]:block h-4 w-4 text-geo-600 dark:text-geo-400"
                    aria-hidden="true"
                  />
                  <span className="text-xs uppercase font-bold">{locale}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36 rounded-xl">
                <DropdownMenuItem
                  onClick={() => handleLocaleChange('fr')}
                  className={cn(
                    'cursor-pointer font-medium',
                    locale === 'fr' && 'font-bold text-geo-600'
                  )}
                >
                  🇫🇷 Français
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleLocaleChange('ar')}
                  className={cn(
                    'cursor-pointer font-medium',
                    locale === 'ar' && 'font-bold text-geo-600'
                  )}
                >
                  🇲🇷 العربية
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl text-foreground/80 hover:text-earth-600 hover:bg-accent transition-colors"
              title={isAr ? 'تبديل المظهر' : 'Changer de thème'}
              aria-label={
                resolvedTheme === 'dark'
                  ? isAr
                    ? 'التبديل إلى الوضع الفاتح'
                    : 'Passer au thème clair'
                  : isAr
                  ? 'التبديل إلى الوضع الداكن'
                  : 'Passer au thème sombre'
              }
            >
              {resolvedTheme === 'dark' ? (
                <Sun
                  className="h-[18px] w-[18px] text-amber-400 transition-transform hover:rotate-45"
                  aria-hidden="true"
                />
              ) : (
                <Moon
                  className="h-[18px] w-[18px] text-slate-700 dark:text-slate-300"
                  aria-hidden="true"
                />
              )}
            </Button>

            <div className="hidden sm:block h-5 w-px bg-border/80 mx-1" aria-hidden="true" />

            {/* User Profile or Login/Register Buttons */}
            {effectiveUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    aria-label={isAr ? 'قائمة الحساب الشخصي' : 'Menu du compte utilisateur'}
                    className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full ring-2 ring-geo-600/30 p-0"
                  >
                    <Avatar className="h-8 w-8 sm:h-9 sm:w-9">
                      <AvatarImage src={effectiveUser.avatar_url || ''} alt={effectiveUser.name} />
                      <AvatarFallback className="bg-geo-700 text-white text-xs font-bold">
                        {effectiveUser.name?.slice(0, 2).toUpperCase() || 'GE'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 p-1.5 shadow-xl rounded-2xl">
                  <div className="flex items-center gap-2 p-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={effectiveUser.avatar_url || ''} alt={effectiveUser.name} />
                      <AvatarFallback className="bg-geo-700 text-white text-xs">
                        {effectiveUser.name?.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col space-y-0.5 truncate">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {effectiveUser.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {effectiveUser.email}
                      </p>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  {effectiveUser.role === 'admin' && (
                    <DropdownMenuItem asChild>
                      <Link
                        href={`${localePrefix}/dashboard`}
                        className="cursor-pointer flex items-center gap-2 text-earth-700 dark:text-earth-400 font-medium"
                      >
                        <Shield className="h-4 w-4" aria-hidden="true" />
                        <span>{isAr ? 'لوحة التحكم الإدارية' : 'Administration'}</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link
                      href={`${localePrefix}/profile`}
                      className="cursor-pointer flex items-center gap-2"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span>{isAr ? 'الملف الشخصي' : 'Mon profil'}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href={`${localePrefix}/favorites`}
                      className="cursor-pointer flex items-center gap-2"
                    >
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                      <span>{isAr ? 'مستنداتي المفضلة' : 'Mes favoris'}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href={`${localePrefix}/downloads`}
                      className="cursor-pointer flex items-center gap-2"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>{isAr ? 'سجل التحميلات' : 'Mes téléchargements'}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:text-destructive flex items-center gap-2 font-medium"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{isAr ? 'تسجيل الخروج' : 'Déconnexion'}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="rounded-xl border-border hover:border-geo-500 font-semibold px-3 h-9 text-xs"
                >
                  <Link href={`${localePrefix}/login`}>
                    {isAr ? 'تسجيل الدخول' : 'Connexion'}
                  </Link>
                </Button>
                <Button
                  variant="geo"
                  size="sm"
                  asChild
                  className="rounded-xl font-semibold shadow-sm hover:shadow px-3.5 h-9 text-xs whitespace-nowrap bg-gradient-to-r from-geo-800 via-geo-700 to-mineral-700 hover:from-geo-900 hover:to-mineral-800 text-white"
                >
                  <Link href={`${localePrefix}/register`}>
                    {isAr ? 'إنشاء حساب' : 'Inscription'}
                  </Link>
                </Button>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <Button
              variant="ghost"
              size="icon"
              className="xl:hidden h-8 w-8 sm:h-9 sm:w-9 rounded-xl text-foreground"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={
                mobileMenuOpen
                  ? isAr
                    ? 'إغلاق القائمة'
                    : 'Fermer le menu'
                  : isAr
                  ? 'فتح القائمة'
                  : 'Ouvrir le menu'
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-navigation-drawer"
            aria-label={isAr ? 'القائمة المحمولة' : 'Navigation mobile'}
            className="xl:hidden max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-border bg-background/95 backdrop-blur-xl px-4 pt-2 pb-6 shadow-2xl animate-in slide-in-from-top-4 duration-200"
          >
            <div className="flex flex-col space-y-1">
              <Link
                href={homeHref}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-semibold text-foreground hover:bg-accent"
              >
                {isAr ? 'الرئيسية' : 'Accueil'}
              </Link>

              {/* Formations Accordion */}
              <div className="flex flex-col rounded-xl bg-muted/40 p-2">
                <button
                  type="button"
                  onClick={() => setFormationsOpen(!formationsOpen)}
                  aria-expanded={formationsOpen}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-base font-semibold text-foreground"
                >
                  <span className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-geo-600" aria-hidden="true" />
                    <span>{isAr ? 'التكوينات الجامعية LMD' : 'Formations Universitaires'}</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform duration-200',
                      formationsOpen && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </button>
                {formationsOpen && (
                  <div className="mt-2 flex flex-col space-y-1 border-t border-border/50 pt-2 ps-4 pe-2">
                    {formationItems.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-lg py-2 text-sm text-foreground/90 hover:text-geo-600"
                      >
                        <span>{item.label}</span>
                        <span className="shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-muted">
                          {item.code}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Ressources Accordion */}
              <div className="flex flex-col rounded-xl bg-muted/40 p-2">
                <button
                  type="button"
                  onClick={() => setResourcesOpen(!resourcesOpen)}
                  aria-expanded={resourcesOpen}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-base font-semibold text-foreground"
                >
                  <span className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-mineral-600" aria-hidden="true" />
                    <span>{isAr ? 'المستودع العلمي والوثائقي' : 'Ressources Documentaires'}</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform duration-200',
                      resourcesOpen && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </button>
                {resourcesOpen && (
                  <div className="mt-2 flex flex-col space-y-1 border-t border-border/50 pt-2 ps-4 pe-2">
                    {resourceItems.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-lg py-2 text-sm text-foreground/90 hover:text-geo-600"
                      >
                        <span>{item.label}</span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {item.badge}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href={`${localePrefix}/ecole-de-terrain`}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-medium text-foreground hover:bg-accent"
              >
                {isAr ? 'المدرسة الحقلية' : 'École de terrain'}
              </Link>
              <Link
                href={`${localePrefix}/geoformation`}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-medium text-foreground hover:bg-accent"
              >
                {isAr ? 'تكوينات البرمجيات (SIG)' : 'GeoFormation (SIG)'}
              </Link>
              <Link
                href={`${localePrefix}/a-propos`}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-medium text-foreground hover:bg-accent"
              >
                {isAr ? 'عن المنصة' : 'À propos'}
              </Link>

              {/* Mobile Auth buttons if not logged in */}
              {!effectiveUser && (
                <div className="flex flex-col gap-2 pt-4 border-t border-border">
                  <Button asChild variant="outline" className="w-full justify-center rounded-xl">
                    <Link href={`${localePrefix}/login`} onClick={() => setMobileMenuOpen(false)}>
                      {isAr ? 'تسجيل الدخول' : 'Connexion'}
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="geo"
                    className="w-full justify-center rounded-xl bg-gradient-to-r from-geo-800 to-mineral-700 text-white"
                  >
                    <Link href={`${localePrefix}/register`} onClick={() => setMobileMenuOpen(false)}>
                      {isAr ? 'إنشاء حساب جديد' : 'Créer un compte'}
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Global Search Dialog Modal */}
      <Dialog open={searchOverlayOpen} onOpenChange={setSearchOverlayOpen}>
        <DialogContent className="max-w-3xl p-5 sm:p-8 bg-background/95 backdrop-blur-xl border border-border rounded-3xl shadow-2xl">
          <DialogHeader className="mb-2">
            <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Search className="h-5 w-5 text-geo-600 shrink-0" aria-hidden="true" />
              <span>
                {isAr ? 'بحث سريع في المستودع الجيولوجي' : 'Rechercher une ressource géoscientifique'}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              {isAr
                ? 'ابحث عبر العناوين، المحتوى، المستويات الدراسية أو الكلمات المفتاحية'
                : 'Recherchez parmi les thèses, cours, cartes haute résolution, TP et modules.'}
            </DialogDescription>
          </DialogHeader>
          <SearchBar
            variant="compact"
            locale={locale}
            onClose={() => setSearchOverlayOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
