import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient, createStorageClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchPage } from '@/lib/supabase/query'
import { getAuthContext } from '@/lib/auth'
import { MAX_FILE_SIZE, STORAGE_BUCKET_DOCUMENTS } from '@/lib/constants'
import {
  isUuid,
  isSafeHttpUrl,
  extractSafeDocumentsBucketPath,
  parsePagination,
  safeJsonBody,
  mapSupabaseError,
  generateSafeSlug,
  getClientIp,
} from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'
import { DOCUMENT_LIST_SELECT, DOCUMENT_TEXT_COLUMNS, personalizeDocuments, resolveCategoryIds } from '@/lib/catalogue'
import { buildFormatFilter, buildTextFilters } from '@/lib/search'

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

const createDocumentSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300),
  title_ar: z.string().trim().max(300).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  description_ar: z.string().trim().max(5000).nullable().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/i, 'Slug must contain only letters, numbers, and hyphens')
    .optional(),
  category_id: z.preprocess(
    emptyToNull,
    z.string().refine(isUuid, 'Invalid category_id UUID').nullable().optional()
  ),
  module_id: z.preprocess(
    emptyToNull,
    z.string().refine(isUuid, 'Invalid module_id UUID').nullable().optional()
  ),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
  source: z.enum(['local', 'gdrive', 'external']).default('local'),
  file_url: safeFileUrlOrPath,
  file_name: z.preprocess(emptyToNull, z.string().trim().max(300).nullable().optional()),
  file_size: z.coerce.number().int().min(0).max(Math.max(MAX_FILE_SIZE, 500_000_000)).nullable().optional(),
  file_type: z.preprocess(emptyToNull, z.string().trim().max(150).nullable().optional()),
  gdrive_id: z.preprocess(emptyToNull, z.string().trim().max(128).nullable().optional()),
  gdrive_view_url: safeOptionalUrl,
  gdrive_download_url: safeOptionalUrl,
  external_url: safeOptionalUrl,
  thumbnail_url: safeOptionalUrl,
  tags: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  language: z.enum(['fr', 'ar', 'mixed']).default('fr'),
  year: z.coerce.number().int().min(1900).max(2100).nullable().optional(),
  page_count: z.coerce.number().int().min(0).max(20000).nullable().optional(),
  is_featured: z.boolean().default(false),
  is_free: z.boolean().default(true),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const normalizedParams = new URLSearchParams(searchParams.toString())
    if (!normalizedParams.has('limit') && normalizedParams.has('pageSize')) {
      normalizedParams.set('limit', normalizedParams.get('pageSize') || '12')
    }
    const { page, limit, offset } = parsePagination(normalizedParams, { page: 1, limit: 12, maxLimit: 100 })

    const categoryId = searchParams.get('categoryId')
    const categorySlug = searchParams.get('categorySlug')
    const includeChildren = searchParams.get('includeChildren') === 'true'
    const moduleId = searchParams.get('moduleId')
    const format = searchParams.get('format')
    const source = searchParams.get('source')
    const status = searchParams.get('status')
    const rawQ = searchParams.get('q') || searchParams.get('query')
    const isFeatured = searchParams.get('isFeatured')
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') === 'asc'

    if (categoryId && !isUuid(categoryId)) {
      return apiError(400, 'Invalid categoryId')
    }
    if (moduleId && !isUuid(moduleId)) {
      return apiError(400, 'Invalid moduleId')
    }
    if (source && !['local', 'gdrive', 'external'].includes(source)) {
      return apiError(400, 'Invalid source filter')
    }
    if (status && !['draft', 'published', 'archived'].includes(status)) {
      return apiError(400, 'Invalid status filter')
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          configured: false,
          error: 'Base de données Supabase non configurée',
          data: [],
          total: 0,
          page,
          pageSize: limit,
          totalPages: 0,
          pagination: { page, limit, pageSize: limit, total: 0, totalPages: 0 },
        },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()
    const ctx = await getAuthContext()

    const categoryKey = categoryId || categorySlug
    const categoryIds = categoryKey
      ? await resolveCategoryIds(supabase, categoryKey, { children: includeChildren, activeOnly: false })
      : null
    if (categoryKey && !categoryIds) {
      return NextResponse.json(
        {
          success: true,
          data: [],
          total: 0,
          page,
          pageSize: limit,
          totalPages: 0,
          pagination: { page, limit, pageSize: limit, total: 0, totalPages: 0 },
        },
        { headers: NO_CACHE_HEADERS }
      )
    }

    let query = supabase.from('documents').select(DOCUMENT_LIST_SELECT, { count: 'exact' })

    if (!ctx.isAdmin) {
      query = query.eq('is_deleted', false).eq('status', 'published')
    } else {
      const deletedOnly = searchParams.get('deletedOnly') === 'true'
      const includeDeleted = searchParams.get('includeDeleted') === 'true'
      if (deletedOnly) {
        query = query.eq('is_deleted', true)
      } else if (!includeDeleted) {
        query = query.eq('is_deleted', false)
      }
      if (status) {
        query = query.eq('status', status)
      }
    }

    if (categoryIds) {
      query = query.in('category_id', categoryIds)
    }
    if (moduleId) {
      query = query.eq('module_id', moduleId)
    }
    if (format) {
      const formatFilter = buildFormatFilter(format)
      if (formatFilter) {
        query = query.or(formatFilter)
      }
    }
    if (source) {
      query = query.eq('source', source)
    }
    if (isFeatured !== null && isFeatured !== undefined && isFeatured !== '') {
      query = query.eq('is_featured', isFeatured === 'true')
    }
    for (const filter of buildTextFilters(rawQ || '', DOCUMENT_TEXT_COLUMNS)) {
      query = query.or(filter)
    }

    const validSortFields = ['created_at', 'download_count', 'view_count', 'title']
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'created_at'
    // `id` breaks ties so that a document cannot appear on two pages
    query = query.order(sortField, { ascending: sortOrder }).order('id', { ascending: true })

    const { data, count, error } = await fetchPage(query, offset, limit)

    if (error) {
      console.error('Error fetching documents:', error)
      const mapped = mapSupabaseError(error)
      return apiError(mapped.status, mapped.message)
    }

    const maskedData = await personalizeDocuments(supabase, ctx, data || [])
    const total = count || 0
    const totalPages = Math.ceil(total / limit)

    return NextResponse.json(
      {
        success: true,
        data: maskedData,
        total,
        page,
        pageSize: limit,
        totalPages,
        pagination: {
          page,
          limit,
          pageSize: limit,
          total,
          totalPages,
        },
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Documents GET error:', err)
    return apiError(500, 'Internal server error')
  }
}

