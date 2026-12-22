// Carte des dépendances du projet. Depuis la racine : node analysis/georecherche/extract_topology.mjs [viewer.html]
import fs from 'node:fs'
import path from 'node:path'

const OUT = 'analysis/georecherche'
const files = fs.globSync('src/**/*.{ts,tsx}').map((f) => f.replaceAll('\\', '/')).filter((f) => !f.endsWith('.d.ts')).sort()
const known = new Set(files)

const DOMAINS = [
  ['Administration', /\(admin\)|components\/admin|actions\/admin|lib\/(gdrive|admin-data)/],
  ['Espace étudiant', /\(student\)/],
  ['Connexion', /\(auth\)|app\/auth|actions\/auth|AuthProvider|useAuth|local-auth|lib\/auth/],
  ['Routes API', /app\/api/],
  ['Pages publiques', /\[locale\]|app\/(sitemap|robots)/],
  ['Composants', /components/],
  ['Socle commun', /./],
]
const domainOf = (file) => DOMAINS.find(([, re]) => re.test(file))[0]
const isEntry = (file) => /\/(page|layout|route|error|not-found)\.tsx?$|app\/(sitemap|robots)\.ts$|src\/(middleware|i18n)\.ts$/.test(file)
const routeOf = (file) => file.replace(/^src\/app/, '').replace(/\/\([^)]+\)/g, '').replace('/[locale]', '').replace(/\/(page|route)\.tsx?$/, '') || '/'
const nameOf = (file) => (/\/(page|route)\.tsx?$/.test(file) ? routeOf(file) : /\/layout\.tsx$/.test(file) ? `${routeOf(file).replace(/\/layout\.tsx$/, '') || '/'} (layout)` : path.basename(file))

