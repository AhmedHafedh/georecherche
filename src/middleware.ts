import createMiddleware from 'next-intl/middleware'
import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'
import { LOCAL_AUTH_COOKIE_NAME, verifyLocalSessionToken } from '@/lib/local-auth'

const LOCALES = ['fr', 'ar'] as const
const DEFAULT_LOCALE = 'fr'

const ADMIN_ROUTE_PREFIXES = [
  '/dashboard',
  '/resources',
  '/users',
  '/categories',
  '/announcements',
  '/logs',
  '/trash',
] as const

const STUDENT_ROUTE_PREFIXES = [
  '/profile',
  '/favorites',
  '/downloads',
] as const

const intlMiddleware = createMiddleware({
  locales: [...LOCALES],
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'as-needed',
})

function isSupabaseConfiguredEdge(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  if (!url || !anonKey) return false
  if (url.includes('your-project.supabase.co') || anonKey.includes('your-anon-key')) return false
  return /^https?:\/\/.+/.test(url) && anonKey.length > 20
}

function extractLocaleAndPath(pathname: string): { locale: 'fr' | 'ar'; normalizedPath: string } {
  if (pathname === '/ar' || pathname.startsWith('/ar/')) {
    return { locale: 'ar', normalizedPath: pathname.slice(3) || '/' }
  }
  if (pathname === '/fr' || pathname.startsWith('/fr/')) {
    return { locale: 'fr', normalizedPath: pathname.slice(3) || '/' }
  }
  return { locale: 'fr', normalizedPath: pathname || '/' }
}

function matchesRoutePrefix(normalizedPath: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
  )
}

function buildRedirectResponse(targetUrl: URL, sourceResponse: NextResponse): NextResponse {
  const redirectRes = NextResponse.redirect(targetUrl)
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectRes.cookies.set(cookie)
  })
  return redirectRes
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Do not let next-intl rewrite OAuth PKCE callback route handlers
  if (
    pathname === '/auth/callback' ||
    pathname === '/fr/auth/callback' ||
    pathname === '/ar/auth/callback'
  ) {
    return NextResponse.next()
  }

  const response = intlMiddleware(request)
  const { locale, normalizedPath } = extractLocaleAndPath(pathname)

  const isAdminRoute = matchesRoutePrefix(normalizedPath, ADMIN_ROUTE_PREFIXES)
  const isStudentRoute = matchesRoutePrefix(normalizedPath, STUDENT_ROUTE_PREFIXES)
  const isProtectedRoute = isAdminRoute || isStudentRoute

  // Local dev authentication fallback when Supabase is not configured
  if (!isSupabaseConfiguredEdge()) {
    if (!isProtectedRoute) {
      return response
    }

    const localToken = request.cookies.get(LOCAL_AUTH_COOKIE_NAME)?.value
    const localProfile = await verifyLocalSessionToken(localToken)

    if (!localProfile || localProfile.is_active !== true) {
      const loginUrl = new URL(`/${locale}/login`, request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return buildRedirectResponse(loginUrl, response)
    }

    if (isAdminRoute && localProfile.role !== 'admin') {
      const unauthorizedUrl = new URL(`/${locale}`, request.url)
      unauthorizedUrl.searchParams.set('error', 'unauthorized')
      return buildRedirectResponse(unauthorizedUrl, response)
    }

    return response
  }

  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith('sb-'))

  // Skip Supabase network verification on anonymous public pages
  if (!isProtectedRoute && !hasAuthCookie) {
    return response
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value)
          })
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  // Always verify user server-side with Supabase Auth (never trust getSession() alone)
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (!isProtectedRoute) {
    return response
  }

  if (authError || !user) {
    const loginUrl = new URL(`/${locale}/login`, request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return buildRedirectResponse(loginUrl, response)
  }

  // Verify account is active and, for admin routes, has role === 'admin'
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single()

  if (profileError || !profile || profile.is_active !== true) {
    const loginUrl = new URL(`/${locale}/login`, request.url)
    loginUrl.searchParams.set('error', 'account_inactive')
    return buildRedirectResponse(loginUrl, response)
  }

  if (isAdminRoute && profile.role !== 'admin') {
    const unauthorizedUrl = new URL(`/${locale}`, request.url)
    unauthorizedUrl.searchParams.set('error', 'unauthorized')
    return buildRedirectResponse(unauthorizedUrl, response)
  }

  return response
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}
