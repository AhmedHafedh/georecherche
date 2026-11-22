'use server'

import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { Document, DocumentInsert, DocumentUpdate, DocumentSearchParams } from '@/types/database'
import {
  isUuid,
  sanitizePostgrestSearch,
  isSafeHttpUrl,
  parseSafeIsoDate,
  generateSafeSlug,
  mapSupabaseError,
} from '@/lib/security'

const VALID_SORT_FIELDS = ['created_at', 'download_count', 'view_count', 'title'] as const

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
  title: z.string().trim().min(1, 'Titre requis').max(300),
  title_ar: z.string().trim().max(300).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  description_ar: z.string().trim().max(5000).nullable().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/i)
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
    .regex(/^[a-z0-9-]+$/i)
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
  published_at: z.string().datetime().nullable().optional(),
})

function maskAnonymousDoc(doc: Document, isAuthenticated: boolean): Document {
  if (isAuthenticated) return doc
  return {
    ...doc,
    file_url: null,
    gdrive_download_url: null,
  }
}

export async function getDocuments(params: Partial<DocumentSearchParams> = {}) {
  try {
    const supabase = await createClient()
    const ctx = await getAuthContext()

    const rawPage = Number(params.page)
    const rawLimit = Number(params.pageSize)
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), 100) : 12
    const offset = (page - 1) * limit

    let query = supabase
      .from('documents')
      .select(
        '*, category:categories(id, name_fr, name_ar, slug, icon), module:modules(id, name_fr, name_ar, code)',
        { count: 'exact' }
      )

    if (!ctx.isAdmin) {
      query = query.eq('is_deleted', false).eq('status', 'published')
    } else {
      query = query.eq('is_deleted', false)
      if (params.status && ['draft', 'published', 'archived'].includes(params.status)) {
        query = query.eq('status', params.status)
      }
    }

    if (params.categoryId) {
      if (!isUuid(params.categoryId)) return { success: false, error: 'Identifiant catégorie invalide' }
      query = query.eq('category_id', params.categoryId)
    }
    if (params.moduleId) {
      if (!isUuid(params.moduleId)) return { success: false, error: 'Identifiant module invalide' }
      query = query.eq('module_id', params.moduleId)
    }
    if (params.format) {
      const safeFormat = sanitizePostgrestSearch(params.format, 40)
      if (safeFormat) {
        query = query.ilike('file_type', `%${safeFormat}%`)
      }
    }
    if (params.source && ['local', 'gdrive', 'external'].includes(params.source)) {
      query = query.eq('source', params.source)
    }
    if (params.language && ['fr', 'ar', 'mixed'].includes(params.language)) {
      query = query.eq('language', params.language)
    }
    if (typeof params.isFeatured === 'boolean') {
      query = query.eq('is_featured', params.isFeatured)
    }
    if (typeof params.year === 'number' && Number.isInteger(params.year)) {
      query = query.eq('year', params.year)
    }
    if (params.dateFrom) {
      const parsedFrom = parseSafeIsoDate(params.dateFrom)
      if (!parsedFrom.valid) return { success: false, error: 'Date de début invalide' }
      if (parsedFrom.iso) query = query.gte('created_at', parsedFrom.iso)
    }
    if (params.dateTo) {
      const parsedTo = parseSafeIsoDate(params.dateTo)
      if (!parsedTo.valid) return { success: false, error: 'Date de fin invalide' }
      if (parsedTo.iso) query = query.lte('created_at', parsedTo.iso)
    }
    if (params.query) {
      const safeQ = sanitizePostgrestSearch(params.query)
      if (safeQ) {
        query = query.or(
          `title.ilike.%${safeQ}%,title_ar.ilike.%${safeQ}%,description.ilike.%${safeQ}%`
        )
      }
    }

    const sortField =
      params.sortBy && (VALID_SORT_FIELDS as readonly string[]).includes(params.sortBy)
        ? params.sortBy
        : 'created_at'
    const ascending = params.sortOrder === 'asc'
    query = query.order(sortField, { ascending }).range(offset, offset + limit - 1)

    const { data, count, error } = await query

    if (error) {
      return { success: false, error: mapSupabaseError(error).message }
    }

    const total = count || 0
    const docs = ((data || []) as Document[]).map((d) => maskAnonymousDoc(d, ctx.isAuthenticated))

    return {
      success: true,
      data: docs,
      total,
      page,
      pageSize: limit,
      totalPages: Math.ceil(total / limit),
    }
  } catch (err) {
    console.error('getDocuments action error:', err)
    return { success: false, error: 'Erreur lors du chargement des documents' }
  }
}

