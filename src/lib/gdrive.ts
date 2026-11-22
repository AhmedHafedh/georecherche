import { createClient } from '@/lib/supabase/server'
import { MAX_FILE_SIZE } from '@/lib/constants'

export interface GoogleDriveFile {
  id: string
  name: string
  mimeType: string
  size?: string
  modifiedTime?: string
  thumbnailLink?: string
  webViewLink?: string
  webContentLink?: string
  iconLink?: string
  fileExtension?: string
}

export interface ListFilesOptions {
  query?: string
  mimeType?: string
  pageSize?: number
  pageToken?: string
}

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_DRIVE_API = 'https://www.googleapis.com/drive/v3'
const FETCH_TIMEOUT_MS = 15_000

const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{10,128}$/

const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
].join(' ')

const ALLOWED_EXACT_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.google-apps.document',
  'application/vnd.google-apps.presentation',
  'application/vnd.google-apps.spreadsheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
  'application/zip',
])

function getGoogleCredentials(requireSecret: boolean): { clientId: string; clientSecret: string } {
  const clientId = (process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim()
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim()

  if (!clientId || clientId.includes('your_google_client_id')) {
    throw new Error('Google Drive OAuth non configuré (GOOGLE_CLIENT_ID manquant).')
  }
  if (requireSecret && (!clientSecret || clientSecret.includes('your_google_client_secret'))) {
    throw new Error('Google Drive OAuth non configuré (GOOGLE_CLIENT_SECRET manquant).')
  }
  return { clientId, clientSecret }
}

export function isValidDriveFileId(fileId: unknown): fileId is string {
  return typeof fileId === 'string' && DRIVE_FILE_ID_REGEX.test(fileId)
}

export function getGoogleWorkspaceExternalUrls(
  fileId: string,
  mimeType: string,
  webViewLink?: string,
  webContentLink?: string
): { viewUrl: string; downloadUrl: string } {
  if (!isValidDriveFileId(fileId)) {
    throw new Error('Identifiant de fichier Google Drive invalide')
  }
  const safeId = encodeURIComponent(fileId)

  if (mimeType === 'application/vnd.google-apps.document') {
    return {
      viewUrl: webViewLink || `https://docs.google.com/document/d/${safeId}/view`,
      downloadUrl: `https://docs.google.com/document/d/${safeId}/export?format=pdf`,
    }
  }
  if (mimeType === 'application/vnd.google-apps.presentation') {
    return {
      viewUrl: webViewLink || `https://docs.google.com/presentation/d/${safeId}/view`,
      downloadUrl: `https://docs.google.com/presentation/d/${safeId}/export/pptx`,
    }
  }
  if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    return {
      viewUrl: webViewLink || `https://docs.google.com/spreadsheets/d/${safeId}/view`,
      downloadUrl: `https://docs.google.com/spreadsheets/d/${safeId}/export?format=pdf`,
    }
  }

  return {
    viewUrl: webViewLink || `https://drive.google.com/file/d/${safeId}/view`,
    downloadUrl: webContentLink || `https://drive.google.com/uc?export=download&id=${safeId}`,
  }
}

/**
 * Generates the Google OAuth2 consent URL
 */
export function getGoogleDriveAuthUrl(redirectUri: string, state?: string): string {
  const { clientId } = getGoogleCredentials(false)
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: DRIVE_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
  })

  if (state) {
    params.set('state', state)
  }

  return `${GOOGLE_AUTH_URL}?${params.toString()}`
}

/**
 * Exchanges authorization code for access and refresh tokens
 */
export async function exchangeCodeForTokens(code: string, redirectUri: string) {
  const { clientId, clientSecret } = getGoogleCredentials(true)

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    console.error('Google OAuth token exchange failed:', res.status, errorText)
    throw new Error('Échec de l’échange de jeton Google OAuth')
  }

  return (await res.json()) as {
    access_token: string
    refresh_token?: string
    expires_in: number
    token_type: string
    scope: string
  }
}

