import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import { createStorageClient, isSupabaseConfigured } from '@/lib/supabase/server'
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
    const { ctx, denied } = await authorize('admin')
    if (denied) return denied

    if (!isSupabaseConfigured()) {
      return apiError(503, "Le service de stockage n'est pas configuré sur le serveur.")
    }

    const rate = checkRateLimit(`admin_upload:${ctx.user.id}`, 30, 10 * 60_000)
    if (!rate.allowed) {
      return apiError(429, 'Trop de téléversements en peu de temps. Veuillez patienter avant de réessayer.', { 'Retry-After': String(rate.retryAfterSeconds) })
    }

    let formData: FormData
    try {
      formData = await request.formData()
    } catch (parseErr) {
      console.error('Upload multipart parse error:', parseErr)
      return apiError(400, 'Requête de téléversement invalide.')
    }

    const rawFile = formData.get('file')
    if (!rawFile || !(rawFile instanceof File)) {
      return apiError(400, "Aucun fichier n'a été fourni.")
    }

    if (rawFile.size <= 0) {
      return apiError(400, 'Le fichier sélectionné est vide.')
    }

    if (rawFile.size > MAX_FILE_SIZE) {
      return apiError(413, 'Le fichier dépasse la taille maximale autorisée (50 Mo).')
    }

    // Validate extension against strict allowlist
    const extension = rawFile.name.includes('.')
      ? rawFile.name.split('.').pop()?.toLowerCase() || ''
      : ''
    const allowedMimesForExt = EXTENSION_TO_MIME[extension]
    const canonicalMime = getCanonicalMime(extension)

    if (!allowedMimesForExt || !canonicalMime) {
      return apiError(400, "Ce format de fichier n'est pas pris en charge.")
    }

    // Validate claimed MIME type (allow empty or application/octet-stream only if magic bytes match)
    const claimedMime = (rawFile.type || '').toLowerCase().trim()
    const isGenericMime = claimedMime === '' || claimedMime === 'application/octet-stream'
    if (!isGenericMime && !allowedMimesForExt.includes(claimedMime)) {
      return apiError(400, "Ce format de fichier n'est pas pris en charge.")
    }

    const arrayBuffer = await rawFile.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Enforce binary signature (magic bytes) verification
    if (!validateFileMagicBytes(buffer, extension)) {
      return apiError(400, "Ce format de fichier n'est pas pris en charge.")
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
        return apiError(503, "Une erreur est survenue lors de l'enregistrement du fichier.")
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
        return apiError(413, 'Le fichier dépasse la taille maximale autorisée (50 Mo).')
      }

      return apiError(500, "Une erreur est survenue lors de l'enregistrement du fichier.")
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
    return apiError(500, "Une erreur est survenue lors de l'enregistrement du fichier.")
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { denied } = await authorize('admin')
    if (denied) return denied

    if (!isSupabaseConfigured()) {
      return apiError(503, "Le service de stockage n'est pas configuré sur le serveur.")
    }

    const parsedBody = await safeJsonBody<{ path?: string }>(request)
    if (!parsedBody.ok) {
      return apiError(400, 'Requête de suppression invalide.')
    }

    const safePath = extractSafeDocumentsBucketPath(parsedBody.data.path)
    if (!safePath) {
      return apiError(400, 'Chemin de fichier invalide.')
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
      return apiError(500, 'Impossible de supprimer le fichier du stockage.')
    }

    return NextResponse.json(
      { success: true, data: { path: safePath } },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Admin upload DELETE unexpected error:', err)
    return apiError(500, 'Impossible de supprimer le fichier du stockage.')
  }
}
