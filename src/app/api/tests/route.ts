import { NextRequest, NextResponse } from 'next/server'
import { apiError, authorize } from '@/lib/api'
import { runSecurityTests } from '@/lib/tests/security-tests'
import { runFunctionalTests } from '@/lib/tests/functional-tests'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return apiError(404, 'Not found')
  }

  try {
    const { denied } = await authorize('admin')
    if (denied) return denied

    const origin = request.nextUrl.origin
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
    return apiError(500, 'Internal server error')
  }
}
