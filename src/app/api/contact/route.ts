import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  createAdminClient,
  createClient,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { safeJsonBody, getClientIp, checkRateLimit } from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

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

const PERSISTENCE_ERROR_MSG =
  "Impossible d'enregistrer votre message pour le moment. Veuillez réessayer."

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rate = checkRateLimit(`contact:${ip}`, 5, 15 * 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Trop de messages envoyés. Veuillez réessayer dans quelques minutes.' },
        { status: 429, headers: { ...NO_CACHE_HEADERS, 'Retry-After': String(rate.retryAfterSeconds) } }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: parsedBody.error },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const parsed = contactSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Formulaire invalide' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: PERSISTENCE_ERROR_MSG },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const { name, email, subject, message } = parsed.data
    const userAgent = (request.headers.get('user-agent') || 'unknown').slice(0, 300)
    let persisted = false

    // 1. Prefer SECURITY DEFINER RPC submit_contact_message via standard client (works without service_role)
    try {
      const supabase = await createClient()
      const { error: rpcError } = await supabase.rpc('submit_contact_message', {
        p_name: name,
        p_email: email,
        p_subject: subject,
        p_message: message,
        p_ip: ip,
        p_user_agent: userAgent,
      })

      if (!rpcError) {
        persisted = true
      } else {
        console.error('Contact RPC submit_contact_message error:', rpcError)
      }
    } catch (rpcErr) {
      console.error('Contact RPC exception:', rpcErr)
    }

    // 2. Fallback to service_role insert into activity_logs if RPC failed and service_role is configured
    if (!persisted && isSupabaseServiceRoleConfigured()) {
      try {
        const ctx = await getAuthContext()
        const adminClient = createAdminClient()
        const { error: insertError } = await adminClient.from('activity_logs').insert({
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

        if (!insertError) {
          persisted = true
        } else {
          console.error('Contact admin insert error:', insertError)
        }
      } catch (adminErr) {
        console.error('Contact admin client exception:', adminErr)
      }
    }

    if (!persisted) {
      return NextResponse.json(
        { success: false, error: PERSISTENCE_ERROR_MSG },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    return NextResponse.json(
      {
        success: true,
        persisted: true,
        message: 'Votre message a bien été enregistré. L’équipe GeoRecherche vous répondra rapidement.',
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Contact POST error:', err)
    return NextResponse.json(
      { success: false, error: PERSISTENCE_ERROR_MSG },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
