import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import {
  GOOGLE_FOLDER_MIME_TYPE,
  getValidAccessToken,
  downloadOrExportDriveFile,
  isValidDriveFileId,
  getGoogleWorkspaceExternalUrls,
} from '@/lib/gdrive'
import {
  createClient,
  createStorageClient,
  isSupabaseConfigured,
} from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { MAX_FILE_SIZE, STORAGE_BUCKET_DOCUMENTS } from '@/lib/constants'
import {
  isUuid,
  isSafeHttpUrl,
  safeJsonBody,
  generateSafeSlug,
  getClientIp,
  EXTENSION_TO_MIME,
  getCanonicalMime,
  validateFileMagicBytes,
  sanitizeStorageFilename,
} from '@/lib/security'
import { NO_CACHE_HEADERS } from '@/lib/categories'

export const dynamic = 'force-dynamic'

const MAX_BATCH_FILES = 20

const ALLOWED_GOOGLE_DRIVE_HOSTS = new Set([
  'drive.google.com',
  'docs.google.com',
  'drive.usercontent.google.com',
])

function isAllowedGoogleDriveUrl(url: string): boolean {
  if (!isSafeHttpUrl(url)) return false
  try {
    const parsed = new URL(url.trim())
    return ALLOWED_GOOGLE_DRIVE_HOSTS.has(parsed.hostname.toLowerCase())
  } catch {
    return false
  }
}

const driveFileImportSchema = z.object({
  id: z.string().refine(isValidDriveFileId, 'Invalid Google Drive file ID'),
  name: z.string().trim().min(1, 'File name is required').max(300),
  title: z.string().trim().max(300).optional(),
  mimeType: z.string().trim().max(200).default('application/pdf'),
  size: z.union([z.number(), z.string()]).nullable().optional(),
  webViewLink: z
    .string()
    .trim()
    .refine(isAllowedGoogleDriveUrl, 'webViewLink must point to drive.google.com or docs.google.com')
    .optional(),
  webContentLink: z
    .string()
    .trim()
    .refine(isAllowedGoogleDriveUrl, 'webContentLink must point to Google Drive')
    .optional(),
  category_id: z.string().refine(isUuid, 'Invalid category_id UUID').nullable().optional(),
  category_slug: z.string().trim().max(120).nullable().optional(),
  module_id: z.string().refine(isUuid, 'Invalid module_id UUID').nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
  tags: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
})

const importPayloadSchema = z.object({
  mode: z.enum(['copy', 'external']).default('external'),
  files: z
    .array(driveFileImportSchema)
    .min(1, 'No files provided for import')
    .max(MAX_BATCH_FILES, `Maximum ${MAX_BATCH_FILES} files per import batch`),
})

function parseOptionalSize(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === '') return null
  const num = typeof raw === 'number' ? raw : Number.parseInt(raw, 10)
  return Number.isFinite(num) && num >= 0 ? num : null
}

function inferExtensionFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase().trim()
  for (const [ext, mimes] of Object.entries(EXTENSION_TO_MIME)) {
    if (mimes.includes(lower)) return ext
  }
  return ''
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Supabase n’est pas configuré sur le serveur. Impossible d’enregistrer les documents importés.',
        },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: parsedBody.error },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const parsed = importPayloadSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid import payload' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const { files, mode } = parsed.data

    let accessToken = ''
    let storageCtx: Awaited<ReturnType<typeof createStorageClient>> | null = null

    if (mode === 'copy') {
      try {
        accessToken = await getValidAccessToken(ctx.user.id)
      } catch (tokenErr) {
        const code = tokenErr instanceof Error ? tokenErr.message : ''
        const msg =
          code === 'GOOGLE_DRIVE_REAUTH_REQUIRED'
            ? 'Votre session Google Drive a expiré ou a été révoquée. Veuillez reconnecter votre compte.'
            : 'Google Drive non connecté. Veuillez connecter votre compte Google.'
        return NextResponse.json(
          { success: false, error: msg },
          { status: 400, headers: NO_CACHE_HEADERS }
        )
      }

      storageCtx = await createStorageClient()
    }

    const supabase = await createClient()

    // Check already imported active documents by gdrive_id to prevent duplicates
    const incomingDriveIds = Array.from(new Set(files.map((f) => f.id)))
    const existingDriveIds = new Set<string>()
    if (incomingDriveIds.length > 0) {
      const { data: existingDocs } = await supabase
        .from('documents')
        .select('gdrive_id')
        .in('gdrive_id', incomingDriveIds)
        .eq('is_deleted', false)
      for (const row of existingDocs || []) {
        if (row.gdrive_id) existingDriveIds.add(String(row.gdrive_id))
      }
    }

    // Resolve any category_slug values to real Supabase category UUIDs once
    const slugsToResolve = Array.from(
      new Set(
        files
          .filter((f) => !f.category_id && f.category_slug)
          .map((f) => f.category_slug as string)
      )
    )
    const slugToCategoryId = new Map<string, string>()
    if (slugsToResolve.length > 0) {
      const { data: matchedCategories } = await supabase
        .from('categories')
        .select('id, slug')
        .in('slug', slugsToResolve)
      for (const cat of matchedCategories || []) {
        slugToCategoryId.set(cat.slug, cat.id)
      }
    }

    const results: Array<{ id: string; success: boolean; document?: unknown; error?: string }> = []
    const createdDocuments: unknown[] = []
    const seenInBatch = new Set<string>()

    for (const file of files) {
      let uploadedStoragePath: string | null = null

      try {
        if (file.mimeType === GOOGLE_FOLDER_MIME_TYPE) {
          throw new Error('Les dossiers ne peuvent pas être importés directement.')
        }

        if (existingDriveIds.has(file.id) || seenInBatch.has(file.id)) {
          throw new Error('Ce fichier Google Drive a déjà été importé.')
        }

        const declaredSize = parseOptionalSize(file.size)
        if (mode === 'copy' && declaredSize !== null && declaredSize > MAX_FILE_SIZE) {
          throw new Error(
            `Le fichier dépasse la limite de ${Math.round(MAX_FILE_SIZE / (1024 * 1024))} Mo`
          )
        }

        const title = (file.title || file.name.replace(/\.[^/.]+$/, '')).trim() || file.name
        const slug = generateSafeSlug(title, 'gdrive')
        const resolvedCategoryId =
          file.category_id ??
          (file.category_slug ? slugToCategoryId.get(file.category_slug) ?? null : null)

        let documentPayload: Record<string, unknown> = {
          title,
          slug,
          category_id: resolvedCategoryId,
          module_id: file.module_id ?? null,
          author_id: ctx.user.id,
          status: file.status,
          tags: file.tags,
          is_free: true,
          published_at: file.status === 'published' ? new Date().toISOString() : null,
        }

        if (mode === 'copy' && storageCtx) {
          const exported = await downloadOrExportDriveFile(
            accessToken,
            file.id,
            file.mimeType,
            file.name,
            MAX_FILE_SIZE
          )

          const ext = (exported.extension || inferExtensionFromMime(exported.mimeType)).toLowerCase()
          const canonicalMime = ext ? getCanonicalMime(ext) : null
          if (!ext || !canonicalMime || !EXTENSION_TO_MIME[ext]) {
            throw new Error("Ce format de fichier n'est pas pris en charge.")
          }
          if (!validateFileMagicBytes(exported.buffer, ext)) {
            throw new Error('Le contenu binaire du fichier ne correspond pas à son format déclaré.')
          }

          const safeFileName = sanitizeStorageFilename(exported.fileName, ext)
          const storagePath = `gdrive_imports/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeFileName}`

          let { error: uploadError } = await storageCtx.client.storage
            .from(STORAGE_BUCKET_DOCUMENTS)
            .upload(storagePath, exported.buffer, {
              contentType: canonicalMime,
              upsert: false,
            })

          if (
            uploadError &&
            storageCtx.isServiceRole &&
            uploadError.message?.toLowerCase().includes('bucket not found')
          ) {
            await storageCtx.client.storage.createBucket(STORAGE_BUCKET_DOCUMENTS, {
              public: false,
              fileSizeLimit: MAX_FILE_SIZE,
            })
            const retryRes = await storageCtx.client.storage
              .from(STORAGE_BUCKET_DOCUMENTS)
              .upload(storagePath, exported.buffer, {
                contentType: canonicalMime,
                upsert: false,
              })
            uploadError = retryRes.error
          }

          if (uploadError) {
            console.error('GDrive copy storage upload error:', uploadError)
            throw new Error('Échec de l’envoi vers le stockage privé')
          }

          uploadedStoragePath = storagePath

          documentPayload = {
            ...documentPayload,
            source: 'local',
            file_url: storagePath,
            file_name: exported.fileName,
            file_size: exported.buffer.length,
            file_type: canonicalMime,
            gdrive_id: file.id,
          }
        } else {
          const { viewUrl, downloadUrl } = getGoogleWorkspaceExternalUrls(
            file.id,
            file.mimeType,
            file.webViewLink && isAllowedGoogleDriveUrl(file.webViewLink) ? file.webViewLink : undefined,
            file.webContentLink && isAllowedGoogleDriveUrl(file.webContentLink)
              ? file.webContentLink
              : undefined
          )

          if (!isAllowedGoogleDriveUrl(viewUrl) || !isAllowedGoogleDriveUrl(downloadUrl)) {
            throw new Error('URL Google Drive non autorisée.')
          }

          documentPayload = {
            ...documentPayload,
            source: 'gdrive',
            file_url: viewUrl,
            file_name: file.name,
            file_size: declaredSize,
            file_type: file.mimeType || 'application/pdf',
            gdrive_id: file.id,
            gdrive_view_url: viewUrl,
            gdrive_download_url: downloadUrl,
            external_url: viewUrl,
          }
        }

        const { data: newDoc, error: docError } = await supabase
          .from('documents')
          .insert(documentPayload)
          .select()
          .single()

        if (docError) {
          // Clean up orphaned file in Storage if DB insert fails
          if (uploadedStoragePath && storageCtx) {
            try {
              await storageCtx.client.storage
                .from(STORAGE_BUCKET_DOCUMENTS)
                .remove([uploadedStoragePath])
            } catch (cleanupErr) {
              console.error('Failed to clean up orphaned Storage file:', uploadedStoragePath, cleanupErr)
            }
          }
          throw new Error('Échec de l’enregistrement du document en base')
        }

        seenInBatch.add(file.id)
        existingDriveIds.add(file.id)

        const { error: importLogError } = await supabase.from('document_imports').insert({
          document_id: newDoc.id,
          source: 'gdrive',
          import_status: 'completed',
          gdrive_file_id: file.id,
          original_name: file.name,
        })
        if (importLogError) {
          console.error('Failed to log document_imports:', importLogError)
        }

        if (mode === 'external') {
          const { error: extLinkError } = await supabase.from('external_document_links').insert({
            document_id: newDoc.id,
            url: String(documentPayload.gdrive_download_url || documentPayload.external_url),
            is_verified: true,
          })
          if (extLinkError) {
            console.error('Failed to log external_document_links:', extLinkError)
          }
        }

        createdDocuments.push(newDoc)
        results.push({ id: file.id, success: true, document: newDoc })
      } catch (fileErr) {
        const errorMessage = fileErr instanceof Error ? fileErr.message : 'Import failed'
        console.error(`Error importing file ${file.name}:`, fileErr)

        try {
          await supabase.from('document_imports').insert({
            source: 'gdrive',
            import_status: 'failed',
            gdrive_file_id: file.id,
            original_name: file.name,
            error_message: errorMessage,
          })
        } catch {}

        results.push({ id: file.id, success: false, error: errorMessage })
      }
    }

    const successCount = results.filter((r) => r.success).length
    const failCount = results.length - successCount

    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'import_gdrive_files',
        resource_type: 'gdrive',
        ip_address: getClientIp(request),
        metadata: {
          total: files.length,
          successful: successCount,
          failed: failCount,
          mode,
        },
      })
    } catch {}

    if (successCount > 0) {
      try {
        revalidatePath('/', 'layout')
      } catch {}
    }

    const allFailed = successCount === 0 && failCount > 0
    return NextResponse.json(
      {
        success: !allFailed,
        mode,
        total: files.length,
        imported: successCount,
        failed: failCount,
        documents: createdDocuments,
        results,
        ...(allFailed ? { error: results[0]?.error || 'Aucun fichier n’a pu être importé' } : {}),
      },
      { status: allFailed ? 400 : 200, headers: NO_CACHE_HEADERS }
    )
  } catch (err) {
    console.error('Google Drive Import error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
