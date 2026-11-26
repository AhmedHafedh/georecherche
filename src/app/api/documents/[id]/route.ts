import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient, createStorageClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { MAX_FILE_SIZE, STORAGE_BUCKET_DOCUMENTS } from '@/lib/constants'
import {
  isUuid,
  isSafeHttpUrl,
  extractSafeDocumentsBucketPath,
  safeJsonBody,
  mapSupabaseError,
  getClientIp,
} from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const emptyToNull = (val: unknown) =>
  typeof val === 'string' && val.trim() === '' ? null : val

const safeOptionalUrl = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(2048)
    .refine((val) => isSafeHttpUrl(val), 'URL must use http(s)')
    .nullable()
    .optional()
)

const safeFileUrlOrPath = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(2048)
    .refine(
      (val) => isSafeHttpUrl(val) || (!val.includes('..') && /^[a-zA-Z0-9/_\-.]+$/.test(val)),
      'Invalid file URL or storage path'
    )
    .nullable()
    .optional()
)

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
  category_id: z.preprocess(
    emptyToNull,
    z.string().refine(isUuid, 'Invalid category_id UUID').nullable().optional()
  ),
  module_id: z.preprocess(
    emptyToNull,
    z.string().refine(isUuid, 'Invalid module_id UUID').nullable().optional()
  ),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  source: z.enum(['local', 'gdrive', 'external']).optional(),
  file_url: safeFileUrlOrPath,
  file_name: z.preprocess(emptyToNull, z.string().trim().max(300).nullable().optional()),
  file_size: z.coerce.number().int().min(0).max(Math.max(MAX_FILE_SIZE, 500_000_000)).nullable().optional(),
  file_type: z.preprocess(emptyToNull, z.string().trim().max(150).nullable().optional()),
  gdrive_id: z.preprocess(emptyToNull, z.string().trim().max(128).nullable().optional()),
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
      return NextResponse.json(
        { success: false, error: 'Invalid document identifier' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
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
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      )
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

    const isActiveAuthenticated = ctx.isAuthenticated && ctx.isActive

    // Check if authenticated active user has favorited
    let is_favorited = false
    if (isActiveAuthenticated && ctx.user) {
      const { data: fav } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', ctx.user.id)
        .eq('document_id', document.id)
        .maybeSingle()

      is_favorited = !!fav
    }

    // Generate inline signed preview URL for local Storage documents when user is authenticated & active
    let preview_url: string | null = null
    if (isActiveAuthenticated) {
      const storagePath = extractSafeDocumentsBucketPath(document.file_url)
      if (storagePath) {
        try {
          const { client: storageClient } = await createStorageClient()
          const { data: signedData, error: signError } = await storageClient.storage
            .from(STORAGE_BUCKET_DOCUMENTS)
            .createSignedUrl(storagePath, 3600)
          if (!signError && signedData?.signedUrl) {
            preview_url = signedData.signedUrl
          } else if (signError) {
            console.error('Preview signed URL error:', signError)
          }
        } catch (signErr) {
          console.error('Preview storage sign exception:', signErr)
        }
      }
    }

    const responseDoc = isActiveAuthenticated
      ? { ...document, is_favorited, preview_url }
      : {
          ...document,
          file_url: null,
          gdrive_download_url: null,
          preview_url: null,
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
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const { id } = await context.params
    if (!isUuid(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid document ID' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: parsedBody.error },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const parsed = updateDocumentSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid update payload' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const updatePayload: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        updatePayload[key] = key === 'slug' && typeof value === 'string' ? value.toLowerCase() : value
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid update fields provided' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()

    // Read current state to avoid clobbering published_at and to detect restore_document transitions
    const { data: existingDoc, error: existingErr } = await supabase
      .from('documents')
      .select('id, status, published_at, is_deleted')
      .eq('id', id)
      .maybeSingle()

    if (existingErr) {
      const mapped = mapSupabaseError(existingErr)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }
    if (!existingDoc) {
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      )
    }

    if (
      updatePayload.status === 'published' &&
      existingDoc.status !== 'published' &&
      !existingDoc.published_at
    ) {
      updatePayload.published_at = new Date().toISOString()
    }

    const isRestoreTransition = existingDoc.is_deleted === true && updatePayload.is_deleted === false
    if (isRestoreTransition && !('deleted_at' in updatePayload)) {
      updatePayload.deleted_at = null
    }

    const { data: updatedDoc, error } = await supabase
      .from('documents')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating document:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: isRestoreTransition ? 'restore_document' : 'update_document',
        resource_type: 'document',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: { title: updatedDoc.title, changes: Object.keys(updatePayload) },
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json({ success: true, data: updatedDoc }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Document PUT error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const { id } = await context.params
    if (!isUuid(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid document ID' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const { searchParams } = new URL(request.url)
    const permanent = searchParams.get('permanent') === 'true'
    const supabase = await createClient()

    if (permanent) {
      const { data: deleted, error } = await supabase
        .from('documents')
        .delete()
        .eq('id', id)
        .select('id, title, source, file_url')
        .maybeSingle()

      if (error) {
        const mapped = mapSupabaseError(error)
        return NextResponse.json(
          { success: false, error: mapped.message },
          { status: mapped.status, headers: NO_CACHE_HEADERS }
        )
      }
      if (!deleted) {
        return NextResponse.json(
          { success: false, error: 'Document not found' },
          { status: 404, headers: NO_CACHE_HEADERS }
        )
      }

      // Clean up physical file in private Storage bucket if managed locally
      if (deleted.source !== 'gdrive' && deleted.source !== 'external') {
        const storagePath = extractSafeDocumentsBucketPath(deleted.file_url)
        if (storagePath) {
          try {
            const { client: storageClient } = await createStorageClient()
            const { error: removeError } = await storageClient.storage
              .from(STORAGE_BUCKET_DOCUMENTS)
              .remove([storagePath])
            if (removeError) {
              console.error('Failed to remove deleted document from Storage:', storagePath, removeError)
            }
          } catch (storageErr) {
            console.error('Storage cleanup error on permanent delete:', storageErr)
          }
        }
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
        return NextResponse.json(
          { success: false, error: mapped.message },
          { status: mapped.status, headers: NO_CACHE_HEADERS }
        )
      }
      if (!updated) {
        return NextResponse.json(
          { success: false, error: 'Document not found' },
          { status: 404, headers: NO_CACHE_HEADERS }
        )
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
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
