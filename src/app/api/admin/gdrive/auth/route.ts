import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getGoogleDriveAuthUrl } from '@/lib/gdrive'
import { getAuthContext } from '@/lib/auth'
import { sanitizeRedirectPath } from '@/lib/security'

export const dynamic = 'force-dynamic'

const OAUTH_STATE_COOKIE = 'gdrive_oauth_state'

export async function GET(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const shouldRedirect = searchParams.get('redirect') === 'true'
    const returnTo = sanitizeRedirectPath(searchParams.get('returnTo'), '/resources')

    const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin || 'http://localhost:3000'
    const redirectUri = `${origin}/api/admin/gdrive/callback`

    const nonce = crypto.randomBytes(32).toString('hex')
    const statePayload = JSON.stringify({ nonce, returnTo })
    const encodedState = Buffer.from(statePayload, 'utf-8').toString('base64url')

    const authUrl = getGoogleDriveAuthUrl(redirectUri, encodedState)

    const response = shouldRedirect
      ? NextResponse.redirect(authUrl)
      : NextResponse.json({
          success: true,
          authUrl,
          redirectUri,
        })

    response.cookies.set(OAUTH_STATE_COOKIE, nonce, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
      secure: process.env.NODE_ENV === 'production',
    })

    return response
  } catch (err) {
    console.error('Google Drive Auth error:', err)
    return NextResponse.json({ success: false, error: 'Google Drive OAuth configuration error' }, { status: 500 })
  }
}
