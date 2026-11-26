'use server'

import { cookies, headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import * as z from 'zod'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  LOCAL_AUTH_COOKIE_NAME,
  isLocalAuthAllowed,
  createLocalSessionToken,
  verifyLocalCredentials,
} from '@/lib/local-auth'
import { checkRateLimit } from '@/lib/security'

const signInSchema = z.object({
  email: z.string().trim().email('Adresse email invalide').max(255),
  password: z.string().min(1, 'Mot de passe requis').max(128),
})

const signUpSchema = z.object({
  email: z.string().trim().email('Adresse email invalide').max(255),
  password: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .max(128, 'Le mot de passe est trop long')
    .regex(/[A-Za-z]/, 'Le mot de passe doit contenir au moins une lettre')
    .regex(/[0-9]/, 'Le mot de passe doit contenir au moins un chiffre'),
  fullName: z.string().trim().max(120, 'Le nom complet est trop long').optional(),
  preferredLocale: z.enum(['fr', 'ar']).optional(),
})

const resetPasswordSchema = z.object({
  email: z.string().trim().email('Adresse email invalide').max(255),
  locale: z.enum(['fr', 'ar']).optional(),
})

const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères').max(120).optional(),
  university: z.string().trim().max(160).optional(),
  field_of_study: z.string().trim().max(120).optional(),
  year_of_study: z.coerce.number().int().min(1).max(7).nullable().optional(),
  preferred_locale: z.enum(['fr', 'ar']).optional(),
})

async function getActionClientKey(action: string): Promise<string> {
  try {
    const hdrs = await headers()
    const realIp = hdrs.get('x-real-ip')?.trim()
    const forwarded = hdrs.get('x-forwarded-for')?.split(',')[0]?.trim()
    const ip = (realIp && realIp.length <= 64 ? realIp : forwarded && forwarded.length <= 64 ? forwarded : 'unknown')
    return `action:${action}:${ip}`
  } catch {
    return `action:${action}:unknown`
  }
}

async function getSafeAppOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim()
  if (configured && /^https?:\/\/.+/.test(configured)) {
    return configured.replace(/\/+$/, '')
  }

  const vercelUrl = process.env.VERCEL_URL?.trim()
  if (vercelUrl) {
    const cleanHost = vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')
    if (cleanHost) {
      return `https://${cleanHost}`
    }
  }

  try {
    const hdrs = await headers()
    const originHeader = hdrs.get('origin')?.trim()
    if (originHeader && /^https?:\/\/.+/.test(originHeader)) {
      return originHeader.replace(/\/+$/, '')
    }
    const host = (hdrs.get('x-forwarded-host') || hdrs.get('host') || '').split(',')[0]?.trim()
    if (host && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(host)) {
      const protoHeader = hdrs.get('x-forwarded-proto')?.split(',')[0]?.trim()
      const proto =
        protoHeader === 'http' || protoHeader === 'https'
          ? protoHeader
          : process.env.NODE_ENV === 'production'
            ? 'https'
            : 'http'
      return `${proto}://${host}`
    }
  } catch {
    // Outside request headers context
  }

  return 'http://localhost:3000'
}

export async function signInAction(formData: FormData | { email: string; password: string }) {
  const rate = checkRateLimit(await getActionClientKey('signin'), 10, 15 * 60 * 1000)
  if (!rate.allowed) {
    return {
      success: false,
      error: `Trop de tentatives de connexion. Réessayez dans ${rate.retryAfterSeconds} secondes.`,
    }
  }

  const rawEmail = formData instanceof FormData ? formData.get('email') : formData?.email
  const rawPassword = formData instanceof FormData ? formData.get('password') : formData?.password

  const parsed = signInSchema.safeParse({
    email: typeof rawEmail === 'string' ? rawEmail : '',
    password: typeof rawPassword === 'string' ? rawPassword : '',
  })

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Email et mot de passe requis' }
  }

  if (!isSupabaseConfigured()) {
    if (!isLocalAuthAllowed()) {
      return { success: false, error: "Service d'authentification temporairement indisponible" }
    }
    const localProfile = await verifyLocalCredentials(parsed.data.email, parsed.data.password)
    if (!localProfile) {
      return { success: false, error: 'Identifiants incorrects' }
    }
    if (!localProfile.is_active) {
      return { success: false, error: 'Ce compte est actuellement suspendu' }
    }
    const token = await createLocalSessionToken(localProfile)
    const cookieStore = await cookies()
    cookieStore.set(LOCAL_AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: (process.env.NODE_ENV as string) === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    revalidatePath('/', 'layout')
    return { success: true, data: { user: { id: localProfile.id, email: localProfile.email } } }
  }

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    })

    if (error || !data.user) {
      return { success: false, error: 'Identifiants incorrects' }
    }

    // Fail-closed: verify profile exists and is active
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_active')
      .eq('id', data.user.id)
      .single()

    if (profileError || !profile || profile.is_active === false) {
      await supabase.auth.signOut()
      return { success: false, error: 'Ce compte est actuellement suspendu' }
    }

    revalidatePath('/', 'layout')
    return { success: true, data: { user: { id: data.user.id, email: data.user.email } } }
  } catch (err) {
    console.error('signInAction error:', err)
    return { success: false, error: 'Erreur lors de la connexion' }
  }
}

