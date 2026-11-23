import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  isSafeHttpUrl,
  safeJsonBody,
  mapSupabaseError,
  getClientIp,
} from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const safeOptionalUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((val) => isSafeHttpUrl(val), 'URL must use http(s)')
  .nullable()
  .optional()

const safeFileUrlOrPath = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (val) => isSafeHttpUrl(val) || (!val.includes('..') && /^[a-zA-Z0-9/_\-.]+$/.test(val)),
    'Invalid file URL or storage path'
  )
  .nullable()
  .optional()

const updateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  title_ar: z.string().trim().max(300).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  description_ar: z.string().trim().max(5000).nullable().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/i, 'Invalid slug format')
    .optional(),
  category_id: z.string().refine(isUuid, 'Invalid category_id UUID').nullable().optional(),
  module_id: z.string().refine(isUuid, 'Invalid module_id UUID').nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  source: z.enum(['local', 'gdrive', 'external']).optional(),
  file_url: safeFileUrlOrPath,
  file_name: z.string().trim().max(300).nullable().optional(),
  file_size: z.coerce.number().int().min(0).max(500_000_000).nullable().optional(),
  file_type: z.string().trim().max(150).nullable().optional(),
  gdrive_id: z.string().trim().max(128).nullable().optional(),
  gdrive_view_url: safeOptionalUrl,
  gdrive_download_url: safeOptionalUrl,
  external_url: safeOptionalUrl,
  thumbnail_url: safeOptionalUrl,
  tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  language: z.enum(['fr', 'ar', 'mixed']).optional(),
  year: z.coerce.number().int().min(1900).max(2100).nullable().optional(),
  page_count: z.coerce.number().int().min(0).max(20000).nullable().optional(),
  is_featured: z.boolean().optional(),
  is_free: z.boolean().optional(),
  is_deleted: z.boolean().optional(),
  deleted_at: z.string().datetime().nullable().optional(),
})

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    if (!id || id.length > 200) {
      return NextResponse.json({ success: false, error: 'Invalid document identifier' }, { status: 400 })
    }

    const supabase = await createClient()
    const ctx = await getAuthContext()

    let query = supabase
      .from('documents')
      .select(`
        *,
        category:categories(id, name_fr, name_ar, slug, icon),
        module:modules(
          id, name_fr, name_ar, code,
          semester:semesters(
            id, name_fr, name_ar, number,
            program:programs(id, name_fr, name_ar, slug)
          )
        )
      `)

    if (isUuid(id)) {
      query = query.eq('id', id)
    } else {
      query = query.eq('slug', id)
    }

    if (!ctx.isAdmin) {
      query = query.eq('is_deleted', false).eq('status', 'published')
    }

    const { data: document, error } = await query.single()

    if (error || !document) {
      return NextResponse.json({ success: false, error: 'Document not found' }, { status: 404 })
    }

    // Increment view count atomically via SECURITY DEFINER RPC
    try {
      const { error: rpcError } = await supabase.rpc('increment_document_views', {
        doc_id: document.id,
      })
      if (rpcError) {
        console.error('increment_document_views RPC error:', rpcError)
      }
    } catch {}

    // Check if authenticated user has favorited
    let is_favorited = false
    if (ctx.user) {
      const { data: fav } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', ctx.user.id)
        .eq('document_id', document.id)
        .maybeSingle()

      is_favorited = !!fav
    }

    const responseDoc = ctx.isAuthenticated
      ? { ...document, is_favorited }
      : {
          ...document,
          file_url: null,
          gdrive_download_url: null,
          is_favorited,
        }

    return NextResponse.json(
      {
        success: true,
        data: responseDoc,
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Document detail GET error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const { id } = await context.params
    if (!isUuid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid document ID' }, { status: 400 })
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json({ success: false, error: parsedBody.error }, { status: 400 })
    }

    const parsed = updateDocumentSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid update payload' },
        { status: 400 }
      )
    }

    const updatePayload: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        updatePayload[key] = value
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ success: false, error: 'No valid update fields provided' }, { status: 400 })
    }

    if (updatePayload.status === 'published' && !('published_at' in updatePayload)) {
      updatePayload.published_at = new Date().toISOString()
    }

    const supabase = await createClient()
    const { data: updatedDoc, error } = await supabase
      .from('documents')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating document:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'update_document',
        resource_type: 'document',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: { changes: Object.keys(updatePayload) },
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json({ success: true, data: updatedDoc }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Document PUT error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const { id } = await context.params
    if (!isUuid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid document ID' }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const permanent = searchParams.get('permanent') === 'true'
    const supabase = await createClient()

    if (permanent) {
      const { data: deleted, error } = await supabase
        .from('documents')
        .delete()
        .eq('id', id)
        .select('id')
        .maybeSingle()

      if (error) {
        const mapped = mapSupabaseError(error)
        return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
      }
      if (!deleted) {
        return NextResponse.json({ success: false, error: 'Document not found' }, { status: 404 })
      }
    } else {
      const { data: updated, error } = await supabase
        .from('documents')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('id')
        .maybeSingle()

      if (error) {
        const mapped = mapSupabaseError(error)
        return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
      }
      if (!updated) {
        return NextResponse.json({ success: false, error: 'Document not found' }, { status: 404 })
      }
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: permanent ? 'hard_delete_document' : 'soft_delete_document',
        resource_type: 'document',
        resource_id: id,
        ip_address: getClientIp(request),
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json(
      {
        success: true,
        message: permanent ? 'Document permanently deleted' : 'Document moved to trash',
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Document DELETE error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
