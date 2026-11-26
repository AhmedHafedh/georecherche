import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { isUuid, safeJsonBody, mapSupabaseError, checkRateLimit } from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const addFavoriteSchema = z.object({
  document_id: z.string().refine(isUuid, 'Invalid document_id UUID'),
})

const FAVORITE_WITH_DOCUMENT_SELECT = `
  id,
  document_id,
  created_at,
  document:documents(
    id,
    title,
    title_ar,
    description,
    slug,
    file_type,
    file_size,
    file_name,
    source,
    status,
    is_deleted,
    download_count,
    view_count,
    created_at,
    category:categories(id, name_fr, name_ar, slug, icon)
  )
`

export async function GET() {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isActive) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Account is suspended' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()
    const { data: favorites, error } = await supabase
      .from('favorites')
      .select(FAVORITE_WITH_DOCUMENT_SELECT)
      .eq('user_id', ctx.user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching favorites:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    // Filter out orphaned, deleted, or unpublished documents
    const activeFavorites = (favorites || []).filter((fav) => {
      const doc = Array.isArray(fav.document) ? fav.document[0] : fav.document
      if (!doc) return false
      if (doc.is_deleted) return false
      if (doc.status !== 'published' && !ctx.isAdmin) return false
      return true
    })

    return NextResponse.json({ success: true, data: activeFavorites }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Favorites GET error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isActive) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Account is suspended' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const rate = checkRateLimit(`favorites:${ctx.user.id}`, 60, 5 * 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Trop de requêtes. Veuillez patienter quelques instants.' },
        {
          status: 429,
          headers: { ...NO_CACHE_HEADERS, 'Retry-After': String(rate.retryAfterSeconds) },
        }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: parsedBody.error },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const parsed = addFavoriteSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'document_id is required' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const { document_id } = parsed.data
    const supabase = await createClient()

    let docQuery = supabase
      .from('documents')
      .select('id')
      .eq('id', document_id)
      .eq('is_deleted', false)

    if (!ctx.isAdmin) {
      docQuery = docQuery.eq('status', 'published')
    }

    const { data: doc, error: docError } = await docQuery.maybeSingle()

    if (docError || !doc) {
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      )
    }

    // Use ignoreDuplicates: true so PostgREST does ON CONFLICT DO NOTHING (avoids UPDATE RLS error)
    const { data: inserted, error } = await supabase
      .from('favorites')
      .upsert(
        { user_id: ctx.user.id, document_id },
        { onConflict: 'user_id,document_id', ignoreDuplicates: true }
      )
      .select(FAVORITE_WITH_DOCUMENT_SELECT)
      .maybeSingle()

    if (error) {
      console.error('Error adding favorite:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    if (!inserted) {
      const { data: existing } = await supabase
        .from('favorites')
        .select(FAVORITE_WITH_DOCUMENT_SELECT)
        .eq('user_id', ctx.user.id)
        .eq('document_id', document_id)
        .maybeSingle()

      return NextResponse.json(
        { success: true, message: 'Document already in favorites', data: existing },
        { status: 200, headers: NO_CACHE_HEADERS }
      )
    }

    return NextResponse.json(
      { success: true, message: 'Document added to favorites', data: inserted },
      { status: 201, headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Favorites POST error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isActive) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Account is suspended' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const rate = checkRateLimit(`favorites:${ctx.user.id}`, 60, 5 * 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Trop de requêtes. Veuillez patienter quelques instants.' },
        {
          status: 429,
          headers: { ...NO_CACHE_HEADERS, 'Retry-After': String(rate.retryAfterSeconds) },
        }
      )
    }

    const { searchParams } = new URL(request.url)
    let document_id = searchParams.get('document_id')

    if (!document_id) {
      const parsedBody = await safeJsonBody<{ document_id?: unknown }>(request)
      if (parsedBody.ok && typeof parsedBody.data.document_id === 'string') {
        document_id = parsedBody.data.document_id
      }
    }

    if (!isUuid(document_id)) {
      return NextResponse.json(
        { success: false, error: 'Valid document_id UUID is required' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', ctx.user.id)
      .eq('document_id', document_id)

    if (error) {
      console.error('Error removing favorite:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    return NextResponse.json(
      { success: true, message: 'Document removed from favorites' },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Favorites DELETE error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
