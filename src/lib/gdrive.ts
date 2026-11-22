import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { MAX_FILE_SIZE } from '@/lib/constants'

export const GOOGLE_FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder'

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
  parents?: string[]
  isFolder?: boolean
}

export interface GoogleDriveFolderMetadata {
  id: string
  name: string
  parents?: string[]
}

export interface GoogleAccountInfo {
  email?: string
  name?: string
  picture?: string
}

export interface GoogleDriveConfigStatus {
  configured: boolean
  missingEnvVars: string[]
  redirectUri: string
  storageCopyConfigured: boolean
}

export interface GoogleDriveUserStatus {
  configured: boolean
  connected: boolean
  googleEmail?: string
  googleName?: string
  redirectUri: string
  missingEnvVars: string[]
  storageCopyConfigured: boolean
  supabaseConfigured: boolean
  reauthRequired?: boolean
  message?: string
}

export interface ListFilesOptions {
  folderId?: string
  query?: string
  mimeType?: string
  pageSize?: number
  pageToken?: string
}

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_REVOKE_URL = 'https://oauth2.googleapis.com/revoke'
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo'
const GOOGLE_DRIVE_API = 'https://www.googleapis.com/drive/v3'
const FETCH_TIMEOUT_MS = 15_000

const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{10,128}$/

/**
 * Minimal, restrictive scopes:
 * - drive.readonly: browse, search, view metadata, and download/export files (read-only)
 * - openid email: display which Google account is currently connected
 */
const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'openid',
  'email',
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

const ALLOWED_DOCUMENTS_QUERY_CLAUSE = `(${Array.from(ALLOWED_EXACT_MIME_TYPES)
  .map((mt) => `mimeType = '${mt}'`)
  .join(' or ')})`

function isPlaceholderValue(value: string, placeholder: string): boolean {
  const lower = value.toLowerCase()
  return (
    !value ||
    lower.includes(placeholder) ||
    lower.includes('your-') ||
    lower.includes('your_') ||
    lower === 'changeme'
  )
}

export function resolveAppOrigin(requestOrigin?: string): string {
  const envOrigin = (process.env.NEXT_PUBLIC_APP_URL || '').trim().replace(/\/+$/, '')
  if (envOrigin && /^https?:\/\/.+/.test(envOrigin)) {
    return envOrigin
  }
  const reqOrigin = (requestOrigin || '').trim().replace(/\/+$/, '')
  if (reqOrigin && /^https?:\/\/.+/.test(reqOrigin)) {
    return reqOrigin
  }
  return 'http://localhost:3000'
}

export function isSupabaseServiceRoleConfigured(): boolean {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim()
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  if (!url || !serviceKey) return false
  if (url.includes('your-project.supabase.co') || serviceKey.includes('your-service-role-key')) {
    return false
  }
  return /^https?:\/\/.+/.test(url) && serviceKey.length > 20
}

