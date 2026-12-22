import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import { getUserGoogleDriveStatus } from '@/lib/gdrive'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { ctx, denied } = await authorize('admin')
    if (denied) return denied

    const status = await getUserGoogleDriveStatus(ctx.user.id, request.nextUrl.origin)
    return NextResponse.json({
      success: true,
      ...status,
    })
  } catch (err) {
    console.error('Google Drive Status GET error:', err)
    return apiError(500, 'Internal server error')
  }
}
