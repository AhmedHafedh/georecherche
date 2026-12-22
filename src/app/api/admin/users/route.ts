import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchPage } from '@/lib/supabase/query'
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
    const { denied } = await authorize('admin')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Supabase is not configured')
    }

    const { searchParams } = new URL(request.url)
    const { page, limit, offset } = parsePagination(searchParams, { page: 1, limit: 50, maxLimit: 100 })

    const role = searchParams.get('role')
    const status = searchParams.get('status')
    const rawSearch = searchParams.get('search') || searchParams.get('q')

    if (role && !['student', 'admin'].includes(role)) {
      return apiError(400, 'Invalid role filter')
    }
    if (status && !['active', 'suspended'].includes(status)) {
      return apiError(400, 'Invalid status filter')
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
      return apiError(mapped.status, mapped.message)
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
    return apiError(500, 'Internal server error')
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { ctx, denied } = await authorize('admin')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Supabase is not configured')
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return apiError(400, parsedBody.error)
    }

    const parsed = patchUserSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return apiError(400, parsed.error.issues[0]?.message || 'Invalid user update payload')
    }

    const { id, is_active, role } = parsed.data

    // Prevent admin from deactivating or demoting themselves
    if (id === ctx.user.id) {
      if (is_active === false) {
        return apiError(400, 'Cannot deactivate your own admin account')
      }
      if (role && role !== 'admin') {
        return apiError(400, 'Cannot demote your own admin account')
      }
    }

    const updatePayload: Record<string, unknown> = {}
    if (is_active !== undefined) updatePayload.is_active = is_active
    if (role !== undefined) updatePayload.role = role

    if (Object.keys(updatePayload).length === 0) {
      return apiError(400, 'No valid update fields provided')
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
      return apiError(mapped.status, mapped.message)
    }

    if (!updatedProfile) {
      return apiError(404, 'User profile not found')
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
    return apiError(500, 'Internal server error')
  }
}
