import { NextRequest } from 'next/server'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value)
}

/**
 * Strip characters that could inject PostgREST `.or()` filter syntax or wildcard abuse.
 */
export function sanitizePostgrestSearch(input: string, maxLength = 120): string {
  return input
    .trim()
    .slice(0, maxLength)
    .replace(/[,().\\*%_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Strictly validate internal redirect targets to prevent Open Redirects.
 * Only allows relative paths starting with a single `/` (no `//`, `@`, `http:`, `\`).
 */
export function sanitizeRedirectPath(raw: string | null | undefined, fallback = '/'): string {
  if (!raw || typeof raw !== 'string') return fallback
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/')) return fallback
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback
  if (trimmed.includes('@') || trimmed.includes('\\') || /[\r\n]/.test(trimmed)) return fallback
  try {
    const parsed = new URL(trimmed, 'http://localhost')
    if (parsed.origin !== 'http://localhost') return fallback
    // Dot segments are resolved by the parser: `/.//evil.com` becomes `//evil.com`,
    // which browsers follow to another site.
    if (parsed.pathname.startsWith('//')) return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}

/**
 * Validate URLs to prevent `javascript:`, `data:`, `vbscript:` XSS injection.
 */
export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || (process.env.NODE_ENV !== 'production' && parsed.protocol === 'http:')
  } catch {
    return false
  }
}

/**
 * Normalize a user-supplied filename into a safe ASCII Supabase Storage filename.
 * Handles spaces, French accents, Arabic names, consecutive dots (`..`), and path separators.
 */
export function sanitizeStorageFilename(originalName: string, extension: string): string {
  const safeExt = extension.toLowerCase().replace(/[^a-z0-9]/g, '')
  const baseOnly = originalName
    .split(/[\\/]/)
    .pop() || 'document'

  const withoutExt = safeExt && baseOnly.toLowerCase().endsWith(`.${safeExt}`)
    ? baseOnly.slice(0, -(safeExt.length + 1))
    : baseOnly.replace(/\.[^.]+$/, '')

  const normalized = withoutExt
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 80)

  const stem = normalized || 'document'
  return safeExt ? `${stem}.${safeExt}` : stem
}

/**
 * Validate and extract a safe relative object path inside the `documents` Supabase Storage bucket.
 * Rejects path traversal (`..`, `%2e`), backslashes, null bytes, and absolute paths.
 */
export function extractSafeDocumentsBucketPath(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.includes('\0')) return null

  let candidate: string | null = null

  if (/^https?:\/\//i.test(trimmed)) {
    const storageMatch = trimmed.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/documents\/([^?#]+)/i)
    if (!storageMatch?.[1]) return null
    try {
      candidate = decodeURIComponent(storageMatch[1])
    } catch {
      return null
    }
  } else {
    try {
      candidate = decodeURIComponent(trimmed.replace(/^\/+/, ''))
    } catch {
      candidate = trimmed.replace(/^\/+/, '')
    }
  }

  if (!candidate) return null
  // Reject traversal, backslashes, control chars, or double slashes
  if (
    candidate.includes('..') ||
    candidate.includes('\\') ||
    candidate.includes('\0') ||
    candidate.startsWith('/') ||
    /[\r\n]/.test(candidate)
  ) {
    return null
  }

  const segments = candidate.split('/').filter(Boolean)
  if (segments.length === 0) return null
  if (segments.some((seg) => seg === '.' || seg === '..' || seg.includes('..'))) {
    return null
  }

  // Only allow objects under known managed prefixes
  const allowedPrefixes = new Set(['uploads', 'gdrive_imports'])
  if (!allowedPrefixes.has(segments[0])) {
    return null
  }

  return segments.join('/')
}

// Keeps `offset` inside the integer range accepted by PostgreSQL
const MAX_PAGE = 1_000_000

/**
 * Safe pagination parser that never returns NaN and enforces upper bounds.
 */
export function parsePagination(
  searchParams: URLSearchParams,
  defaults: { page?: number; limit?: number; maxLimit?: number } = {}
) {
  const defaultPage = defaults.page ?? 1
  const defaultLimit = defaults.limit ?? 20
  const maxLimit = defaults.maxLimit ?? 100

  const rawPage = Number.parseInt(searchParams.get('page') || '', 10)
  const rawLimit = Number.parseInt(searchParams.get('limit') || '', 10)

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(rawPage, MAX_PAGE) : defaultPage
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, maxLimit) : defaultLimit
  const offset = (page - 1) * limit

  return { page, limit, offset }
}

/**
 * Safely parse a date query parameter; returns ISO string or null if invalid.
 */
export function parseSafeIsoDate(value: string | null | undefined): { valid: boolean; iso: string | null } {
  if (!value) return { valid: true, iso: null }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return { valid: false, iso: null }
  }
  return { valid: true, iso: date.toISOString() }
}

/**
 * Safely parse JSON request body without throwing unhandled SyntaxError (500).
 */
