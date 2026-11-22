import { NextRequest, NextResponse } from 'next/server'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { sanitizeRedirectPath } from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const rawNext = searchParams.get('next') || searchParams.get('redirect')
  const safeNext = sanitizeRedirectPath(rawNext, '/')

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/fr/login?error=auth_unavailable`)
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/fr/login?error=missing_code`)
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('Auth callback exchange error:', error.message)
      return NextResponse.redirect(`${origin}/fr/login?error=auth_callback_failed`)
    }

    return NextResponse.redirect(`${origin}${safeNext}`)
  } catch (err) {
    console.error('Auth callback exception:', err)
    return NextResponse.redirect(`${origin}/fr/login?error=auth_callback_failed`)
  }
}
