import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

function isPlaceholderValue(value: string): boolean {
  const normalized = value.trim().toLowerCase()
  if (!normalized) return true
  return (
    normalized.includes('your-project.supabase.co') ||
    normalized.includes('your_project') ||
    normalized.includes('your-anon-key') ||
    normalized.includes('your_anon_key') ||
    normalized.includes('your-service-role-key') ||
    normalized.includes('your_service_role_key') ||
    normalized.includes('your_service') ||
    normalized.includes('placeholder') ||
    normalized.startsWith('<')
  )
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  if (!url || !anonKey) return false
  if (isPlaceholderValue(url) || isPlaceholderValue(anonKey)) return false
  return /^https?:\/\/.+/.test(url) && anonKey.length > 20
}

export function isSupabaseServiceRoleConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  if (!url || !serviceKey) return false
  if (isPlaceholderValue(url) || isPlaceholderValue(serviceKey)) return false
  // Valid Supabase service keys are either JWTs (eyJ...) or modern sb_secret_ keys (> 30 chars)
  return (
    /^https?:\/\/.+/.test(url) &&
    serviceKey.trim().length > 30 &&
    (serviceKey.startsWith('eyJ') || serviceKey.startsWith('sb_secret_'))
  )
}

export async function createClient() {
  const cookieStore = await cookies()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error('Supabase configuration missing (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)')
  }

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Server Component read-only cookie context
        }
      },
    },
  })
}

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey || !isSupabaseServiceRoleConfigured()) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for admin storage/service operations')
  }

  return createSupabaseClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}

/**
 * Returns the service-role admin client when properly configured, or gracefully
 * falls back to the caller's authenticated Supabase SSR client (relying on Storage/Table RLS).
 */
export async function createStorageClient(): Promise<{
  client: SupabaseClient
  isServiceRole: boolean
}> {
  if (isSupabaseServiceRoleConfigured()) {
    return { client: createAdminClient(), isServiceRole: true }
  }
  const client = await createClient()
  return { client, isServiceRole: false }
}
