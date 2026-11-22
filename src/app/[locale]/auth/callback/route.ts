import { NextRequest, NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { sanitizeRedirectPath } from '@/lib/security'

export const dynamic = 'force-dynamic'

const VALID_OTP_TYPES: ReadonlySet<EmailOtpType> = new Set([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
])

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ locale: string }> }
) {
  const { locale } = await context.params
  const safeLocale = locale === 'ar' ? 'ar' : 'fr'
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const rawNext = searchParams.get('next') || searchParams.get('redirect')
  const safeNext = sanitizeRedirectPath(rawNext, `/${safeLocale}`)

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/${safeLocale}/login?error=auth_unavailable`)
  }

  try {
    const supabase = await createClient()

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) {
        console.error('Locale auth callback exchange error:', error.message)
        return NextResponse.redirect(`${origin}/${safeLocale}/login?error=auth_callback_failed`)
      }
      return NextResponse.redirect(`${origin}${safeNext}`)
    }

    if (tokenHash && type && VALID_OTP_TYPES.has(type)) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      if (error) {
        console.error('Locale auth callback verifyOtp error:', error.message)
        return NextResponse.redirect(`${origin}/${safeLocale}/login?error=auth_callback_failed`)
      }
      return NextResponse.redirect(`${origin}${safeNext}`)
    }

    return NextResponse.redirect(`${origin}/${safeLocale}/login?error=missing_code`)
  } catch (err) {
    console.error('Locale auth callback exception:', err)
    return NextResponse.redirect(`${origin}/${safeLocale}/login?error=auth_callback_failed`)
  }
}
