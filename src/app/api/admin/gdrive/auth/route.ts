import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import {
  disconnectGoogleDrive,
  getGoogleDriveAuthUrl,
  getGoogleDriveConfigStatus,
  getUserGoogleDriveStatus,
  resolveAppOrigin,
} from '@/lib/gdrive'
import { getAuthContext } from '@/lib/auth'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getClientIp, sanitizeRedirectPath } from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const OAUTH_STATE_COOKIE = 'gdrive_oauth_state'

export async function GET(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)

    // Status mode: GET /api/admin/gdrive/auth?status=1
    if (searchParams.get('status') === '1' || searchParams.get('status') === 'true') {
      const status = await getUserGoogleDriveStatus(ctx.user.id, request.nextUrl.origin)
      return NextResponse.json({
        success: true,
        ...status,
      })
    }

    const config = getGoogleDriveConfigStatus(request.nextUrl.origin)
    if (!config.configured) {
      return NextResponse.json(
        {
          success: false,
          configured: false,
          missingEnvVars: config.missingEnvVars,
          redirectUri: config.redirectUri,
          error: `Google Drive OAuth n'est pas configuré. Variables manquantes : ${config.missingEnvVars.join(', ')}`,
        },
        { status: 503 }
      )
    }

    const returnJson =
      searchParams.get('format') === 'json' || searchParams.get('redirect') === 'false'
    const returnTo = sanitizeRedirectPath(searchParams.get('returnTo'), '/fr/resources')

    const origin = resolveAppOrigin(request.nextUrl.origin)
    const redirectUri = `${origin}/api/admin/gdrive/callback`

    const nonce = crypto.randomBytes(32).toString('hex')
    const statePayload = JSON.stringify({
      nonce,
      returnTo,
      userId: ctx.user.id,
    })
    const encodedState = Buffer.from(statePayload, 'utf-8').toString('base64url')

    const authUrl = getGoogleDriveAuthUrl(redirectUri, encodedState)

    const response = returnJson
      ? NextResponse.json({
          success: true,
          authUrl,
          redirectUri,
        })
      : NextResponse.redirect(authUrl)

    response.cookies.set(OAUTH_STATE_COOKIE, nonce, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
      secure: process.env.NODE_ENV === 'production',
    })

    return response
  } catch (err) {
    console.error('Google Drive Auth GET error:', err)
    return NextResponse.json(
      { success: false, error: 'Google Drive OAuth configuration error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403 }
      )
    }

    const result = await disconnectGoogleDrive(ctx.user.id)

    if (isSupabaseConfigured()) {
      try {
        const supabase = await createClient()
        await supabase.from('activity_logs').insert({
          user_id: ctx.user.id,
          action: 'disconnect_google_drive',
          resource_type: 'oauth',
          ip_address: getClientIp(request),
          metadata: { revokedWithGoogle: result.revokedWithGoogle },
        })
      } catch {}
    }

    return NextResponse.json(
      {
        success: true,
        disconnected: result.disconnected,
        revokedWithGoogle: result.revokedWithGoogle,
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Google Drive Auth DELETE error:', err)
    return NextResponse.json(
      {
        success: false,
        error: 'Impossible de déconnecter Google Drive',
      },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
