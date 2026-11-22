import { NextRequest, NextResponse } from 'next/server'
import { getUserGoogleDriveStatus } from '@/lib/gdrive'
import { getAuthContext } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403 }
      )
    }

    const status = await getUserGoogleDriveStatus(ctx.user.id, request.nextUrl.origin)
    return NextResponse.json({
      success: true,
      ...status,
    })
  } catch (err) {
    console.error('Google Drive Status GET error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
