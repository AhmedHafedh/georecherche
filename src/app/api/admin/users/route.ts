import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  sanitizePostgrestSearch,
  parsePagination,
  safeJsonBody,
  mapSupabaseError,
  getClientIp,
} from '@/lib/security'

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

    const { searchParams } = new URL(request.url)
    const { page, limit, offset } = parsePagination(searchParams, { page: 1, limit: 20, maxLimit: 100 })

    const role = searchParams.get('role')
    const status = searchParams.get('status')
    const rawSearch = searchParams.get('search') || searchParams.get('q')

    if (role && !['student', 'admin'].includes(role)) {
      return NextResponse.json({ success: false, error: 'Invalid role filter' }, { status: 400 })
    }
    if (status && !['active', 'suspended'].includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid status filter' }, { status: 400 })
    }

    const supabase = await createClient()
    let query = supabase
      .from('profiles')
      .select('*, downloads:downloads(count)', { count: 'exact' })

    if (role) {
      query = query.eq('role', role)
    }

    if (status === 'active') {
      query = query.eq('is_active', true)
    } else if (status === 'suspended') {
      query = query.eq('is_active', false)
    }

    if (rawSearch) {
      const safeSearch = sanitizePostgrestSearch(rawSearch)
      if (safeSearch) {
        query = query.or(`email.ilike.%${safeSearch}%,full_name.ilike.%${safeSearch}%`)
      }
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1)

    const { data: rawProfiles, count, error } = await query

    if (error) {
      console.error('Error fetching admin users:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    const profiles = (rawProfiles || []).map((p: Record<string, unknown>) => {
      const dls = p.downloads as Array<{ count?: number }> | { count?: number } | undefined
      return {
        ...p,
        downloads_count: Array.isArray(dls) ? dls[0]?.count || 0 : dls?.count || 0,
      }
    })

    const total = count || 0
    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      success: true,
      data: profiles,
      total,
      page,
      pageSize: limit,
      totalPages,
    })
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

    return NextResponse.json({ success: true, data: updatedProfile })
  } catch (err) {
    console.error('Admin users PATCH error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
