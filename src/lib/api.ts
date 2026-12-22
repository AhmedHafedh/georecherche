import type { User } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { getAuthContext, type AuthContext } from '@/lib/auth'
import { NO_CACHE_HEADERS } from '@/lib/categories'

/** Error answer shared by every API route: `{ success: false, error }`, never cached */
export function apiError(status: number, error: string, headers?: Record<string, string>) {
  return NextResponse.json({ success: false, error }, { status, headers: { ...NO_CACHE_HEADERS, ...headers } })
}

type SignedInContext = AuthContext & { user: User }

/**
 * Access check to run first in a protected handler:
 *
 *   const { ctx, denied } = await authorize('admin')
 *   if (denied) return denied
 */
export async function authorize(
  access: 'member' | 'admin'
): Promise<{ ctx: SignedInContext; denied?: undefined } | { ctx?: undefined; denied: NextResponse }> {
  const ctx = await getAuthContext()
  if (!ctx.isAuthenticated || !ctx.user) {
    return { denied: apiError(401, 'Authentification requise.') }
  }
  if (!ctx.isActive) {
    return { denied: apiError(403, 'Votre compte est actuellement suspendu.') }
  }
  if (access === 'admin' && !ctx.isAdmin) {
    return { denied: apiError(403, 'Accès réservé aux administrateurs.') }
  }
  return { ctx: ctx as SignedInContext }
}
