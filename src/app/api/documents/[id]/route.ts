import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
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
import { DOCUMENT_DETAIL_SELECT, personalizeDocuments } from '@/lib/catalogue'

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
      return apiError(400, 'Invalid document identifier')
    }

    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const supabase = await createClient()
    const ctx = await getAuthContext()

    let query = supabase
      .from('documents')
      .select(DOCUMENT_DETAIL_SELECT)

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
      return apiError(404, 'Document not found')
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
    const [visible] = await personalizeDocuments(supabase, ctx, [document])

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

    const responseDoc = { ...visible, preview_url }

    return NextResponse.json(
      {
        success: true,
        data: responseDoc,
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Document detail GET error:', err)
    return apiError(500, 'Internal server error')
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { ctx, denied } = await authorize('admin')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const { id } = await context.params
    if (!isUuid(id)) {
      return apiError(400, 'Invalid document ID')
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return apiError(400, parsedBody.error)
    }

    const parsed = updateDocumentSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return apiError(400, parsed.error.issues[0]?.message || 'Invalid update payload')
    }

    const updatePayload: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        updatePayload[key] = key === 'slug' && typeof value === 'string' ? value.toLowerCase() : value
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return apiError(400, 'No valid update fields provided')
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
      return apiError(mapped.status, mapped.message)
    }
    if (!existingDoc) {
      return apiError(404, 'Document not found')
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
      return apiError(mapped.status, mapped.message)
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
    return apiError(500, 'Internal server error')
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { ctx, denied } = await authorize('admin')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const { id } = await context.params
    if (!isUuid(id)) {
      return apiError(400, 'Invalid document ID')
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
        return apiError(mapped.status, mapped.message)
      }
      if (!deleted) {
        return apiError(404, 'Document not found')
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
        return apiError(mapped.status, mapped.message)
      }
      if (!updated) {
        return apiError(404, 'Document not found')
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
    return apiError(500, 'Internal server error')
  }
}
