import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  parsePagination,
  parseSafeIsoDate,
  mapSupabaseError,
} from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')?.trim() || null
    const userId = searchParams.get('userId')?.trim() || null
    const resourceType = searchParams.get('resourceType')?.trim() || null
    const dateFromRaw = searchParams.get('dateFrom')
    const dateToRaw = searchParams.get('dateTo')

    if (userId && !isUuid(userId)) {
      return NextResponse.json({ success: false, error: 'Invalid userId UUID' }, { status: 400 })
    }

    const parsedDateFrom = parseSafeIsoDate(dateFromRaw)
    if (!parsedDateFrom.valid) {
      return NextResponse.json({ success: false, error: 'Invalid dateFrom parameter' }, { status: 400 })
    }
    const parsedDateTo = parseSafeIsoDate(dateToRaw)
    if (!parsedDateTo.valid) {
      return NextResponse.json({ success: false, error: 'Invalid dateTo parameter' }, { status: 400 })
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
    if (parsedDateFrom.iso) {
      query = query.gte('created_at', parsedDateFrom.iso)
    }
    if (parsedDateTo.iso) {
      query = query.lte('created_at', parsedDateTo.iso)
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1)

    const { data: logs, count, error } = await query

    if (error) {
      console.error('Activity logs GET error:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    const total = count || 0
    return NextResponse.json({
      success: true,
      data: logs || [],
      total,
      page,
      pageSize: limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (err) {
    console.error('Activity logs GET error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
