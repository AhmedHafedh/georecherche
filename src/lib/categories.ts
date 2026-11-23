// ============================================================
// GeoRecherche - Utilitaires centralisés pour les Catégories
// ============================================================

export const NO_CACHE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

export const FORMATION_CATEGORY_SLUGS = new Set([
  'bg-s1-s2',
  'geologie-s3-s4',
  'geosciences-s5-s6',
  'geomine',
  'master1',
  'master2',
])

export const DEDICATED_CATEGORY_ROUTES: Record<string, string> = {
  livres: '/livres',
  'manara-al-muqawama': '/manara-al-muqawama',
  'bg-s1-s2': '/formations/bg-s1-s2',
  'geologie-s3-s4': '/formations/geologie-s3-s4',
  'geosciences-s5-s6': '/formations/geosciences-s5-s6',
  geomine: '/formations/geomine',
  master1: '/formations/master1',
  master2: '/formations/master2',
  cartes: '/cartes',
  'fichiers-ppt': '/fichiers-ppt',
  recherches: '/recherches',
  'ecole-terrain': '/ecole-de-terrain',
  geoformation: '/geoformation',
  'geoformation-qgis': '/geoformation/qgis',
  'geoformation-arcgis': '/geoformation/arcgis',
  'geoformation-envi': '/geoformation/envi',
}

/**
 * Normalise les alias historiques de slugs vers les slugs canoniques en base.
 */
export function resolveCanonicalCategorySlug(rawSlug: string | null | undefined): string {
  if (!rawSlug) return ''
  const slug = rawSlug.trim().toLowerCase()
  switch (slug) {
    case 'ppt':
      return 'fichiers-ppt'
    case 'terrain':
    case 'ecole-de-terrain':
      return 'ecole-terrain'
    case 'manara':
      return 'manara-al-muqawama'
    default:
      return slug
  }
}

/**
 * Retourne l'URL publique d'une catégorie (dédiée ou page dynamique /categorie/[slug]).
 * Note: /categories/* est réservé à l'administration dans middleware.ts, donc les
 * pages publiques dynamiques utilisent /categorie/[slug].
 */
export function getCategoryPublicHref(slug: string, localePrefix = ''): string {
  const cleanSlug = slug.trim().toLowerCase()
  const dedicated = DEDICATED_CATEGORY_ROUTES[cleanSlug]
  if (dedicated) {
    return `${localePrefix}${dedicated}`
  }
  return `${localePrefix}/categorie/${encodeURIComponent(cleanSlug)}`
}

export function getFormationBadgeCode(slug: string): string {
  switch (slug) {
    case 'bg-s1-s2':
      return 'L1'
    case 'geologie-s3-s4':
      return 'L2'
    case 'geosciences-s5-s6':
    case 'geomine':
      return 'L3'
    case 'master1':
      return 'M1'
    case 'master2':
      return 'M2'
    default:
      return 'CAT'
  }
}

export function getCategoryGradient(slug: string, color?: string | null): string {
  switch (slug) {
    case 'livres':
      return 'from-blue-600 to-indigo-700'
    case 'manara-al-muqawama':
      return 'from-amber-600 to-earth-700'
    case 'bg-s1-s2':
      return 'from-emerald-600 to-teal-700'
    case 'geologie-s3-s4':
      return 'from-geo-700 to-blue-800'
    case 'geosciences-s5-s6':
      return 'from-cyan-600 to-blue-700'
    case 'geomine':
      return 'from-orange-600 to-amber-700'
    case 'master1':
      return 'from-purple-600 to-indigo-800'
    case 'master2':
      return 'from-rose-600 to-purple-800'
    case 'cartes':
      return 'from-emerald-700 to-mineral-800'
    case 'fichiers-ppt':
      return 'from-orange-600 to-red-700'
    case 'recherches':
      return 'from-sky-700 to-geo-900'
    case 'ecole-terrain':
      return 'from-earth-600 to-yellow-800'
    case 'geoformation':
      return 'from-mineral-600 to-emerald-800'
    default:
      if (color) return ''
      return 'from-geo-600 to-sky-700'
  }
}
