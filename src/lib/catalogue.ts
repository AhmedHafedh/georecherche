// Catalogue queries shared by the API routes and the server-rendered pages.
// They take the Supabase client as an argument: row level security decides what the caller sees.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { PublicPlatformStats } from '@/lib/admin-data'
import type { AuthContext } from '@/lib/auth'
import { resolveCanonicalCategorySlug } from '@/lib/categories'
import { isUuid } from '@/lib/security'
import { fetchAllRows } from '@/lib/supabase/query'
import type { Announcement, Category } from '@/types/database'

export const DOCUMENT_LIST_SELECT =
  '*, category:categories(id, name_fr, name_ar, slug, icon), module:modules(id, name_fr, name_ar, code)'

export const DOCUMENT_DETAIL_SELECT = `
  *,
  category:categories(id, name_fr, name_ar, slug, icon),
  module:modules(
    id, name_fr, name_ar, code,
    semester:semesters(
      id, name_fr, name_ar, number,
      program:programs(id, name_fr, name_ar, slug)
    )
  )
`

export const DOCUMENT_TEXT_COLUMNS = ['title', 'title_ar', 'description', 'description_ar'] as const

/** Id of a category given by id or slug, followed by its children's. Null when the slug is unknown. */
export async function resolveCategoryIds(
  db: SupabaseClient,
  idOrSlug: string,
  { children = true, activeOnly = true } = {}
): Promise<string[] | null> {
  let id = idOrSlug
  if (!isUuid(idOrSlug)) {
    const { data } = await db
      .from('categories')
      .select('id')
      .eq('slug', resolveCanonicalCategorySlug(idOrSlug))
      .maybeSingle()
    if (!data) return null
    id = data.id
  }
  if (!children) return [id]

  let query = db.from('categories').select('id').eq('parent_id', id)
  if (activeOnly) query = query.eq('is_active', true)
  const { data } = await query
  return [id, ...(data ?? []).map((child) => child.id as string)]
}

export function hideFileLinks<T extends object>(document: T) {
  return { ...document, file_url: null, gdrive_download_url: null }
}

/** Mark the caller's favourites, and hide the file links from visitors who are not signed in. */
export async function personalizeDocuments<T extends object>(db: SupabaseClient, ctx: AuthContext, documents: T[]) {
  if (!ctx.isActive || !ctx.user) {
    return documents.map((doc) => ({ ...hideFileLinks(doc), is_favorited: false }))
  }
  const ids = documents.map((doc) => String((doc as { id?: string }).id))
  const { data } = ids.length
    ? await db.from('favorites').select('document_id').eq('user_id', ctx.user.id).in('document_id', ids)
    : { data: [] }
  const favorites = new Set((data ?? []).map((row) => String(row.document_id)))
  return documents.map((doc, i) => ({ ...doc, is_favorited: favorites.has(ids[i]) }))
}

/** Nest categories under their parent and count their documents, children included. */
export function buildCategoryTree(rows: Category[], documentCategoryIds: (string | null)[]) {
  const counts = new Map<string, number>()
  for (const id of documentCategoryIds) {
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }

  const nodes = new Map(
    rows.map((row) => [row.id, { ...row, document_count: counts.get(row.id) ?? 0, children: [] as Category[] }])
  )
  const tree: Category[] = []
  for (const node of nodes.values()) {
    const parent = node.parent_id ? nodes.get(node.parent_id) : undefined
    if (parent) parent.children.push(node)
    else tree.push(node)
  }
  for (const node of nodes.values()) {
    node.document_count += node.children.reduce((sum, child) => sum + (counts.get(child.id) ?? 0), 0)
  }

  const flat = rows.map((row) => ({ ...row, document_count: nodes.get(row.id)!.document_count }))
  return { tree, flat }
}

export async function readCategories(
  db: SupabaseClient,
  { slug, includeInactive = false }: { slug?: string | null; includeInactive?: boolean } = {}
) {
  let categories = db
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (!includeInactive) categories = categories.eq('is_active', true)
  if (slug) categories = categories.eq('slug', resolveCanonicalCategorySlug(slug))

  const [{ data, error }, documents] = await Promise.all([
    categories,
    // Only non-deleted documents count, and only published ones for the public
    fetchAllRows<{ category_id: string | null }, unknown>((from, to) => {
      let query = db.from('documents').select('category_id').eq('is_deleted', false)
      if (!includeInactive) query = query.eq('status', 'published')
      return query.order('id', { ascending: true }).range(from, to)
    }),
  ])
  if (error) return { error, tree: [], flat: [] }
  if (documents.error) console.error('Error counting category documents:', documents.error)

  return {
    error: null,
    ...buildCategoryTree((data ?? []) as Category[], documents.data.map((row) => row.category_id)),
  }
}

/** Announcements to show today */
export function activeAnnouncements(db: SupabaseClient) {
  const now = new Date().toISOString()
  return db
    .from('announcements')
    .select('*')
    .eq('is_active', true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order('created_at', { ascending: false })
    .returns<Announcement[]>()
}

/** Public counters, from the SQL function or, when it is not deployed, from the public tables */
export async function readPlatformStats(db: SupabaseClient) {
  const { data, error } = await db.rpc('get_public_platform_stats')
  if (!error && data && typeof data === 'object') {
    const row = data as Record<string, unknown>
    const stats: PublicPlatformStats = {
      totalDocuments: Number(row.total_documents || 0),
      totalCategories: Number(row.total_categories || 0),
      totalAllCategories: Number(row.total_all_categories || 0),
      totalPrograms: Number(row.total_programs || 0),
      totalUsers: Number(row.total_users || 0),
      totalStudents: Number(row.total_students || 0),
      totalDownloads: Number(row.total_downloads || 0),
      totalViews: Number(row.total_views || 0),
      totalSearches: Number(row.total_searches || 0),
    }
    return { stats, error: null }
  }

  const count = (table: string) =>
    db.from(table).select('id', { count: 'exact', head: true }).eq('is_active', true)
  const [documents, roots, categories, programs] = await Promise.all([
    db.from('documents').select('view_count', { count: 'exact' }).eq('status', 'published').eq('is_deleted', false),
    count('categories').is('parent_id', null),
    count('categories'),
    count('programs'),
  ])
  const failure = documents.error || roots.error || categories.error || programs.error
  if (failure) return { stats: null, error: failure }

  const stats: PublicPlatformStats = {
    totalDocuments: documents.count ?? 0,
    totalCategories: roots.count ?? 0,
    totalAllCategories: categories.count ?? 0,
    totalPrograms: programs.count ?? 0,
    totalUsers: 0,
    totalStudents: 0,
    totalDownloads: 0,
    totalViews: (documents.data ?? []).reduce((sum, row) => sum + Number(row.view_count || 0), 0),
    totalSearches: 0,
  }
  return { stats, error: null }
}
