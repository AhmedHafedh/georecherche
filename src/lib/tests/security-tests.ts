/**
 * GeoRecherche - Suite de Tests de Sécurité Automatisés
 * Vérifie les contrôles d'accès serveur, les en-têtes HTTP de sécurité,
 * la résilience aux injections PostgREST/XSS et la protection anti-Open Redirect.
 */

export interface TestResult {
  id: string
  name: string
  category: 'Access Control' | 'Authentication' | 'Security Headers' | 'Input Sanitization'
  status: 'PASS' | 'FAIL'
  durationMs: number
  details: string
  error?: string
}

export interface SecurityTestReport {
  timestamp: string
  totalTests: number
  passed: number
  failed: number
  successRate: string
  results: TestResult[]
}

export async function runSecurityTests(baseUrl = 'http://localhost:3000'): Promise<SecurityTestReport> {
  const results: TestResult[] = []

  async function test(
    id: string,
    name: string,
    category: TestResult['category'],
    fn: () => Promise<{ success: boolean; details: string }>
  ) {
    const start = Date.now()
    try {
      const res = await fn()
      results.push({
        id,
        name,
        category,
        status: res.success ? 'PASS' : 'FAIL',
        durationMs: Date.now() - start,
        details: res.details,
      })
    } catch (err: unknown) {
      results.push({
        id,
        name,
        category,
        status: 'FAIL',
        durationMs: Date.now() - start,
        details: 'Exception non gérée pendant le test',
        error: err instanceof Error ? err.message : 'Unknown error',
      })
    }
  }

  // 1. Contrôle d'accès API Admin (requêtes anonymes)
  await test(
    'SEC-01',
    'Protection de /api/admin/users contre les requêtes non authentifiées',
    'Access Control',
    async () => {
      const res = await fetch(`${baseUrl}/api/admin/users`, {
        headers: { Accept: 'application/json' },
      })
      const isBlocked = res.status === 401 || res.status === 403
      return {
        success: isBlocked,
        details: `Code HTTP renvoyé: ${res.status} (Attendu: 401 ou 403)`,
      }
    }
  )

  await test(
    'SEC-02',
    'Protection de /api/admin/stats contre les requêtes non authentifiées',
    'Access Control',
    async () => {
      const res = await fetch(`${baseUrl}/api/admin/stats`)
      const isBlocked = res.status === 401 || res.status === 403
      return {
        success: isBlocked,
        details: `Code HTTP renvoyé: ${res.status} (Attendu: 401 ou 403)`,
      }
    }
  )

  await test(
    'SEC-03',
    'Protection de /api/admin/upload contre les téléversements non autorisés',
    'Access Control',
    async () => {
      const formData = new FormData()
      formData.append('file', new Blob(['test content'], { type: 'text/plain' }), 'test.txt')
      const res = await fetch(`${baseUrl}/api/admin/upload`, {
        method: 'POST',
        body: formData,
      })
      const isBlocked = res.status === 401 || res.status === 403
      return {
        success: isBlocked,
        details: `Code HTTP renvoyé: ${res.status} (Attendu: 401 ou 403)`,
      }
    }
  )

  await test(
    'SEC-04',
    'Protection de /api/admin/gdrive/files contre les consultations non admin',
    'Access Control',
    async () => {
      const res = await fetch(`${baseUrl}/api/admin/gdrive/files`)
      const isBlocked = res.status === 401 || res.status === 403
      return {
        success: isBlocked,
        details: `Code HTTP renvoyé: ${res.status} (Attendu: 401 ou 403)`,
      }
    }
  )

  // 2. Protection des pages admin et endpoint /api/tests sans session
  await test(
    'SEC-05',
    'Protection serveur de la page /dashboard (redirection vers /login sans session)',
    'Access Control',
    async () => {
      const res = await fetch(`${baseUrl}/dashboard`, { redirect: 'manual' })
      const location = res.headers.get('location') || ''
      const isRedirectToLogin =
        [301, 302, 303, 307, 308].includes(res.status) && location.includes('/login')
      return {
        success: isRedirectToLogin,
        details: `Code HTTP: ${res.status}, Location: "${location || 'N/A'}"`,
      }
    }
  )

  await test(
    'SEC-06',
    'Protection de /api/tests contre les appels anonymes',
    'Access Control',
    async () => {
      const res = await fetch(`${baseUrl}/api/tests`, {
        headers: { Accept: 'application/json' },
      })
      const isBlocked = res.status === 401 || res.status === 403 || res.status === 404
      return {
        success: isBlocked,
        details: `Code HTTP renvoyé: ${res.status} (Attendu: 401, 403 ou 404)`,
      }
    }
  )

  // 3. Authentification requise sur téléchargements et favoris
  await test(
    'SEC-07',
    'Blocage du téléchargement /api/download/[id] sans session valide',
    'Authentication',
    async () => {
      const dummyId = '319efc63-0cbb-589c-93d5-238a91db4435'
      const res = await fetch(`${baseUrl}/api/download/${dummyId}`)
      const isBlocked = res.status === 401
      const data = await res.json().catch(() => ({}))
      return {
        success: isBlocked,
        details: `Code HTTP: ${res.status}, Message: "${data.error || 'N/A'}"`,
      }
    }
  )

  await test(
    'SEC-08',
    'Blocage de /api/favorites pour les requêtes anonymes',
    'Authentication',
    async () => {
      const res = await fetch(`${baseUrl}/api/favorites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_id: '319efc63-0cbb-589c-93d5-238a91db4435' }),
      })
      const isBlocked = res.status === 401
      return {
        success: isBlocked,
        details: `Code HTTP: ${res.status} (Attendu: 401)`,
      }
    }
  )

  // 4. Résilience aux injections PostgREST & SQL/XSS sur /api/search
  await test(
    'SEC-09',
    'Résilience aux injections de filtres PostgREST (.or) et SQL/XSS dans /api/search',
    'Input Sanitization',
    async () => {
      const payloads = [
        'geologie,id.not.is.null',
        'test),status.eq.draft,(title.ilike.%a',
        "' OR '1'='1",
        '<script>alert(1)</script>',
      ]

      let allResilient = true
      const logs: string[] = []

      for (const payload of payloads) {
        const res = await fetch(`${baseUrl}/api/search?q=${encodeURIComponent(payload)}`)
        const data = await res.json().catch(() => null)
        const ok = res.status === 200 && data && Array.isArray(data.data)
        if (!ok) {
          allResilient = false
          logs.push(`Échec (${res.status}) sur payload: ${payload}`)
        } else {
          logs.push(`OK (${res.status})`)
        }
      }

      return {
        success: allResilient,
        details: logs.join(' | '),
      }
    }
  )

  // 5. En-têtes de sécurité HTTP réels (CSP, HSTS, X-Frame-Options, X-Content-Type-Options)
  await test(
    'SEC-10',
    'Présence des en-têtes HTTP de sécurité (CSP, HSTS, X-Frame-Options, nosniff)',
    'Security Headers',
    async () => {
      const res = await fetch(`${baseUrl}/`, { redirect: 'follow' })
      const csp = res.headers.get('content-security-policy')
      const hsts = res.headers.get('strict-transport-security')
      const xfo = res.headers.get('x-frame-options')
      const xcto = res.headers.get('x-content-type-options')
      const rp = res.headers.get('referrer-policy')

      const missing: string[] = []
      if (!csp) missing.push('Content-Security-Policy')
      if (!hsts) missing.push('Strict-Transport-Security')
      if (!xfo) missing.push('X-Frame-Options')
      if (xcto !== 'nosniff') missing.push('X-Content-Type-Options')
      if (!rp) missing.push('Referrer-Policy')

      return {
        success: missing.length === 0,
        details:
          missing.length === 0
            ? 'CSP, HSTS, X-Frame-Options, X-Content-Type-Options et Referrer-Policy présents'
            : `En-têtes manquants: ${missing.join(', ')}`,
      }
    }
  )

  // 6. Protection contre Open Redirect sur /auth/callback
  await test(
    'SEC-11',
    'Blocage des redirections externes (Open Redirect) sur /auth/callback',
    'Input Sanitization',
    async () => {
      const res = await fetch(`${baseUrl}/auth/callback?next=https://evil.example/phish`, {
        redirect: 'manual',
      })
      const location = res.headers.get('location') || ''
      const safe = !location.includes('evil.example')
      return {
        success: safe,
        details: `Code HTTP: ${res.status}, Location: "${location || 'N/A'}"`,
      }
    }
  )

  const passed = results.filter((r) => r.status === 'PASS').length
  const failed = results.length - passed

  return {
    timestamp: new Date().toISOString(),
    totalTests: results.length,
    passed,
    failed,
    successRate: results.length > 0 ? `${((passed / results.length) * 100).toFixed(1)}%` : '0%',
    results,
  }
}
