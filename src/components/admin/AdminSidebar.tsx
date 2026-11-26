'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Files,
  FolderTree,
  Users,
  ScrollText,
  Megaphone,
  Trash2,
  Flag,
  Globe,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Menu,
  X,
  Compass,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ADMIN_DATA_CHANGED_EVENT } from '@/lib/admin-data'
import { useAuth } from '@/hooks/useAuth'

interface AdminSidebarProps {
  locale: string
}

interface SidebarCounts {
  totalDocuments: number | null
  totalCategories: number | null
  totalUsers: number | null
  totalActiveAnnouncements: number | null
  trashCount: number | null
  pendingReports: number | null
}

export function AdminSidebar({ locale }: AdminSidebarProps) {
  const pathname = usePathname() || '/dashboard'
  const router = useRouter()
  const { user, profile, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [counts, setCounts] = useState<SidebarCounts>({
    totalDocuments: null,
    totalCategories: null,
    totalUsers: null,
    totalActiveAnnouncements: null,
    trashCount: null,
    pendingReports: null,
  })
  const isRtl = locale === 'ar'

  const normalizedPath = pathname.replace(/^\/(fr|ar)(?=\/|$)/, '') || '/'

  const fetchCounts = useCallback(async () => {
    try {
      const [statsRes, reportsRes] = await Promise.allSettled([
        fetch('/api/admin/stats', { cache: 'no-store' }),
        fetch('/api/reports?status=pending&limit=1', { cache: 'no-store' }),
      ])

      let nextPartial: Partial<SidebarCounts> = {}

      if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
        const json = await statsRes.value.json().catch(() => ({}))
        if (json?.success && json.data) {
          nextPartial = {
            ...nextPartial,
            totalDocuments: Number(json.data.totalDocuments ?? 0),
            totalCategories: Number(json.data.totalCategories ?? 0),
            totalUsers: Number(json.data.totalUsers ?? 0),
            totalActiveAnnouncements: Number(json.data.totalActiveAnnouncements ?? 0),
            trashCount: Number(json.data.trashCount ?? 0),
          }
        }
      }

      if (reportsRes.status === 'fulfilled' && reportsRes.value.ok) {
        const repJson = await reportsRes.value.json().catch(() => ({}))
        if (repJson?.success) {
          nextPartial.pendingReports = Number(repJson.pagination?.total ?? repJson.total ?? 0)
        }
      }

      if (Object.keys(nextPartial).length > 0) {
        setCounts((prev) => ({ ...prev, ...nextPartial }))
      }
    } catch {
      // Leave badges empty rather than displaying fake numbers
    }
  }, [])

  useEffect(() => {
    fetchCounts()
  }, [fetchCounts, normalizedPath])

  useEffect(() => {
    const onDataChanged = () => {
      fetchCounts()
    }
    window.addEventListener(ADMIN_DATA_CHANGED_EVENT, onDataChanged)
    return () => window.removeEventListener(ADMIN_DATA_CHANGED_EVENT, onDataChanged)
  }, [fetchCounts])

  useEffect(() => {
    if (!mobileOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen])

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    (isRtl ? 'المشرف الإداري' : 'Administrateur')

  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'AD'

  const navItems = [
    {
      title: isRtl ? 'لوحة القيادة' : 'Tableau de bord',
      path: '/dashboard',
      href: `/${locale}/dashboard`,
      icon: LayoutDashboard,
      badge: null,
    },
    {
      title: isRtl ? 'إدارة الوثائق والموارد' : 'Ressources & Documents',
      path: '/resources',
      href: `/${locale}/resources`,
      icon: Files,
      badge: counts.totalDocuments !== null ? counts.totalDocuments.toString() : null,
    },
    {
      title: isRtl ? 'التصنيفات الجيولوجية' : 'Catégories',
      path: '/categories',
      href: `/${locale}/categories`,
      icon: FolderTree,
      badge: counts.totalCategories !== null ? counts.totalCategories.toString() : null,
    },
    {
      title: isRtl ? 'المستخدمون والطلاب' : 'Utilisateurs',
      path: '/users',
      href: `/${locale}/users`,
      icon: Users,
      badge: counts.totalUsers !== null ? counts.totalUsers.toString() : null,
    },
    {
      title: isRtl ? 'سجل النشاطات' : "Journal d'activité",
      path: '/logs',
      href: `/${locale}/logs`,
      icon: ScrollText,
      badge: null,
    },
    {
      title: isRtl ? 'الإعلانات الجامعية' : 'Annonces & Alertes',
      path: '/announcements',
      href: `/${locale}/announcements`,
      icon: Megaphone,
      badge:
        counts.totalActiveAnnouncements !== null && counts.totalActiveAnnouncements > 0
          ? isRtl
            ? `${counts.totalActiveAnnouncements} نشط`
            : `${counts.totalActiveAnnouncements} act.`
          : null,
    },
    {
      title: isRtl ? 'البلاغات' : 'Signalements',
      path: '/reports',
      href: `/${locale}/reports`,
      icon: Flag,
      badge:
        counts.pendingReports !== null && counts.pendingReports > 0
          ? counts.pendingReports.toString()
          : null,
      badgeColor: 'bg-amber-950 text-amber-300 border-amber-800',
    },
    {
      title: isRtl ? 'سلة المحذوفات' : 'Corbeille',
      path: '/trash',
      href: `/${locale}/trash`,
      icon: Trash2,
      badge: counts.trashCount !== null && counts.trashCount > 0 ? counts.trashCount.toString() : null,
      badgeColor: 'bg-red-950 text-red-300 border-red-800',
    },
  ]

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      const result = await signOut()
      if (result && !result.success) {
        toast.error(
          result.error ||
            (isRtl ? 'تعذر تسجيل الخروج. يرجى المحاولة مجدداً.' : 'Impossible de se déconnecter.')
        )
        return
      }
      setMobileOpen(false)
      router.push(isRtl ? '/ar' : '/')
      router.refresh()
    } catch {
      toast.error(
        isRtl ? 'حدث خطأ أثناء تسجيل الخروج.' : 'Erreur réseau lors de la déconnexion.'
      )
    } finally {
      setIsLoggingOut(false)
    }
  }

  const renderSidebarContent = (showCloseButton: boolean) => (
    <div className="relative flex h-full flex-col justify-between bg-slate-950 border-e border-slate-800/80 text-slate-200 overflow-hidden">
      <div className="flex-1 overflow-y-auto space-y-6 py-4">
        {/* Brand header */}
        <div className="px-5 pe-12 lg:pe-5 flex items-center justify-between">
          <Link
            href={`/${locale}/dashboard`}
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 min-w-0"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-emerald-600 text-white shadow-lg shadow-sky-950/50">
              <Compass className="h-6 w-6 animate-pulse" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-white truncate">
                  GeoRecherche
                </span>
                <Badge
                  variant="outline"
                  className="border-sky-500/40 bg-sky-950/60 text-[10px] text-sky-400 font-semibold px-1.5 py-0 shrink-0"
                >
                  ADMIN
                </Badge>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {isRtl ? 'جامعة نواكشوط' : 'Université de Nouakchott'}
              </p>
            </div>
          </Link>

          {showCloseButton && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(false)}
              aria-label={isRtl ? 'إغلاق القائمة الجانبية' : 'Fermer le menu latéral'}
              className="absolute top-3 end-3 h-9 w-9 text-slate-300 hover:text-white hover:bg-slate-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Button>
          )}
        </div>

        {/* Navigation list */}
        <div className="px-3">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {isRtl ? 'القائمة الرئيسية' : 'Console de gestion'}
          </p>
          <nav
            aria-label={isRtl ? 'قائمة الإدارة' : "Navigation d'administration"}
            className="space-y-1"
          >
            {navItems.map((item) => {
              const isActive =
                normalizedPath === item.path || normalizedPath.startsWith(item.path + '/')
              const Icon = item.icon

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-sky-600/15 text-sky-300 border border-sky-500/30'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive ? 'text-sky-400' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.title}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        item.badgeColor ||
                        (isActive ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-800 text-slate-300')
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Footer / User info */}
      <div className="shrink-0 border-t border-slate-800/80 p-4 space-y-3 bg-slate-950/90">
        <Link
          href={isRtl ? '/ar' : '/'}
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition-colors"
        >
          <Globe className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {isRtl ? 'العودة إلى الموقع العام' : 'Voir le site public'}
          </span>
          <ChevronRight
            className="h-3.5 w-3.5 ms-auto text-slate-400 shrink-0 rtl:rotate-180"
            aria-hidden="true"
          />
        </Link>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 border border-slate-700 text-xs font-bold text-sky-400">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-100">{displayName}</p>
              <div className="flex items-center gap-1 text-[10px] text-emerald-400">
                <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{isRtl ? 'المشرف العام' : 'Administrateur'}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="p-2 rounded-md text-slate-300 hover:text-red-400 hover:bg-slate-900 transition-colors shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            title={isRtl ? 'تسجيل الخروج' : 'Se déconnecter'}
            aria-label={isRtl ? 'تسجيل الخروج' : 'Se déconnecter'}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {!mobileOpen && (
        <div className="lg:hidden fixed top-3 start-3 z-30">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label={isRtl ? 'فتح قائمة الإدارة' : "Ouvrir le menu d'administration"}
            aria-expanded={mobileOpen}
            aria-controls="admin-mobile-sidebar"
            className="h-10 w-10 bg-slate-900/95 border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white shadow-md"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
      )}

      <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 start-0 z-30">
        {renderSidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div id="admin-mobile-sidebar" className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex w-72 max-w-[85vw] h-full flex-col z-50 shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
