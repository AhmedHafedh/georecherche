import { NextResponse } from 'next/server'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { Json } from '@/types/database'

export const dynamic = 'force-dynamic'

const MONTH_LABELS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc']
const CATEGORY_COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4']

export async function GET() {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: false, error: 'Supabase is not configured' }, { status: 503 })
    }

    // Uses authenticated admin's Supabase client + RLS admin policies (no service role key needed)
    const supabase = await createClient()

    const now = new Date()
    const sixMonthsStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1))

    const [
      studentsCountRes,
      documentsCountRes,
      categoriesCountRes,
      downloadsCountRes,
      popularDocsRes,
      recentUsersRes,
      recentActivityRes,
      recentDownloadsRes,
      recentUploadsRes,
      categoriesRes,
      docsCategoryRes,
    ] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('documents').select('id', { count: 'exact', head: true }).eq('is_deleted', false),
      supabase.from('categories').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('downloads').select('id', { count: 'exact', head: true }),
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
      supabase
        .from('downloads')
        .select('downloaded_at')
        .gte('downloaded_at', sixMonthsStart.toISOString()),
      supabase
        .from('documents')
        .select('created_at')
        .eq('is_deleted', false)
        .gte('created_at', sixMonthsStart.toISOString()),
      supabase
        .from('categories')
        .select('id, name_fr, color')
        .eq('is_active', true)
        .is('parent_id', null)
        .order('sort_order', { ascending: true }),
      supabase
        .from('documents')
        .select('category_id')
        .eq('is_deleted', false),
    ])

    const totalStudents = studentsCountRes.count || 0
    const totalDocuments = documentsCountRes.count || 0
    const totalCategories = categoriesCountRes.count || 0
    const totalDownloads = downloadsCountRes.count || 0

    const popularDocuments = (popularDocsRes.data || []).map((doc: Record<string, unknown>) => {
      const cat = doc.category as { name_fr?: string } | Array<{ name_fr?: string }> | null
      const categoryName = Array.isArray(cat) ? cat[0]?.name_fr : cat?.name_fr
      return {
        id: String(doc.id),
        title: String(doc.title),
        file_type: (doc.file_type as string | null) ?? null,
        source: (doc.source as string | null) ?? 'local',
        download_count: Number(doc.download_count || 0),
        view_count: Number(doc.view_count || 0),
        category_name: categoryName || 'Général',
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
      role: String(u.role),
      is_active: Boolean(u.is_active),
    }))

    const recentActivity = (recentActivityRes.data || []).map((log: Record<string, unknown>) => {
      const usr = log.user as { email?: string; full_name?: string | null } | Array<{ email?: string; full_name?: string | null }> | null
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
      if (bucket) {
        bucket.downloads += 1
      }
    }

    for (const row of recentUploadsRes.data || []) {
      const ts = (row as { created_at?: string }).created_at
      if (!ts) continue
      const dt = new Date(ts)
      if (Number.isNaN(dt.getTime())) continue
      const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`
      const bucket = monthBuckets.get(key)
      if (bucket) {
        bucket.uploads += 1
      }
    }

    const downloadsByMonth = Array.from(monthBuckets.values())

    // Count documents per top-level category
    const docCountsByCat = new Map<string, number>()
    for (const row of docsCategoryRes.data || []) {
      const cid = (row as { category_id?: string | null }).category_id
      if (!cid) continue
      docCountsByCat.set(cid, (docCountsByCat.get(cid) || 0) + 1)
    }

    const documentsByCategory = (categoriesRes.data || [])
      .map((cat: Record<string, unknown>, idx: number) => ({
        name: String(cat.name_fr || 'Catégorie'),
        count: docCountsByCat.get(String(cat.id)) || 0,
        color: (cat.color as string | null) || CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      }))
      .sort((a, b) => b.count - a.count)

    const stats = {
      totalStudents,
      totalDocuments,
      totalCategories,
      totalDownloads,
      popularDocuments,
      recentUsers,
      recentActivity,
      downloadsByMonth,
      documentsByCategory,
    }

    return NextResponse.json({ success: true, data: stats })
  } catch (err) {
    console.error('Admin stats error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
