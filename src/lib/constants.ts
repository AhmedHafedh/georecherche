export const SITE_NAME = 'GeoRecherche'
export const SITE_DESCRIPTION = 'Plateforme universitaire de ressources géoscientifiques pour étudiants mauritaniens'
export const LOCALES = ['fr', 'ar'] as const
export const DEFAULT_LOCALE = 'fr'

export const CATEGORIES = {
  LIVRES: 'livres',
  MANARA: 'manara-al-muqawama',
  BG: 'bg-s1-s2',
  GEOLOGIE: 'geologie-s3-s4',
  GEOSCIENCES: 'geosciences-s5-s6',
  GEOMINE: 'geomine',
  MASTER1: 'master1',
  MASTER2: 'master2',
  CARTES: 'cartes',
  PPT: 'fichiers-ppt',
  RECHERCHES: 'recherches',
  TERRAIN: 'ecole-terrain',
  GEOFORMATION: 'geoformation',
} as const

/** Documents on one page of a category */
export const CATALOG_PAGE_SIZE = 12

export const DOCUMENT_SOURCES = {
  LOCAL: 'local',
  GDRIVE: 'gdrive',
  EXTERNAL: 'external',
} as const

export const DOCUMENT_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
} as const

export const ROLES = {
  STUDENT: 'student',
  ADMIN: 'admin',
} as const

// Aligned with Supabase Storage Free tier (50 MB max per object)
export const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB
// Safely below Vercel's 4.5 MB Serverless Function payload limit
export const SERVERLESS_UPLOAD_LIMIT = 4 * 1024 * 1024 // 4 MB
export const STORAGE_BUCKET_DOCUMENTS = 'documents'

export const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/zip',
  'application/x-zip-compressed',
] as const

export const ALLOWED_FILE_EXTENSIONS = [
  'pdf',
  'ppt',
  'pptx',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'jpg',
  'jpeg',
  'png',
  'webp',
  'zip',
] as const
