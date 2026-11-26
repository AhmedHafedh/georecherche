import { NextRequest, NextResponse } from 'next/server'
import {
  createClient,
  createStorageClient,
  isSupabaseConfigured,
} from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { STORAGE_BUCKET_DOCUMENTS } from '@/lib/constants'
import { NO_CACHE_HEADERS } from '@/lib/categories'
import {
  isUuid,
  isSafeHttpUrl,
  extractSafeDocumentsBucketPath,
  getClientIp,
  checkRateLimit,
} from '@/lib/security'
import { isValidDriveFileId } from '@/lib/gdrive'

export const dynamic = 'force-dynamic'

function sanitizeDownloadFileName(
  rawFileName: string | null | undefined,
  fallbackTitle: string
): string | true {
  const base = (rawFileName || fallbackTitle || '')
    .replace(/[\x00-\x1f\x7f\\/"<>|:*?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)
  return base || true
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    if (!id || id.length > 200) {
      return NextResponse.json(
        { success: false, error: 'Identifiant de document invalide.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentification requise pour télécharger cette ressource.',
        },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }

    if (!ctx.isActive) {
      return NextResponse.json(
        { success: false, error: 'Votre compte est actuellement suspendu.' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: "Le service de base de données n'est pas configuré.",
        },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const ipAddress = getClientIp(request)
    const rate = checkRateLimit(`download:${ctx.user.id}:${ipAddress}`, 60, 15 * 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Trop de demandes de téléchargement. Veuillez réessayer plus tard.',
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

    const supabase = await createClient()

    let query = supabase.from('documents').select('*')
    if (isUuid(id)) {
      query = query.eq('id', id)
    } else {
      query = query.eq('slug', id)
    }

    const { data: document, error } = await query.single()

    if (
      error ||
      !document ||
      document.is_deleted ||
      (document.status !== 'published' && !ctx.isAdmin)
    ) {
      return NextResponse.json(
        { success: false, error: 'Document introuvable.' },
        { status: 404, headers: NO_CACHE_HEADERS }
      )
    }

    let downloadUrl = ''
    const safeDownloadName = sanitizeDownloadFileName(document.file_name, document.title)

    if (document.source === 'local') {
      const storagePath = extractSafeDocumentsBucketPath(document.file_url)

      if (storagePath) {
        const { client: storageClient, isServiceRole } = await createStorageClient()
        const { data: signedData, error: signError } = await storageClient.storage
          .from(STORAGE_BUCKET_DOCUMENTS)
          .createSignedUrl(storagePath, 3600, {
            download: safeDownloadName,
          })

        if (!signError && signedData?.signedUrl) {
          downloadUrl = signedData.signedUrl
        } else if (signError) {
          console.error('Storage createSignedUrl error:', {
            message: signError.message,
            isServiceRole,
            storagePath,
            documentId: document.id,
          })
        }
      } else if (document.file_url && isSafeHttpUrl(document.file_url)) {
        downloadUrl = document.file_url
      }
    } else if (document.source === 'gdrive') {
      if (document.gdrive_download_url && isSafeHttpUrl(document.gdrive_download_url)) {
        downloadUrl = document.gdrive_download_url
      } else if (document.gdrive_id && isValidDriveFileId(document.gdrive_id)) {
        downloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(document.gdrive_id)}`
      } else if (document.file_url && isSafeHttpUrl(document.file_url)) {
        downloadUrl = document.file_url
      }
    } else {
      const candidate = document.external_url || document.file_url || ''
      if (isSafeHttpUrl(candidate)) {
        downloadUrl = candidate
      }
    }

    if (!downloadUrl || !isSafeHttpUrl(downloadUrl)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Le fichier de ce document est actuellement indisponible.',
        },
        { status: 404, headers: NO_CACHE_HEADERS }
      )
    }

    // Record download in downloads table (SQL trigger increments download_count)
    const userAgent = (request.headers.get('user-agent') || 'unknown').slice(0, 300)
    const { error: dlError } = await supabase.from('downloads').insert({
      document_id: document.id,
      user_id: ctx.user.id,
      ip_address: ipAddress,
      user_agent: userAgent,
    })

    if (dlError) {
      console.error('Failed to record download:', dlError)
    }

    return NextResponse.json(
      {
        success: true,
        downloadUrl,
        fileName:
          typeof safeDownloadName === 'string'
            ? safeDownloadName
            : document.file_name || `${document.title}.pdf`,
        documentId: document.id,
      },
      { headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Download route unexpected error:', err)
    return NextResponse.json(
      { success: false, error: 'Une erreur interne est survenue.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
