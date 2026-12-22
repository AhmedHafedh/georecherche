// Data of the public pages, read as an anonymous visitor: no cookie, so the pages can be cached.
// What depends on the reader (favourites, file links) is added in the browser.
import { cache } from 'react'
import { PHASE_PRODUCTION_BUILD } from 'next/constants'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  DOCUMENT_DETAIL_SELECT,
  DOCUMENT_LIST_SELECT,
  activeAnnouncements,
  hideFileLinks,
  readCategories,
  readPlatformStats,
  resolveCategoryIds,
} from '@/lib/catalogue'
import { resolveCanonicalCategorySlug } from '@/lib/categories'
import { CATALOG_PAGE_SIZE } from '@/lib/constants'
import { isUuid } from '@/lib/security'
import { fetchAllRows } from '@/lib/supabase/query'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import type { Category, Document } from '@/types/database'

/**
 * Null when there is no database to read. An error is thrown, so that Next.js keeps the last good
 * page online; during a build it must not stop the deployment, so the page is built without its data.
 */
async function read<T>(
  what: string,
  query: (db: SupabaseClient) => PromiseLike<{ data: T; error: unknown }>
): Promise<T | null> {
  if (!isSupabaseConfigured()) return null
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await query(db)
  if (!error) return data

  console.error(`Public page, ${what}:`, error)
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return null
  throw new Error(`Public page: ${what} could not be read`)
}

export const getCategories = cache(() =>
  read('categories', async (db) => {
    const { tree, flat, error } = await readCategories(db)
    return { data: { tree, flat }, error }
  })
)

export const getPlatformStats = cache(() =>
  read('stats', async (db) => {
    const { stats, error } = await readPlatformStats(db)
    return { data: stats, error }
  })
)

export const getAnnouncements = cache(() => read('announcements', (db) => activeAnnouncements(db)))

function publishedDocuments(db: SupabaseClient, sort: 'created_at' | 'download_count', limit: number) {
  return db
    .from('documents')
    .select(DOCUMENT_LIST_SELECT, { count: 'exact' })
    .eq('is_deleted', false)
    .eq('status', 'published')
    .order(sort, { ascending: false })
    .order('id', { ascending: true })
    .limit(limit)
}

const toDocuments = (rows: object[] | null) => (rows ?? []).map(hideFileLinks) as unknown as Document[]

export const getTopDocuments = cache((sort: 'created_at' | 'download_count', limit: number) =>
  read('documents', async (db) => {
    const { data, error } = await publishedDocuments(db, sort, limit)
    return { data: toDocuments(data), error }
  })
)

export interface CategoryView {
  category: Category | null
  documents: Document[]
  total: number
}

/** A category and the first page of its documents, as the catalogue shows them on arrival */
export const getCategoryView = cache(async (slug: string): Promise<CategoryView | null> => {
  const categories = await getCategories()
  if (!categories) return null
  const canonicalSlug = resolveCanonicalCategorySlug(slug)
  const category = categories.flat.find((item) => item.slug === canonicalSlug) ?? null
  if (!category) return { category, documents: [], total: 0 }

  return read('category documents', async (db) => {
    const ids = (await resolveCategoryIds(db, category.id, { activeOnly: false })) ?? []
    const { data, count, error } = await publishedDocuments(db, 'created_at', CATALOG_PAGE_SIZE).in('category_id', ids)
    return { data: { category, documents: toDocuments(data), total: count ?? 0 }, error }
  })
})

export const getDocument = cache(async (idOrSlug: string) => {
  if (idOrSlug.length > 200) return null
  return read('document', async (db) => {
    const { data, error } = await db
      .from('documents')
      .select(DOCUMENT_DETAIL_SELECT)
      .eq(isUuid(idOrSlug) ? 'id' : 'slug', idOrSlug)
      .eq('is_deleted', false)
      .eq('status', 'published')
      .maybeSingle()
    return { data: data && (hideFileLinks(data) as unknown as Document), error }
  })
})

export async function getSimilarDocuments(document: Document): Promise<Document[]> {
  if (!document.category_id) return []
  const similar = await read('similar documents', async (db) => {
    const { data, error } = await publishedDocuments(db, 'created_at', 4).eq('category_id', document.category_id)
    return { data: toDocuments(data), error }
  })
  return (similar ?? []).filter((doc) => doc.id !== document.id).slice(0, 3)
}

/** Id and last change of every published document, for the sitemap */
export async function getPublishedDocumentDates() {
  const rows = await read('sitemap', (db) =>
    fetchAllRows<{ id: string; updated_at: string }, unknown>((from, to) =>
      db
        .from('documents')
        .select('id, updated_at')
        .eq('is_deleted', false)
        .eq('status', 'published')
        .order('id', { ascending: true })
        .range(from, to)
    )
  )
  return rows ?? []
}
