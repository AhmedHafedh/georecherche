import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchAllRows } from '@/lib/supabase/query'
import { getAuthContext } from '@/lib/auth'
import { isUuid, safeJsonBody, mapSupabaseError, getClientIp } from '@/lib/security'
import { NO_CACHE_HEADERS, resolveCanonicalCategorySlug } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const createCategorySchema = z.object({
  name_fr: z.string().trim().min(1, 'Le nom en français est requis').max(150),
  name_ar: z.string().trim().max(150).optional(),
  slug: z
    .string()
    .trim()
    .min(1, 'Le slug est requis')
    .max(100)
    .regex(/^[a-z0-9-]+$/i, 'Format de slug invalide (lettres, chiffres et tirets uniquement)'),
  description_fr: z.string().trim().max(1000).nullable().optional(),
  description_ar: z.string().trim().max(1000).nullable().optional(),
  icon: z.string().trim().max(60).nullable().optional(),
  color: z.string().trim().max(40).nullable().optional(),
  parent_id: z.string().refine(isUuid, 'Identifiant parent invalide').nullable().optional(),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
  is_active: z.boolean().default(true),
})

const updateCategorySchema = z.object({
  id: z.string().refine(isUuid, 'Identifiant de catégorie invalide'),
  name_fr: z.string().trim().min(1).max(150).optional(),
  name_ar: z.string().trim().min(1).max(150).optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/i, 'Format de slug invalide (lettres, chiffres et tirets uniquement)')
    .optional(),
  description_fr: z.string().trim().max(1000).nullable().optional(),
  description_ar: z.string().trim().max(1000).nullable().optional(),
  icon: z.string().trim().max(60).nullable().optional(),
  color: z.string().trim().max(40).nullable().optional(),
  parent_id: z.string().refine(isUuid, 'Identifiant parent invalide').nullable().optional(),
  sort_order: z.coerce.number().int().min(0).max(10000).optional(),
  is_active: z.boolean().optional(),
})

function revalidateCategoryPages() {
  try {
    revalidatePath('/', 'layout')
    revalidatePath('/fr', 'layout')
    revalidatePath('/ar', 'layout')
  } catch {
    // Non-fatal outside request revalidation context
  }
}

