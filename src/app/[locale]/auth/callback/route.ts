import { NextRequest, NextResponse } from 'next/server'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { sanitizeRedirectPath } from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ locale: string }> }
) {
  const { locale } = await context.params
  const safeLocale = locale === 'ar' ? 'ar' : 'fr'
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const rawNext = searchParams.get('next') || searchParams.get('redirect')
  const safeNext = sanitizeRedirectPath(rawNext, `/${safeLocale}`)

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/${safeLocale}/login?error=auth_unavailable`)
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/${safeLocale}/login?error=missing_code`)
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('Locale auth callback exchange error:', error.message)
      return NextResponse.redirect(`${origin}/${safeLocale}/login?error=auth_callback_failed`)
    }

    return NextResponse.redirect(`${origin}${safeNext}`)
  } catch (err) {
    console.error('Locale auth callback exception:', err)
    return NextResponse.redirect(`${origin}/${safeLocale}/login?error=auth_callback_failed`)
  }
}
