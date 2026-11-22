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

export const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB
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
  'zip',
] as const
