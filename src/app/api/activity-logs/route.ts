import { NextRequest, NextResponse } from 'next/server'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchPage } from '@/lib/supabase/query'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  parsePagination,
  parseSafeIsoDate,
  sanitizePostgrestSearch,
  mapSupabaseError,
} from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')?.trim() || null
    const userId = searchParams.get('userId')?.trim() || null
    const resourceType = searchParams.get('resourceType')?.trim() || null
    const rawSearch = searchParams.get('search')?.trim() || searchParams.get('q')?.trim() || null
    const dateFromRaw = searchParams.get('dateFrom')
    const dateToRaw = searchParams.get('dateTo')

    if (userId && !isUuid(userId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid userId UUID' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const parsedDateFrom = parseSafeIsoDate(dateFromRaw)
    if (!parsedDateFrom.valid) {
      return NextResponse.json(
        { success: false, error: 'Invalid dateFrom parameter' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }
    const parsedDateTo = parseSafeIsoDate(dateToRaw)
    if (!parsedDateTo.valid) {
      return NextResponse.json(
        { success: false, error: 'Invalid dateTo parameter' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const { page, limit, offset } = parsePagination(searchParams, { page: 1, limit: 20, maxLimit: 100 })

    const supabase = await createClient()
    let query = supabase
      .from('activity_logs')
      .select('*, user:profiles(id, email, full_name, role)', { count: 'exact' })

    if (action) {
      query = query.eq('action', action)
    }
    if (userId) {
      query = query.eq('user_id', userId)
    }
    if (resourceType) {
      query = query.eq('resource_type', resourceType)
    }
    if (rawSearch) {
      const safeSearch = sanitizePostgrestSearch(rawSearch)
      if (safeSearch) {
        query = query.or(
          `action.ilike.%${safeSearch}%,resource_type.ilike.%${safeSearch}%,ip_address.ilike.%${safeSearch}%`
        )
      }
    }
    if (parsedDateFrom.iso) {
      query = query.gte('created_at', parsedDateFrom.iso)
    }
    if (parsedDateTo.iso) {
      query = query.lte('created_at', parsedDateTo.iso)
    }

    query = query.order('created_at', { ascending: false })

    const { data: logs, count, error } = await fetchPage(query, offset, limit)

    if (error) {
      console.error('Activity logs GET error:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    const total = count || 0
    return NextResponse.json(
      {
        success: true,
        data: logs || [],
        total,
        page,
        pageSize: limit,
        totalPages: Math.ceil(total / limit),
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Activity logs GET error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
