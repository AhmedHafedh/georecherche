import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import {
  isUuid,
  isSafeHttpUrl,
  getClientIp,
  checkRateLimit,
} from '@/lib/security'
import { isValidDriveFileId } from '@/lib/gdrive'

export const dynamic = 'force-dynamic'

function extractDocumentsBucketPath(rawPath: string): string | null {
  const trimmed = rawPath.trim()
  if (!trimmed) return null

  // Match legacy full Supabase storage URLs (public or signed)
  const storageMatch = trimmed.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/documents\/([^?#]+)/i)
  if (storageMatch && storageMatch[1]) {
    try {
      return decodeURIComponent(storageMatch[1])
    } catch {
      return storageMatch[1]
    }
  }

  // Relative storage path (e.g. uploads/..., gdrive_imports/...)
  if (!/^https?:\/\//i.test(trimmed)) {
    const cleaned = trimmed.replace(/^\/+/, '')
    if (!cleaned || cleaned.includes('..')) return null
    return cleaned
  }

  return null
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    if (!id || id.length > 200) {
      return NextResponse.json({ success: false, error: 'Invalid document identifier' }, { status: 400 })
    }

    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You must be logged in to download resources' },
        { status: 401 }
      )
    }

    if (!ctx.isActive) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Your account is suspended' },
        { status: 403 }
      )
    }

    const ipAddress = getClientIp(request)
    const rate = checkRateLimit(`download:${ctx.user.id}:${ipAddress}`, 60, 15 * 60_000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many download requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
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
      return NextResponse.json({ success: false, error: 'Document not found' }, { status: 404 })
    }

    let downloadUrl = ''

    if (document.source === 'local') {
      const rawRef = document.file_url || document.file_name || ''
      const storagePath = extractDocumentsBucketPath(rawRef)

      if (storagePath) {
        let signedUrl: string | null = null
        try {
          const adminClient = createAdminClient()
          const { data: signedData, error: signError } = await adminClient.storage
            .from('documents')
            .createSignedUrl(storagePath, 3600)
          if (!signError && signedData?.signedUrl) {
            signedUrl = signedData.signedUrl
          } else if (signError) {
            console.error('Admin storage sign error:', signError)
          }
        } catch {
          // Fallback to authenticated user client if service key is not configured
          const { data: signedData, error: signError } = await supabase.storage
            .from('documents')
            .createSignedUrl(storagePath, 3600)
          if (!signError && signedData?.signedUrl) {
            signedUrl = signedData.signedUrl
          } else if (signError) {
            console.error('Storage sign error:', signError)
          }
        }

        if (signedUrl) {
          downloadUrl = signedUrl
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
        { success: false, error: 'Download URL unavailable for this document' },
        { status: 404 }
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

    return NextResponse.json({
      success: true,
      downloadUrl,
      fileName: document.file_name || `${document.title}.pdf`,
      documentId: document.id,
    })
  } catch (err) {
    console.error('Download error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
