'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useParams } from 'next/navigation'
import { User, Heart, Download, BookOpen, LogOut } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function stripLocalePrefix(pathname: string): string {
  const stripped = pathname.replace(/^\/(fr|ar)(?=\/|$)/, '')
  return stripped || '/'
}

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, profile, isLoading, isAuthenticated, signOut } = useAuth()
  const pathname = usePathname() || '/'
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  const normalizedPathname = stripLocalePrefix(pathname)

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`${prefix}/login?redirect=${encodeURIComponent(pathname)}`)
    }
  }, [isLoading, isAuthenticated, router, prefix, pathname])

  const handleSignOut = async () => {
    await signOut()
    router.push(isAr ? '/ar' : '/')
    router.refresh()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">
            {isAr ? 'جاري تحميل فضاء الطالب...' : 'Chargement de votre espace étudiant...'}
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  const navItems = [
    {
      name: isAr ? 'ملفي الشخصي' : 'Mon Profil',
      path: '/profile',
      href: `${prefix}/profile`,
      icon: User,
    },
    {
      name: isAr ? 'المفضلة' : 'Mes Favoris',
      path: '/favorites',
      href: `${prefix}/favorites`,
      icon: Heart,
    },
    {
      name: isAr ? 'التحميلات' : 'Téléchargements',
      path: '/downloads',
      href: `${prefix}/downloads`,
      icon: Download,
    },
  ]

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Mobile Compact Header + Horizontal Tabs (<768px) */}
      <div className="md:hidden border-b border-border bg-card px-4 py-3 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-sm shrink-0">
              {profile?.full_name
                ? profile.full_name[0].toUpperCase()
                : user?.email?.[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-foreground truncate text-sm">
                {profile?.full_name || (isAr ? 'طالب' : 'Étudiant')}
              </p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
              <Link href={isAr ? '/ar' : '/'}>
                <BookOpen className="w-3.5 h-3.5 me-1" aria-hidden="true" />
                <span>{isAr ? 'الموقع' : 'Cours'}</span>
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleSignOut}
              aria-label={isAr ? 'تسجيل الخروج' : 'Déconnexion'}
              className="h-8 w-8 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <nav
          aria-label={isAr ? 'تنقل فضاء الطالب' : 'Navigation espace étudiant'}
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {navItems.map((item) => {
            const isActive =
              normalizedPathname === item.path || normalizedPathname.startsWith(`${item.path}/`)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition shrink-0',
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Desktop Student Sidebar (>=768px) */}
      <aside className="hidden md:flex w-64 bg-card border-e border-border flex-col justify-between shrink-0">
        <div className="p-6">
          <div className="flex items-center gap-3 pb-6 border-b border-border">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-lg shrink-0">
              {profile?.full_name
                ? profile.full_name[0].toUpperCase()
                : user?.email?.[0].toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-foreground truncate text-sm">
                {profile?.full_name || (isAr ? 'طالب' : 'Étudiant')}
              </p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              <span className="inline-block px-2 py-0.5 mt-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold rounded-full border border-emerald-500/20">
                {profile?.role === 'admin'
                  ? isAr
                    ? 'مشرف'
                    : 'Administrateur'
                  : isAr
                  ? 'طالب'
                  : 'Étudiant'}
              </span>
            </div>
          </div>

          <nav
            aria-label={isAr ? 'تنقل فضاء الطالب' : 'Navigation espace étudiant'}
            className="mt-6 space-y-1"
          >
            {navItems.map((item) => {
              const isActive =
                normalizedPathname === item.path || normalizedPathname.startsWith(`${item.path}/`)
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition',
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.name}</span>
                </Link>
              )
            })}

            <div className="pt-4 border-t border-border mt-4">
              <Link
                href={isAr ? '/ar' : '/'}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isAr ? 'تصفح الدروس' : 'Consulter les cours'}</span>
              </Link>
            </div>
          </nav>
        </div>

        <div className="p-6 border-t border-border">
          <Button
            type="button"
            variant="ghost"
            onClick={handleSignOut}
            className="w-full justify-start text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-500/10 gap-3 px-3"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{isAr ? 'تسجيل الخروج' : 'Déconnexion'}</span>
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main id="main-content" className="flex-1 p-4 sm:p-8 lg:p-10 overflow-y-auto max-w-6xl mx-auto w-full">
        {children}
      </main>
    </div>
  )
}
