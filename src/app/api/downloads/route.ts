import { NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { mapSupabaseError } from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const { ctx, denied } = await authorize('member')
    if (denied) return denied
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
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
      return apiError(mapped.status, mapped.message)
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
    return apiError(500, 'Internal server error')
  }
}
