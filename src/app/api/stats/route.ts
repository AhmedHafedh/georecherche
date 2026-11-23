import { NextResponse } from 'next/server'
import { createAdminClient, createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { NO_CACHE_HEADERS } from '@/lib/categories'
import type { PublicPlatformStats } from '@/lib/admin-data'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    // 1. Prefer server-side service role aggregation when configured (returns ONLY aggregate numbers, zero PII)
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
    if (serviceKey && !serviceKey.includes('your-service-role-key') && serviceKey.length > 20) {
      try {
        const admin = createAdminClient()
        const [
          docsRes,
          rootCatsRes,
          allCatsRes,
          programsRes,
          usersRes,
          studentsRes,
          downloadsRes,
          searchesRes,
        ] = await Promise.all([
          admin
            .from('documents')
            .select('view_count', { count: 'exact' })
            .eq('status', 'published')
            .eq('is_deleted', false),
          admin
            .from('categories')
            .select('id', { count: 'exact', head: true })
            .eq('is_active', true)
            .is('parent_id', null),
          admin.from('categories').select('id', { count: 'exact', head: true }).eq('is_active', true),
          admin.from('programs').select('id', { count: 'exact', head: true }).eq('is_active', true),
          admin.from('profiles').select('id', { count: 'exact', head: true }).eq('is_active', true),
          admin
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .eq('role', 'student')
            .eq('is_active', true),
          admin.from('downloads').select('id', { count: 'exact', head: true }),
          admin.from('search_queries').select('id', { count: 'exact', head: true }),
        ])

        const firstErr =
          docsRes.error ||
          rootCatsRes.error ||
          allCatsRes.error ||
          programsRes.error ||
          usersRes.error ||
          studentsRes.error ||
          downloadsRes.error ||
          searchesRes.error

        if (!firstErr) {
          const totalViews = (docsRes.data || []).reduce(
            (acc, row) => acc + Number((row as { view_count?: number }).view_count || 0),
            0
          )

          const stats: PublicPlatformStats = {
            totalDocuments: docsRes.count ?? 0,
            totalCategories: rootCatsRes.count ?? 0,
            totalAllCategories: allCatsRes.count ?? 0,
            totalPrograms: programsRes.count ?? 0,
            totalUsers: usersRes.count ?? 0,
            totalStudents: studentsRes.count ?? 0,
            totalDownloads: downloadsRes.count ?? 0,
            totalViews,
            totalSearches: searchesRes.count ?? 0,
          }

          return NextResponse.json({ success: true, data: stats }, { headers: NO_CACHE_HEADERS })
        }
      } catch (adminErr) {
        console.warn('Public stats admin client fallback to RPC:', adminErr)
      }
    }

    // 2. Standard anon/authenticated client via read-only aggregate RPC (zero PII)
    const supabase = await createClient()
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_platform_stats')

    if (!rpcError && rpcData && typeof rpcData === 'object') {
      const r = rpcData as Record<string, unknown>
      const stats: PublicPlatformStats = {
        totalDocuments: Number(r.total_documents || 0),
        totalCategories: Number(r.total_categories || 0),
        totalAllCategories: Number(r.total_all_categories || 0),
        totalPrograms: Number(r.total_programs || 0),
        totalUsers: Number(r.total_users || 0),
        totalStudents: Number(r.total_students || 0),
        totalDownloads: Number(r.total_downloads || 0),
        totalViews: Number(r.total_views || 0),
        totalSearches: Number(r.total_searches || 0),
      }
      return NextResponse.json({ success: true, data: stats }, { headers: NO_CACHE_HEADERS })
    }

    // 3. Fallback to direct public-table counts if RPC is not yet deployed
    const [docsRes, rootCatsRes, allCatsRes, programsRes] = await Promise.all([
      supabase
        .from('documents')
        .select('view_count', { count: 'exact' })
        .eq('status', 'published')
        .eq('is_deleted', false),
      supabase
        .from('categories')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true)
        .is('parent_id', null),
      supabase.from('categories').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('programs').select('id', { count: 'exact', head: true }).eq('is_active', true),
    ])

    const queryErr = docsRes.error || rootCatsRes.error || allCatsRes.error || programsRes.error
    if (queryErr) {
      console.error('Public stats query error:', queryErr)
      return NextResponse.json(
        { success: false, error: 'Impossible de récupérer les statistiques depuis la base de données' },
        { status: 500, headers: NO_CACHE_HEADERS }
      )
    }

    const totalViews = (docsRes.data || []).reduce(
      (acc, row) => acc + Number((row as { view_count?: number }).view_count || 0),
      0
    )

    const stats: PublicPlatformStats = {
      totalDocuments: docsRes.count ?? 0,
      totalCategories: rootCatsRes.count ?? 0,
      totalAllCategories: allCatsRes.count ?? 0,
      totalPrograms: programsRes.count ?? 0,
      totalUsers: 0,
      totalStudents: 0,
      totalDownloads: 0,
      totalViews,
      totalSearches: 0,
    }

    return NextResponse.json({ success: true, data: stats }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Public stats GET error:', err)
    return NextResponse.json(
      { success: false, error: 'Erreur interne lors du chargement des statistiques' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
