import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  parsePagination,
  safeJsonBody,
  mapSupabaseError,
  getClientIp,
  checkRateLimit,
} from '@/lib/security'

export const dynamic = 'force-dynamic'

const REPORT_STATUSES = ['pending', 'reviewed', 'resolved', 'dismissed'] as const

const createReportSchema = z.object({
  document_id: z.string().refine(isUuid, 'Identifiant de document invalide'),
  reason: z.string().trim().min(2, 'Motif du signalement requis').max(120, 'Motif trop long'),
  description: z.string().trim().max(2000, 'Description trop longue (max 2000 caractères)').nullable().optional(),
})

const updateReportSchema = z.object({
  id: z.string().refine(isUuid, 'Identifiant de signalement invalide'),
  status: z.enum(REPORT_STATUSES),
  resolution_note: z.string().trim().max(2000).nullable().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rate = checkRateLimit(`reports:${ip}`, 10, 15 * 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Trop de signalements envoyés. Veuillez réessayer plus tard.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json({ success: false, error: parsedBody.error }, { status: 400 })
    }

    const parsed = createReportSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Données de signalement invalides' },
        { status: 400 }
      )
    }

    const { document_id, reason, description } = parsed.data
    const ctx = await getAuthContext()
    const supabase = await createClient()

    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('id, title')
      .eq('id', document_id)
      .eq('is_deleted', false)
      .maybeSingle()

    if (docError || !doc) {
      return NextResponse.json({ success: false, error: 'Document introuvable' }, { status: 404 })
    }

    const { data: report, error } = await supabase
      .from('reports')
      .insert({
        document_id,
        reporter_id: ctx.user?.id || null,
        reason,
        description: description || null,
        status: 'pending',
      })
      .select()
      .single()

    if (error) {
      console.error('Error inserting report:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Signalement enregistré avec succès. Merci de contribuer à la qualité de GeoRecherche.',
        data: report,
      },
      { status: 201 }
    )
  } catch (err) {
    console.error('Reports POST error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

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
    const status = searchParams.get('status')
    if (status && !(REPORT_STATUSES as readonly string[]).includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid status filter' }, { status: 400 })
    }

    const { page, limit, offset } = parsePagination(searchParams, { page: 1, limit: 20, maxLimit: 100 })

    const supabase = await createClient()
    let query = supabase
      .from('reports')
      .select(
        `
        *,
        document:documents(id, title, slug, file_type, source),
        reporter:profiles!reports_reporter_id_fkey(id, email, full_name)
      `,
        { count: 'exact' }
      )

    if (status) {
      query = query.eq('status', status)
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1)

    const { data, count, error } = await query

    if (error) {
      console.error('Reports GET error:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    const total = count || 0
    return NextResponse.json({
      success: true,
      data: data || [],
      total,
      page,
      pageSize: limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (err) {
    console.error('Reports GET error:', err)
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

    const parsed = updateReportSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Données invalides' },
        { status: 400 }
      )
    }

    const { id, status, resolution_note } = parsed.data
    const supabase = await createClient()

    const { data: updatedReport, error } = await supabase
      .from('reports')
      .update({
        status,
        resolution_note: resolution_note ?? null,
        reviewed_by: ctx.user.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    return NextResponse.json({ success: true, data: updatedReport })
  } catch (err) {
    console.error('Reports PATCH error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
