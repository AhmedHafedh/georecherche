import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  GOOGLE_FOLDER_MIME_TYPE,
  getValidAccessToken,
  downloadOrExportDriveFile,
  isSupabaseServiceRoleConfigured,
  isValidDriveFileId,
  getGoogleWorkspaceExternalUrls,
} from '@/lib/gdrive'
import { createClient, createAdminClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { MAX_FILE_SIZE } from '@/lib/constants'
import {
  isUuid,
  isSafeHttpUrl,
  safeJsonBody,
  generateSafeSlug,
  getClientIp,
} from '@/lib/security'

export const dynamic = 'force-dynamic'

const MAX_BATCH_FILES = 20

const driveFileImportSchema = z.object({
  id: z.string().refine(isValidDriveFileId, 'Invalid Google Drive file ID'),
  name: z.string().trim().min(1, 'File name is required').max(300),
  title: z.string().trim().max(300).optional(),
  mimeType: z.string().trim().max(200).default('application/pdf'),
  size: z.union([z.number(), z.string()]).nullable().optional(),
  webViewLink: z
    .string()
    .trim()
    .refine((v) => isSafeHttpUrl(v), 'Invalid webViewLink')
    .optional(),
  webContentLink: z
    .string()
    .trim()
    .refine((v) => isSafeHttpUrl(v), 'Invalid webContentLink')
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

export async function POST(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access required' },
        { status: 403 }
      )
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Supabase n’est pas configuré sur le serveur. Impossible d’enregistrer les documents importés.',
        },
        { status: 503 }
      )
    }

    const parsedBody = await safeJsonBody(request)
    if (!parsedBody.ok) {
      return NextResponse.json({ success: false, error: parsedBody.error }, { status: 400 })
    }

    const parsed = importPayloadSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid import payload' },
        { status: 400 }
      )
    }

    const { files, mode } = parsed.data

    let accessToken = ''
    let adminStorage: ReturnType<typeof createAdminClient> | null = null

    if (mode === 'copy') {
      if (!isSupabaseServiceRoleConfigured()) {
        return NextResponse.json(
          {
            success: false,
            error:
              'Le mode « Copie vers Supabase Storage » nécessite la variable serveur SUPABASE_SERVICE_ROLE_KEY. Configurez-la ou utilisez le mode « Lien externe Google Drive ».',
          },
          { status: 400 }
        )
      }

      try {
        accessToken = await getValidAccessToken(ctx.user.id)
      } catch (tokenErr) {
        const code = tokenErr instanceof Error ? tokenErr.message : ''
        const msg =
          code === 'GOOGLE_DRIVE_REAUTH_REQUIRED'
            ? 'Votre session Google Drive a expiré ou a été révoquée. Veuillez reconnecter votre compte.'
            : code || 'Google Drive non connecté'
        return NextResponse.json({ success: false, error: msg }, { status: 400 })
      }

      adminStorage = createAdminClient()

      // Ensure private 'documents' bucket exists before processing batch
      const { data: buckets, error: listError } = await adminStorage.storage.listBuckets()
      if (listError) {
        console.error('Storage listBuckets error:', listError)
        return NextResponse.json(
          { success: false, error: 'Service de stockage Supabase indisponible' },
          { status: 500 }
        )
      }
      if (!buckets?.some((b) => b.name === 'documents')) {
        const { error: createBucketError } = await adminStorage.storage.createBucket('documents', {
          public: false,
          fileSizeLimit: MAX_FILE_SIZE,
        })
        if (
          createBucketError &&
          !createBucketError.message?.toLowerCase().includes('already exists')
        ) {
          console.error('Storage createBucket error:', createBucketError)
          return NextResponse.json(
            { success: false, error: 'Impossible d’initialiser le bucket de stockage documents' },
            { status: 500 }
          )
        }
      }
    }

    const supabase = await createClient()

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

    for (const file of files) {
      let uploadedStoragePath: string | null = null

      try {
        if (file.mimeType === GOOGLE_FOLDER_MIME_TYPE) {
          throw new Error('Les dossiers ne peuvent pas être importés directement.')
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

        if (mode === 'copy' && adminStorage) {
          const exported = await downloadOrExportDriveFile(
            accessToken,
            file.id,
            file.mimeType,
            file.name,
            MAX_FILE_SIZE
          )

          const cleanFileName = exported.fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120)
          const storagePath = `gdrive_imports/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${cleanFileName}`

          const { error: uploadError } = await adminStorage.storage
            .from('documents')
            .upload(storagePath, exported.buffer, {
              contentType: exported.mimeType,
              upsert: false,
            })

          if (uploadError) {
            throw new Error('Échec de l’envoi vers le stockage privé')
          }

          uploadedStoragePath = storagePath

          documentPayload = {
            ...documentPayload,
            source: 'local',
            file_url: storagePath,
            file_name: exported.fileName,
            file_size: exported.buffer.length,
            file_type: exported.mimeType,
            gdrive_id: file.id,
          }
        } else {
          const { viewUrl, downloadUrl } = getGoogleWorkspaceExternalUrls(
            file.id,
            file.mimeType,
            file.webViewLink,
            file.webContentLink
          )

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
          if (uploadedStoragePath && adminStorage) {
            try {
              await adminStorage.storage.from('documents').remove([uploadedStoragePath])
            } catch (cleanupErr) {
              console.error('Failed to clean up orphaned Storage file:', uploadedStoragePath, cleanupErr)
            }
          }
          throw new Error('Échec de l’enregistrement du document en base')
        }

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
      { status: allFailed ? 400 : 200 }
    )
  } catch (err) {
    console.error('Google Drive Import error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
