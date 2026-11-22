import { NextRequest, NextResponse } from 'next/server'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import {
  LOCAL_AUTH_COOKIE_NAME,
  createLocalSessionToken,
  toLocalSupabaseUser,
  verifyLocalCredentials,
  verifyLocalSessionToken,
} from '@/lib/local-auth'

export async function GET(request: NextRequest) {
  if (isSupabaseConfigured()) {
    return NextResponse.json({ user: null, profile: null }, { status: 404 })
  }

  const token = request.cookies.get(LOCAL_AUTH_COOKIE_NAME)?.value
  const profile = await verifyLocalSessionToken(token)

  if (!profile || !profile.is_active) {
    return NextResponse.json({ user: null, profile: null })
  }

  return NextResponse.json({
    user: toLocalSupabaseUser(profile),
    profile,
  })
}

export async function POST(request: NextRequest) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Local auth is disabled when Supabase is configured' },
      { status: 404 }
    )
  }

  try {
    const body = (await request.json()) as { email?: string; password?: string }
    const email = typeof body?.email === 'string' ? body.email : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email et mot de passe requis' },
        { status: 400 }
      )
    }

    const profile = await verifyLocalCredentials(email, password)
    if (!profile) {
      return NextResponse.json(
        { success: false, error: 'Identifiants incorrects' },
        { status: 401 }
      )
    }

    if (!profile.is_active) {
      return NextResponse.json(
        { success: false, error: 'Ce compte est actuellement suspendu' },
        { status: 403 }
      )
    }

    const token = await createLocalSessionToken(profile)
    const response = NextResponse.json({
      success: true,
      user: toLocalSupabaseUser(profile),
      profile,
    })

    response.cookies.set(LOCAL_AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch {
    return NextResponse.json(
      { success: false, error: 'Requête invalide' },
      { status: 400 }
    )
  }
}

export async function DELETE() {
  if (isSupabaseConfigured()) {
    return NextResponse.json({ success: false }, { status: 404 })
  }

  const response = NextResponse.json({ success: true })
  response.cookies.set(LOCAL_AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
  return response
}