export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, configured: false, error: 'Base de données Supabase non configurée', data: [], flat: [] },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()
    const { searchParams } = new URL(request.url)
    const wantInactive = searchParams.get('includeInactive') === 'true'
    const slugFilterRaw = searchParams.get('slug')?.trim() || null

    let includeInactive = false
    if (wantInactive) {
      const ctx = await getAuthContext()
      includeInactive = ctx.isAdmin
    }

    let catQuery = supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })

    if (!includeInactive) {
      catQuery = catQuery.eq('is_active', true)
    }

    if (slugFilterRaw) {
      const canonicalSlug = resolveCanonicalCategorySlug(slugFilterRaw)
      catQuery = catQuery.eq('slug', canonicalSlug)
    }

    // Count only non-deleted documents (and only published for public callers)
    const loadDocumentCategories = () =>
      fetchAllRows((from, to) => {
        let docsQuery = supabase.from('documents').select('category_id').eq('is_deleted', false)
        if (!includeInactive) {
          docsQuery = docsQuery.eq('status', 'published')
        }
        return docsQuery.order('id', { ascending: true }).range(from, to)
      })

    const [{ data: rawCategories, error }, { data: docRows, error: docsError }] = await Promise.all([
      catQuery,
      loadDocumentCategories(),
    ])

    if (error) {
      console.error('Error fetching categories:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    if (docsError) {
      console.error('Error counting category documents:', docsError)
    }

    const docCounts = new Map<string, number>()
    for (const row of docRows || []) {
      const cid = (row as { category_id?: string | null }).category_id
      if (!cid) continue
      docCounts.set(cid, (docCounts.get(cid) || 0) + 1)
    }

    const categoriesWithCount = (rawCategories || []).map((cat: Record<string, unknown>) => ({
      ...cat,
      document_count: docCounts.get(String(cat.id)) || 0,
    }))

    const categoryMap = new Map<
      string,
      Record<string, unknown> & { document_count: number; children: Array<Record<string, unknown> & { document_count: number }> }
    >()
    const rootCategories: Array<Record<string, unknown> & { document_count: number; children: unknown[] }> = []

    for (const cat of categoriesWithCount) {
      const id = String((cat as Record<string, unknown>).id)
      categoryMap.set(id, { ...cat, document_count: cat.document_count, children: [] })
    }

    for (const cat of categoriesWithCount) {
      const id = String((cat as Record<string, unknown>).id)
      const parentId = (cat as Record<string, unknown>).parent_id as string | null
      const node = categoryMap.get(id)!
      if (parentId && categoryMap.has(parentId)) {
        categoryMap.get(parentId)!.children.push(node)
      } else {
        rootCategories.push(node)
      }
    }

    // Aggregate child categories' document counts onto their parent category
    const aggregatedCounts = new Map<string, number>()
    for (const [id, node] of categoryMap.entries()) {
      const childrenTotal = node.children.reduce((sum, child) => sum + Number(child.document_count || 0), 0)
      node.document_count = Number(node.document_count || 0) + childrenTotal
      aggregatedCounts.set(id, node.document_count)
    }

    const flatWithAggregatedCount = categoriesWithCount.map((cat) => ({
      ...cat,
      document_count: aggregatedCounts.get(String((cat as Record<string, unknown>).id)) ?? cat.document_count,
    }))

    return NextResponse.json(
      {
        success: true,
        data: rootCategories,
        flat: flatWithAggregatedCount,
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Categories GET error:', err)
    return NextResponse.json(
      { success: false, error: 'Erreur interne lors de la récupération des catégories' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié. Veuillez vous reconnecter.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Accès refusé : droits administrateur requis.' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: parsedBody.error },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const parsed = createCategorySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Données de catégorie invalides' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const v = parsed.data
    const normalizedSlug = v.slug.toLowerCase()
    const supabase = await createClient()

    if (v.parent_id) {
      const { data: parentExists } = await supabase
        .from('categories')
        .select('id, parent_id')
        .eq('id', v.parent_id)
        .maybeSingle()

      if (!parentExists) {
        return NextResponse.json(
          { success: false, error: 'Catégorie parente introuvable' },
          { status: 400, headers: NO_CACHE_HEADERS }
        )
      }
      if (parentExists.parent_id) {
        return NextResponse.json(
          {
            success: false,
            error: 'La hiérarchie est limitée à 2 niveaux : impossible de créer une sous-catégorie sous une sous-catégorie.',
          },
          { status: 400, headers: NO_CACHE_HEADERS }
        )
      }
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({
        name_fr: v.name_fr,
        name_ar: v.name_ar && v.name_ar.length > 0 ? v.name_ar : v.name_fr,
        slug: normalizedSlug,
        description_fr: v.description_fr ?? null,
        description_ar: v.description_ar ?? null,
        icon: v.icon || 'Folder',
        color: v.color ?? '#0284c7',
        parent_id: v.parent_id ?? null,
        sort_order: v.sort_order,
        is_active: v.is_active,
      })
      .select()
      .single()

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'create_category',
        resource_type: 'category',
        resource_id: data.id,
        ip_address: getClientIp(request),
        metadata: { title: data.name_fr, slug: data.slug },
      })
    } catch {}

    revalidateCategoryPages()

    return NextResponse.json({ success: true, data }, { status: 201, headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Categories POST error:', err)
    return NextResponse.json(
      { success: false, error: 'Erreur interne lors de la création de la catégorie' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié. Veuillez vous reconnecter.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Accès refusé : droits administrateur requis.' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: parsedBody.error },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const parsed = updateCategorySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Données de mise à jour invalides' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const { id, ...rest } = parsed.data
    if (rest.parent_id && rest.parent_id === id) {
      return NextResponse.json(
        { success: false, error: 'Une catégorie ne peut pas être son propre parent' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const updatePayload: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(rest)) {
      if (value !== undefined) {
        updatePayload[key] = key === 'slug' && typeof value === 'string' ? value.toLowerCase() : value
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(
        { success: false, error: 'Aucun champ valide fourni pour la mise à jour' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    updatePayload.updated_at = new Date().toISOString()

    const supabase = await createClient()

    if (rest.parent_id) {
      // Check max 2 levels (cannot assign a parent to a category that already has children)
      // and prevent direct/indirect cycles (A -> B -> A)
      const [{ count: ownChildrenCount }, { data: allCats }] = await Promise.all([
        supabase
          .from('categories')
          .select('id', { count: 'exact', head: true })
          .eq('parent_id', id),
        supabase.from('categories').select('id, parent_id'),
      ])

      if ((ownChildrenCount || 0) > 0) {
        return NextResponse.json(
          {
            success: false,
            error: "Impossible d'assigner un parent à une catégorie qui possède déjà des sous-catégories (maximum 2 niveaux).",
          },
          { status: 400, headers: NO_CACHE_HEADERS }
        )
      }

      const parentLookup = new Map<string, string | null>()
      for (const c of allCats || []) {
        parentLookup.set(c.id, c.parent_id)
      }

      if (!parentLookup.has(rest.parent_id)) {
        return NextResponse.json(
          { success: false, error: 'Catégorie parente introuvable' },
          { status: 400, headers: NO_CACHE_HEADERS }
        )
      }

      // Enforce max 2 levels: chosen parent must itself be a root category
      if (parentLookup.get(rest.parent_id) !== null) {
        return NextResponse.json(
          {
            success: false,
            error: 'La catégorie parente choisie est déjà une sous-catégorie (maximum 2 niveaux).',
          },
          { status: 400, headers: NO_CACHE_HEADERS }
        )
      }

      // Walk ancestor chain from rest.parent_id to guarantee zero indirect cycle
      let cursor: string | null = rest.parent_id
      const visited = new Set<string>([id])
      while (cursor) {
        if (visited.has(cursor)) {
          return NextResponse.json(
            { success: false, error: 'Cycle détecté dans la hiérarchie des catégories.' },
            { status: 400, headers: NO_CACHE_HEADERS }
          )
        }
        visited.add(cursor)
        cursor = parentLookup.get(cursor) ?? null
      }
    }
    const { data, error } = await supabase
      .from('categories')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .maybeSingle()

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: 'Catégorie introuvable' },
        { status: 404, headers: NO_CACHE_HEADERS }
      )
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'update_category',
        resource_type: 'category',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: { title: data.name_fr, changes: Object.keys(updatePayload) },
      })
    } catch {}

    revalidateCategoryPages()

    return NextResponse.json({ success: true, data }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Categories PUT error:', err)
    return NextResponse.json(
      { success: false, error: 'Erreur interne lors de la mise à jour de la catégorie' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié. Veuillez vous reconnecter.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Accès refusé : droits administrateur requis.' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const { searchParams } = new URL(request.url)
    let id = searchParams.get('id')
    if (!id) {
      const parsedBody = await safeJsonBody<{ id?: unknown }>(request)
      if (parsedBody.ok && typeof parsedBody.data.id === 'string') {
        id = parsedBody.data.id
      }
    }

    if (!isUuid(id)) {
      return NextResponse.json(
        { success: false, error: 'Un identifiant UUID de catégorie valide est requis' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()

    // Check if non-deleted documents are still assigned to this category
    const [linkedDocsRes, childCatsRes] = await Promise.all([
      supabase
        .from('documents')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', id)
        .eq('is_deleted', false),
      supabase
        .from('categories')
        .select('id', { count: 'exact', head: true })
        .eq('parent_id', id),
    ])

    if (linkedDocsRes.error) {
      const mapped = mapSupabaseError(linkedDocsRes.error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    if ((linkedDocsRes.count || 0) > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Impossible de supprimer : ${linkedDocsRes.count} document(s) actif(s) sont encore associés à cette catégorie. Réaffectez-les d'abord.`,
        },
        { status: 409, headers: NO_CACHE_HEADERS }
      )
    }

    if (!childCatsRes.error && (childCatsRes.count || 0) > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Impossible de supprimer : ${childCatsRes.count} sous-catégorie(s) dépendent encore de cette catégorie.`,
        },
        { status: 409, headers: NO_CACHE_HEADERS }
      )
    }

    const { data: deleted, error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .select('id, name_fr, slug')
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
        { success: false, error: 'Catégorie introuvable' },
        { status: 404, headers: NO_CACHE_HEADERS }
      )
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'delete_category',
        resource_type: 'category',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: { title: deleted.name_fr, slug: deleted.slug },
      })
    } catch {}

    revalidateCategoryPages()

    return NextResponse.json(
      { success: true, message: 'Catégorie supprimée avec succès' },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Categories DELETE error:', err)
    return NextResponse.json(
      { success: false, error: 'Erreur interne lors de la suppression de la catégorie' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
