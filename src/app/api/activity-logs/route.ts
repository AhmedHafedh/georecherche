import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchPage } from '@/lib/supabase/query'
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
    const { denied } = await authorize('admin')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')?.trim() || null
    const userId = searchParams.get('userId')?.trim() || null
    const resourceType = searchParams.get('resourceType')?.trim() || null
    const rawSearch = searchParams.get('search')?.trim() || searchParams.get('q')?.trim() || null
    const dateFromRaw = searchParams.get('dateFrom')
    const dateToRaw = searchParams.get('dateTo')

    if (userId && !isUuid(userId)) {
      return apiError(400, 'Invalid userId UUID')
    }

    const parsedDateFrom = parseSafeIsoDate(dateFromRaw)
    if (!parsedDateFrom.valid) {
      return apiError(400, 'Invalid dateFrom parameter')
    }
    const parsedDateTo = parseSafeIsoDate(dateToRaw)
    if (!parsedDateTo.valid) {
      return apiError(400, 'Invalid dateTo parameter')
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
      return apiError(mapped.status, mapped.message)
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
    return apiError(500, 'Internal server error')
  }
}
