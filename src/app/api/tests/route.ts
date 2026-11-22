import { NextRequest, NextResponse } from 'next/server'
import { runSecurityTests } from '@/lib/tests/security-tests'
import { runFunctionalTests } from '@/lib/tests/functional-tests'
import { getAuthContext } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 })
  }

  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const origin = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const { searchParams } = new URL(request.url)
    const rawType = searchParams.get('type') || 'all'
    const type = ['all', 'security', 'functional'].includes(rawType) ? rawType : 'all'

    let securityReport = null
    let functionalReport = null

    if (type === 'all' || type === 'security') {
      securityReport = await runSecurityTests(origin)
    }

    if (type === 'all' || type === 'functional') {
      functionalReport = await runFunctionalTests(origin)
    }

    const totalTests = (securityReport?.totalTests || 0) + (functionalReport?.totalTests || 0)
    const passedTests = (securityReport?.passed || 0) + (functionalReport?.passed || 0)
    const failedTests = (securityReport?.failed || 0) + (functionalReport?.failed || 0)

    return NextResponse.json({
      success: true,
      summary: {
        totalTests,
        passedTests,
        failedTests,
        overallSuccessRate: totalTests > 0 ? `${((passedTests / totalTests) * 100).toFixed(1)}%` : '0%',
        timestamp: new Date().toISOString(),
      },
      security: securityReport,
      functional: functionalReport,
    })
  } catch (err) {
    console.error('Test execution error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
