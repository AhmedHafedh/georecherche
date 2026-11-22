import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { isUuid, safeJsonBody, mapSupabaseError, getClientIp } from '@/lib/security'

export const dynamic = 'force-dynamic'

const createCategorySchema = z.object({
  name_fr: z.string().trim().min(1, 'French name is required').max(150),
  name_ar: z.string().trim().max(150).optional(),
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required')
    .max(100)
    .regex(/^[a-z0-9-]+$/i, 'Invalid slug format'),
  description_fr: z.string().trim().max(1000).nullable().optional(),
  description_ar: z.string().trim().max(1000).nullable().optional(),
  icon: z.string().trim().max(60).nullable().optional(),
  color: z.string().trim().max(40).nullable().optional(),
  parent_id: z.string().refine(isUuid, 'Invalid parent_id UUID').nullable().optional(),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
  is_active: z.boolean().default(true),
})

const updateCategorySchema = z.object({
  id: z.string().refine(isUuid, 'Invalid category ID'),
  name_fr: z.string().trim().min(1).max(150).optional(),
  name_ar: z.string().trim().min(1).max(150).optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/i, 'Invalid slug format')
    .optional(),
  description_fr: z.string().trim().max(1000).nullable().optional(),
  description_ar: z.string().trim().max(1000).nullable().optional(),
  icon: z.string().trim().max(60).nullable().optional(),
  color: z.string().trim().max(40).nullable().optional(),
  parent_id: z.string().refine(isUuid, 'Invalid parent_id UUID').nullable().optional(),
  sort_order: z.coerce.number().int().min(0).max(10000).optional(),
  is_active: z.boolean().optional(),
})

export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: true, configured: false, data: [] })
    }

    const supabase = await createClient()
    const { searchParams } = new URL(request.url)
    const wantInactive = searchParams.get('includeInactive') === 'true'

    let includeInactive = false
    if (wantInactive) {
      const ctx = await getAuthContext()
      includeInactive = ctx.isAdmin
    }

    let query = supabase
      .from('categories')
      .select('*, documents:documents(count)')
      .order('sort_order', { ascending: true })

    if (!includeInactive) {
      query = query.eq('is_active', true)
    }

    const { data: rawCategories, error } = await query

    if (error) {
      console.error('Error fetching categories:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    const categoriesWithCount = (rawCategories || []).map((cat: Record<string, unknown>) => {
      const docs = cat.documents as Array<{ count?: number }> | { count?: number } | undefined
      const count = Array.isArray(docs) ? docs[0]?.count || 0 : docs?.count || 0
      return {
        ...cat,
        document_count: count,
      }
    })

    const categoryMap = new Map<string, Record<string, unknown> & { children: unknown[] }>()
    const rootCategories: unknown[] = []

    for (const cat of categoriesWithCount) {
      const id = String((cat as Record<string, unknown>).id)
      categoryMap.set(id, { ...cat, children: [] })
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

    return NextResponse.json({
      success: true,
      data: rootCategories,
      flat: categoriesWithCount,
    })
  } catch (err) {
    console.error('Categories GET error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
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

    const parsed = createCategorySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid category payload' },
        { status: 400 }
      )
    }

    const v = parsed.data
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('categories')
      .insert({
        name_fr: v.name_fr,
        name_ar: v.name_ar || v.name_fr,
        slug: v.slug.toLowerCase(),
        description_fr: v.description_fr ?? null,
        description_ar: v.description_ar ?? null,
        icon: v.icon || 'Folder',
        color: v.color ?? null,
        parent_id: v.parent_id ?? null,
        sort_order: v.sort_order,
        is_active: v.is_active,
      })
      .select()
      .single()

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'create_category',
        resource_type: 'category',
        resource_id: data.id,
        ip_address: getClientIp(request),
      })
    } catch {}

    return NextResponse.json({ success: true, data }, { status: 201 })
  } catch (err) {
    console.error('Categories POST error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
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

    const parsed = updateCategorySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid category update payload' },
        { status: 400 }
      )
    }

    const { id, ...rest } = parsed.data
    if (rest.parent_id && rest.parent_id === id) {
      return NextResponse.json(
        { success: false, error: 'A category cannot be its own parent' },
        { status: 400 }
      )
    }

    const updatePayload: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(rest)) {
      if (value !== undefined) {
        updatePayload[key] = key === 'slug' && typeof value === 'string' ? value.toLowerCase() : value
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ success: false, error: 'No valid update fields provided' }, { status: 400 })
    }

    updatePayload.updated_at = new Date().toISOString()

    const supabase = await createClient()
    const { data, error } = await supabase
      .from('categories')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'update_category',
        resource_type: 'category',
        resource_id: id,
        ip_address: getClientIp(request),
        metadata: { changes: Object.keys(updatePayload) },
      })
    } catch {}

    return NextResponse.json({ success: true, data })
  } catch (err) {
    console.error('Categories PUT error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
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
      return NextResponse.json({ success: false, error: 'Valid category UUID is required' }, { status: 400 })
    }

    const supabase = await createClient()

    // Check if non-deleted documents are still assigned to this category
    const { count: linkedDocsCount, error: countError } = await supabase
      .from('documents')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id)
      .eq('is_deleted', false)

    if (countError) {
      const mapped = mapSupabaseError(countError)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    if ((linkedDocsCount || 0) > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Impossible de supprimer : ${linkedDocsCount} document(s) sont encore associés à cette catégorie.`,
        },
        { status: 409 }
      )
    }

    const { data: deleted, error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error) {
      const mapped = mapSupabaseError(error)
      return NextResponse.json({ success: false, error: mapped.message }, { status: mapped.status })
    }

    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Category not found' }, { status: 404 })
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'delete_category',
        resource_type: 'category',
        resource_id: id,
        ip_address: getClientIp(request),
      })
    } catch {}

    return NextResponse.json({ success: true, message: 'Category deleted successfully' })
  } catch (err) {
    console.error('Categories DELETE error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
