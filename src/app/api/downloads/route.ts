import { NextResponse } from 'next/server'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { mapSupabaseError } from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isActive) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Account is suspended' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Base de données Supabase non configurée' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from('downloads')
      .select(`
        id,
        downloaded_at,
        document:documents(
          id,
          title,
          title_ar,
          slug,
          file_type,
          file_size,
          file_name,
          source,
          status,
          is_deleted,
          category:categories(name_fr, name_ar, slug)
        )
      `)
      .eq('user_id', ctx.user.id)
      .order('downloaded_at', { ascending: false })
      .limit(50)

    if (error) {
      console.error('Downloads GET error:', error)
      const mapped = mapSupabaseError(error)
      return NextResponse.json(
        { success: false, error: mapped.message },
        { status: mapped.status, headers: NO_CACHE_HEADERS }
      )
    }

    const filtered = (data || []).filter((item) => {
      const doc = Array.isArray(item.document) ? item.document[0] : item.document
      if (!doc) return false
      if (doc.is_deleted) return false
      if (doc.status !== 'published' && !ctx.isAdmin) return false
      return true
    })

    return NextResponse.json({ success: true, data: filtered }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Downloads GET exception:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
