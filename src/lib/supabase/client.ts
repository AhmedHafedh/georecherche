import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

let browserClient: SupabaseClient | null = null

export function isSupabaseConfiguredClient(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  if (!url || !anonKey) return false
  if (
    url.includes('your-project.supabase.co') ||
    anonKey.includes('your-anon-key') ||
    anonKey.includes('your_anon_key_here')
  ) {
    return false
  }
  return /^https?:\/\/.+/.test(url) && anonKey.length > 20
}

export function createClient(): SupabaseClient {
  if (typeof window !== 'undefined' && browserClient) {
    return browserClient
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'

  const client = createBrowserClient(url, anonKey)
  if (typeof window !== 'undefined') {
    browserClient = client
  }
  return client
}
