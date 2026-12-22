'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { createClient, isSupabaseConfiguredClient } from '@/lib/supabase/client'
import type { Profile } from '@/types/database'

export interface AuthContextValue {
  user: User | null
  profile: Profile | null
  session: Session | null
  isLoading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
  refreshAuth: () => Promise<void>
  signIn: (email: string, password: string) => Promise<{ success: boolean; data?: any; error?: string }>
  signUp: (
    email: string,
    password: string,
    fullName?: string
  ) => Promise<{ success: boolean; data?: any; error?: string }>
  signOut: () => Promise<{ success: boolean; error?: string }>
  resetPassword: (email: string, redirectTo?: string) => Promise<{ success: boolean; data?: any; error?: string }>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const supabaseConfigured = isSupabaseConfiguredClient()
  const supabase = useMemo(() => (supabaseConfigured ? createClient() : null), [supabaseConfigured])

  // Lets a slow profile response be ignored once the user has signed out or changed account
  const currentUserIdRef = useRef<string | null>(null)

  const applySession = useCallback((nextSession: Session | null) => {
    currentUserIdRef.current = nextSession?.user?.id ?? null
    setSession(nextSession)
    setUser(nextSession?.user ?? null)
    if (!nextSession?.user) setProfile(null)
  }, [])

  const fetchProfile = useCallback(
    async (userId: string) => {
      if (!supabase) return
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single()

        if (currentUserIdRef.current !== userId) return
        if (!error && data) {
          setProfile(data as Profile)
        } else {
          setProfile(null)
        }
      } catch {
        setProfile(null)
      }
    },
    [supabase]
  )

  const fetchLocalSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/local', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { user: User | null; profile: Profile | null }
        setUser(data.user ?? null)
        setProfile(data.profile ?? null)
        setSession(null)
      }
    } catch {
      setUser(null)
      setProfile(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const refreshAuth = useCallback(async () => {
    if (!supabaseConfigured || !supabase) {
      await fetchLocalSession()
      return
    }
    try {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession()
      applySession(currentSession)
      if (currentSession?.user) {
        await fetchProfile(currentSession.user.id)
      }
    } finally {
      setIsLoading(false)
    }
  }, [supabaseConfigured, supabase, applySession, fetchLocalSession, fetchProfile])

  useEffect(() => {
    let mounted = true

    if (!supabaseConfigured || !supabase) {
      fetchLocalSession()
      return () => {
        mounted = false
      }
    }

    async function initAuth() {
      try {
        const {
          data: { session: initialSession },
        } = await supabase!.auth.getSession()
        if (!mounted) return
        applySession(initialSession)
        if (initialSession?.user) {
          await fetchProfile(initialSession.user.id)
        }
      } finally {
        if (mounted) setIsLoading(false)
      }
    }

    initAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!mounted) return
      applySession(currentSession)
      const signedInUser = currentSession?.user
      if (!signedInUser) {
        setIsLoading(false)
        return
      }
      // Supabase holds its auth lock while this callback runs, and a query needs the same lock:
      // awaiting one here can freeze every later auth call.
      setTimeout(async () => {
        if (!mounted) return
        await fetchProfile(signedInUser.id)
        if (mounted) setIsLoading(false)
      }, 0)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [supabaseConfigured, supabase, applySession, fetchLocalSession, fetchProfile])

  const signIn = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true)
      try {
        if (!supabaseConfigured || !supabase) {
          const res = await fetch('/api/auth/local', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          })
          const payload = await res.json()
          if (!res.ok || !payload.success) {
            return { success: false, error: payload.error || 'Identifiants incorrects' }
          }
          setUser(payload.user ?? null)
          setProfile(payload.profile ?? null)
          return { success: true, data: payload }
        }
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        applySession(data.session)
        if (data.user) await fetchProfile(data.user.id)
        return { success: true, data }
      } catch (error: any) {
        return { success: false, error: error.message }
      } finally {
        setIsLoading(false)
      }
    },
    [supabaseConfigured, supabase, applySession, fetchProfile]
  )

  const signUp = useCallback(
    async (email: string, password: string, fullName?: string) => {
      if (!supabase) {
        return { success: false, error: 'Inscription disponible uniquement avec Supabase' }
      }
      setIsLoading(true)
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName || '',
              role: 'student',
            },
          },
        })
        if (error) throw error
        return { success: true, data }
      } catch (error: any) {
        return { success: false, error: error.message }
      } finally {
        setIsLoading(false)
      }
    },
    [supabase]
  )

  const signOut = useCallback(async () => {
    setIsLoading(true)
    try {
      if (!supabaseConfigured || !supabase) {
        await fetch('/api/auth/local', { method: 'DELETE' })
        setUser(null)
        setProfile(null)
        setSession(null)
        return { success: true }
      }
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      applySession(null)
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    } finally {
      setIsLoading(false)
    }
  }, [supabaseConfigured, supabase, applySession])

  const resetPassword = useCallback(
    async (email: string, redirectTo?: string) => {
      if (!supabase) {
        return { success: false, error: 'Réinitialisation disponible uniquement avec Supabase' }
      }
      try {
        const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: redirectTo || `${window.location.origin}/auth/callback?next=/reset-password`,
        })
        if (error) throw error
        return { success: true, data }
      } catch (error: any) {
        return { success: false, error: error.message }
      }
    },
    [supabase]
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      session,
      isLoading,
      isAuthenticated: !!user,
      isAdmin: profile?.role === 'admin' && profile?.is_active === true,
      refreshAuth,
      signIn,
      signUp,
      signOut,
      resetPassword,
    }),
    [user, profile, session, isLoading, refreshAuth, signIn, signUp, signOut, resetPassword]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
