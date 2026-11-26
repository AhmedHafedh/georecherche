import { NextRequest, NextResponse } from 'next/server'
import { createStorageClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { MAX_FILE_SIZE, STORAGE_BUCKET_DOCUMENTS } from '@/lib/constants'
import { NO_CACHE_HEADERS } from '@/lib/categories'
import {
  EXTENSION_TO_MIME,
  getCanonicalMime,
  validateFileMagicBytes,
  sanitizeStorageFilename,
  extractSafeDocumentsBucketPath,
  safeJsonBody,
  checkRateLimit,
  getClientIp,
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

function isFileSizeExceededError(error: { message?: string; statusCode?: string | number } | null): boolean {
  if (!error) return false
  const msg = (error.message || '').toLowerCase()
  return (
    msg.includes('maximum allowed size') ||
    msg.includes('payload too large') ||
    msg.includes('entity too large') ||
    String(error.statusCode || '') === '413'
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

    let formData: FormData
    try {
      formData = await request.formData()
    } catch (parseErr) {
      console.error('Upload multipart parse error:', parseErr)
      return NextResponse.json(
        { success: false, error: 'Requête de téléversement invalide.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const rawFile = formData.get('file')
    if (!rawFile || !(rawFile instanceof File)) {
      return NextResponse.json(
        { success: false, error: "Aucun fichier n'a été fourni." },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    if (rawFile.size <= 0) {
      return NextResponse.json(
        { success: false, error: 'Le fichier sélectionné est vide.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    if (rawFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: 'Le fichier dépasse la taille maximale autorisée (50 Mo).',
        },
        { status: 413, headers: NO_CACHE_HEADERS }
      )
    }

    // Validate extension against strict allowlist
    const extension = rawFile.name.includes('.')
      ? rawFile.name.split('.').pop()?.toLowerCase() || ''
      : ''
    const allowedMimesForExt = EXTENSION_TO_MIME[extension]
    const canonicalMime = getCanonicalMime(extension)

    if (!allowedMimesForExt || !canonicalMime) {
      return NextResponse.json(
        { success: false, error: "Ce format de fichier n'est pas pris en charge." },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    // Validate claimed MIME type (allow empty or application/octet-stream only if magic bytes match)
    const claimedMime = (rawFile.type || '').toLowerCase().trim()
    const isGenericMime = claimedMime === '' || claimedMime === 'application/octet-stream'
    if (!isGenericMime && !allowedMimesForExt.includes(claimedMime)) {
      return NextResponse.json(
        { success: false, error: "Ce format de fichier n'est pas pris en charge." },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const arrayBuffer = await rawFile.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Enforce binary signature (magic bytes) verification
    if (!validateFileMagicBytes(buffer, extension)) {
      return NextResponse.json(
        { success: false, error: "Ce format de fichier n'est pas pris en charge." },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    // Sanitize filename (handles accents, spaces, Arabic, and rejects '..')
    const safeName = sanitizeStorageFilename(rawFile.name, extension)
    const uniquePath = `uploads/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeName}`

    const { client: storageClient, isServiceRole } = await createStorageClient()

    let { error: uploadError } = await storageClient.storage
      .from(STORAGE_BUCKET_DOCUMENTS)
      .upload(uniquePath, buffer, {
        contentType: canonicalMime,
        upsert: false,
      })

    // Only attempt bucket auto-creation when using service_role and bucket is explicitly missing
    if (uploadError && isServiceRole && isBucketNotFoundError(uploadError)) {
      console.warn('Storage bucket missing; creating private bucket via service_role:', STORAGE_BUCKET_DOCUMENTS)
      const { error: createBucketError } = await storageClient.storage.createBucket(
        STORAGE_BUCKET_DOCUMENTS,
        {
          public: false,
          fileSizeLimit: MAX_FILE_SIZE,
        }
      )

      if (
        createBucketError &&
        !createBucketError.message?.toLowerCase().includes('already exists')
      ) {
        console.error('Storage createBucket error:', createBucketError)
        return NextResponse.json(
          {
            success: false,
            error: "Une erreur est survenue lors de l'enregistrement du fichier.",
          },
          { status: 503, headers: NO_CACHE_HEADERS }
        )
      }

      const retryRes = await storageClient.storage
        .from(STORAGE_BUCKET_DOCUMENTS)
        .upload(uniquePath, buffer, {
          contentType: canonicalMime,
          upsert: false,
        })
      uploadError = retryRes.error
    }

    if (uploadError) {
      console.error('Storage upload error:', {
        message: uploadError.message,
        name: uploadError.name,
        isServiceRole,
        bucket: STORAGE_BUCKET_DOCUMENTS,
        path: uniquePath,
        fileSize: rawFile.size,
      })

      if (isFileSizeExceededError(uploadError)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Le fichier dépasse la taille maximale autorisée (50 Mo).',
          },
          { status: 413, headers: NO_CACHE_HEADERS }
        )
      }

      return NextResponse.json(
        {
          success: false,
          error: "Une erreur est survenue lors de l'enregistrement du fichier.",
        },
        { status: 500, headers: NO_CACHE_HEADERS }
      )
    }

    // Log admin upload action (best-effort)
    try {
      await storageClient.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'upload_file',
        resource_type: 'storage',
        resource_id: uniquePath,
        ip_address: getClientIp(request),
        metadata: {
          file_name: rawFile.name,
          file_size: rawFile.size,
          mime_type: canonicalMime,
        },
      })
    } catch (logErr) {
      console.error('Failed to record upload activity log:', logErr)
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          file_url: uniquePath,
          storage_path: uniquePath,
          file_name: rawFile.name,
          file_size: rawFile.size,
          file_type: canonicalMime,
          extension,
        },
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Admin upload unexpected error:', err)
    return NextResponse.json(
      {
        success: false,
        error: "Une erreur est survenue lors de l'enregistrement du fichier.",
      },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}

export async function DELETE(request: NextRequest) {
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

    const parsedBody = await safeJsonBody<{ path?: string }>(request)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: 'Requête de suppression invalide.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const safePath = extractSafeDocumentsBucketPath(parsedBody.data.path)
    if (!safePath) {
      return NextResponse.json(
        { success: false, error: 'Chemin de fichier invalide.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const { client: storageClient, isServiceRole } = await createStorageClient()
    const { error: removeError } = await storageClient.storage
      .from(STORAGE_BUCKET_DOCUMENTS)
      .remove([safePath])

    if (removeError) {
      console.error('Storage rollback/delete error:', {
        message: removeError.message,
        isServiceRole,
        path: safePath,
      })
      return NextResponse.json(
        { success: false, error: 'Impossible de supprimer le fichier du stockage.' },
        { status: 500, headers: NO_CACHE_HEADERS }
      )
    }

    return NextResponse.json(
      { success: true, data: { path: safePath } },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Admin upload DELETE unexpected error:', err)
    return NextResponse.json(
      { success: false, error: 'Impossible de supprimer le fichier du stockage.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
