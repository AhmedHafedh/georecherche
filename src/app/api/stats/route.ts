import { NextResponse } from 'next/server'
import { apiError } from '@/lib/api'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { NO_CACHE_HEADERS } from '@/lib/categories'
import { readPlatformStats } from '@/lib/catalogue'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return apiError(503, 'Base de données Supabase non configurée')
    }

    const { stats, error } = await readPlatformStats(await createClient())
    if (error) {
      console.error('Public stats query error:', error)
      return apiError(500, 'Impossible de récupérer les statistiques depuis la base de données')
    }

    return NextResponse.json({ success: true, data: stats }, { headers: NO_CACHE_HEADERS })
  } catch (err) {
    console.error('Public stats GET error:', err)
    return apiError(500, 'Erreur interne lors du chargement des statistiques')
  }
}
