import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchPage } from '@/lib/supabase/query'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  sanitizePostgrestSearch,
  parsePagination,
  safeJsonBody,
  mapSupabaseError,
  getClientIp,
} from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const patchUserSchema = z.object({
  id: z.string().refine(isUuid, 'Valid user UUID is required'),
  is_active: z.boolean().optional(),
  role: z.enum(['student', 'admin']).optional(),
})

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url)
    const { page, limit, offset } = parsePagination(searchParams, { page: 1, limit: 50, maxLimit: 100 })

    const role = searchParams.get('role')
    const status = searchParams.get('status')
    const rawSearch = searchParams.get('search') || searchParams.get('q')

    if (role && !['student', 'admin'].includes(role)) {
      return NextResponse.json({ success: false, error: 'Invalid role filter' }, { status: 400 })
    }
    if (status && !['active', 'suspended'].includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid status filter' }, { status: 400 })
    }

    // Uses authenticated admin's Supabase client + RLS ("Users and admins can view profiles")
    const supabase = await createClient()
    const safeSearch = rawSearch ? sanitizePostgrestSearch(rawSearch) : ''

    const buildProfilesQuery = (selectClause: string) => {
      let q = supabase.from('profiles').select(selectClause, { count: 'exact' })
      if (role) {
        q = q.eq('role', role)
      }
      if (status === 'active') {
        q = q.eq('is_active', true)
      } else if (status === 'suspended') {
        q = q.eq('is_active', false)
      }
      if (safeSearch) {
        q = q.or(
          `email.ilike.%${safeSearch}%,full_name.ilike.%${safeSearch}%,university.ilike.%${safeSearch}%`
        )
      }
      return fetchPage(q.order('created_at', { ascending: false }), offset, limit)
    }

    const [primaryRes, studentsCountRes, adminsCountRes, activeCountRes] = await Promise.all([
      buildProfilesQuery('*, downloads:downloads(count)'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_active', true),
    ])

    let rawProfiles = primaryRes.data as Array<Record<string, unknown>> | null
    let count = primaryRes.count
    let queryError = primaryRes.error

    // Fallback without embedded downloads join if PostgREST relationship is unavailable
    if (queryError) {
      const fallbackRes = await buildProfilesQuery('*')
      rawProfiles = fallbackRes.data as Array<Record<string, unknown>> | null
      count = fallbackRes.count
      queryError = fallbackRes.error
    }

    if (queryError) {
      console.error('Error fetching admin users:', queryError)
      const mapped = mapSupabaseError(queryError)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    const profiles: Array<Record<string, unknown>> = (rawProfiles || []).map((p) => {
      const dls = p.downloads as Array<{ count?: number }> | { count?: number } | undefined
      return {
        ...p,
        downloads_count: Array.isArray(dls) ? dls[0]?.count || 0 : dls?.count || 0,
      }
    })

    const total = count || 0
    const totalPages = Math.ceil(total / limit)

    return NextResponse.json(
      {
        success: true,
        data: profiles,
        total,
        page,
        pageSize: limit,
        totalPages,
        summary: {
          totalStudents: studentsCountRes.count ?? profiles.filter((p) => p.role === 'student').length,
          totalAdmins: adminsCountRes.count ?? profiles.filter((p) => p.role === 'admin').length,
          totalActive: activeCountRes.count ?? profiles.filter((p) => Boolean(p.is_active)).length,
        },
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Admin users GET error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: false, error: 'Supabase is not configured' }, { status: 503 })
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json({ success: false, error: parsedBody.error }, { status: 400 })
    }

    const parsed = patchUserSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid user update payload' },
        { status: 400 }
      )
    }

    const { id, is_active, role } = parsed.data

    // Prevent admin from deactivating or demoting themselves
    if (id === ctx.user.id) {
      if (is_active === false) {
        return NextResponse.json(
          { success: false, error: 'Cannot deactivate your own admin account' },
          { status: 400 }
        )
      }
      if (role && role !== 'admin') {
        return NextResponse.json(
          { success: false, error: 'Cannot demote your own admin account' },
          { status: 400 }
        )
      }
    }

    const updatePayload: Record<string, unknown> = {}
    if (is_active !== undefined) updatePayload.is_active = is_active
    if (role !== undefined) updatePayload.role = role

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ success: false, error: 'No valid update fields provided' }, { status: 400 })
    }

    // Uses authenticated admin's Supabase client + RLS ("Admins have full control over profiles")
    const supabase = await createClient()
    const { data: updatedProfile, error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating user profile:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    if (!updatedProfile) {
      return NextResponse.json({ success: false, error: 'User profile not found' }, { status: 404 })
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action:
          is_active === false
            ? 'suspend_user'
            : is_active === true
              ? 'activate_user'
              : 'update_user_role',
        resource_type: 'user',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: updatePayload,
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json({ success: true, data: updatedProfile }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Admin users PATCH error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
