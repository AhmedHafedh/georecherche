'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { Info, AlertTriangle, CheckCircle2, AlertOctagon, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Announcement } from '@/types/database'

const STORAGE_KEY = 'georecherche-dismissed-announcements'

interface AnnouncementBannerProps {
  locale?: string
  className?: string
}

function getBannerStyle(type: string) {
  switch (type) {
    case 'warning':
      return {
        wrapper:
          'border-amber-500/35 bg-amber-50 text-amber-950 dark:bg-amber-950/60 dark:text-amber-100',
        badge: 'bg-amber-500/20 text-amber-800 dark:text-amber-200',
        icon: AlertTriangle,
        iconColor: 'text-amber-600 dark:text-amber-400',
        labelFr: 'Important',
        labelAr: 'هام',
      }
    case 'success':
      return {
        wrapper:
          'border-emerald-500/35 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-100',
        badge: 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200',
        icon: CheckCircle2,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        labelFr: 'Nouveauté',
        labelAr: 'جديد',
      }
    case 'urgent':
    case 'error':
      return {
        wrapper:
          'border-rose-500/40 bg-rose-50 text-rose-950 dark:bg-rose-950/70 dark:text-rose-100',
        badge: 'bg-rose-500/20 text-rose-800 dark:text-rose-200',
        icon: AlertOctagon,
        iconColor: 'text-rose-600 dark:text-rose-400',
        labelFr: 'Urgent',
        labelAr: 'عاجل',
      }
    case 'info':
    default:
      return {
        wrapper:
          'border-geo-500/35 bg-geo-50 text-geo-950 dark:bg-geo-950/70 dark:text-geo-100',
        badge: 'bg-geo-500/20 text-geo-800 dark:text-geo-200',
        icon: Info,
        iconColor: 'text-geo-600 dark:text-geo-400',
        labelFr: 'Information',
        labelAr: 'إعلان',
      }
  }
}

export function AnnouncementBanner({ locale, className }: AnnouncementBannerProps) {
  const pathname = usePathname() || '/'
  const isAr = locale === 'ar' || pathname === '/ar' || pathname.startsWith('/ar/')

  const [announcements, setAnnouncements] = React.useState<Announcement[]>([])
  const [dismissedIds, setDismissedIds] = React.useState<Set<string>>(new Set())
  const [hydrated, setHydrated] = React.useState(false)

  React.useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          setDismissedIds(new Set(parsed.filter((v): v is string => typeof v === 'string')))
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true)
    }
  }, [])

  React.useEffect(() => {
    const controller = new AbortController()
    fetch('/api/announcements', { cache: 'no-store', signal: controller.signal })
      .then((res) => (res.ok ? res.json().catch(() => null) : null))
      .then((json) => {
        if (controller.signal.aborted) return
        if (json?.success && Array.isArray(json.data)) {
          setAnnouncements(json.data as Announcement[])
        }
      })
      .catch(() => {
        // Non-blocking banner fetch
      })
    return () => controller.abort()
  }, [])

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

  if (!hydrated) return null

  const visibleAnnouncements = announcements.filter(
    (ann) => ann.is_active !== false && !dismissedIds.has(ann.id)
  )

  if (visibleAnnouncements.length === 0) return null

  return (
    <div
      role="region"
      aria-label={isAr ? 'إعلانات هامة' : 'Annonces importantes'}
      className={cn('w-full bg-background/80 border-b border-border/60', className)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 py-2.5 space-y-2">
        {visibleAnnouncements.map((ann) => {
          const style = getBannerStyle(String(ann.type || 'info'))
          const Icon = style.icon
          const title = isAr ? ann.title_ar || ann.title_fr : ann.title_fr
          const content = isAr ? ann.content_ar || ann.content_fr : ann.content_fr

          return (
            <div
              key={ann.id}
              className={cn(
                'flex items-start sm:items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs sm:text-sm shadow-sm transition-all',
                style.wrapper
              )}
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <Icon className={cn('h-4 w-4 shrink-0 mt-0.5 sm:mt-0', style.iconColor)} aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <span className={cn('rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0', style.badge)}>
                    {isAr ? style.labelAr : style.labelFr}
                  </span>
                  <span className="font-bold">{title}</span>
                  {content && (
                    <span className="opacity-90 line-clamp-2 sm:line-clamp-1">{content}</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDismiss(ann.id)}
                aria-label={isAr ? 'إغلاق الإعلان' : "Fermer l'annonce"}
                className="shrink-0 rounded-lg p-1 opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
