import type { User } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import {
  LOCAL_AUTH_COOKIE_NAME,
  isLocalAuthAllowed,
  toLocalSupabaseUser,
  verifyLocalSessionToken,
} from '@/lib/local-auth'
import { Profile } from '@/types/database'

export interface AuthContext {
  user: User | null
  profile: Profile | null
  isAuthenticated: boolean
  isActive: boolean
  isAdmin: boolean
}

export async function getAuthContext(): Promise<AuthContext> {
  // Outside the try blocks: Next.js throws here to keep a page out of the static build.
  // Caught, it would freeze the « signed out » answer for every reader.
  await cookies()

  if (!isSupabaseConfigured()) {
    if (!isLocalAuthAllowed()) {
      return {
        user: null,
        profile: null,
        isAuthenticated: false,
        isActive: false,
        isAdmin: false,
      }
    }
    try {
      const cookieStore = await cookies()
      const token = cookieStore.get(LOCAL_AUTH_COOKIE_NAME)?.value
      const localProfile = await verifyLocalSessionToken(token)
      if (!localProfile) {
        return {
          user: null,
          profile: null,
          isAuthenticated: false,
          isActive: false,
          isAdmin: false,
        }
      }
      const active = localProfile.is_active === true
      return {
        user: toLocalSupabaseUser(localProfile),
        profile: localProfile,
        isAuthenticated: true,
        isActive: active,
        isAdmin: active && localProfile.role === 'admin',
      }
    } catch {
      return {
        user: null,
        profile: null,
        isAuthenticated: false,
        isActive: false,
        isAdmin: false,
      }
    }
  }

  try {
    const supabase = await createClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return {
        user: null,
        profile: null,
        isAuthenticated: false,
        isActive: false,
        isAdmin: false,
      }
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return {
        user,
        profile: null,
        isAuthenticated: true,
        isActive: false,
        isAdmin: false,
      }
    }

    const typedProfile = profile as Profile
    const active = typedProfile.is_active === true

    return {
      user,
      profile: typedProfile,
      isAuthenticated: true,
      isActive: active,
      isAdmin: active && typedProfile.role === 'admin',
    }
  } catch {
    return {
      user: null,
      profile: null,
      isAuthenticated: false,
      isActive: false,
      isAdmin: false,
    }
  }
}

export async function getCurrentUser() {
  const ctx = await getAuthContext()
  return ctx.user
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const ctx = await getAuthContext()
  return ctx.profile
}

export async function isAdmin(): Promise<boolean> {
  const ctx = await getAuthContext()
  return ctx.isAdmin
}

export async function requireAuth() {
  const ctx = await getAuthContext()
  if (!ctx.user) {
    throw new Error('Unauthorized')
  }
  if (!ctx.isActive) {
    throw new Error('Forbidden: Account is suspended')
  }
  return ctx.user
}

export async function requireAdmin() {
  const ctx = await getAuthContext()
  if (!ctx.user) {
    throw new Error('Unauthorized')
  }
  if (!ctx.isAdmin) {
    throw new Error('Forbidden: Admin access required')
  }
  return ctx.user
}
