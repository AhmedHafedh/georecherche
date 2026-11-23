// ============================================================
// GeoRecherche - Types & Event Bus de synchronisation temps réel
// Aucune donnée fictive ou statique : toutes les données viennent
// de la base de données centralisée Supabase via les routes API.
// ============================================================

import { ActivityLog, Document, Json, Profile } from '@/types/database'

export interface GrowthStat {
  currentPeriod: number
  previousPeriod: number
  percentChange: number | null
}

export interface AdminStats {
  totalUsers: number
  totalStudents: number
  totalAdmins: number
  activeUsers: number
  totalDocuments: number
  publishedDocuments: number
  draftDocuments: number
  totalCategories: number
  totalAllCategories: number
  totalDownloads: number
  totalViews: number
  totalSearches: number
  totalActiveAnnouncements: number
  totalAnnouncements: number
  trashCount: number
  growth: {
    students: GrowthStat
    documents: GrowthStat
    downloads: GrowthStat
    searches: GrowthStat
  }
  downloadsByMonth: { month: string; downloads: number; uploads: number }[]
  documentsByCategory: { id: string; name: string; name_ar?: string; count: number; color: string }[]
  popularDocuments: Array<
    Pick<Document, 'id' | 'title' | 'file_type' | 'source' | 'download_count' | 'view_count'> & {
      category_name?: string
    }
  >
  recentUsers: Array<
    Pick<
      Profile,
      | 'id'
      | 'email'
      | 'full_name'
      | 'avatar_url'
      | 'role'
      | 'university'
      | 'field_of_study'
      | 'is_active'
      | 'created_at'
    >
  >
  recentActivity: Array<
    Pick<
      ActivityLog,
      'id' | 'user_id' | 'action' | 'resource_type' | 'resource_id' | 'ip_address' | 'created_at'
    > & {
      metadata?: Json | null
      user_email?: string
      user_name?: string | null
    }
  >
}

export interface PublicPlatformStats {
  totalDocuments: number
  totalCategories: number
  totalAllCategories: number
  totalPrograms: number
  totalUsers: number
  totalStudents: number
  totalDownloads: number
  totalViews: number
  totalSearches: number
}

export const EMPTY_ADMIN_STATS: AdminStats = {
  totalUsers: 0,
  totalStudents: 0,
  totalAdmins: 0,
  activeUsers: 0,
  totalDocuments: 0,
  publishedDocuments: 0,
  draftDocuments: 0,
  totalCategories: 0,
  totalAllCategories: 0,
  totalDownloads: 0,
  totalViews: 0,
  totalSearches: 0,
  totalActiveAnnouncements: 0,
  totalAnnouncements: 0,
  trashCount: 0,
  growth: {
    students: { currentPeriod: 0, previousPeriod: 0, percentChange: null },
    documents: { currentPeriod: 0, previousPeriod: 0, percentChange: null },
    downloads: { currentPeriod: 0, previousPeriod: 0, percentChange: null },
    searches: { currentPeriod: 0, previousPeriod: 0, percentChange: null },
  },
  downloadsByMonth: [],
  documentsByCategory: [],
  popularDocuments: [],
  recentUsers: [],
  recentActivity: [],
}

export const ADMIN_DATA_CHANGED_EVENT = 'georecherche:admin-data-changed'

/**
 * Notifie les composants d'administration (sidebar, tableau de bord)
 * qu'une mutation CRUD a réussi côté serveur afin qu'ils rechargent
 * immédiatement les compteurs depuis la base de données.
 */
export function emitAdminDataChanged(scope?: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ADMIN_DATA_CHANGED_EVENT, { detail: { scope } }))
  }
}

export function computeGrowthStat(currentPeriod: number, previousPeriod: number): GrowthStat {
  if (previousPeriod <= 0) {
    return {
      currentPeriod,
      previousPeriod,
      percentChange: null,
    }
  }
  const pct = Math.round(((currentPeriod - previousPeriod) / previousPeriod) * 100)
  return {
    currentPeriod,
    previousPeriod,
    percentChange: pct,
  }
}
