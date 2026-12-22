import { NextRequest, NextResponse } from 'next/server'
import { apiError } from '@/lib/api'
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
import { NO_CACHE_HEADERS } from '@/lib/categories'
import { DOCUMENT_LIST_SELECT, DOCUMENT_TEXT_COLUMNS, personalizeDocuments, resolveCategoryIds } from '@/lib/catalogue'
import { buildFormatFilter, buildTextFilters } from '@/lib/search'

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

export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rate = checkRateLimit(`search:${ip}`, 120, 60_000)
    if (!rate.allowed) {
      return apiError(429, 'Too many search requests. Please try again shortly.', { 'Retry-After': String(rate.retryAfterSeconds) })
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
      return apiError(400, 'Invalid date_from parameter')
    }
    const parsedDateTo = parseSafeIsoDate(dateToRaw)
    if (!parsedDateTo.valid) {
      return apiError(400, 'Invalid date_to parameter')
    }

    if (!isSupabaseConfigured()) {
      return emptySearchResponse(page, limit, rawQ)
    }

    const supabase = await createClient()
    const ctx = await getAuthContext()

    // Resolve optional category filter (with canonical slug alias normalization + subcategories)
    const categoryIds = category ? await resolveCategoryIds(supabase, category) : null
    if (category && !categoryIds) {
      return emptySearchResponse(page, limit, rawQ)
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
      .select(DOCUMENT_LIST_SELECT, { count: 'exact' })
      .eq('is_deleted', false)
      .eq('status', 'published')

    for (const filter of buildTextFilters(rawQ, DOCUMENT_TEXT_COLUMNS)) {
      query = query.or(filter)
    }

    if (categoryIds) {
      query = query.in('category_id', categoryIds)
    }

    if (allowedModuleIds) {
      query = query.in('module_id', allowedModuleIds)
    }

    if (format) {
      const formatFilter = buildFormatFilter(format)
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
      return apiError(mapped.status, mapped.message)
    }

    const total = count || 0
    const totalPages = Math.ceil(total / limit)
    const maskedData = await personalizeDocuments(supabase, ctx, data || [])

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
    return apiError(500, 'Internal server error')
  }
}
