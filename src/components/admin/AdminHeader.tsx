'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Bell,
  Languages,
  PlusCircle,
  Database,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { isSupabaseConfiguredClient } from '@/lib/supabase/client'
import { ADMIN_DATA_CHANGED_EVENT } from '@/lib/admin-data'

interface AdminHeaderProps {
  locale: string
}

export function AdminHeader({ locale }: AdminHeaderProps) {
  const pathname = usePathname() || '/dashboard'
  const router = useRouter()
  const isAr = locale === 'ar'
  const dbConfigured = isSupabaseConfiguredClient()
  const normalizedPath = pathname.replace(/^\/(fr|ar)(?=\/|$)/, '') || '/dashboard'
  const otherLocale: 'fr' | 'ar' = isAr ? 'fr' : 'ar'
  const otherPathname = isAr ? normalizedPath : `/ar${normalizedPath}`
  const [pendingReportsCount, setPendingReportsCount] = useState(0)

  const handleLocaleSwitch = () => {
    document.cookie = `NEXT_LOCALE=${otherLocale}; path=/; max-age=31536000; samesite=lax`
    const search = typeof window !== 'undefined' ? window.location.search : ''
    router.push(`${otherPathname}${search}`)
    router.refresh()
  }

  const fetchPendingReports = useCallback(async () => {
    try {
      const res = await fetch('/api/reports?status=pending&limit=1', { cache: 'no-store' })
      if (!res.ok) return
      const json = await res.json().catch(() => ({}))
      if (json?.success) {
        setPendingReportsCount(Number(json.pagination?.total ?? json.total ?? 0))
      }
    } catch {
      // Non-blocking
    }
  }, [])

  useEffect(() => {
    fetchPendingReports()
  }, [fetchPendingReports, normalizedPath])

  useEffect(() => {
    const onDataChanged = () => {
      fetchPendingReports()
    }
    window.addEventListener(ADMIN_DATA_CHANGED_EVENT, onDataChanged)
    return () => window.removeEventListener(ADMIN_DATA_CHANGED_EVENT, onDataChanged)
  }, [fetchPendingReports])

  const getSectionTitle = () => {
    if (normalizedPath.startsWith('/resources'))
      return isAr ? 'إدارة الموارد والوثائق' : 'Gestion des Ressources'
    if (normalizedPath.startsWith('/categories'))
      return isAr ? 'التصنيفات العلمية' : 'Gestion des Catégories'
    if (normalizedPath.startsWith('/users'))
      return isAr ? 'إدارة المستخدمين والطلاب' : 'Gestion des Utilisateurs'
    if (normalizedPath.startsWith('/logs'))
      return isAr ? 'سجل النشاطات والأمان' : "Journal d'Activité"
    if (normalizedPath.startsWith('/announcements'))
      return isAr ? 'الإعلانات والتعميمات' : 'Gestion des Annonces'
    if (normalizedPath.startsWith('/reports'))
      return isAr ? 'إدارة البلاغات' : 'Gestion des Signalements'
    if (normalizedPath.startsWith('/trash'))
      return isAr ? 'سلة المحذوفات' : 'Corbeille & Restauration'
    return isAr ? 'لوحة القيادة والمؤشرات' : 'Tableau de bord'
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md ps-16 pe-3 sm:pe-6 lg:ps-6">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <h1 className="truncate text-base sm:text-lg font-semibold text-slate-100">
          {getSectionTitle()}
        </h1>
        <Badge
          variant="outline"
          className={`hidden sm:inline-flex shrink-0 text-[10px] ${
            dbConfigured
              ? 'border-slate-700 bg-slate-900 text-slate-300'
              : 'border-red-800 bg-red-950/60 text-red-300'
          }`}
        >
          <Database
            className={`h-2.5 w-2.5 me-1 ${dbConfigured ? 'text-emerald-400' : 'text-red-400'}`}
            aria-hidden="true"
          />
          {dbConfigured
            ? isAr
              ? 'Supabase متصل'
              : 'Supabase Connecté'
            : isAr
            ? 'قاعدة البيانات غير مهيأة'
            : 'Base non configurée'}
        </Badge>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Quick add resource shortcut */}
        <Button
          asChild
          size="sm"
          className="hidden sm:inline-flex bg-sky-600 hover:bg-sky-500 text-white text-xs h-9"
        >
          <Link href={`/${locale}/resources`}>
            <PlusCircle className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'وثيقة جديدة' : 'Nouveau document'}</span>
          </Link>
        </Button>

        {/* Language switch */}
        <Button
          type="button"
          onClick={handleLocaleSwitch}
          variant="outline"
          size="sm"
          aria-label={isAr ? 'التبديل إلى اللغة الفرنسية' : 'Passer en langue arabe'}
          className="h-9 border-slate-700 bg-slate-900/60 text-xs text-slate-200 hover:bg-slate-800 hover:text-white px-2.5 sm:px-3"
        >
          <Languages className="me-1.5 h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>{isAr ? 'Français' : 'العربية'}</span>
        </Button>

        {/* Activity & Pending Reports shortcut */}
        <div className="relative">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <Link
              href={pendingReportsCount > 0 ? `/${locale}/reports` : `/${locale}/logs`}
              aria-label={
                pendingReportsCount > 0
                  ? isAr
                    ? `عرض ${pendingReportsCount} بلاغ(ات) قيد الانتظار`
                    : `Voir ${pendingReportsCount} signalement(s) en attente`
                  : isAr
                  ? 'عرض سجل النشاطات'
                  : "Voir le journal d'activité"
              }
              title={
                pendingReportsCount > 0
                  ? isAr
                    ? `${pendingReportsCount} بلاغ قيد الانتظار`
                    : `${pendingReportsCount} signalement(s) en attente`
                  : isAr
                  ? 'سجل النشاطات'
                  : "Journal d'activité"
              }
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          {pendingReportsCount > 0 && (
            <span className="pointer-events-none absolute top-1.5 end-1.5 flex h-2.5 w-2.5" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
            </span>
          )}
        </div>
      </div>
    </header>
  )
}
