import { NextRequest, NextResponse } from 'next/server'
import { createStorageClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  ALLOWED_FILE_EXTENSIONS,
  MAX_FILE_SIZE,
  STORAGE_BUCKET_DOCUMENTS,
} from '@/lib/constants'
import { NO_CACHE_HEADERS } from '@/lib/categories'
import {
  EXTENSION_TO_MIME,
  getCanonicalMime,
  sanitizeStorageFilename,
  safeJsonBody,
  checkRateLimit,
} from '@/lib/security'

export const dynamic = 'force-dynamic'

function isBucketNotFoundError(error: { message?: string; statusCode?: string | number } | null): boolean {
  if (!error) return false
  const msg = (error.message || '').toLowerCase()
  return (
    msg.includes('bucket not found') ||
    msg.includes('not found') ||
    String(error.statusCode || '') === '404'
  )
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Authentification requise.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Accès refusé : privilèges administrateur requis.' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: "Le service de stockage n'est pas configuré sur le serveur.",
        },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const rate = checkRateLimit(`admin_upload:${ctx.user.id}`, 30, 10 * 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Trop de téléversements en peu de temps. Veuillez patienter avant de réessayer.',
        },
        {
          status: 429,
          headers: {
            ...NO_CACHE_HEADERS,
            'Retry-After': String(rate.retryAfterSeconds),
          },
        }
      )
    }

    const parsedBody = await safeJsonBody<{
      fileName?: unknown
      fileSize?: unknown
      fileType?: unknown
    }>(request)

    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: 'Requête de téléversement invalide.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const rawFileName =
      typeof parsedBody.data.fileName === 'string' ? parsedBody.data.fileName.trim() : ''
    const rawFileSize =
      typeof parsedBody.data.fileSize === 'number'
        ? parsedBody.data.fileSize
        : Number(parsedBody.data.fileSize)
    const rawFileType =
      typeof parsedBody.data.fileType === 'string'
        ? parsedBody.data.fileType.toLowerCase().trim()
        : ''

    if (!rawFileName || rawFileName.length > 300) {
      return NextResponse.json(
        { success: false, error: "Aucun fichier valide n'a été fourni." },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    if (!Number.isFinite(rawFileSize) || rawFileSize <= 0) {
      return NextResponse.json(
        { success: false, error: 'Le fichier sélectionné est vide.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    if (rawFileSize > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: 'Le fichier dépasse la taille maximale autorisée (50 Mo).',
        },
        { status: 413, headers: NO_CACHE_HEADERS }
      )
    }

    const extension = rawFileName.includes('.')
      ? rawFileName.split('.').pop()?.toLowerCase() || ''
      : ''
    const allowedExts = ALLOWED_FILE_EXTENSIONS as readonly string[]
    const allowedMimesForExt = EXTENSION_TO_MIME[extension]
    const canonicalMime = getCanonicalMime(extension)

    if (!allowedExts.includes(extension) || !allowedMimesForExt || !canonicalMime) {
      return NextResponse.json(
        { success: false, error: "Ce format de fichier n'est pas pris en charge." },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const isGenericMime = rawFileType === '' || rawFileType === 'application/octet-stream'
    if (!isGenericMime && !allowedMimesForExt.includes(rawFileType)) {
      return NextResponse.json(
        { success: false, error: "Ce format de fichier n'est pas pris en charge." },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const safeName = sanitizeStorageFilename(rawFileName, extension)
    const uniquePath = `uploads/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeName}`

    const { client: storageClient, isServiceRole } = await createStorageClient()

    let { data: signedData, error: signError } = await storageClient.storage
      .from(STORAGE_BUCKET_DOCUMENTS)
      .createSignedUploadUrl(uniquePath)

    if (signError && isServiceRole && isBucketNotFoundError(signError)) {
      const { error: createBucketError } = await storageClient.storage.createBucket(
        STORAGE_BUCKET_DOCUMENTS,
        {
          public: false,
          fileSizeLimit: MAX_FILE_SIZE,
        }
      )
      if (
        !createBucketError ||
        createBucketError.message?.toLowerCase().includes('already exists')
      ) {
        const retryRes = await storageClient.storage
          .from(STORAGE_BUCKET_DOCUMENTS)
          .createSignedUploadUrl(uniquePath)
        signedData = retryRes.data
        signError = retryRes.error
      }
    }

    if (!signError && signedData?.signedUrl && signedData?.token) {
      return NextResponse.json(
        {
          success: true,
          data: {
            mode: 'signed' as const,
            bucket: STORAGE_BUCKET_DOCUMENTS,
            path: uniquePath,
            token: signedData.token,
            signedUrl: signedData.signedUrl,
            file_name: rawFileName,
            file_size: rawFileSize,
            file_type: canonicalMime,
            extension,
          },
        },
        { headers: NO_CACHE_HEADERS }
      )
    }

    if (signError) {
      console.warn('createSignedUploadUrl fallback to client_direct:', {
        message: signError.message,
        isServiceRole,
        path: uniquePath,
      })
    }

    // Fallback: direct browser upload using the authenticated admin's Supabase session (Storage RLS)
    return NextResponse.json(
      {
        success: true,
        data: {
          mode: 'client_direct' as const,
          bucket: STORAGE_BUCKET_DOCUMENTS,
          path: uniquePath,
          file_name: rawFileName,
          file_size: rawFileSize,
          file_type: canonicalMime,
          extension,
        },
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Admin upload sign unexpected error:', err)
    return NextResponse.json(
      {
        success: false,
        error: "Une erreur est survenue lors de l'enregistrement du fichier.",
      },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
