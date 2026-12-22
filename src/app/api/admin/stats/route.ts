import { NextResponse } from 'next/server'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchAllRows } from '@/lib/supabase/query'
import { getAuthContext } from '@/lib/auth'
import { Json } from '@/types/database'
import { NO_CACHE_HEADERS } from '@/lib/categories'
import { AdminStats, computeGrowthStat } from '@/lib/admin-data'

export const dynamic = 'force-dynamic'

const MONTH_LABELS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc']
const CATEGORY_COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#16a34a', '#ea580c']

export async function GET() {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Accès refusé : droits administrateur requis' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()

    const now = new Date()
    const sixMonthsStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1))
    const currentPeriodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const previousPeriodStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

    const [
      usersCountRes,
      studentsCountRes,
      adminsCountRes,
      activeUsersCountRes,
      documentsRes,
      trashCountRes,
      categoriesRes,
      downloadsCountRes,
      searchesCountRes,
      activeAnnouncementsRes,
      totalAnnouncementsRes,
      popularDocsRes,
      recentUsersRes,
      recentActivityRes,
      recentDownloadsRes,
      recentUploadsRes,
      // Period comparisons (last 30d vs previous 30d)
      studentsCurrRes,
      studentsPrevRes,
      docsCurrRes,
      docsPrevRes,
      dlCurrRes,
      dlPrevRes,
      searchesCurrRes,
      searchesPrevRes,
    ] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_active', true),
      fetchAllRows((from, to) =>
        supabase
          .from('documents')
          .select('id, status, category_id, view_count')
          .eq('is_deleted', false)
          .order('id', { ascending: true })
          .range(from, to)
      ),
      supabase.from('documents').select('id', { count: 'exact', head: true }).eq('is_deleted', true),
      supabase
        .from('categories')
        .select('id, name_fr, name_ar, parent_id, color, is_active, sort_order')
        .order('sort_order', { ascending: true }),
      supabase.from('downloads').select('id', { count: 'exact', head: true }),
      supabase.from('search_queries').select('id', { count: 'exact', head: true }),
      supabase.from('announcements').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('announcements').select('id', { count: 'exact', head: true }),
      supabase
        .from('documents')
        .select('id, title, file_type, source, download_count, view_count, category:categories(name_fr)')
        .eq('is_deleted', false)
        .order('download_count', { ascending: false })
        .limit(10),
      supabase
        .from('profiles')
        .select('id, email, full_name, avatar_url, role, university, field_of_study, is_active, created_at')
        .order('created_at', { ascending: false })
        .limit(5),
      supabase
        .from('activity_logs')
        .select('id, user_id, action, resource_type, resource_id, metadata, ip_address, created_at, user:profiles(email, full_name)')
        .order('created_at', { ascending: false })
        .limit(10),
      fetchAllRows((from, to) =>
        supabase
          .from('downloads')
          .select('downloaded_at')
          .gte('downloaded_at', sixMonthsStart.toISOString())
          .order('id', { ascending: true })
          .range(from, to)
      ),
      fetchAllRows((from, to) =>
        supabase
          .from('documents')
          .select('created_at')
          .eq('is_deleted', false)
          .gte('created_at', sixMonthsStart.toISOString())
          .order('id', { ascending: true })
          .range(from, to)
      ),
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'student')
        .gte('created_at', currentPeriodStart.toISOString()),
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'student')
        .gte('created_at', previousPeriodStart.toISOString())
        .lt('created_at', currentPeriodStart.toISOString()),
      supabase
        .from('documents')
        .select('id', { count: 'exact', head: true })
        .eq('is_deleted', false)
        .gte('created_at', currentPeriodStart.toISOString()),
      supabase
        .from('documents')
        .select('id', { count: 'exact', head: true })
        .eq('is_deleted', false)
        .gte('created_at', previousPeriodStart.toISOString())
        .lt('created_at', currentPeriodStart.toISOString()),
      supabase
        .from('downloads')
        .select('id', { count: 'exact', head: true })
        .gte('downloaded_at', currentPeriodStart.toISOString()),
      supabase
        .from('downloads')
        .select('id', { count: 'exact', head: true })
        .gte('downloaded_at', previousPeriodStart.toISOString())
        .lt('downloaded_at', currentPeriodStart.toISOString()),
      supabase
        .from('search_queries')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', currentPeriodStart.toISOString()),
      supabase
        .from('search_queries')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', previousPeriodStart.toISOString())
        .lt('created_at', currentPeriodStart.toISOString()),
    ])

    const criticalError =
      usersCountRes.error ||
      studentsCountRes.error ||
      documentsRes.error ||
      categoriesRes.error ||
      downloadsCountRes.error

    if (criticalError) {
      console.error('Admin stats database error:', criticalError)
      return NextResponse.json(
        { success: false, error: 'Erreur de lecture des statistiques depuis la base de données' },
        { status: 500, headers: NO_CACHE_HEADERS }
      )
    }

    const activeDocs = (documentsRes.data || []) as Array<{
      id: string
      status: string
      category_id: string | null
      view_count: number | null
    }>

    const totalDocuments = activeDocs.length
    const publishedDocuments = activeDocs.filter((d) => d.status === 'published').length
    const draftDocuments = activeDocs.filter((d) => d.status === 'draft').length
    const totalViews = activeDocs.reduce((acc, d) => acc + Number(d.view_count || 0), 0)

    const allCats = (categoriesRes.data || []) as Array<{
      id: string
      name_fr: string
      name_ar: string
      parent_id: string | null
      color: string | null
      is_active: boolean
    }>
    const activeCats = allCats.filter((c) => c.is_active)
    const rootActiveCats = activeCats.filter((c) => !c.parent_id)

    const popularDocuments = (popularDocsRes.data || []).map((doc: Record<string, unknown>) => {
      const cat = doc.category as { name_fr?: string } | Array<{ name_fr?: string }> | null
      const categoryName = Array.isArray(cat) ? cat[0]?.name_fr : cat?.name_fr
      return {
        id: String(doc.id),
        title: String(doc.title),
        file_type: (doc.file_type as string | null) ?? null,
        source: ((doc.source as string | null) ?? 'local') as 'local' | 'gdrive' | 'external',
        download_count: Number(doc.download_count || 0),
        view_count: Number(doc.view_count || 0),
        category_name: categoryName || 'Sans catégorie',
      }
    })

    const recentUsers = (recentUsersRes.data || []).map((u: Record<string, unknown>) => ({
      id: String(u.id),
      email: String(u.email),
      full_name: (u.full_name as string | null) ?? null,
      avatar_url: (u.avatar_url as string | null) ?? null,
      university: (u.university as string | null) ?? null,
      field_of_study: (u.field_of_study as string | null) ?? null,
      created_at: String(u.created_at),
      role: (String(u.role) === 'admin' ? 'admin' : 'student') as 'admin' | 'student',
      is_active: Boolean(u.is_active),
    }))

    const recentActivity = (recentActivityRes.data || []).map((log: Record<string, unknown>) => {
      const usr = log.user as
        | { email?: string; full_name?: string | null }
        | Array<{ email?: string; full_name?: string | null }>
        | null
      const resolvedUser = Array.isArray(usr) ? usr[0] : usr
      return {
        id: String(log.id),
        user_id: (log.user_id as string | null) ?? null,
        action: String(log.action),
        resource_type: (log.resource_type as string | null) ?? null,
        resource_id: (log.resource_id as string | null) ?? null,
        created_at: String(log.created_at),
        ip_address: (log.ip_address as string | null) ?? null,
        user_email: resolvedUser?.email || 'Système',
        user_name: resolvedUser?.full_name ?? null,
        metadata: (log.metadata as Json | null) ?? null,
      }
    })

    // Aggregate real download and upload records over the last 6 calendar months
    const monthBuckets = new Map<string, { month: string; downloads: number; uploads: number }>()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
      const label = `${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCFullYear().toString().slice(2)}`
      monthBuckets.set(key, { month: label, downloads: 0, uploads: 0 })
    }

    for (const row of recentDownloadsRes.data || []) {
      const ts = (row as { downloaded_at?: string }).downloaded_at
      if (!ts) continue
      const dt = new Date(ts)
      if (Number.isNaN(dt.getTime())) continue
      const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`
      const bucket = monthBuckets.get(key)
      if (bucket) bucket.downloads += 1
    }

    for (const row of recentUploadsRes.data || []) {
      const ts = (row as { created_at?: string }).created_at
      if (!ts) continue
      const dt = new Date(ts)
      if (Number.isNaN(dt.getTime())) continue
      const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`
      const bucket = monthBuckets.get(key)
      if (bucket) bucket.uploads += 1
    }

    // Aggregate documents by top-level category (folding child category docs into their root parent)
    const parentLookup = new Map<string, string | null>()
    for (const cat of allCats) {
      parentLookup.set(cat.id, cat.parent_id)
    }
    const resolveRootId = (catId: string): string => {
      let current = catId
      const visited = new Set<string>()
      while (parentLookup.get(current) && !visited.has(current)) {
        visited.add(current)
        const next = parentLookup.get(current)
        if (!next) break
        current = next
      }
      return current
    }

    const docCountsByRootCat = new Map<string, number>()
    for (const doc of activeDocs) {
      if (!doc.category_id) continue
      const rootId = resolveRootId(doc.category_id)
      docCountsByRootCat.set(rootId, (docCountsByRootCat.get(rootId) || 0) + 1)
    }

    const documentsByCategory = rootActiveCats
      .map((cat, idx) => ({
        id: cat.id,
        name: cat.name_fr || 'Catégorie',
        name_ar: cat.name_ar || cat.name_fr || 'تصنيف',
        count: docCountsByRootCat.get(cat.id) || 0,
        color: cat.color || CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      }))
      .sort((a, b) => b.count - a.count)

    const stats: AdminStats = {
      totalUsers: usersCountRes.count ?? 0,
      totalStudents: studentsCountRes.count ?? 0,
      totalAdmins: adminsCountRes.count ?? 0,
      activeUsers: activeUsersCountRes.count ?? 0,
      totalDocuments,
      publishedDocuments,
      draftDocuments,
      totalCategories: activeCats.length,
      totalAllCategories: allCats.length,
      totalDownloads: downloadsCountRes.count ?? 0,
      totalViews,
      totalSearches: searchesCountRes.count ?? 0,
      totalActiveAnnouncements: activeAnnouncementsRes.count ?? 0,
      totalAnnouncements: totalAnnouncementsRes.count ?? 0,
      trashCount: trashCountRes.count ?? 0,
      growth: {
        students: computeGrowthStat(studentsCurrRes.count ?? 0, studentsPrevRes.count ?? 0),
        documents: computeGrowthStat(docsCurrRes.count ?? 0, docsPrevRes.count ?? 0),
        downloads: computeGrowthStat(dlCurrRes.count ?? 0, dlPrevRes.count ?? 0),
        searches: computeGrowthStat(searchesCurrRes.count ?? 0, searchesPrevRes.count ?? 0),
      },
      downloadsByMonth: Array.from(monthBuckets.values()),
      documentsByCategory,
      popularDocuments,
      recentUsers,
      recentActivity,
    }

    return NextResponse.json({ success: true, data: stats }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Admin stats error:', err)
    return NextResponse.json(
      { success: false, error: 'Erreur interne lors du calcul des statistiques' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