/**
 * Refreshes an expired access token using the stored refresh token
 */
export async function refreshAccessToken(refreshToken: string) {
  const { clientId, clientSecret } = getGoogleCredentials(true)

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    console.error('Failed to refresh Google token:', res.status, errorText)
    throw new Error('Échec du rafraîchissement du jeton Google Drive')
  }

  return (await res.json()) as {
    access_token: string
    refresh_token?: string
    expires_in: number
    token_type: string
  }
}

/**
 * Gets a valid access token for a user, automatically refreshing it if expired
 */
export async function getValidAccessToken(userId: string): Promise<string> {
  const supabase = await createClient()
  const { data: tokenRecord, error } = await supabase
    .from('google_drive_tokens')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !tokenRecord) {
    throw new Error('Google Drive non connecté. Veuillez vous authentifier via OAuth.')
  }

  const expiresAt = new Date(tokenRecord.expires_at).getTime()
  const now = Date.now()

  // Token still valid for at least 5 minutes
  if (Number.isFinite(expiresAt) && expiresAt - now > 5 * 60 * 1000) {
    return tokenRecord.access_token
  }

  // Token expired or about to expire: refresh it
  if (!tokenRecord.refresh_token) {
    throw new Error('Refresh token indisponible. Veuillez reconnecter votre compte Google Drive.')
  }

  const refreshed = await refreshAccessToken(tokenRecord.refresh_token)
  const newExpiresAt = new Date(Date.now() + (refreshed.expires_in || 3600) * 1000).toISOString()

  const updatePayload: Record<string, string> = {
    access_token: refreshed.access_token,
    expires_at: newExpiresAt,
    updated_at: new Date().toISOString(),
  }

  // Persist rotated refresh_token if Google issued a new one
  if (refreshed.refresh_token) {
    updatePayload.refresh_token = refreshed.refresh_token
  }

  const { error: updateError } = await supabase
    .from('google_drive_tokens')
    .update(updatePayload)
    .eq('user_id', userId)

  if (updateError) {
    console.error('Failed to persist refreshed Google Drive token:', updateError)
  }

  return refreshed.access_token
}

/**
 * Escapes backslashes first, then single quotes for Google Drive query strings.
 */
