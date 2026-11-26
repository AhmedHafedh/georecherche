import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isSupabaseConfigured } from '@/lib/supabase/server'
import {
  LOCAL_AUTH_COOKIE_NAME,
  isLocalAuthAllowed,
  createLocalSessionToken,
  toLocalSupabaseUser,
  verifyLocalCredentials,
  verifyLocalSessionToken,
} from '@/lib/local-auth'
import { checkRateLimit, getClientIp, safeJsonBody } from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const localLoginSchema = z.object({
  email: z.string().trim().email('Adresse email invalide').max(255),
  password: z.string().min(1, 'Mot de passe requis').max(128),
})

function isDisabled(): boolean {
  return isSupabaseConfigured() || !isLocalAuthAllowed()
}

export async function GET(request: NextRequest) {
  if (isDisabled()) {
    return NextResponse.json(
      { user: null, profile: null },
      { status: 404, headers: NO_CACHE_HEADERS }
    )
  }

  const token = request.cookies.get(LOCAL_AUTH_COOKIE_NAME)?.value
  const profile = await verifyLocalSessionToken(token)

  if (!profile || !profile.is_active) {
    return NextResponse.json(
      { user: null, profile: null },
      { headers: NO_CACHE_HEADERS }
    )
  }

  return NextResponse.json(
    {
      user: toLocalSupabaseUser(profile),
      profile,
    },
    { headers: NO_CACHE_HEADERS }
  )
}

export async function POST(request: NextRequest) {
  if (isDisabled()) {
    return NextResponse.json(
      { success: false, error: 'Local auth is disabled' },
      { status: 404, headers: NO_CACHE_HEADERS }
    )
  }

  const ip = getClientIp(request)
  const rate = checkRateLimit(`local-auth:${ip}`, 10, 15 * 60_000)
  if (!rate.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Trop de tentatives de connexion. Réessayez dans ${rate.retryAfterSeconds} secondes.`,
      },
      {
        status: 429,
        headers: { ...NO_CACHE_HEADERS, 'Retry-After': String(rate.retryAfterSeconds) },
      }
    )
  }

  const parsedBody = await safeJsonBody(request)
  if (!parsedBody.ok) {
    return NextResponse.json(
      { success: false, error: parsedBody.error },
      { status: 400, headers: NO_CACHE_HEADERS }
    )
  }

  const parsed = localLoginSchema.safeParse(parsedBody.data)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || 'Email et mot de passe requis' },
      { status: 400, headers: NO_CACHE_HEADERS }
    )
  }

  try {
    const profile = await verifyLocalCredentials(parsed.data.email, parsed.data.password)
    if (!profile) {
      return NextResponse.json(
        { success: false, error: 'Identifiants incorrects' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }

    if (!profile.is_active) {
      return NextResponse.json(
        { success: false, error: 'Ce compte est actuellement suspendu' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }

    const token = await createLocalSessionToken(profile)
    const response = NextResponse.json(
      {
        success: true,
        user: toLocalSupabaseUser(profile),
        profile,
      },
      { headers: NO_CACHE_HEADERS }
    )

    response.cookies.set(LOCAL_AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: (process.env.NODE_ENV as string) === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch {
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la connexion' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function DELETE() {
  if (isDisabled()) {
    return NextResponse.json(
      { success: false },
      { status: 404, headers: NO_CACHE_HEADERS }
    )
  }

  const response = NextResponse.json({ success: true }, { headers: NO_CACHE_HEADERS })
  response.cookies.set(LOCAL_AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: (process.env.NODE_ENV as string) === 'production',
    path: '/',
    maxAge: 0,
  })
  return response
}