export async function signUpAction(
  formData: FormData | { email: string; password: string; fullName?: string; preferredLocale?: 'fr' | 'ar' }
) {
  const rate = checkRateLimit(await getActionClientKey('signup'), 5, 15 * 60 * 1000)
  if (!rate.allowed) {
    return {
      success: false,
      error: `Trop de tentatives d'inscription. Réessayez dans ${rate.retryAfterSeconds} secondes.`,
    }
  }

  const rawEmail = formData instanceof FormData ? formData.get('email') : formData?.email
  const rawPassword = formData instanceof FormData ? formData.get('password') : formData?.password
  const rawFullName = formData instanceof FormData ? formData.get('fullName') : formData?.fullName
  const rawLocale =
    formData instanceof FormData ? formData.get('preferredLocale') : formData?.preferredLocale

  const parsed = signUpSchema.safeParse({
    email: typeof rawEmail === 'string' ? rawEmail : '',
    password: typeof rawPassword === 'string' ? rawPassword : '',
    fullName: typeof rawFullName === 'string' ? rawFullName : undefined,
    preferredLocale: rawLocale === 'ar' ? 'ar' : 'fr',
  })

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Données d’inscription invalides',
    }
  }

  if (!isSupabaseConfigured()) {
    return { success: false, error: "Service d'authentification temporairement indisponible" }
  }

  try {
    const supabase = await createClient()
    const locale = parsed.data.preferredLocale || 'fr'
    const origin = await getSafeAppOrigin()

    // Note: role is intentionally never sent from client/metadata; DB trigger enforces 'student'
    const normalizedEmail = parsed.data.email.trim().toLowerCase()
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${origin}/${locale}/auth/callback`,
        data: {
          full_name: parsed.data.fullName?.trim() || '',
          preferred_locale: locale,
        },
      },
    })

    if (error) {
      console.error('signUpAction supabase error:', error.message)
      const msg = error.message?.toLowerCase() || ''
      if (
        msg.includes('already registered') ||
        msg.includes('already exists') ||
        msg.includes('user_already_exists')
      ) {
        return { success: false, error: 'Cet email est déjà utilisé. Veuillez vous connecter.' }
      }
      if (msg.includes('rate limit') || msg.includes('too many')) {
        return {
          success: false,
          error: 'Trop de tentatives. Veuillez patienter quelques minutes avant de réessayer.',
        }
      }
      return { success: false, error: "Impossible de créer le compte. Vérifiez vos informations." }
    }

    // Detect Supabase silent duplicate-email response when email confirmation is enabled
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        error: 'Cet email est déjà utilisé. Connectez-vous ou réinitialisez votre mot de passe.',
      }
    }

    revalidatePath('/', 'layout')
    return {
      success: true,
      data: {
        user: data.user ? { id: data.user.id, email: data.user.email } : null,
        requiresEmailConfirmation: !data.session,
      },
    }
  } catch (err) {
    console.error('signUpAction error:', err)
    return { success: false, error: 'Erreur lors de la création de compte' }
  }
}

export async function signOutAction() {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies()
    cookieStore.set(LOCAL_AUTH_COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 0,
    })
    revalidatePath('/', 'layout')
    return { success: true }
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('signOutAction supabase error:', error.message)
      return { success: false, error: 'Erreur lors de la déconnexion' }
    }
    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err) {
    console.error('signOutAction error:', err)
    return { success: false, error: 'Erreur lors de la déconnexion' }
  }
}

export async function resetPasswordAction(
  formData: FormData | { email: string; locale?: 'fr' | 'ar' }
) {
  const rate = checkRateLimit(await getActionClientKey('reset-password'), 5, 15 * 60 * 1000)
  if (!rate.allowed) {
    return {
      success: false,
      error: `Trop de demandes de réinitialisation. Réessayez dans ${rate.retryAfterSeconds} secondes.`,
    }
  }

  const rawEmail = formData instanceof FormData ? formData.get('email') : formData?.email
  const rawLocale = formData instanceof FormData ? formData.get('locale') : formData?.locale

  const parsed = resetPasswordSchema.safeParse({
    email: typeof rawEmail === 'string' ? rawEmail : '',
    locale: rawLocale === 'ar' ? 'ar' : 'fr',
  })

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Adresse email invalide' }
  }

  if (!isSupabaseConfigured()) {
    return { success: false, error: "Service d'authentification temporairement indisponible" }
  }

  try {
    const supabase = await createClient()
    const locale = parsed.data.locale || 'fr'
    const origin = await getSafeAppOrigin()
    const redirectTo = `${origin}/${locale}/auth/callback?next=${encodeURIComponent(`/${locale}/reset-password`)}`

    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo,
    })

    if (error) {
      console.error('resetPasswordAction supabase error:', error.message)
    }

    // Always return generic success message to avoid account enumeration
    return {
      success: true,
      message: 'Si un compte est associé à cette adresse, un lien de réinitialisation a été envoyé.',
    }
  } catch (err) {
    console.error('resetPasswordAction error:', err)
    return { success: false, error: 'Erreur lors de la demande de réinitialisation' }
  }
}

export async function updateProfileAction(data: {
  full_name?: string
  university?: string
  field_of_study?: string
  year_of_study?: number | null
  preferred_locale?: 'fr' | 'ar'
}) {
  const rate = checkRateLimit(await getActionClientKey('update-profile'), 20, 60 * 1000)
  if (!rate.allowed) {
    return { success: false, error: 'Trop de requêtes. Veuillez patienter quelques secondes.' }
  }

  if (!isSupabaseConfigured()) {
    return { success: false, error: 'Service temporairement indisponible' }
  }

  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return { success: false, error: 'Utilisateur non authentifié' }
    }
    if (!ctx.isActive) {
      return { success: false, error: 'Compte suspendu' }
    }

    const parsed = updateProfileSchema.safeParse(data)
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || 'Données de profil invalides',
      }
    }

    // Strict allowlist: never forward raw user payload (prevents role/is_active mass assignment)
    const allowedUpdate: Record<string, string | number | null> = {}
    if (parsed.data.full_name !== undefined) allowedUpdate.full_name = parsed.data.full_name
    if (parsed.data.university !== undefined) allowedUpdate.university = parsed.data.university
    if (parsed.data.field_of_study !== undefined) allowedUpdate.field_of_study = parsed.data.field_of_study
    if (parsed.data.year_of_study !== undefined) allowedUpdate.year_of_study = parsed.data.year_of_study
    if (parsed.data.preferred_locale !== undefined) allowedUpdate.preferred_locale = parsed.data.preferred_locale

    if (Object.keys(allowedUpdate).length === 0) {
      return { success: false, error: 'Aucune modification valide fournie' }
    }

    const supabase = await createClient()
    const { data: profile, error } = await supabase
      .from('profiles')
      .update(allowedUpdate)
      .eq('id', ctx.user.id)
      .select('id, email, full_name, avatar_url, role, university, field_of_study, year_of_study, preferred_locale, is_active, updated_at')
      .single()

    if (error) {
      console.error('updateProfileAction error:', error.message)
      return { success: false, error: 'Erreur lors de la mise à jour du profil' }
    }

    revalidatePath('/', 'layout')
    return { success: true, data: profile }
  } catch (err) {
    console.error('updateProfileAction exception:', err)
    return { success: false, error: 'Erreur lors de la mise à jour du profil' }
  }
}
