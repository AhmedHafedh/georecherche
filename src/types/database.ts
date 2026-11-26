// ============================================================
// GeoRecherche - Types TypeScript pour la base de données
// ============================================================

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

// ----------------------------------------------------------
// Enums
// ----------------------------------------------------------
export type UserRole = 'student' | 'admin'
export type DocumentStatus = 'draft' | 'published' | 'archived'
export type DocumentSource = 'local' | 'gdrive' | 'external'
export type NotificationType = 'info' | 'warning' | 'success' | 'error'
export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed'

// ----------------------------------------------------------
// Profile
// ----------------------------------------------------------
export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  role: UserRole
  university: string | null
  field_of_study: string | null
  year_of_study: number | null
  preferred_locale: 'fr' | 'ar'
  is_active: boolean
  last_seen_at: string | null
  created_at: string
  updated_at: string
}

export interface ProfileInsert {
  id: string
  email: string
  full_name?: string | null
  avatar_url?: string | null
  role?: UserRole
  university?: string | null
  field_of_study?: string | null
  year_of_study?: number | null
  preferred_locale?: 'fr' | 'ar'
  is_active?: boolean
}

export interface ProfileUpdate {
  full_name?: string | null
  avatar_url?: string | null
  role?: UserRole
  university?: string | null
  field_of_study?: string | null
  year_of_study?: number | null
  preferred_locale?: 'fr' | 'ar'
  is_active?: boolean
  last_seen_at?: string | null
}

// ----------------------------------------------------------
// Category
// ----------------------------------------------------------
export interface Category {
  id: string
  slug: string
  name_fr: string
  name_ar: string
  description_fr: string | null
  description_ar: string | null
  icon: string | null
  color: string | null
  parent_id: string | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
  // Relations
  parent?: Category | null
  children?: Category[]
  document_count?: number
}

export interface CategoryInsert {
  slug: string
  name_fr: string
  name_ar: string
  description_fr?: string | null
  description_ar?: string | null
  icon?: string | null
  color?: string | null
  parent_id?: string | null
  sort_order?: number
  is_active?: boolean
}

export interface CategoryUpdate {
  name_fr?: string
  name_ar?: string
  description_fr?: string | null
  description_ar?: string | null
  icon?: string | null
  color?: string | null
  sort_order?: number
  is_active?: boolean
}

// ----------------------------------------------------------
// Program
// ----------------------------------------------------------
export interface Program {
  id: string
  slug: string
  name_fr: string
  name_ar: string
  description_fr: string | null
  description_ar: string | null
  duration_years: number
  is_active: boolean
  created_at: string
  updated_at: string
  // Relations
  semesters?: Semester[]
}

export interface ProgramInsert {
  slug: string
  name_fr: string
  name_ar: string
  description_fr?: string | null
  description_ar?: string | null
  duration_years: number
  is_active?: boolean
}

// ----------------------------------------------------------
// Semester
// ----------------------------------------------------------
export interface Semester {
  id: string
  program_id: string
  slug: string
  name_fr: string
  name_ar: string
  number: number
  is_active: boolean
  created_at: string
  updated_at: string
  // Relations
  program?: Program
  modules?: Module[]
}

export interface SemesterInsert {
  program_id: string
  slug: string
  name_fr: string
  name_ar: string
  number: number
  is_active?: boolean
}

// ----------------------------------------------------------
// Module
// ----------------------------------------------------------
export interface Module {
  id: string
  semester_id: string
  slug: string
  name_fr: string
  name_ar: string
  code: string | null
  credits: number | null
  description_fr: string | null
  description_ar: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  // Relations
  semester?: Semester
  documents?: Document[]
}

export interface ModuleInsert {
  semester_id: string
  slug: string
  name_fr: string
  name_ar: string
  code?: string | null
  credits?: number | null
  description_fr?: string | null
  description_ar?: string | null
  is_active?: boolean
}

