import { NextRequest, NextResponse } from 'next/server'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { fetchPage } from '@/lib/supabase/query'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  sanitizePostgrestSearch,
  parsePagination,
  parseSafeIsoDate,
  mapSupabaseError,
  getClientIp,
  checkRateLimit,
} from '@/lib/security'
import { NO_CACHE_HEADERS, resolveCanonicalCategorySlug } from '@/lib/categories'

export const dynamic = 'force-dynamic'

function emptySearchResponse(page: number, limit: number, q: string) {
  return NextResponse.json(
    {
      success: true,
      data: [],
      total: 0,
      page,
      pageSize: limit,
      totalPages: 0,
      query: q,
    },
    { headers: NO_CACHE_HEADERS }
  )
}

function buildSearchFormatOrFilter(rawFormat: string): string | null {
  const clean = sanitizePostgrestSearch(rawFormat.toLowerCase().replace(/^\./, ''), 30)
  if (!clean) return null

  switch (clean) {
    case 'pdf':
      return 'file_type.ilike.%pdf%,file_name.ilike.%.pdf'
    case 'image':
    case 'images':
    case 'jpg':
    case 'jpeg':
      return 'file_type.ilike.image/%,file_name.ilike.%.jpg,file_name.ilike.%.jpeg,file_name.ilike.%.png,file_name.ilike.%.webp'
    case 'png':
      return 'file_type.ilike.%png%,file_name.ilike.%.png'
    case 'webp':
      return 'file_type.ilike.%webp%,file_name.ilike.%.webp'
    case 'ppt':
    case 'pptx':
    case 'presentation':
      return 'file_type.ilike.%powerpoint%,file_type.ilike.%presentation%,file_type.ilike.%ppt%,file_name.ilike.%.ppt,file_name.ilike.%.pptx'
    case 'doc':
    case 'docx':
    case 'word':
      return 'file_type.ilike.%word%,file_type.ilike.%msword%,file_name.ilike.%.doc,file_name.ilike.%.docx'
    case 'xls':
    case 'xlsx':
    case 'excel':
    case 'spreadsheet':
      return 'file_type.ilike.%excel%,file_type.ilike.%spreadsheet%,file_name.ilike.%.xls,file_name.ilike.%.xlsx'
    case 'zip':
      return 'file_type.ilike.%zip%,file_name.ilike.%.zip'
    default:
      return `file_type.ilike.%${clean}%,file_name.ilike.%.${clean}%`
  }
}