const resolve = (from, spec) => {
  const base = spec.startsWith('@/') ? `src/${spec.slice(2)}` : spec.startsWith('.') ? path.posix.join(path.posix.dirname(from), spec) : null
  return base && [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((f) => known.has(f))
}
const apis = files.filter((f) => f.endsWith('/route.ts')).map((f) => ({ f, parts: routeOf(f).split('/') }))
const findApi = (url) => {
  const parts = url.split('/')
  const fits = apis.filter((a) => a.parts.length === parts.length && a.parts.every((p, i) => p.startsWith('[') || p === parts[i]))
  return (fits.find((a) => !a.parts.some((p) => p.startsWith('['))) ?? fits[0])?.f
}

const edges = new Map()
const stores = new Set()
const unresolved = []
const add = (source, target, kind) => source !== target && edges.set(`${source}|${target}|${kind}`, { source, target, kind })
const loc = {}
for (const file of files) {
  const code = fs.readFileSync(file, 'utf8')
  loc[file] = code.split('\n').length
  for (const [, spec] of code.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const target = resolve(file, spec)
    if (target) add(file, target, 'call')
  }
  for (const [, raw] of code.matchAll(/[`'"](\/api\/[^`'"?\s]*)/g)) {
    const target = findApi(raw.replace(/\$\{[^}]*\}/g, 'x').replace(/\/$/, ''))
    if (target) add(file, target, 'dispatch')
    else unresolved.push(`${file} → ${raw}`)
  }
  for (const m of code.matchAll(/(storage\s*)?\.from\(\s*['"]?([A-Za-z_]+)['"]?\s*\)([\s\S]{0,90})/g)) {
    if (/Array|Buffer/.test(code.slice(m.index - 6, m.index))) continue
    const store = m[1] || /^STORAGE/.test(m[2]) ? 'Fichiers (Storage)' : m[2]
    if (store === 'table') continue
    stores.add(store)
    const write = /^\s*\.(insert|update|upsert|delete|remove|upload|createSignedUploadUrl)/.test(m[3])
    add(file, `ds:${store}`, write ? 'write' : 'read')
  }
}
const list = [...edges.values()]
const inbound = new Set(list.map((e) => e.target))
const entryPoints = files.filter(isEntry)
const deadEnds = files.filter((f) => !isEntry(f) && !inbound.has(f))

const P = 'src/app/[locale]/(public)'
const flows = [
  { name: 'Trouver un cours', persona: 'Étudiant de licence', description: 'Un étudiant cherche un cours, ouvre sa fiche et le télécharge.', steps: [
    { label: 'Arriver sur l’accueil', nodes: [`${P}/page.tsx`, 'src/lib/public-data.ts', 'src/lib/catalogue.ts'] },
    { label: 'Chercher par mots', nodes: [`${P}/recherche/page.tsx`, 'src/app/api/search/route.ts', 'src/lib/search.ts', 'ds:documents'] },
    { label: 'Lire la fiche', nodes: [`${P}/documents/[id]/page.tsx`, 'src/components/documents/DocumentView.tsx'] },
    { label: 'Télécharger le fichier', nodes: ['src/lib/download-document.ts', 'src/app/api/download/[id]/route.ts', 'ds:Fichiers (Storage)', 'ds:downloads'] },
  ] },
  { name: 'Publier une ressource', persona: 'Administrateur du département', description: 'Un responsable ajoute un document, qui apparaît aussitôt sur le site.', steps: [
    { label: 'Déposer le fichier', nodes: ['src/components/admin/FileUploader.tsx', 'src/app/api/admin/upload/sign/route.ts'] },
    { label: 'Vérifier les droits', nodes: ['src/lib/api.ts', 'src/lib/auth.ts', 'ds:profiles'] },
    { label: 'Enregistrer la fiche', nodes: ['src/app/api/documents/route.ts', 'ds:documents', 'ds:activity_logs'] },
    { label: 'Actualiser les pages publiques', nodes: ['src/lib/public-data.ts', `${P}/page.tsx`] },
  ] },
  { name: 'Signaler un problème', persona: 'Étudiant de master', description: 'Un étudiant signale un fichier illisible et un responsable le traite.', steps: [
    { label: 'Remplir le signalement', nodes: ['src/components/documents/ReportDialog.tsx'] },
    { label: 'Enregistrer', nodes: ['src/app/api/reports/route.ts', 'ds:reports'] },
    { label: 'Traiter côté administration', nodes: ['src/app/[locale]/(admin)/reports/page.tsx'] },
  ] },
]
const ids = new Set([...files, ...[...stores].map((s) => `ds:${s}`)])
for (const flow of flows) for (const step of flow.steps) for (const id of step.nodes) if (!ids.has(id)) throw new Error(`Étape inconnue : ${id}`)

const count = (id, side) => new Set(list.filter((e) => e[side] === id).map((e) => e[side === 'target' ? 'source' : 'target'])).size
const top = (items, n) => items.sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} (${v})`).join(', ')
const observations = [
  `Fichiers les plus utilisés : ${top(files.map((f) => [path.basename(f), count(f, 'target')]), 6)}. Un changement y touche beaucoup d’écrans.`,
  `Plus gros fichiers : ${top(files.map((f) => [nameOf(f), loc[f]]), 6)} lignes. Les écrans d’administration sont les premiers à découper.`,
  `Tables écrites par le plus de fichiers : ${top([...stores].map((s) => [s, new Set(list.filter((e) => e.target === `ds:${s}` && e.kind === 'write').map((e) => e.source)).size]), 3)}.`,
  `Sans appel trouvé : ${deadEnds.map((f) => path.basename(f)).join(', ') || 'aucun'}. À confirmer avant toute suppression.`,
  `Adresses d’API non reliées à une route : ${unresolved.length}${unresolved.length ? ` (${unresolved.slice(0, 3).join(' ; ')})` : ''}.`,
]
const topology = {
  system: 'GeoRecherche',
  root: { id: 'sys', name: 'GeoRecherche', kind: 'system', children: [
    ...DOMAINS.map(([name]) => ({ id: `dom:${name}`, name, kind: 'domain', children: files.filter((f) => domainOf(f) === name).map((f) => ({ id: f, name: nameOf(f), kind: /page\.tsx$/.test(f) ? 'screen' : 'module', language: 'typescript', loc: loc[f], file: f })) })),
    { id: 'dom:data', name: 'Données (Supabase)', kind: 'domain', children: [...stores].sort().map((s) => ({ id: `ds:${s}`, name: s, kind: 'datastore' })) },
  ] },
  edges: list, entryPoints, deadEnds, observations, flows,
}
fs.writeFileSync(`${OUT}/topology.json`, JSON.stringify(topology, null, 1))

// Mermaid : une vue par domaine, car le graphe complet serait illisible
const key = (s) => s.normalize('NFD').replace(/[^A-Za-z]/g, '')
const domainEdges = new Map()
for (const e of list) {
  const from = domainOf(e.source), to = e.target.startsWith('ds:') ? 'Données' : domainOf(e.target)
  if (from !== to) domainEdges.set(`${from}|${to}`, (domainEdges.get(`${from}|${to}`) ?? 0) + 1)
}
fs.writeFileSync(`${OUT}/call-graph.mmd`, `graph TD\n${[...DOMAINS.map(([d]) => d), 'Données'].map((d) => `  ${key(d)}["${d}"]`).join('\n')}\n${[...domainEdges].map(([k, n]) => `  ${key(k.split('|')[0])} -->|${n}| ${key(k.split('|')[1])}`).join('\n')}\n`)
const lineage = new Map()
for (const e of list.filter((e) => e.target.startsWith('ds:'))) {
  const k = `${domainOf(e.source)}|${e.target.slice(3)}`
  lineage.set(k, new Set([...(lineage.get(k) ?? []), e.kind === 'write' ? 'écrit' : 'lit']))
}
fs.writeFileSync(`${OUT}/data-lineage.mmd`, `graph LR\n${[...lineage].map(([k, v]) => { const [d, s] = k.split('|'); return `  ${key(d)}["${d}"] -->|${[...v].join(' et ')}| T${key(s)}[("${s}")]` }).join('\n')}\n`)
fs.writeFileSync(`${OUT}/critical-path.mmd`, `flowchart TD\n${flows[0].steps.map((s, i) => `  S${i}["${s.label}"]${i ? `\n  S${i - 1} --> S${i}` : ''}`).join('\n')}\n`)

if (process.argv[2]) {
  const marker = '/*__TOPOLOGY_DATA__*/ null'
  const template = fs.readFileSync(process.argv[2], 'utf8')
  if (!template.includes(marker)) throw new Error('Repère absent du modèle')
  const data = JSON.stringify(topology).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026')
  fs.writeFileSync(`${OUT}/TOPOLOGY.html`, template.replace(marker, () => `/*__TOPOLOGY_DATA__*/ ${data}`))
}
console.log(files.length, 'fichiers,', stores.size, 'tables,', list.length, 'liens,', entryPoints.length, 'entrées')
console.log(observations.join('\n'))
