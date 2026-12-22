import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import {
  getDriveFolderMetadata,
  getValidAccessToken,
  isValidDriveFolderId,
  listDriveFiles,
} from '@/lib/gdrive'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { ctx, denied } = await authorize('admin')
    if (denied) return denied

    const { searchParams } = new URL(request.url)
    const rawFolderId = (searchParams.get('folderId') || 'root').trim()
    if (!isValidDriveFolderId(rawFolderId)) {
      return apiError(400, 'Identifiant de dossier Google Drive invalide')
    }

    const q = searchParams.get('q') || searchParams.get('query') || undefined
    const mimeType = searchParams.get('mimeType') || searchParams.get('type') || undefined
    const rawPageSize = Number.parseInt(searchParams.get('pageSize') || '', 10)
    const pageSize = Number.isFinite(rawPageSize) && rawPageSize >= 1 ? Math.min(rawPageSize, 50) : 25
    const pageToken = searchParams.get('pageToken') || undefined

    let accessToken: string
    try {
      accessToken = await getValidAccessToken(ctx.user.id)
    } catch (tokenErr) {
      const code = tokenErr instanceof Error ? tokenErr.message : ''
      const reauthRequired = code === 'GOOGLE_DRIVE_REAUTH_REQUIRED'
      return NextResponse.json({
        success: true,
        connected: false,
        reauthRequired,
        message: reauthRequired
          ? 'Session Google Drive expirée ou révoquée. Veuillez reconnecter votre compte.'
          : code || 'Google Drive non connecté',
        files: [],
      })
    }

    try {
      const [result, folderMeta] = await Promise.all([
        listDriveFiles(accessToken, {
          folderId: rawFolderId,
          query: q,
          mimeType,
          pageSize,
          pageToken,
        }),
        getDriveFolderMetadata(accessToken, rawFolderId),
      ])

      return NextResponse.json({
        success: true,
        connected: true,
        folder: folderMeta,
        files: result.files,
        nextPageToken: result.nextPageToken,
      })
    } catch (driveErr) {
      if (driveErr instanceof Error && driveErr.message === 'GOOGLE_DRIVE_UNAUTHORIZED') {
        return NextResponse.json({
          success: true,
          connected: false,
          reauthRequired: true,
          message: 'Session Google Drive expirée ou révoquée. Veuillez reconnecter votre compte.',
          files: [],
        })
      }
      throw driveErr
    }
  } catch (err) {
    console.error('Google Drive Files GET error:', err)
    return apiError(500, 'Internal server error')
  }
}