export async function getDocument(idOrSlug: string) {
  try {
    if (!idOrSlug || typeof idOrSlug !== 'string' || idOrSlug.length > 200) {
      return { success: false, error: 'Identifiant invalide' }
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

    if (isUuid(idOrSlug)) {
      query = query.eq('id', idOrSlug)
    } else {
      query = query.eq('slug', idOrSlug)
    }

    if (!ctx.isAdmin) {
      query = query.eq('is_deleted', false).eq('status', 'published')
    }

    const { data: document, error } = await query.single()

    if (error || !document) {
      return { success: false, error: 'Document introuvable' }
    }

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

    return {
      success: true,
      data: {
        ...maskAnonymousDoc(document as Document, ctx.isAuthenticated),
        is_favorited,
      },
    }
  } catch (err) {
    console.error('getDocument action error:', err)
    return { success: false, error: 'Erreur lors du chargement du document' }
  }
}

export async function createDocument(payload: DocumentInsert) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return { success: false, error: 'Authentification requise' }
    }
    if (!ctx.isAdmin) {
      return { success: false, error: 'Accès interdit : privilèges administrateur requis' }
    }

    const parsed = createDocumentSchema.safeParse(payload)
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || 'Données de document invalides',
      }
    }

    const v = parsed.data
    const supabase = await createClient()
    const slug = v.slug || generateSafeSlug(v.title, 'doc')

    const { data: document, error } = await supabase
      .from('documents')
      .insert({
        title: v.title,
        title_ar: v.title_ar ?? null,
        description: v.description ?? null,
        description_ar: v.description_ar ?? null,
        slug,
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
      return { success: false, error: mapSupabaseError(error).message }
    }

    revalidatePath('/resources')
    revalidatePath('/livres')
    revalidatePath('/', 'layout')

    return { success: true, data: document as Document }
  } catch (err) {
    console.error('createDocument action error:', err)
    return { success: false, error: 'Erreur lors de la création du document' }
  }
}

export async function updateDocument(id: string, payload: DocumentUpdate) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated) {
      return { success: false, error: 'Authentification requise' }
    }
    if (!ctx.isAdmin) {
      return { success: false, error: 'Accès interdit : privilèges administrateur requis' }
    }
    if (!isUuid(id)) {
      return { success: false, error: 'Identifiant de document invalide' }
    }

    const parsed = updateDocumentSchema.safeParse(payload)
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || 'Données de mise à jour invalides',
      }
    }

    const updatePayload: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        updatePayload[key] = value
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return { success: false, error: 'Aucun champ valide à mettre à jour' }
    }

    if (updatePayload.status === 'published' && !('published_at' in updatePayload)) {
      updatePayload.published_at = new Date().toISOString()
    }

    const supabase = await createClient()
    const { data: document, error } = await supabase
      .from('documents')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      return { success: false, error: mapSupabaseError(error).message }
    }

    revalidatePath('/resources')
    revalidatePath(`/documents/${id}`)
    revalidatePath('/', 'layout')

    return { success: true, data: document as Document }
  } catch (err) {
    console.error('updateDocument action error:', err)
    return { success: false, error: 'Erreur lors de la mise à jour' }
  }
}

export async function deleteDocument(id: string, permanent = false) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated) {
      return { success: false, error: 'Authentification requise' }
    }
    if (!ctx.isAdmin) {
      return { success: false, error: 'Accès interdit : privilèges administrateur requis' }
    }
    if (!isUuid(id)) {
      return { success: false, error: 'Identifiant de document invalide' }
    }

    const supabase = await createClient()

    if (permanent) {
      const { error } = await supabase.from('documents').delete().eq('id', id)
      if (error) return { success: false, error: mapSupabaseError(error).message }
    } else {
      const { error } = await supabase
        .from('documents')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
        })
        .eq('id', id)
      if (error) return { success: false, error: mapSupabaseError(error).message }
    }

    revalidatePath('/resources')
    revalidatePath('/trash')
    revalidatePath('/', 'layout')

    return {
      success: true,
      message: permanent ? 'Document supprimé définitivement' : 'Document déplacé dans la corbeille',
    }
  } catch (err) {
    console.error('deleteDocument action error:', err)
    return { success: false, error: 'Erreur lors de la suppression' }
  }
}
