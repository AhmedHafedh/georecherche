import createMiddleware from 'next-intl/middleware'
import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'
import {
  LOCAL_AUTH_COOKIE_NAME,
  isLocalAuthAllowed,
  verifyLocalSessionToken,
} from '@/lib/local-auth'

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
  '/reports',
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

function isPlaceholderEdge(value: string): boolean {
  const normalized = value.trim().toLowerCase()
  if (!normalized) return true
  return (
    normalized.includes('your-project.supabase.co') ||
    normalized.includes('your_project') ||
    normalized.includes('your-anon-key') ||
    normalized.includes('your_anon_key') ||
    normalized.includes('placeholder') ||
    normalized.startsWith('<')
  )
}

function isSupabaseConfiguredEdge(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  if (!url || !anonKey) return false
  if (isPlaceholderEdge(url) || isPlaceholderEdge(anonKey)) return false
  return /^https?:\/\/.+/.test(url) && anonKey.length > 20
}

function extractLocaleAndPath(pathname: string): {
  locale: 'fr' | 'ar'
  localePrefix: '' | '/ar'
  normalizedPath: string
} {
  if (pathname === '/ar' || pathname.startsWith('/ar/')) {
    return { locale: 'ar', localePrefix: '/ar', normalizedPath: pathname.slice(3) || '/' }
  }
  if (pathname === '/fr' || pathname.startsWith('/fr/')) {
    return { locale: 'fr', localePrefix: '', normalizedPath: pathname.slice(3) || '/' }
  }
  return { locale: 'fr', localePrefix: '', normalizedPath: pathname || '/' }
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
  const cacheControl = sourceResponse.headers.get('cache-control')
  if (cacheControl) {
    redirectRes.headers.set('cache-control', cacheControl)
  }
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
  const { localePrefix, normalizedPath } = extractLocaleAndPath(pathname)

  const isAdminRoute = matchesRoutePrefix(normalizedPath, ADMIN_ROUTE_PREFIXES)
  const isStudentRoute = matchesRoutePrefix(normalizedPath, STUDENT_ROUTE_PREFIXES)
  const isProtectedRoute = isAdminRoute || isStudentRoute

  // Local dev authentication fallback ONLY when Supabase is not configured AND not in production
  if (!isSupabaseConfiguredEdge()) {
    if (!isProtectedRoute) {
      return response
    }

    if (!isLocalAuthAllowed()) {
      const loginUrl = new URL(`${localePrefix}/login`, request.url)
      loginUrl.searchParams.set('error', 'auth_unavailable')
      return buildRedirectResponse(loginUrl, response)
    }

    const localToken = request.cookies.get(LOCAL_AUTH_COOKIE_NAME)?.value
    const localProfile = await verifyLocalSessionToken(localToken)

    if (!localProfile || localProfile.is_active !== true) {
      const loginUrl = new URL(`${localePrefix}/login`, request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return buildRedirectResponse(loginUrl, response)
    }

    if (isAdminRoute && localProfile.role !== 'admin') {
      const unauthorizedUrl = new URL(localePrefix || '/', request.url)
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
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value)
          })
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
          if (headers) {
            Object.entries(headers).forEach(([key, value]) => {
              response.headers.set(key, value)
            })
          }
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
    const loginUrl = new URL(`${localePrefix}/login`, request.url)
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
    const loginUrl = new URL(`${localePrefix}/login`, request.url)
    loginUrl.searchParams.set('error', 'account_inactive')
    return buildRedirectResponse(loginUrl, response)
  }

  if (isAdminRoute && profile.role !== 'admin') {
    const unauthorizedUrl = new URL(localePrefix || '/', request.url)
    unauthorizedUrl.searchParams.set('error', 'unauthorized')
    return buildRedirectResponse(unauthorizedUrl, response)
  }

  return response
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}
