import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import { z } from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchPage } from '@/lib/supabase/query'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  parsePagination,
  safeJsonBody,
  mapSupabaseError,
  getClientIp,
  checkRateLimit,
} from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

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
      return apiError(429, 'Trop de signalements envoyés. Veuillez réessayer plus tard.', { 'Retry-After': String(rate.retryAfterSeconds) })
    }

    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return apiError(400, parsedBody.error)
    }

    const parsed = createReportSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return apiError(400, parsed.error.issues[0]?.message || 'Données de signalement invalides')
    }

    const ctx = await getAuthContext()
    if (ctx.isAuthenticated && !ctx.isActive) {
      return apiError(403, 'Forbidden: Account is suspended')
    }

    const { document_id, reason, description } = parsed.data
    const supabase = await createClient()

    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('id, title')
      .eq('id', document_id)
      .eq('is_deleted', false)
      .maybeSingle()

    if (docError || !doc) {
      return apiError(404, 'Document introuvable')
    }

    // The row is not read back: RLS hides reports from anonymous reporters, so asking for it
    // would make the insert fail.
    const { error } = await supabase.from('reports').insert({
      document_id,
      reporter_id: ctx.user?.id || null,
      reason,
      description: description || null,
      status: 'pending',
    })

    if (error) {
      console.error('Error inserting report:', error)
      const mapped = mapSupabaseError(error)
      return apiError(mapped.status, mapped.message)
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Signalement enregistré avec succès. Merci de contribuer à la qualité de GeoRecherche.',
      },
      { status: 201, headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Reports POST error:', err)
    return apiError(500, 'Internal server error')
  }
}

export async function GET(request: NextRequest) {
  try {
    const { denied } = await authorize('admin')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    if (status && !(REPORT_STATUSES as readonly string[]).includes(status)) {
      return apiError(400, 'Invalid status filter')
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

    query = query.order('created_at', { ascending: false })

    const { data, count, error } = await fetchPage(query, offset, limit)

    if (error) {
      console.error('Reports GET error:', error)
      const mapped = mapSupabaseError(error)
      return apiError(mapped.status, mapped.message)
    }

    const total = count || 0
    return NextResponse.json(
      {
        success: true,
        data: data || [],
        total,
        page,
        pageSize: limit,
        totalPages: Math.ceil(total / limit),
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Reports GET error:', err)
    return apiError(500, 'Internal server error')
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { ctx, denied } = await authorize('admin')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return apiError(400, parsedBody.error)
    }

    const parsed = updateReportSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return apiError(400, parsed.error.issues[0]?.message || 'Données invalides')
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
      return apiError(mapped.status, mapped.message)
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'update_report',
        resource_type: 'report',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: {
          status,
          resolution_note: resolution_note ?? null,
          document_id: updatedReport?.document_id ?? null,
        },
      })
    } catch {}

    return NextResponse.json({ success: true, data: updatedReport }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Reports PATCH error:', err)
    return apiError(500, 'Internal server error')
  }
}
