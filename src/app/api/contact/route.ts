import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient, createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { safeJsonBody, getClientIp, checkRateLimit } from '@/lib/security'

export const dynamic = 'force-dynamic'

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Nom requis (minimum 2 caractères)').max(120, 'Nom trop long'),
  email: z.string().trim().email('Adresse email invalide').max(200),
  subject: z
    .string()
    .trim()
    .max(200, 'Sujet trop long')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : 'Contact général')),
  message: z.string().trim().min(10, 'Message trop court (minimum 10 caractères)').max(5000, 'Message trop long'),
})

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rate = checkRateLimit(`contact:${ip}`, 5, 15 * 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Trop de messages envoyés. Veuillez réessayer dans quelques minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json({ success: false, error: parsedBody.error }, { status: 400 })
    }

    const parsed = contactSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Formulaire invalide' },
        { status: 400 }
      )
    }

    const { name, email, subject, message } = parsed.data
    let persisted = false

    if (isSupabaseConfigured()) {
      try {
        const ctx = await getAuthContext()
        let supabase
        try {
          supabase = createAdminClient()
        } catch {
          supabase = await createClient()
        }
        const userAgent = (request.headers.get('user-agent') || 'unknown').slice(0, 300)

        const { error } = await supabase.from('activity_logs').insert({
          user_id: ctx.user?.id || null,
          action: 'contact_message',
          resource_type: 'contact',
          ip_address: ip,
          user_agent: userAgent,
          metadata: {
            name,
            email,
            subject,
            message,
          },
        })

        if (error) {
          console.error('Contact persistence error:', error)
        } else {
          persisted = true
        }
      } catch (dbErr) {
        console.error('Contact Supabase error:', dbErr)
      }
    }

    return NextResponse.json(
      {
        success: true,
        persisted,
        message: 'Votre message a bien été enregistré. L’équipe GeoRecherche vous répondra rapidement.',
      },
      { status: 200 }
    )
  } catch (err) {
    console.error('Contact POST error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
