import { NextRequest, NextResponse } from 'next/server'
import { getValidAccessToken, listDriveFiles } from '@/lib/gdrive'
import { getAuthContext } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const q = searchParams.get('q') || searchParams.get('query') || undefined
    const mimeType = searchParams.get('mimeType') || searchParams.get('type') || undefined
    const rawPageSize = Number.parseInt(searchParams.get('pageSize') || '', 10)
    const pageSize = Number.isFinite(rawPageSize) && rawPageSize >= 1 ? Math.min(rawPageSize, 50) : 20
    const pageToken = searchParams.get('pageToken') || undefined

    let accessToken: string
    try {
      accessToken = await getValidAccessToken(ctx.user.id)
    } catch (tokenErr) {
      const msg = tokenErr instanceof Error ? tokenErr.message : 'Google Drive non connecté'
      return NextResponse.json({
        success: true,
        connected: false,
        message: msg,
        files: [],
      })
    }

    try {
      const result = await listDriveFiles(accessToken, {
        query: q,
        mimeType,
        pageSize,
        pageToken,
      })

      return NextResponse.json({
        success: true,
        connected: true,
        files: result.files,
        nextPageToken: result.nextPageToken,
      })
    } catch (driveErr) {
      if (driveErr instanceof Error && driveErr.message === 'GOOGLE_DRIVE_UNAUTHORIZED') {
        return NextResponse.json({
          success: true,
          connected: false,
          message: 'Session Google Drive expirée ou révoquée. Veuillez reconnecter votre compte.',
          files: [],
        })
      }
      throw driveErr
    }
  } catch (err) {
    console.error('Google Drive Files GET error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
