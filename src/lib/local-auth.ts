import type { User } from '@supabase/supabase-js'
import type { Profile } from '@/types/database'

export const LOCAL_AUTH_COOKIE_NAME = 'gr_local_session'

/**
 * Local fallback authentication is strictly disabled in production environments.
 */
export function isLocalAuthAllowed(): boolean {
  return process.env.NODE_ENV !== 'production'
}

function getLocalAuthSecret(): string | null {
  if (!isLocalAuthAllowed()) {
    return null
  }
  const configured = process.env.LOCAL_AUTH_SECRET?.trim()
  if (configured && configured.length >= 16) {
    return configured
  }
  return 'georecherche-local-dev-session-secret-v1'
}

interface LocalUserRecord {
  salt: string
  passwordHash: string
  profile: Profile
}

const NOW_ISO = '2026-01-01T00:00:00.000Z'

const LOCAL_USERS: LocalUserRecord[] = [
  {
    salt: 'gr-admin-salt-v1',
    passwordHash: '3e7be2e1e961240f1d5e3b12ec7756aa0f7058178808be121ad93d36e7d3d4e7',
    profile: {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'programmeurhabs@gmail.com',
      full_name: 'Administrateur GeoRecherche',
      avatar_url: null,
      role: 'admin',
      university: 'Université de Nouakchott Al Aasriya',
      field_of_study: 'Géosciences et Mines',
      year_of_study: 5,
      preferred_locale: 'fr',
      is_active: true,
      last_seen_at: NOW_ISO,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
    },
  },
  {
    salt: 'gr-student-salt-v1',
    passwordHash: '80a7e591338a3da08f418688c02cd0760334305c1b83fc8aa88fd6a778dc57fe',
    profile: {
      id: '00000000-0000-0000-0000-000000000002',
      email: 'etudiant@georecherche.mr',
      full_name: 'Étudiant FST',
      avatar_url: null,
      role: 'student',
      university: 'Université de Nouakchott Al Aasriya',
      field_of_study: 'Géologie',
      year_of_study: 3,
      preferred_locale: 'fr',
      is_active: true,
      last_seen_at: NOW_ISO,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
    },
  },
]

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return bytesToHex(new Uint8Array(digest))
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

async function signPayload(encodedPayload: string): Promise<string | null> {
  const secret = getLocalAuthSecret()
  if (!secret) return null
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedPayload))
  return bytesToHex(new Uint8Array(sig))
}

export async function verifyLocalCredentials(
  email: string,
  password: string
): Promise<Profile | null> {
  if (!isLocalAuthAllowed()) return null
  const normalizedEmail = email.trim().toLowerCase()
  const record = LOCAL_USERS.find((u) => u.profile.email.toLowerCase() === normalizedEmail)
  if (!record) return null

  const candidateHash = await sha256Hex(`${record.salt}:${password}`)
  if (!constantTimeEqual(candidateHash, record.passwordHash)) {
    return null
  }

  return {
    ...record.profile,
    last_seen_at: new Date().toISOString(),
  }
}

export async function createLocalSessionToken(profile: Profile): Promise<string> {
  if (!isLocalAuthAllowed()) {
    throw new Error('Local authentication is disabled in production')
  }
  const payload = {
    sub: profile.id,
    email: profile.email,
    role: profile.role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  }
  const encoded = toBase64Url(JSON.stringify(payload))
  const signature = await signPayload(encoded)
  if (!signature) {
    throw new Error('Local authentication secret unavailable')
  }
  return `${encoded}.${signature}`
}

export async function verifyLocalSessionToken(token: string | undefined): Promise<Profile | null> {
  if (!isLocalAuthAllowed() || !token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null

  const [encoded, signature] = parts
  if (!encoded || !signature) return null

  try {
    const expectedSig = await signPayload(encoded)
    if (!expectedSig || !constantTimeEqual(signature, expectedSig)) return null

    const parsed = JSON.parse(fromBase64Url(encoded)) as {
      sub?: string
      email?: string
      role?: string
      exp?: number
    }

    if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }

    const record = LOCAL_USERS.find((u) => u.profile.id === parsed.sub)
    if (!record) return null

    return record.profile
  } catch {
    return null
  }
}

export function toLocalSupabaseUser(profile: Profile): User {
  return {
    id: profile.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: profile.email,
    email_confirmed_at: profile.created_at,
    phone: '',
    confirmed_at: profile.created_at,
    last_sign_in_at: profile.last_seen_at ?? profile.updated_at,
    app_metadata: {
      provider: 'email',
      providers: ['email'],
      local_dev: true,
    },
    user_metadata: {
      full_name: profile.full_name ?? '',
      role: profile.role,
      preferred_locale: profile.preferred_locale,
    },
    identities: [],
    created_at: profile.created_at,
    updated_at: profile.updated_at,
  } as User
}
