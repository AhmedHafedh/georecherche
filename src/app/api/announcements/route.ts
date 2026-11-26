import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  parseSafeIsoDate,
  safeJsonBody,
  mapSupabaseError,
  getClientIp,
} from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const ANNOUNCEMENT_TYPES = ['info', 'warning', 'success', 'error'] as const

const createAnnouncementSchema = z.object({
  title_fr: z.string().trim().min(1, 'Titre en français requis').max(300),
  title_ar: z.string().trim().max(300).nullable().optional(),
  content_fr: z.string().trim().min(1, 'Contenu en français requis').max(5000),
  content_ar: z.string().trim().max(5000).nullable().optional(),
  type: z.enum(ANNOUNCEMENT_TYPES).default('info'),
  is_active: z.boolean().default(true),
  starts_at: z.string().nullable().optional(),
  ends_at: z.string().nullable().optional(),
})

const updateAnnouncementSchema = z.object({
  id: z.string().refine(isUuid, 'ID invalide'),
  title_fr: z.string().trim().min(1).max(300).optional(),
  title_ar: z.string().trim().max(300).nullable().optional(),
  content_fr: z.string().trim().min(1).max(5000).optional(),
  content_ar: z.string().trim().max(5000).nullable().optional(),
  type: z.enum(ANNOUNCEMENT_TYPES).optional(),
  is_active: z.boolean().optional(),
  starts_at: z.string().nullable().optional(),
  ends_at: z.string().nullable().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const all = searchParams.get('all') === 'true'

    if (all) {
      const ctx = await getAuthContext()
      if (!ctx.isAuthenticated) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
      }
      if (!ctx.isAdmin) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
      }
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: true, configured: false, data: [] })
    }

    const supabase = await createClient()
    let query = supabase.from('announcements').select('*')

    if (!all) {
      const now = new Date().toISOString()
      query = query
        .eq('is_active', true)
        .or(`starts_at.is.null,starts_at.lte.${now}`)
        .or(`ends_at.is.null,ends_at.gte.${now}`)
    }

    query = query.order('created_at', { ascending: false })

    const { data, error } = await query

    if (error) {
      console.error('Error fetching announcements:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    return NextResponse.json({ success: true, data: data || [] }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Announcements GET error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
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

    const parsed = createAnnouncementSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Données invalides' },
        { status: 400 }
      )
    }

    const v = parsed.data
    const parsedStarts = parseSafeIsoDate(v.starts_at)
    if (!parsedStarts.valid) {
      return NextResponse.json({ success: false, error: 'Date starts_at invalide' }, { status: 400 })
    }
    const parsedEnds = parseSafeIsoDate(v.ends_at)
    if (!parsedEnds.valid) {
      return NextResponse.json({ success: false, error: 'Date ends_at invalide' }, { status: 400 })
    }
    if (parsedStarts.iso && parsedEnds.iso && new Date(parsedEnds.iso) < new Date(parsedStarts.iso)) {
      return NextResponse.json(
        { success: false, error: 'La date de fin doit être postérieure ou égale à la date de début.' },
        { status: 400 }
      )
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 503 })
    }

    const supabase = await createClient()
    const { data: announcement, error } = await supabase
      .from('announcements')
      .insert({
        title_fr: v.title_fr,
        title_ar: v.title_ar ?? null,
        content_fr: v.content_fr,
        content_ar: v.content_ar ?? null,
        type: v.type,
        is_active: v.is_active,
        starts_at: parsedStarts.iso,
        ends_at: parsedEnds.iso,
        created_by: ctx.user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating announcement:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'create_announcement',
        resource_type: 'announcement',
        resource_id: announcement.id,
        ip_address: getClientIp(request),
        metadata: { title: announcement.title_fr, type: announcement.type },
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json({ success: true, data: announcement }, { status: 201, headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Announcements POST error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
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

    const parsed = updateAnnouncementSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Données invalides' },
        { status: 400 }
      )
    }

    const { id, starts_at, ends_at, ...rest } = parsed.data
    const updatePayload: Record<string, unknown> = {}

    if (rest.title_fr !== undefined) updatePayload.title_fr = rest.title_fr
    if (rest.title_ar !== undefined) updatePayload.title_ar = rest.title_ar
    if (rest.content_fr !== undefined) updatePayload.content_fr = rest.content_fr
    if (rest.content_ar !== undefined) updatePayload.content_ar = rest.content_ar
    if (rest.type !== undefined) updatePayload.type = rest.type
    if (rest.is_active !== undefined) updatePayload.is_active = rest.is_active

    if (starts_at !== undefined) {
      const parsedStarts = parseSafeIsoDate(starts_at)
      if (!parsedStarts.valid) {
        return NextResponse.json({ success: false, error: 'Date starts_at invalide' }, { status: 400 })
      }
      updatePayload.starts_at = parsedStarts.iso
    }

    if (ends_at !== undefined) {
      const parsedEnds = parseSafeIsoDate(ends_at)
      if (!parsedEnds.valid) {
        return NextResponse.json({ success: false, error: 'Date ends_at invalide' }, { status: 400 })
      }
      updatePayload.ends_at = parsedEnds.iso
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ success: false, error: 'Aucun champ valide à mettre à jour' }, { status: 400 })
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 503 })
    }

    const supabase = await createClient()

    if ('starts_at' in updatePayload || 'ends_at' in updatePayload) {
      const { data: existing } = await supabase
        .from('announcements')
        .select('starts_at, ends_at')
        .eq('id', id)
        .maybeSingle()

      const effectiveStart =
        'starts_at' in updatePayload
          ? (updatePayload.starts_at as string | null)
          : (existing?.starts_at ?? null)
      const effectiveEnd =
        'ends_at' in updatePayload
          ? (updatePayload.ends_at as string | null)
          : (existing?.ends_at ?? null)

      if (effectiveStart && effectiveEnd && new Date(effectiveEnd) < new Date(effectiveStart)) {
        return NextResponse.json(
          { success: false, error: 'La date de fin doit être postérieure ou égale à la date de début.' },
          { status: 400 }
        )
      }
    }

    updatePayload.updated_at = new Date().toISOString()

    const { data: announcement, error } = await supabase
      .from('announcements')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'update_announcement',
        resource_type: 'announcement',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: { title: announcement.title_fr, type: announcement.type },
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json({ success: true, data: announcement }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Announcements PUT error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    let id = searchParams.get('id')

    if (!id) {
      const parsedBody = await safeJsonBody<{ id?: unknown }>(request)
      if (parsedBody.ok && typeof parsedBody.data.id === 'string') {
        id = parsedBody.data.id
      }
    }

    if (!isUuid(id)) {
      return NextResponse.json({ success: false, error: 'ID UUID valide requis' }, { status: 400 })
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 503 })
    }

    const supabase = await createClient()
    const { data: deleted, error } = await supabase
      .from('announcements')
      .delete()
      .eq('id', id)
      .select('id, title_fr, type')
      .maybeSingle()

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Annonce introuvable' }, { status: 404 })
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'delete_announcement',
        resource_type: 'announcement',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: { title: deleted.title_fr, type: deleted.type },
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json(
      { success: true, message: 'Annonce supprimée avec succès' },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Announcements DELETE error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
