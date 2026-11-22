import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { MAX_FILE_SIZE } from '@/lib/constants'
import {
  EXTENSION_TO_MIME,
  getCanonicalMime,
  validateFileMagicBytes,
  getClientIp,
} from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const ctx = await getAuthContext()
    if (!ctx.isAuthenticated || !ctx.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if (!ctx.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    let formData: FormData
    try {
      formData = await request.formData()
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid multipart/form-data payload' },
        { status: 400 }
      )
    }

    const rawFile = formData.get('file')
    if (!rawFile || !(rawFile instanceof File)) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 })
    }

    if (rawFile.size <= 0) {
      return NextResponse.json({ success: false, error: 'Uploaded file is empty' }, { status: 400 })
    }

    if (rawFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: `File size exceeds the 100MB limit (${(rawFile.size / (1024 * 1024)).toFixed(2)} MB)`,
        },
        { status: 400 }
      )
    }

    // Validate extension against strict allowlist
    const extension = rawFile.name.includes('.')
      ? rawFile.name.split('.').pop()?.toLowerCase() || ''
      : ''
    const allowedMimesForExt = EXTENSION_TO_MIME[extension]
    const canonicalMime = getCanonicalMime(extension)

    if (!allowedMimesForExt || !canonicalMime) {
      return NextResponse.json(
        { success: false, error: `Unsupported file extension (.${extension || 'unknown'})` },
        { status: 400 }
      )
    }

    // Validate claimed MIME type (allow empty or application/octet-stream only if magic bytes match)
    const claimedMime = (rawFile.type || '').toLowerCase().trim()
    const isGenericMime = claimedMime === '' || claimedMime === 'application/octet-stream'
    if (!isGenericMime && !allowedMimesForExt.includes(claimedMime)) {
      return NextResponse.json(
        { success: false, error: `MIME type mismatch for .${extension} file` },
        { status: 400 }
      )
    }

    const arrayBuffer = await rawFile.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Enforce binary signature (magic bytes) verification
    if (!validateFileMagicBytes(buffer, extension)) {
      return NextResponse.json(
        { success: false, error: `File content does not match the .${extension} format` },
        { status: 400 }
      )
    }

    // Clean file name and build unique storage path
    const cleanFileName = rawFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120)
    const uniquePath = `uploads/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${cleanFileName}`

    const supabase = createAdminClient()

    // Ensure private 'documents' bucket exists
    const { data: buckets, error: listBucketsError } = await supabase.storage.listBuckets()
    if (listBucketsError) {
      console.error('Storage listBuckets error:', listBucketsError)
      return NextResponse.json({ success: false, error: 'Storage service unavailable' }, { status: 500 })
    }

    const bucketExists = buckets?.some((b) => b.name === 'documents')
    if (!bucketExists) {
      const { error: createBucketError } = await supabase.storage.createBucket('documents', {
        public: false,
        fileSizeLimit: MAX_FILE_SIZE,
      })
      if (createBucketError && !createBucketError.message?.toLowerCase().includes('already exists')) {
        console.error('Storage createBucket error:', createBucketError)
        return NextResponse.json({ success: false, error: 'Failed to initialize storage bucket' }, { status: 500 })
      }
    }

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(uniquePath, buffer, {
        contentType: canonicalMime,
        upsert: false,
      })

    if (uploadError) {
      console.error('Storage upload error:', uploadError)
      return NextResponse.json({ success: false, error: 'Failed to upload file to storage' }, { status: 500 })
    }

    // Log admin upload action
    try {
      await supabase.from('activity_logs').insert({
        user_id: ctx.user.id,
        action: 'upload_file',
        resource_type: 'storage',
        resource_id: uniquePath,
        ip_address: getClientIp(request),
        metadata: {
          file_name: rawFile.name,
          file_size: rawFile.size,
          mime_type: canonicalMime,
        },
      })
    } catch {}

    return NextResponse.json({
      success: true,
      data: {
        file_url: uniquePath,
        storage_path: uniquePath,
        file_name: rawFile.name,
        file_size: rawFile.size,
        file_type: canonicalMime,
        extension,
      },
    })
  } catch (err) {
    console.error('Admin upload error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
