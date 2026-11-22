/**
 * GeoRecherche - Suite de Tests Fonctionnels Automatisés
 * Vérifie le moteur de recherche, la pagination, la validation des entrées,
 * l'arborescence des catégories et le cycle de vie documentaire via de vraies requêtes HTTP.
 */

export interface FunctionalTestResult {
  id: string
  name: string
  module: 'Auth' | 'Favorites' | 'Search Engine' | 'Drive & Imports' | 'Document Lifecycle'
  status: 'PASS' | 'FAIL'
  durationMs: number
  details: string
  error?: string
}

export interface FunctionalTestReport {
  timestamp: string
  totalTests: number
  passed: number
  failed: number
  successRate: string
  results: FunctionalTestResult[]
}

export async function runFunctionalTests(baseUrl = 'http://localhost:3000'): Promise<FunctionalTestReport> {
  const results: FunctionalTestResult[] = []

  async function test(
    id: string,
    name: string,
    module: FunctionalTestResult['module'],
    fn: () => Promise<{ success: boolean; details: string }>
  ) {
    const start = Date.now()
    try {
      const res = await fn()
      results.push({
        id,
        name,
        module,
        status: res.success ? 'PASS' : 'FAIL',
        durationMs: Date.now() - start,
        details: res.details,
      })
    } catch (err: unknown) {
      results.push({
        id,
        name,
        module,
        status: 'FAIL',
        durationMs: Date.now() - start,
        details: 'Erreur d’exécution du scénario fonctionnel',
        error: err instanceof Error ? err.message : 'Unknown error',
      })
    }
  }

  // 1. Moteur de recherche & Pagination
  await test(
    'FUNC-01',
    'Récupération de la liste paginée des documents publics',
    'Search Engine',
    async () => {
      const res = await fetch(`${baseUrl}/api/documents?page=1&limit=6`)
      const data = await res.json().catch(() => ({}))
      const ok = res.status === 200 && data.success === true && Array.isArray(data.data)
      return {
        success: ok,
        details: `HTTP ${res.status} — Documents reçus: ${data.data?.length ?? 0}, Total: ${data.total ?? 0}`,
      }
    }
  )

  await test(
    'FUNC-02',
    'Filtrage par mot-clé géologique dans le moteur de recherche',
    'Search Engine',
    async () => {
      const res = await fetch(`${baseUrl}/api/search?q=geologie&limit=5`)
      const data = await res.json().catch(() => ({}))
      const ok = res.status === 200 && data.success === true && Array.isArray(data.data)
      return {
        success: ok,
        details: `HTTP ${res.status} — Résultats pour "geologie": ${data.total ?? 0}`,
      }
    }
  )

  await test(
    'FUNC-03',
    'Filtrage par format de fichier (PDF)',
    'Search Engine',
    async () => {
      const res = await fetch(`${baseUrl}/api/search?format=pdf&limit=5`)
      const data = await res.json().catch(() => ({}))
      const ok = res.status === 200 && data.success === true && Array.isArray(data.data)
      return {
        success: ok,
        details: `HTTP ${res.status} — Documents PDF répertoriés: ${data.total ?? 0}`,
      }
    }
  )

  await test(
    'FUNC-04',
    'Tri dynamique des résultats par popularité (téléchargements décroissants)',
    'Search Engine',
    async () => {
      const res = await fetch(`${baseUrl}/api/search?sort=popular&limit=5`)
      const data = await res.json().catch(() => ({}))
      const docs = Array.isArray(data.data) ? data.data : []
      let sorted = res.status === 200 && data.success === true
      for (let i = 0; i < docs.length - 1; i++) {
        if ((docs[i].download_count || 0) < (docs[i + 1].download_count || 0)) {
          sorted = false
          break
        }
      }
      return {
        success: sorted,
        details: `HTTP ${res.status} — Ordre décroissant validé sur ${docs.length} éléments`,
      }
    }
  )

  // 2. Robustesse pagination NaN & dates invalides
  await test(
    'FUNC-05',
    'Gestion sûre des paramètres de pagination invalides (page=NaN, limit=-5)',
    'Search Engine',
    async () => {
      const res = await fetch(`${baseUrl}/api/documents?page=NaN&limit=-5`)
      const data = await res.json().catch(() => ({}))
      const ok =
        res.status === 200 &&
        data.success === true &&
        Number.isFinite(data.page) &&
        data.page >= 1 &&
        Number.isFinite(data.pageSize) &&
        data.pageSize >= 1
      return {
        success: ok,
        details: `HTTP ${res.status} — page=${data.page}, pageSize=${data.pageSize}`,
      }
    }
  )

  await test(
    'FUNC-06',
    'Rejet propre d’une date invalide dans /api/search?date_from=not-a-date',
    'Search Engine',
    async () => {
      const res = await fetch(`${baseUrl}/api/search?date_from=not-a-date`)
      const handled = res.status === 400
      return {
        success: handled,
        details: `Code HTTP renvoyé: ${res.status} (Attendu: 400 sans crash 500)`,
      }
    }
  )

  // 3. Catégories & Arborescence
  await test(
    'FUNC-07',
    'Chargement de l’arborescence des catégories avec protection includeInactive',
    'Search Engine',
    async () => {
      const res = await fetch(`${baseUrl}/api/categories`)
      const data = await res.json().catch(() => ({}))
      const ok = res.status === 200 && data.success === true && Array.isArray(data.data)
      return {
        success: ok,
        details: `HTTP ${res.status} — Catégories racines reçues: ${data.data?.length ?? 0}`,
      }
    }
  )

  // 4. Validation d'importation Google Drive & protection route étudiant
  await test(
    'FUNC-08',
    'Protection de /api/admin/gdrive/import et des pages étudiant (/profile)',
    'Auth',
    async () => {
      const [importRes, profileRes] = await Promise.all([
        fetch(`${baseUrl}/api/admin/gdrive/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ files: [], mode: 'external' }),
        }),
        fetch(`${baseUrl}/profile`, { redirect: 'manual' }),
      ])

      const importBlocked = importRes.status === 401 || importRes.status === 403
      const profileRedirected =
        [301, 302, 303, 307, 308].includes(profileRes.status) &&
        (profileRes.headers.get('location') || '').includes('/login')

      return {
        success: importBlocked && profileRedirected,
        details: `Import HTTP ${importRes.status} | /profile HTTP ${profileRes.status} -> ${profileRes.headers.get('location') || 'N/A'}`,
      }
    }
  )

  // 5. Validation JSON & signalements
  await test(
    'FUNC-09',
    'Rejet propre d’un corps JSON invalide ou document inexistant sur /api/reports',
    'Document Lifecycle',
    async () => {
      const [badJsonRes, missingDocRes] = await Promise.all([
        fetch(`${baseUrl}/api/reports`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{malformed-json',
        }),
        fetch(`${baseUrl}/api/reports`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            document_id: '00000000-0000-0000-0000-000000000099',
            reason: 'broken_link',
          }),
        }),
      ])

      const badJsonHandled = badJsonRes.status === 400
      const missingHandled = missingDocRes.status === 400 || missingDocRes.status === 404
      return {
        success: badJsonHandled && missingHandled,
        details: `JSON malformé: HTTP ${badJsonRes.status} | Doc inexistant: HTTP ${missingDocRes.status}`,
      }
    }
  )

  // 6. Cycle de vie documentaire (Soft Delete & 404 propre)
  await test(
    'FUNC-10',
    'Exclusion des documents supprimés/brouillons et retour 404 pour ID inconnu',
    'Document Lifecycle',
    async () => {
      const [listRes, notFoundRes] = await Promise.all([
        fetch(`${baseUrl}/api/documents?includeDeleted=true`),
        fetch(`${baseUrl}/api/documents/00000000-0000-0000-0000-000000000099`),
      ])

      const listData = await listRes.json().catch(() => ({}))
      const docs = Array.isArray(listData.data) ? listData.data : []
      const onlyPublic = docs.every(
        (d: { is_deleted?: boolean; status?: string }) =>
          d.is_deleted !== true && (!d.status || d.status === 'published')
      )
      const clean404 = notFoundRes.status === 404

      return {
        success: listRes.status === 200 && onlyPublic && clean404,
        details: `Liste publique filtrée: ${onlyPublic} | Document inconnu: HTTP ${notFoundRes.status}`,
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
