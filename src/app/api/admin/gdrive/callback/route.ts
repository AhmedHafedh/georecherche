import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { exchangeCodeForTokens, resolveAppOrigin } from '@/lib/gdrive'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { sanitizeRedirectPath, getClientIp } from '@/lib/security'

export const dynamic = 'force-dynamic'

const OAUTH_STATE_COOKIE = 'gdrive_oauth_state'

function redirectAndClearState(url: string): NextResponse {
  const res = NextResponse.redirect(url)
  res.cookies.set(OAUTH_STATE_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: process.env.NODE_ENV === 'production',
  })
  return res
}

function appendQueryParam(origin: string, path: string, key: string, value: string): string {
  const url = new URL(path, origin)
  url.searchParams.set(key, value)
  return url.toString()
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8')
  const bufB = Buffer.from(b, 'utf-8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export async function GET(request: NextRequest) {
  const origin = resolveAppOrigin(request.nextUrl.origin)
  const redirectUri = `${origin}/api/admin/gdrive/callback`
  let returnTo = '/fr/resources'

  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user || !ctx.isAdmin) {
      return redirectAndClearState(`${origin}/login?error=unauthorized_gdrive_callback`)
    }

    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const oauthError = searchParams.get('error')
    const stateParam = searchParams.get('state')

    let stateNonce: string | null = null
    let stateUserId: string | null = null

    if (stateParam) {
      try {
        const decodedStr = Buffer.from(stateParam, 'base64url').toString('utf-8')
        const decoded = JSON.parse(decodedStr) as {
          nonce?: unknown
          returnTo?: unknown
          userId?: unknown
        }
        if (typeof decoded.returnTo === 'string') {
          returnTo = sanitizeRedirectPath(decoded.returnTo, '/fr/resources')
        }
        if (typeof decoded.nonce === 'string') {
          stateNonce = decoded.nonce
        }
        if (typeof decoded.userId === 'string') {
          stateUserId = decoded.userId
        }
      } catch {
        return redirectAndClearState(appendQueryParam(origin, returnTo, 'gdrive_error', 'invalid_state'))
      }
    }

    const cookieNonce = request.cookies.get(OAUTH_STATE_COOKIE)?.value || null
    if (!stateNonce || !cookieNonce || !safeTimingEqual(stateNonce, cookieNonce)) {
      return redirectAndClearState(appendQueryParam(origin, returnTo, 'gdrive_error', 'invalid_state'))
    }

    // Strictly enforce stateUserId presence and match to prevent cross-user OAuth binding
    if (!stateUserId || stateUserId !== ctx.user.id) {
      return redirectAndClearState(appendQueryParam(origin, returnTo, 'gdrive_error', 'user_mismatch'))
    }

    if (oauthError) {
      console.error('Google OAuth error callback:', oauthError)
      return redirectAndClearState(appendQueryParam(origin, returnTo, 'gdrive_error', 'oauth_denied'))
    }

    if (!code) {
      return redirectAndClearState(appendQueryParam(origin, returnTo, 'gdrive_error', 'no_code_provided'))
    }

    if (!isSupabaseConfigured()) {
      return redirectAndClearState(
        appendQueryParam(origin, returnTo, 'gdrive_error', 'supabase_not_configured')
      )
    }

    const tokens = await exchangeCodeForTokens(code, redirectUri)
    const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString()

    const supabase = await createClient()

    // Preserve previously stored refresh_token if Google did not return a new one
    let refreshTokenToStore: string | null = tokens.refresh_token || null
    if (!refreshTokenToStore) {
      const { data: existing } = await supabase
        .from('google_drive_tokens')
        .select('refresh_token')
        .eq('user_id', ctx.user.id)
        .maybeSingle()
      refreshTokenToStore = existing?.refresh_token || null
    }

    const { error: upsertError } = await supabase
      .from('google_drive_tokens')
      .upsert(
        {
          user_id: ctx.user.id,
          access_token: tokens.access_token,
          refresh_token: refreshTokenToStore,
          token_type: tokens.token_type || 'Bearer',
          expires_at: expiresAt,
          scope: tokens.scope || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )

    if (upsertError) {
      console.error('Failed to store Google Drive tokens:', upsertError)
      return redirectAndClearState(
        appendQueryParam(origin, returnTo, 'gdrive_error', 'token_storage_failed')
      )
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'connect_google_drive',
        resource_type: 'oauth',
        ip_address: getClientIp(request),
      })
    } catch {}

    return redirectAndClearState(appendQueryParam(origin, returnTo, 'gdrive', 'connected'))
  } catch (err) {
    console.error('Google Drive Callback Exception:', err)
    return redirectAndClearState(appendQueryParam(origin, returnTo, 'gdrive_error', 'oauth_failed'))
  }
}