export async function POST(request: NextRequest) {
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

    const parsed = createDocumentSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return apiError(400, parsed.error.issues[0]?.message || 'Invalid document payload')
    }

    const v = parsed.data
    const finalSlug = v.slug ? v.slug.toLowerCase() : generateSafeSlug(v.title, 'doc')
    const supabase = await createClient()

    // Duplicate guard: same title (case-insensitive) + category_id + file_name + file_size on active docs
    let dupQuery = supabase
      .from('documents')
      .select('id, title')
      .eq('is_deleted', false)

    if (v.category_id) {
      dupQuery = dupQuery.eq('category_id', v.category_id)
    } else {
      dupQuery = dupQuery.is('category_id', null)
    }

    if (v.file_name) {
      dupQuery = dupQuery.eq('file_name', v.file_name)
    } else {
      dupQuery = dupQuery.is('file_name', null)
    }

    if (v.file_size !== null && v.file_size !== undefined) {
      dupQuery = dupQuery.eq('file_size', v.file_size)
    } else {
      dupQuery = dupQuery.is('file_size', null)
    }

    const { data: candidates } = await dupQuery.limit(20)
    const normalizedTitle = v.title.trim().toLowerCase()
    const hasDuplicate = (candidates || []).some(
      (row) => String((row as { title?: string }).title || '').trim().toLowerCase() === normalizedTitle
    )
    if (hasDuplicate) {
      return apiError(409, 'Une ressource identique existe déjà dans cette catégorie.')
    }

    const { data: document, error } = await supabase
      .from('documents')
      .insert({
        title: v.title,
        title_ar: v.title_ar ?? null,
        description: v.description ?? null,
        description_ar: v.description_ar ?? null,
        slug: finalSlug,
        category_id: v.category_id ?? null,
        module_id: v.module_id ?? null,
        author_id: ctx.user.id,
        status: v.status,
        source: v.source,
        file_url: v.file_url ?? null,
        file_name: v.file_name ?? null,
        file_size: v.file_size ?? null,
        file_type: v.file_type ?? null,
        gdrive_id: v.gdrive_id ?? null,
        gdrive_view_url: v.gdrive_view_url ?? null,
        gdrive_download_url: v.gdrive_download_url ?? null,
        external_url: v.external_url ?? null,
        thumbnail_url: v.thumbnail_url ?? null,
        tags: v.tags,
        language: v.language,
        year: v.year ?? null,
        page_count: v.page_count ?? null,
        is_featured: v.is_featured,
        is_free: v.is_free,
        published_at: v.status === 'published' ? new Date().toISOString() : null,
      })
      .select()
      .single()

    if (error) {
      console.error('Error inserting document:', error)
      const mapped = mapSupabaseError(error)
      return apiError(mapped.status, mapped.message)
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'create_document',
        resource_type: 'document',
        resource_id: document.id,
        ip_address: getClientIp(request),
        metadata: { title: document.title, category_id: document.category_id },
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json({ success: true, data: document }, { status: 201, headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Documents POST error:', err)
    return apiError(500, 'Internal server error')
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { ctx, denied } = await authorize('admin')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const { searchParams } = new URL(request.url)
    if (searchParams.get('emptyTrash') !== 'true') {
      return apiError(400, 'Paramètre emptyTrash=true requis')
    }

    const supabase = await createClient()
    const { data: deletedRows, error } = await supabase
      .from('documents')
      .delete()
      .eq('is_deleted', true)
      .select('id, source, file_url')

    if (error) {
      const mapped = mapSupabaseError(error)
      return apiError(mapped.status, mapped.message)
    }

    const rows = (deletedRows || []) as Array<{
      id: string
      source?: string | null
      file_url?: string | null
    }>

    // Remove associated files from private Supabase Storage bucket (only local managed objects)
    const storagePaths = rows
      .filter((r) => r.source !== 'gdrive' && r.source !== 'external')
      .map((r) => extractSafeDocumentsBucketPath(r.file_url))
      .filter((p): p is string => Boolean(p))

    if (storagePaths.length > 0) {
      try {
        const { client: storageClient } = await createStorageClient()
        const { error: removeError } = await storageClient.storage
          .from(STORAGE_BUCKET_DOCUMENTS)
          .remove(storagePaths)
        if (removeError) {
          console.error('Failed to remove emptied trash files from Storage:', removeError)
        }
      } catch (storageErr) {
        console.error('Storage cleanup error on emptyTrash:', storageErr)
      }
    }

    const count = rows.length
    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'empty_trash',
        resource_type: 'trash',
        ip_address: getClientIp(request),
        metadata: { count, removedStorageFiles: storagePaths.length },
      })
    } catch {}

    try {
      revalidatePath('/', 'layout')
    } catch {}

    return NextResponse.json(
      { success: true, deletedCount: count, message: 'Corbeille vidée avec succès' },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Documents emptyTrash DELETE error:', err)
    return apiError(500, 'Internal server error')
  }
}