// ----------------------------------------------------------
// Document
// ----------------------------------------------------------
export interface Document {
  id: string
  title: string
  title_ar: string | null
  description: string | null
  description_ar: string | null
  slug: string
  category_id: string | null
  module_id: string | null
  author_id: string | null
  status: DocumentStatus
  source: DocumentSource
  file_url: string | null
  file_name: string | null
  file_size: number | null
  file_type: string | null
  gdrive_id: string | null
  gdrive_view_url: string | null
  gdrive_download_url: string | null
  external_url: string | null
  thumbnail_url: string | null
  tags: string[]
  language: 'fr' | 'ar' | 'mixed'
  year: number | null
  page_count: number | null
  download_count: number
  view_count: number
  is_featured: boolean
  is_free: boolean
  is_deleted?: boolean
  deleted_at?: string | null
  published_at: string | null
  created_at: string
  updated_at: string
  // Relations & computed URLs
  category?: Category | null
  module?: Module | null
  author?: Profile | null
  is_favorited?: boolean
  preview_url?: string | null
}

export interface DocumentInsert {
  title: string
  title_ar?: string | null
  description?: string | null
  description_ar?: string | null
  slug: string
  category_id?: string | null
  module_id?: string | null
  author_id?: string | null
  status?: DocumentStatus
  source?: DocumentSource
  file_url?: string | null
  file_name?: string | null
  file_size?: number | null
  file_type?: string | null
  gdrive_id?: string | null
  gdrive_view_url?: string | null
  gdrive_download_url?: string | null
  external_url?: string | null
  thumbnail_url?: string | null
  tags?: string[]
  language?: 'fr' | 'ar' | 'mixed'
  year?: number | null
  page_count?: number | null
  is_featured?: boolean
  is_free?: boolean
}

export interface DocumentUpdate {
  title?: string
  title_ar?: string | null
  description?: string | null
  description_ar?: string | null
  slug?: string
  category_id?: string | null
  module_id?: string | null
  status?: DocumentStatus
  source?: DocumentSource
  file_url?: string | null
  file_name?: string | null
  file_size?: number | null
  file_type?: string | null
  gdrive_id?: string | null
  gdrive_view_url?: string | null
  gdrive_download_url?: string | null
  external_url?: string | null
  thumbnail_url?: string | null
  tags?: string[]
  language?: 'fr' | 'ar' | 'mixed'
  year?: number | null
  page_count?: number | null
  is_featured?: boolean
  is_free?: boolean
  is_deleted?: boolean
  deleted_at?: string | null
  published_at?: string | null
}

// ----------------------------------------------------------
// Download
// ----------------------------------------------------------
export interface Download {
  id: string
  document_id: string
  user_id: string | null
  ip_address: string | null
  user_agent: string | null
  downloaded_at: string
  // Relations
  document?: Document
  user?: Profile | null
}

export interface DownloadInsert {
  document_id: string
  user_id?: string | null
  ip_address?: string | null
  user_agent?: string | null
}

// ----------------------------------------------------------
// Favorite
// ----------------------------------------------------------
export interface Favorite {
  id: string
  user_id: string
  document_id: string
  created_at: string
  // Relations
  document?: Document
  user?: Profile
}

export interface FavoriteInsert {
  user_id: string
  document_id: string
}

// ----------------------------------------------------------
// Announcement
// ----------------------------------------------------------
export interface Announcement {
  id: string
  title_fr: string
  title_ar: string | null
  content_fr: string
  content_ar: string | null
  type: NotificationType
  is_active: boolean
  starts_at: string | null
  ends_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  // Relations
  creator?: Profile | null
}

export interface AnnouncementInsert {
  title_fr: string
  title_ar?: string | null
  content_fr: string
  content_ar?: string | null
  type?: NotificationType
  is_active?: boolean
  starts_at?: string | null
  ends_at?: string | null
  created_by?: string | null
}

export interface AnnouncementUpdate {
  title_fr?: string
  title_ar?: string | null
  content_fr?: string
  content_ar?: string | null
  type?: NotificationType
  is_active?: boolean
  starts_at?: string | null
  ends_at?: string | null
}

// ----------------------------------------------------------
// ActivityLog
// ----------------------------------------------------------
export interface ActivityLog {
  id: string
  user_id: string | null
  action: string
  resource_type: string | null
  resource_id: string | null
  metadata: Json | null
  ip_address: string | null
  user_agent: string | null
  created_at: string
  // Relations
  user?: Profile | null
}

