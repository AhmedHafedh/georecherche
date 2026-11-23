import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  sanitizePostgrestSearch,
  isSafeHttpUrl,
  parsePagination,
  safeJsonBody,
  mapSupabaseError,
  generateSafeSlug,
  getClientIp,
} from '@/lib/security'
import { NO_CACHE_HEADERS, resolveCanonicalCategorySlug } from '@/lib/categories'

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
  category_id: z.string().refine(isUuid, 'Invalid category_id UUID').nullable().optional(),
  module_id: z.string().refine(isUuid, 'Invalid module_id UUID').nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
  source: z.enum(['local', 'gdrive', 'external']).default('local'),
  file_url: safeFileUrlOrPath,
  file_name: z.string().trim().max(300).nullable().optional(),
  file_size: z.coerce.number().int().min(0).max(500_000_000).nullable().optional(),
  file_type: z.string().trim().max(150).nullable().optional(),
  gdrive_id: z.string().trim().max(128).nullable().optional(),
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

function maskAnonymousDocument<T extends Record<string, unknown>>(doc: T, isAuthenticated: boolean): T {
  if (isAuthenticated) return doc
  return {
    ...doc,
    file_url: null,
    gdrive_download_url: null,
  }
}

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
      return NextResponse.json(
        { success: false, error: 'Invalid categoryId' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }
    if (moduleId && !isUuid(moduleId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid moduleId' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }
    if (source && !['local', 'gdrive', 'external'].includes(source)) {
      return NextResponse.json(
        { success: false, error: 'Invalid source filter' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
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
        },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }
    if (status && !['draft', 'published', 'archived'].includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status filter' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()
    const ctx = await getAuthContext()

    let resolvedCategoryIds: string[] | null = null
    if (categoryId) {
      resolvedCategoryIds = [categoryId]
    } else if (categorySlug) {
      const canonical = resolveCanonicalCategorySlug(categorySlug)
      const { data: catRow } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', canonical)
        .maybeSingle()

      if (!catRow) {
        return NextResponse.json(
          {
            success: true,
            data: [],
            total: 0,
            page,
            pageSize: limit,
            totalPages: 0,
          },
          { headers: NO_CACHE_HEADERS }
        )
      }

      resolvedCategoryIds = [catRow.id]
      if (includeChildren) {
        const { data: childCats } = await supabase
          .from('categories')
          .select('id')
          .eq('parent_id', catRow.id)
        for (const child of childCats || []) {
          resolvedCategoryIds.push(child.id)
        }
      }
    }

    let query = supabase
      .from('documents')
      .select(
        '*, category:categories(id, name_fr, name_ar, slug, icon), module:modules(id, name_fr, name_ar, code)',
        { count: 'exact' }
      )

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

    if (resolvedCategoryIds && resolvedCategoryIds.length === 1) {
      query = query.eq('category_id', resolvedCategoryIds[0])
    } else if (resolvedCategoryIds && resolvedCategoryIds.length > 1) {
      query = query.in('category_id', resolvedCategoryIds)
    }
    if (moduleId) {
      query = query.eq('module_id', moduleId)
    }
    if (format) {
      const safeFormat = sanitizePostgrestSearch(format, 40)
      if (safeFormat) {
        query = query.ilike('file_type', `%${safeFormat}%`)
      }
    }
    if (source) {
      query = query.eq('source', source)
    }
    if (isFeatured !== null && isFeatured !== undefined && isFeatured !== '') {
      query = query.eq('is_featured', isFeatured === 'true')
    }
    if (rawQ) {
      const safeQ = sanitizePostgrestSearch(rawQ)
      if (safeQ) {
        query = query.or(
          `title.ilike.%${safeQ}%,title_ar.ilike.%${safeQ}%,description.ilike.%${safeQ}%`
        )
      }
    }

    const validSortFields = ['created_at', 'download_count', 'view_count', 'title']
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'created_at'
    query = query.order(sortField, { ascending: sortOrder }).range(offset, offset + limit - 1)

    const { data, count, error } = await query

    if (error) {
      console.error('Error fetching documents:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    const maskedData = (data || []).map((doc) =>
      maskAnonymousDocument(doc as Record<string, unknown>, ctx.isAuthenticated)
    )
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
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Documents GET error:', err)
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
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json({ success: false, error: parsedBody.error }, { status: 400 })
    }

    const parsed = createDocumentSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid document payload' },
        { status: 400 }
      )
    }

    const v = parsed.data
    const finalSlug = v.slug || generateSafeSlug(v.title, 'doc')
    const supabase = await createClient()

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
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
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
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }

    const { searchParams } = new URL(request.url)
    if (searchParams.get('emptyTrash') !== 'true') {
      return NextResponse.json(
        { success: false, error: 'Paramètre emptyTrash=true requis' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()
    const { data: deletedRows, error } = await supabase
      .from('documents')
      .delete()
      .eq('is_deleted', true)
      .select('id')

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    const count = (deletedRows || []).length
    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'empty_trash',
        resource_type: 'trash',
        ip_address: getClientIp(request),
        metadata: { count },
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
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