export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rate = checkRateLimit(`search:${ip}`, 120, 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many search requests. Please try again shortly.' },
        { status: 429, headers: { ...NO_CACHE_HEADERS, 'Retry-After': String(rate.retryAfterSeconds) } }
      )
    }

    const { searchParams } = new URL(request.url)
    const rawQ = (searchParams.get('q') || searchParams.get('query') || '').trim()
    const safeQ = sanitizePostgrestSearch(rawQ)
    const category = searchParams.get('category')?.trim() || null
    const program = searchParams.get('program')?.trim() || null
    const semester = searchParams.get('semester')?.trim() || null
    const format = searchParams.get('format')?.trim() || null
    const dateFromRaw = searchParams.get('date_from') || searchParams.get('dateFrom')
    const dateToRaw = searchParams.get('date_to') || searchParams.get('dateTo')
    const sort = searchParams.get('sort') || 'recent'
    const localeParam = searchParams.get('locale')
    const searchLocale = localeParam === 'ar' ? 'ar' : 'fr'

    const { page, limit, offset } = parsePagination(searchParams, { page: 1, limit: 12, maxLimit: 100 })

    const parsedDateFrom = parseSafeIsoDate(dateFromRaw)
    if (!parsedDateFrom.valid) {
      return NextResponse.json(
        { success: false, error: 'Invalid date_from parameter' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }
    const parsedDateTo = parseSafeIsoDate(dateToRaw)
    if (!parsedDateTo.valid) {
      return NextResponse.json(
        { success: false, error: 'Invalid date_to parameter' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    if (!isSupabaseConfigured()) {
      return emptySearchResponse(page, limit, rawQ)
    }

    const supabase = await createClient()
    const ctx = await getAuthContext()

    // Resolve optional category filter (with canonical slug alias normalization + subcategories)
    let resolvedCategoryIds: string[] | null = null
    if (category) {
      let baseCategoryId: string | null = null
      if (isUuid(category)) {
        baseCategoryId = category
      } else {
        const canonicalSlug = resolveCanonicalCategorySlug(category)
        const { data: cat } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', canonicalSlug)
          .maybeSingle()

        if (!cat) {
          return emptySearchResponse(page, limit, rawQ)
        }
        baseCategoryId = cat.id
      }

      if (baseCategoryId) {
        resolvedCategoryIds = [baseCategoryId]
        const { data: childCats } = await supabase
          .from('categories')
          .select('id')
          .eq('parent_id', baseCategoryId)
          .eq('is_active', true)
        for (const child of childCats || []) {
          resolvedCategoryIds.push(child.id)
        }
      }
    }

    // Resolve optional program & semester filters -> list of allowed module IDs
    let allowedModuleIds: string[] | null = null
    if (program || semester) {
      let semesterIds: string[] = []

      if (program) {
        let programId: string | null = null
        if (isUuid(program)) {
          programId = program
        } else {
          const { data: prog } = await supabase
            .from('programs')
            .select('id')
            .eq('slug', program)
            .maybeSingle()
          if (!prog) {
            return emptySearchResponse(page, limit, rawQ)
          }
          programId = prog.id
        }

        let semQuery = supabase.from('semesters').select('id').eq('program_id', programId)
        if (semester) {
          if (isUuid(semester)) {
            semQuery = semQuery.eq('id', semester)
          } else {
            semQuery = semQuery.eq('slug', semester)
          }
        }
        const { data: sems } = await semQuery
        semesterIds = (sems || []).map((s) => s.id)
      } else if (semester) {
        if (isUuid(semester)) {
          semesterIds = [semester]
        } else {
          const { data: sems } = await supabase
            .from('semesters')
            .select('id')
            .eq('slug', semester)
          semesterIds = (sems || []).map((s) => s.id)
        }
      }

      if (semesterIds.length === 0) {
        return emptySearchResponse(page, limit, rawQ)
      }

      const { data: mods } = await supabase
        .from('modules')
        .select('id')
        .in('semester_id', semesterIds)

      allowedModuleIds = (mods || []).map((m) => m.id)
      if (allowedModuleIds.length === 0) {
        return emptySearchResponse(page, limit, rawQ)
      }
    }

    let query = supabase
      .from('documents')
      .select(
        '*, category:categories(id, name_fr, name_ar, slug, icon), module:modules(id, name_fr, name_ar, code)',
        { count: 'exact' }
      )
      .eq('is_deleted', false)
      .eq('status', 'published')

    if (safeQ) {
      query = query.or(
        `title.ilike.%${safeQ}%,title_ar.ilike.%${safeQ}%,description.ilike.%${safeQ}%,description_ar.ilike.%${safeQ}%`
      )
    }

    if (resolvedCategoryIds && resolvedCategoryIds.length === 1) {
      query = query.eq('category_id', resolvedCategoryIds[0])
    } else if (resolvedCategoryIds && resolvedCategoryIds.length > 1) {
      query = query.in('category_id', resolvedCategoryIds)
    }

    if (allowedModuleIds) {
      query = query.in('module_id', allowedModuleIds)
    }

    if (format) {
      const formatFilter = buildSearchFormatOrFilter(format)
      if (formatFilter) {
        query = query.or(formatFilter)
      }
    }

    if (parsedDateFrom.iso) {
      query = query.gte('created_at', parsedDateFrom.iso)
    }
    if (parsedDateTo.iso) {
      query = query.lte('created_at', parsedDateTo.iso)
    }

    switch (sort) {
      case 'downloads':
      case 'popular':
        query = query.order('download_count', { ascending: false })
        break
      case 'views':
        query = query.order('view_count', { ascending: false })
        break
      case 'title':
        query = query.order('title', { ascending: true })
        break
      case 'oldest':
        query = query.order('created_at', { ascending: true })
        break
      case 'recent':
      default:
        query = query.order('created_at', { ascending: false })
        break
    }

    // `id` breaks ties so that a document cannot appear on two pages
    query = query.order('id', { ascending: true })

    const { data, count, error } = await fetchPage(query, offset, limit)

    if (error) {
      console.error('Search error:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    const total = count || 0
    const totalPages = Math.ceil(total / limit)
    const docs = (data || []) as Array<Record<string, unknown>>
    const isActiveAuthenticated = ctx.isAuthenticated && ctx.isActive

    // Batch-fetch favorites for authenticated active user
    const favoritedIds = new Set<string>()
    if (isActiveAuthenticated && ctx.user && docs.length > 0) {
      const docIds = docs.map((d) => String(d.id))
      const { data: favRows } = await supabase
        .from('favorites')
        .select('document_id')
        .eq('user_id', ctx.user.id)
        .in('document_id', docIds)
      for (const row of favRows || []) {
        favoritedIds.add(String((row as { document_id: string }).document_id))
      }
    }

    const maskedData = docs.map((doc) =>
      isActiveAuthenticated
        ? { ...doc, is_favorited: favoritedIds.has(String(doc.id)) }
        : {
            ...doc,
            file_url: null,
            gdrive_download_url: null,
            is_favorited: false,
          }
    )

    if (safeQ) {
      try {
        await supabase.from('search_queries').insert({
          query: safeQ,
          locale: searchLocale,
          results_count: total,
          user_id: ctx.user?.id || null,
          ip_address: ip,
        })
      } catch {}
    }

    return NextResponse.json(
      {
        success: true,
        data: maskedData,
        total,
        page,
        pageSize: limit,
        totalPages,
        query: rawQ,
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Search route error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