export interface ActivityLogInsert {
  user_id?: string | null
  action: string
  resource_type?: string | null
  resource_id?: string | null
  metadata?: Json | null
  ip_address?: string | null
  user_agent?: string | null
}

// ----------------------------------------------------------
// Report
// ----------------------------------------------------------
export interface Report {
  id: string
  document_id: string
  reporter_id: string | null
  reason: string
  description: string | null
  status: ReportStatus
  reviewed_by: string | null
  reviewed_at: string | null
  resolution_note: string | null
  created_at: string
  updated_at: string
  // Relations
  document?: Document
  reporter?: Profile | null
  reviewer?: Profile | null
}

export interface ReportInsert {
  document_id: string
  reporter_id?: string | null
  reason: string
  description?: string | null
}

export interface ReportUpdate {
  status?: ReportStatus
  reviewed_by?: string | null
  reviewed_at?: string | null
  resolution_note?: string | null
}

// ----------------------------------------------------------
// Document Imports & External Links
// ----------------------------------------------------------
export interface DocumentImport {
  id: string
  document_id: string | null
  source: string
  import_status: 'pending' | 'processing' | 'completed' | 'failed'
  gdrive_file_id: string | null
  original_name: string | null
  error_message: string | null
  created_at: string
}

export interface ExternalDocumentLink {
  id: string
  document_id: string
  url: string
  is_verified: boolean
  last_checked: string | null
  created_at: string
}

export interface Tag {
  id: string
  name: string
  slug: string
  description: string | null
  usage_count: number
  created_at: string
}

export interface Comment {
  id: string
  document_id: string
  user_id: string
  rating: number | null
  content: string | null
  is_approved: boolean
  created_at: string
  updated_at: string
}

export interface GoogleDriveToken {
  id: string
  user_id: string
  access_token: string
  refresh_token: string | null
  token_type: string | null
  expires_at: string
  scope: string | null
  created_at: string
  updated_at: string
}

export interface SiteSetting {
  id: string
  key: string
  value: Json
  description: string | null
  updated_by: string | null
  updated_at: string
}

export interface DocumentVersion {
  id: string
  document_id: string
  version_number: number
  file_url: string
  file_name: string | null
  file_size: number | null
  change_notes: string | null
  uploaded_by: string | null
  created_at: string
}

export interface SearchQuery {
  id: string
  query: string
  locale: string
  results_count: number
  user_id: string | null
  ip_address: string | null
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  title_ar: string | null
  message: string
  message_ar: string | null
  type: NotificationType
  link: string | null
  is_read: boolean
  created_at: string
}

// ----------------------------------------------------------
// Search & Pagination helpers
// ----------------------------------------------------------
export interface PaginationParams {
  page: number
  pageSize: number
}

export interface PaginatedResult<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface DocumentSearchParams extends PaginationParams {
  query?: string
  categoryId?: string
  programId?: string
  semesterId?: string
  moduleId?: string
  tags?: string[]
  format?: string
  language?: 'fr' | 'ar' | 'mixed'
  status?: DocumentStatus
  source?: DocumentSource
  year?: number
  dateFrom?: string
  dateTo?: string
  isFeatured?: boolean
  sortBy?: 'title' | 'created_at' | 'download_count' | 'view_count'
  sortOrder?: 'asc' | 'desc'
}

// ----------------------------------------------------------
// API Responses & Payloads
// ----------------------------------------------------------
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface CategoryWithCount extends Category {
  document_count: number
  children?: CategoryWithCount[]
}

export interface AdminStatsResponse {
  totalStudents: number
  totalDocuments: number
  totalCategories: number
  totalDownloads: number
  popularDocuments: Array<{
    id: string
    title: string
    download_count: number
    view_count?: number
    category_name?: string
  }>
  recentUsers: Array<{
    id: string
    email: string
    full_name: string | null
    avatar_url?: string | null
    created_at: string
    role: string
    is_active?: boolean
  }>
  recentActivity: Array<{
    id: string
    action: string
    resource_type: string | null
    resource_id?: string | null
    created_at: string
    ip_address: string | null
    user_email?: string
    user_name?: string | null
    metadata?: Json | null
  }>
  downloadsByMonth: Array<{
    month: string
    downloads: number
  }>
}