function escapeDriveQueryValue(input: string): string {
  return input.slice(0, 120).replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

/**
 * Lists files from user's Google Drive with filtering and pagination
 */
export async function listDriveFiles(
  accessToken: string,
  options: ListFilesOptions = {}
): Promise<{ files: GoogleDriveFile[]; nextPageToken?: string }> {
  const pageSize = Math.min(50, Math.max(1, options.pageSize || 20))
  const qParts: string[] = ['trashed = false']

  if (options.query) {
    const escapedQuery = escapeDriveQueryValue(options.query.trim())
    if (escapedQuery) {
      qParts.push(`name contains '${escapedQuery}'`)
    }
  }

  if (options.mimeType) {
    const mt = options.mimeType.trim()
    if (mt === 'pdf') {
      qParts.push("mimeType = 'application/pdf'")
    } else if (mt === 'presentation') {
      qParts.push(
        "(mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'application/vnd.ms-powerpoint' or mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation')"
      )
    } else if (mt === 'document') {
      qParts.push(
        "(mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/msword' or mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')"
      )
    } else if (mt === 'spreadsheet') {
      qParts.push(
        "(mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.ms-excel' or mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')"
      )
    } else if (mt === 'image') {
      qParts.push("(mimeType = 'image/jpeg' or mimeType = 'image/png')")
    } else if (mt === 'zip') {
      qParts.push("mimeType = 'application/zip'")
    } else if (ALLOWED_EXACT_MIME_TYPES.has(mt)) {
      qParts.push(`mimeType = '${mt}'`)
    }
  }

  const params = new URLSearchParams({
    pageSize: pageSize.toString(),
    fields:
      'nextPageToken, files(id, name, mimeType, size, modifiedTime, thumbnailLink, webViewLink, webContentLink, iconLink, fileExtension)',
    q: qParts.join(' and '),
    orderBy: 'modifiedTime desc',
  })

  if (options.pageToken) {
    params.set('pageToken', options.pageToken)
  }

  const res = await fetch(`${GOOGLE_DRIVE_API}/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    console.error('Failed to list Google Drive files:', res.status, errorText)
    if (res.status === 401) {
      throw new Error('GOOGLE_DRIVE_UNAUTHORIZED')
    }
    throw new Error('Impossible de lister les fichiers Google Drive')
  }

  const data = await res.json()
  return {
    files: data.files || [],
    nextPageToken: data.nextPageToken,
  }
}

/**
 * Downloads or exports a file from Google Drive to a Buffer with strict size and ID checks
 */
export async function downloadOrExportDriveFile(
  accessToken: string,
  fileId: string,
  mimeType: string,
  fileName: string,
  maxBytes: number = MAX_FILE_SIZE
): Promise<{ buffer: Buffer; mimeType: string; fileName: string; extension: string }> {
  if (!isValidDriveFileId(fileId)) {
    throw new Error('Identifiant de fichier Google Drive invalide')
  }

  const safeFileId = encodeURIComponent(fileId)
  let downloadUrl = ''
  let targetMimeType = mimeType
  let targetFileName = fileName
  let extension = fileName.split('.').pop()?.toLowerCase() || ''

  // Handle Google Workspace format export
  if (mimeType === 'application/vnd.google-apps.document') {
    targetMimeType = 'application/pdf'
    downloadUrl = `${GOOGLE_DRIVE_API}/files/${safeFileId}/export?mimeType=application/pdf`
    if (!targetFileName.toLowerCase().endsWith('.pdf')) {
      targetFileName = `${targetFileName}.pdf`
    }
    extension = 'pdf'
  } else if (mimeType === 'application/vnd.google-apps.presentation') {
    targetMimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    downloadUrl = `${GOOGLE_DRIVE_API}/files/${safeFileId}/export?mimeType=${encodeURIComponent(targetMimeType)}`
    if (!targetFileName.toLowerCase().endsWith('.pptx')) {
      targetFileName = `${targetFileName}.pptx`
    }
    extension = 'pptx'
  } else if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    targetMimeType = 'application/pdf'
    downloadUrl = `${GOOGLE_DRIVE_API}/files/${safeFileId}/export?mimeType=application/pdf`
    if (!targetFileName.toLowerCase().endsWith('.pdf')) {
      targetFileName = `${targetFileName}.pdf`
    }
    extension = 'pdf'
  } else {
    downloadUrl = `${GOOGLE_DRIVE_API}/files/${safeFileId}?alt=media`
  }

  const res = await fetch(downloadUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    console.error('Failed to download file from Google Drive:', res.status, errorText)
    throw new Error('Échec du téléchargement depuis Google Drive')
  }

  const contentLengthHeader = res.headers.get('content-length')
  if (contentLengthHeader) {
    const declaredSize = Number.parseInt(contentLengthHeader, 10)
    if (Number.isFinite(declaredSize) && declaredSize > maxBytes) {
      throw new Error(`Le fichier dépasse la taille maximale autorisée (${Math.round(maxBytes / (1024 * 1024))} Mo)`)
    }
  }

  const arrayBuffer = await res.arrayBuffer()
  if (arrayBuffer.byteLength > maxBytes) {
    throw new Error(`Le fichier dépasse la taille maximale autorisée (${Math.round(maxBytes / (1024 * 1024))} Mo)`)
  }

  const buffer = Buffer.from(arrayBuffer)

  return {
    buffer,
    mimeType: targetMimeType,
    fileName: targetFileName,
    extension,
  }
}