export function getGoogleDriveConfigStatus(requestOrigin?: string): GoogleDriveConfigStatus {
  const clientId = (process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim()
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim()
  const missingEnvVars: string[] = []

  if (isPlaceholderValue(clientId, 'your_google_client_id')) {
    missingEnvVars.push('GOOGLE_CLIENT_ID')
  }
  if (isPlaceholderValue(clientSecret, 'your_google_client_secret')) {
    missingEnvVars.push('GOOGLE_CLIENT_SECRET')
  }

  const origin = resolveAppOrigin(requestOrigin)
  return {
    configured: missingEnvVars.length === 0,
    missingEnvVars,
    redirectUri: `${origin}/api/admin/gdrive/callback`,
    storageCopyConfigured: isSupabaseServiceRoleConfigured(),
  }
}

function getGoogleCredentials(requireSecret: boolean): { clientId: string; clientSecret: string } {
  const clientId = (process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim()
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim()

  if (isPlaceholderValue(clientId, 'your_google_client_id')) {
    throw new Error('Google Drive OAuth non configuré (GOOGLE_CLIENT_ID manquant).')
  }
  if (requireSecret && isPlaceholderValue(clientSecret, 'your_google_client_secret')) {
    throw new Error('Google Drive OAuth non configuré (GOOGLE_CLIENT_SECRET manquant).')
  }
  return { clientId, clientSecret }
}

export function isValidDriveFileId(fileId: unknown): fileId is string {
  return typeof fileId === 'string' && DRIVE_FILE_ID_REGEX.test(fileId)
}

export function isValidDriveFolderId(folderId: unknown): folderId is string {
  return folderId === 'root' || isValidDriveFileId(folderId)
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
 * Generates the official Google OAuth 2.0 consent URL.
 * Uses prompt='select_account consent' so each user chooses their own Google account
 * and receives an offline refresh_token.
 */
export function getGoogleDriveAuthUrl(redirectUri: string, state?: string): string {
  const { clientId } = getGoogleCredentials(false)
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: DRIVE_SCOPES,
    access_type: 'offline',
    prompt: 'select_account consent',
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
    id_token?: string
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
    if (res.status === 400 || res.status === 401 || errorText.includes('invalid_grant')) {
      throw new Error('GOOGLE_DRIVE_REAUTH_REQUIRED')
    }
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
 * Revokes an OAuth token with Google (best-effort; returns true if Google accepted revocation)
 */
export async function revokeGoogleToken(token: string): Promise<boolean> {
  if (!token) return false
  try {
    const res = await fetch(GOOGLE_REVOKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })
    return res.ok
  } catch (err) {
    console.error('Failed to revoke Google OAuth token:', err)
    return false
  }
}

/**
 * Disconnects Google Drive strictly for the given user:
 * revokes their stored token with Google and deletes ONLY their row in google_drive_tokens.
 */
export async function disconnectGoogleDrive(
  userId: string
): Promise<{ disconnected: boolean; revokedWithGoogle: boolean }> {
  if (!isSupabaseConfigured()) {
    return { disconnected: true, revokedWithGoogle: false }
  }

  const supabase = await createClient()
  const { data: tokenRecord } = await supabase
    .from('google_drive_tokens')
    .select('access_token, refresh_token')
    .eq('user_id', userId)
    .maybeSingle()

  let revokedWithGoogle = false
  if (tokenRecord) {
    const tokenToRevoke = tokenRecord.refresh_token || tokenRecord.access_token
    if (tokenToRevoke) {
      revokedWithGoogle = await revokeGoogleToken(tokenToRevoke)
    }
  }

  const { error: deleteError } = await supabase
    .from('google_drive_tokens')
    .delete()
    .eq('user_id', userId)

  if (deleteError) {
    console.error('Failed to delete Google Drive token row:', deleteError)
    throw new Error('Impossible de supprimer la connexion Google Drive')
  }

  return { disconnected: true, revokedWithGoogle }
}

/**
 * Gets a valid access token for a specific user, automatically refreshing it if expired.
 * Strictly scoped to user_id = userId.
 */
export async function getValidAccessToken(userId: string): Promise<string> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase n’est pas configuré : impossible de lire les jetons Google Drive.')
  }

  const supabase = await createClient()
  const { data: tokenRecord, error } = await supabase
    .from('google_drive_tokens')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !tokenRecord) {
    throw new Error('Google Drive non connecté. Veuillez connecter votre compte Google.')
  }

  const expiresAt = new Date(tokenRecord.expires_at).getTime()
  const now = Date.now()

  // Token still valid for at least 5 minutes
  if (Number.isFinite(expiresAt) && expiresAt - now > 5 * 60 * 1000) {
    return tokenRecord.access_token
  }

  // Token expired or about to expire: refresh it
  if (!tokenRecord.refresh_token) {
    throw new Error('GOOGLE_DRIVE_REAUTH_REQUIRED')
  }

  let refreshed: Awaited<ReturnType<typeof refreshAccessToken>>
  try {
    refreshed = await refreshAccessToken(tokenRecord.refresh_token)
  } catch (err) {
    if (err instanceof Error && err.message === 'GOOGLE_DRIVE_REAUTH_REQUIRED') {
      // Remove revoked/expired token so user gets a clean re-auth state
      try {
        await supabase.from('google_drive_tokens').delete().eq('user_id', userId)
      } catch {}
    }
    throw err
  }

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
 * Fetches the connected Google account email & display name using the user's OAuth token.
 */
export async function getGoogleAccountInfo(accessToken: string): Promise<GoogleAccountInfo> {
  // Primary: OpenID Connect UserInfo (powered by openid email scopes)
  try {
    const res = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })

    if (res.status === 401) {
      throw new Error('GOOGLE_DRIVE_UNAUTHORIZED')
    }

    if (res.ok) {
      const data = (await res.json()) as {
        email?: string
        name?: string
        picture?: string
      }
      if (data.email) {
        return {
          email: data.email,
          name: data.name,
          picture: data.picture,
        }
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'GOOGLE_DRIVE_UNAUTHORIZED') {
      throw err
    }
  }

  // Fallback: Drive API about endpoint (works even for tokens granted before openid email scopes)
  const aboutRes = await fetch(
    `${GOOGLE_DRIVE_API}/about?fields=user(emailAddress,displayName,photoLink)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    }
  )

  if (aboutRes.status === 401) {
    throw new Error('GOOGLE_DRIVE_UNAUTHORIZED')
  }

  if (!aboutRes.ok) {
    return {}
  }

  const aboutData = (await aboutRes.json()) as {
    user?: { emailAddress?: string; displayName?: string; photoLink?: string }
  }

  return {
    email: aboutData.user?.emailAddress,
    name: aboutData.user?.displayName,
    picture: aboutData.user?.photoLink,
  }
}

/**
 * Returns the complete Google Drive OAuth status for a specific user (never exposes tokens).
 */
export async function getUserGoogleDriveStatus(
  userId: string,
  requestOrigin?: string
): Promise<GoogleDriveUserStatus> {
  const config = getGoogleDriveConfigStatus(requestOrigin)
  const supabaseReady = isSupabaseConfigured()

  if (!config.configured) {
    return {
      configured: false,
      connected: false,
      redirectUri: config.redirectUri,
      missingEnvVars: config.missingEnvVars,
      storageCopyConfigured: config.storageCopyConfigured,
      supabaseConfigured: supabaseReady,
    }
  }

  if (!supabaseReady) {
    return {
      configured: true,
      connected: false,
      redirectUri: config.redirectUri,
      missingEnvVars: [],
      storageCopyConfigured: config.storageCopyConfigured,
      supabaseConfigured: false,
      message:
        'Supabase doit être configuré pour enregistrer de manière sécurisée votre connexion Google Drive.',
    }
  }

  try {
    const accessToken = await getValidAccessToken(userId)
    const account = await getGoogleAccountInfo(accessToken)

    return {
      configured: true,
      connected: true,
      googleEmail: account.email,
      googleName: account.name,
      redirectUri: config.redirectUri,
      missingEnvVars: [],
      storageCopyConfigured: config.storageCopyConfigured,
      supabaseConfigured: true,
    }
  } catch (err) {
    const code = err instanceof Error ? err.message : ''
    const reauthRequired =
      code === 'GOOGLE_DRIVE_REAUTH_REQUIRED' || code === 'GOOGLE_DRIVE_UNAUTHORIZED'

    return {
      configured: true,
      connected: false,
      reauthRequired,
      message: reauthRequired
        ? 'Votre autorisation Google Drive a expiré ou a été révoquée. Veuillez reconnecter votre compte Google.'
        : undefined,
      redirectUri: config.redirectUri,
      missingEnvVars: [],
      storageCopyConfigured: config.storageCopyConfigured,
      supabaseConfigured: true,
    }
  }
}

/**
 * Escapes backslashes first, then single quotes for Google Drive query strings.
 */
function escapeDriveQueryValue(input: string): string {
  return input.slice(0, 120).replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

/**
 * Fetches metadata for the currently navigated Google Drive folder
 */
export async function getDriveFolderMetadata(
  accessToken: string,
  folderId: string
): Promise<GoogleDriveFolderMetadata> {
  if (!folderId || folderId === 'root') {
    return { id: 'root', name: 'Mon Drive', parents: [] }
  }

  if (!isValidDriveFileId(folderId)) {
    throw new Error('Identifiant de dossier Google Drive invalide')
  }

  const res = await fetch(
    `${GOOGLE_DRIVE_API}/files/${encodeURIComponent(folderId)}?fields=id,name,parents,mimeType`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    }
  )

  if (res.status === 401) {
    throw new Error('GOOGLE_DRIVE_UNAUTHORIZED')
  }

  if (!res.ok) {
    return { id: folderId, name: 'Dossier', parents: ['root'] }
  }

  const data = (await res.json()) as { id?: string; name?: string; parents?: string[] }
  return {
    id: data.id || folderId,
    name: data.name || 'Dossier',
    parents: data.parents || [],
  }
}

/**
 * Lists folders and allowed document files from the user's Google Drive
 * with folder navigation, search, MIME filtering, and pagination.
 */
export async function listDriveFiles(
  accessToken: string,
  options: ListFilesOptions = {}
): Promise<{ files: GoogleDriveFile[]; nextPageToken?: string }> {
  const pageSize = Math.min(50, Math.max(1, options.pageSize || 25))
  const qParts: string[] = ['trashed = false']

  const trimmedQuery = options.query?.trim() || ''
  const rawFolderId = options.folderId?.trim() || 'root'
  const effectiveFolderId = isValidDriveFolderId(rawFolderId) ? rawFolderId : 'root'

  // When browsing without a search query, list items directly inside the active folder
  if (trimmedQuery) {
    const escapedQuery = escapeDriveQueryValue(trimmedQuery)
    if (escapedQuery) {
      qParts.push(`name contains '${escapedQuery}'`)
    }
  } else {
    qParts.push(`'${effectiveFolderId}' in parents`)
  }

  const mt = (options.mimeType || '').trim()
  let fileTypeClause = ALLOWED_DOCUMENTS_QUERY_CLAUSE

  if (mt && mt !== 'all') {
    if (mt === 'pdf') {
      fileTypeClause = "mimeType = 'application/pdf'"
    } else if (mt === 'presentation' || mt === 'ppt') {
      fileTypeClause =
        "(mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'application/vnd.ms-powerpoint' or mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation')"
    } else if (mt === 'document') {
      fileTypeClause =
        "(mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/msword' or mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')"
    } else if (mt === 'spreadsheet') {
      fileTypeClause =
        "(mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.ms-excel' or mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')"
    } else if (mt === 'image') {
      fileTypeClause = "(mimeType = 'image/jpeg' or mimeType = 'image/png')"
    } else if (mt === 'zip') {
      fileTypeClause = "mimeType = 'application/zip'"
    } else if (ALLOWED_EXACT_MIME_TYPES.has(mt)) {
      fileTypeClause = `mimeType = '${mt}'`
    }
  }

  // Always include folders when browsing so users can navigate subfolders seamlessly
  if (!trimmedQuery) {
    qParts.push(`(mimeType = '${GOOGLE_FOLDER_MIME_TYPE}' or ${fileTypeClause})`)
  } else {
    qParts.push(
      mt && mt !== 'all'
        ? fileTypeClause
        : `(mimeType = '${GOOGLE_FOLDER_MIME_TYPE}' or ${fileTypeClause})`
    )
  }

  const params = new URLSearchParams({
    pageSize: pageSize.toString(),
    fields:
      'nextPageToken, files(id, name, mimeType, size, modifiedTime, thumbnailLink, webViewLink, webContentLink, iconLink, fileExtension, parents)',
    q: qParts.join(' and '),
    orderBy: 'folder, modifiedTime desc',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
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

  const data = (await res.json()) as { files?: GoogleDriveFile[]; nextPageToken?: string }
  const files = (data.files || []).map((file) => ({
    ...file,
    isFolder: file.mimeType === GOOGLE_FOLDER_MIME_TYPE,
  }))

  return {
    files,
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
  if (mimeType === GOOGLE_FOLDER_MIME_TYPE) {
    throw new Error('Impossible d’importer un dossier directement. Ouvrez le dossier et sélectionnez des fichiers.')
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
    if (res.status === 401) {
      throw new Error('GOOGLE_DRIVE_UNAUTHORIZED')
    }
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