export async function safeJsonBody<T = Record<string, unknown>>(
  request: NextRequest
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const data = (await request.json()) as T
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, error: 'Invalid JSON object payload' }
    }
    return { ok: true, data }
  } catch {
    return { ok: false, error: 'Malformed JSON body' }
  }
}

/**
 * Map PostgreSQL / PostgREST error codes to clean HTTP status codes and safe messages.
 */
export function mapSupabaseError(error: { code?: string; message?: string } | null | undefined): {
  status: number
  message: string
} {
  if (!error) return { status: 500, message: 'Une erreur interne est survenue.' }
  switch (error.code) {
    case '23505':
      return { status: 409, message: 'Cette ressource existe déjà.' }
    case '22P02':
    case '23503':
    case '23514':
    case '23502':
      return { status: 400, message: 'Les données fournies sont invalides.' }
    case 'PGRST116':
      return { status: 404, message: 'Ressource introuvable.' }
    case '42501':
      return { status: 403, message: 'Accès refusé.' }
    default:
      return { status: 500, message: 'Une erreur interne est survenue.' }
  }
}

/**
 * Generate a URL-safe slug that handles French accents and Arabic titles cleanly.
 */
export function generateSafeSlug(title: string, fallbackPrefix = 'doc'): string {
  const normalized = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)

  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  return normalized ? `${normalized}-${suffix}` : `${fallbackPrefix}-${suffix}`
}

/**
 * Canonical MIME types by allowed file extension (server-enforced).
 */
export const EXTENSION_TO_MIME: Record<string, string[]> = {
  pdf: ['application/pdf'],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xls: ['application/vnd.ms-excel'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
  webp: ['image/webp'],
  zip: ['application/zip', 'application/x-zip-compressed'],
}

export function getCanonicalMime(extension: string): string | null {
  const ext = extension.toLowerCase()
  return EXTENSION_TO_MIME[ext]?.[0] ?? null
}

/**
 * Validate binary file header (magic bytes) against claimed extension.
 */
export function validateFileMagicBytes(buffer: Buffer, extension: string): boolean {
  if (buffer.length < 4) return false
  const ext = extension.toLowerCase()

  switch (ext) {
    case 'pdf': {
      // PDF spec allows %PDF- header anywhere within the first 1024 bytes (BOM/preamble tolerant)
      const head = buffer.subarray(0, Math.min(buffer.length, 1024))
      return head.includes(Buffer.from('%PDF-'))
    }
    case 'png':
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      )
    case 'jpg':
    case 'jpeg':
      // FF D8 FF
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
    case 'webp':
      // RIFF....WEBP
      return (
        buffer.length >= 12 &&
        buffer[0] === 0x52 &&
        buffer[1] === 0x49 &&
        buffer[2] === 0x46 &&
        buffer[3] === 0x46 &&
        buffer[8] === 0x57 &&
        buffer[9] === 0x45 &&
        buffer[10] === 0x42 &&
        buffer[11] === 0x50
      )
    case 'zip':
    case 'docx':
    case 'pptx':
    case 'xlsx':
      // PK\x03\x04 or PK\x05\x06
      return (
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        (buffer[2] === 0x03 || buffer[2] === 0x05) &&
        (buffer[3] === 0x04 || buffer[3] === 0x06)
      )
    case 'doc':
    case 'ppt':
    case 'xls':
      // OLE2 Compound File: D0 CF 11 E0 A1 B1 1A E1
      return (
        buffer.length >= 8 &&
        buffer[0] === 0xd0 &&
        buffer[1] === 0xcf &&
        buffer[2] === 0x11 &&
        buffer[3] === 0xe0
      )
    default:
      return false
  }
}

/**
 * Extract a safe client identifier from request headers without trusting spoofable chains blindly.
 */
export function getClientIp(request: NextRequest): string {
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp && realIp.length <= 64) return realIp
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first && first.length <= 64) return first
  }
  return 'unknown'
}

// Lightweight in-memory sliding-window rate limiter (per server instance, bounded size)
interface RateBucket {
  count: number
  resetAt: number
}

const MAX_RATE_BUCKETS = 5000
const rateBuckets = new Map<string, RateBucket>()
let lastCleanup = Date.now()

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now()

  // Periodic cleanup to prevent unbounded memory growth
  if (now - lastCleanup > 60_000 || rateBuckets.size > MAX_RATE_BUCKETS) {
    lastCleanup = now
    rateBuckets.forEach((bucket, k) => {
      if (bucket.resetAt <= now) {
        rateBuckets.delete(k)
      }
    })
    // Hard cap eviction of oldest entries if still above limit
    if (rateBuckets.size > MAX_RATE_BUCKETS) {
      const overflow = rateBuckets.size - MAX_RATE_BUCKETS
      let removed = 0
      for (const k of rateBuckets.keys()) {
        rateBuckets.delete(k)
        removed += 1
        if (removed >= overflow) break
      }
    }
  }

  const existing = rateBuckets.get(key)
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 }
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }

  existing.count += 1
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: 0,
  }
}
