'use client'

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useDropzone, FileRejection } from 'react-dropzone'
import {
  UploadCloud,
  FileText,
  FileType,
  FileSpreadsheet,
  FileImage,
  FileArchive,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  FolderPlus,
  Tag,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatBytes } from '@/lib/utils'
import {
  ALLOWED_FILE_EXTENSIONS,
  MAX_FILE_SIZE,
  SERVERLESS_UPLOAD_LIMIT,
  STORAGE_BUCKET_DOCUMENTS,
} from '@/lib/constants'
import { createClient as createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Document, Category } from '@/types/database'

interface UploadingFile {
  id: string
  file: File
  progress: number
  status: 'pending' | 'uploading' | 'completed' | 'error'
  errorMessage?: string
  stepLabel?: string
}

interface UploadResultPayload {
  storage_path: string
  file_url: string
  file_name: string
  file_size: number
  file_type: string
}

interface SignUploadResponse {
  mode: 'signed' | 'client_direct'
  bucket: string
  path: string
  token?: string
  signedUrl?: string
  file_name: string
  file_size: number
  file_type: string
  extension: string
}

interface FileUploaderProps {
  categories?: Category[]
  onUploadSuccess?: (doc: Document) => void
  onClose?: () => void
}

const ERR_TOO_LARGE = 'Le fichier dépasse la taille maximale autorisée.'
const ERR_UNSUPPORTED_FORMAT = "Ce format de fichier n'est pas pris en charge."
const ERR_NETWORK = 'Impossible de contacter le serveur. Veuillez réessayer.'
const ERR_STORAGE = "Une erreur est survenue lors de l'enregistrement du fichier."
const ERR_EMPTY_FILE = 'Le fichier sélectionné est vide.'
const MSG_PUBLISH_SUCCESS = 'Votre ressource a été publiée avec succès.'

const ALLOWED_EXT_SET = new Set<string>(ALLOWED_FILE_EXTENSIONS)

function getFileExtension(fileName: string): string {
  return fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() || '' : ''
}

function validateClientFile(file: File): string | null {
  if (file.size <= 0) {
    return ERR_EMPTY_FILE
  }
  if (file.size > MAX_FILE_SIZE) {
    return ERR_TOO_LARGE
  }
  const ext = getFileExtension(file.name)
  if (!ext || !ALLOWED_EXT_SET.has(ext)) {
    return ERR_UNSUPPORTED_FORMAT
  }
  return null
}

function uploadViaServerlessXhr(
  file: File,
  onProgress: (percent: number) => void
): Promise<UploadResultPayload> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const body = new FormData()
    body.append('file', file)

    xhr.open('POST', '/api/admin/upload', true)
    xhr.withCredentials = true

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(85, Math.max(5, Math.round((event.loaded / event.total) * 85)))
        onProgress(pct)
      }
    }

    xhr.onload = () => {
      let json: { success?: boolean; error?: string; data?: UploadResultPayload } = {}
      try {
        json = JSON.parse(xhr.responseText || '{}')
      } catch {
        json = {}
      }

      if (xhr.status >= 200 && xhr.status < 300 && json.success && json.data?.storage_path) {
        onProgress(88)
        resolve(json.data)
        return
      }

      if (xhr.status === 413) {
        reject(new Error(ERR_TOO_LARGE))
        return
      }
      if (xhr.status === 400) {
        reject(new Error(json.error || ERR_UNSUPPORTED_FORMAT))
        return
      }
      reject(new Error(json.error || ERR_STORAGE))
    }

    xhr.onerror = () => reject(new Error(ERR_NETWORK))
    xhr.onabort = () => reject(new Error(ERR_NETWORK))
    xhr.ontimeout = () => reject(new Error(ERR_NETWORK))

    xhr.send(body)
  })
}

function uploadToSignedUrlXhr(
  signedUrl: string,
  file: File,
  contentType: string,
  onProgress: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', signedUrl, true)
    xhr.setRequestHeader('Content-Type', contentType)
    xhr.setRequestHeader('x-upsert', 'false')
    xhr.setRequestHeader('cache-control', 'max-age=3600')

    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (anonKey) {
      xhr.setRequestHeader('apikey', anonKey)
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(85, Math.max(10, Math.round(10 + (event.loaded / event.total) * 75)))
        onProgress(pct)
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(88)
        resolve()
        return
      }
      if (xhr.status === 413) {
        reject(new Error(ERR_TOO_LARGE))
        return
      }
      reject(new Error(ERR_STORAGE))
    }

    xhr.onerror = () => reject(new Error(ERR_NETWORK))
    xhr.onabort = () => reject(new Error(ERR_NETWORK))
    xhr.ontimeout = () => reject(new Error(ERR_NETWORK))

    xhr.send(file)
  })
}

async function rollbackUploadedStorageObject(storagePath: string): Promise<void> {
  try {
    await fetch('/api/admin/upload', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ path: storagePath }),
    })
  } catch {
    // Best-effort cleanup
  }
}

export function FileUploader({
  categories: propCategories,
  onUploadSuccess,
  onClose,
}: FileUploaderProps) {
  const categories = useMemo(() => propCategories ?? [], [propCategories])

  const [files, setFiles] = useState<UploadingFile[]>([])
  const [activeFileId, setActiveFileId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Strict synchronous lock & session duplicate guard
  const isPublishingRef = useRef(false)
  const publishedSignaturesRef = useRef<Set<string>>(new Set())

  const [formData, setFormData] = useState({
    title: '',
    title_ar: '',
    description: '',
    category_id: categories[0]?.id || '',
    program: 'licence',
    semester: 'S1',
    tags: '',
    language: 'fr' as 'fr' | 'ar' | 'mixed',
    status: 'published' as 'published' | 'draft',
    is_featured: false,
  })

  useEffect(() => {
    if (!formData.category_id && categories[0]?.id) {
      setFormData((prev) => ({ ...prev, category_id: categories[0].id }))
    }
  }, [categories, formData.category_id])

  const updateFileItem = useCallback((fileId: string, patch: Partial<UploadingFile>) => {
    setFiles((prev) => prev.map((item) => (item.id === fileId ? { ...item, ...patch } : item)))
  }, [])

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (fileRejections.length > 0) {
        fileRejections.forEach((rej) => {
          const codes = new Set(rej.errors.map((e) => e.code))
          if (codes.has('file-too-large')) {
            toast.error(`Fichier rejeté : ${rej.file.name}`, {
              description: ERR_TOO_LARGE,
            })
          } else if (codes.has('file-invalid-type')) {
            toast.error(`Fichier rejeté : ${rej.file.name}`, {
              description: ERR_UNSUPPORTED_FORMAT,
            })
          } else {
            toast.error(`Fichier rejeté : ${rej.file.name}`, {
              description: ERR_UNSUPPORTED_FORMAT,
            })
          }
        })
      }

      if (acceptedFiles.length === 0) return

      const validFiles: File[] = []
      for (const file of acceptedFiles) {
        const validationError = validateClientFile(file)
        if (validationError) {
          toast.error(`Fichier rejeté : ${file.name}`, { description: validationError })
        } else {
          validFiles.push(file)
        }
      }

      if (validFiles.length === 0) return

      const newEntries: UploadingFile[] = validFiles.map((file) => ({
        id: `upl-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        file,
        progress: 0,
        status: 'pending',
      }))

      setFiles((prev) => [...prev, ...newEntries])

      if (!activeFileId && newEntries[0]) {
        setActiveFileId(newEntries[0].id)
        setFormData((prev) => ({
          ...prev,
          title: newEntries[0].file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
        }))
      }
    },
    [activeFileId]
  )

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    maxSize: MAX_FILE_SIZE,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.ms-powerpoint': ['.ppt'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
      'application/zip': ['.zip'],
      'application/x-zip-compressed': ['.zip'],
    },
    multiple: true,
    disabled: isSubmitting,
  })

  const handleRemoveFile = (fileId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (isPublishingRef.current) return
    const remaining = files.filter((f) => f.id !== fileId)
    setFiles(remaining)
    if (activeFileId === fileId) {
      if (remaining.length > 0) {
        setActiveFileId(remaining[0].id)
        setFormData((prev) => ({
          ...prev,
          title: remaining[0].file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
        }))
      } else {
        setActiveFileId(null)
      }
    }
  }

  const getFormatIcon = (fileName: string) => {
    const ext = getFileExtension(fileName)
    switch (ext) {
      case 'pdf':
        return <FileText className="h-5 w-5 text-red-500" aria-hidden="true" />
      case 'ppt':
      case 'pptx':
        return <FileType className="h-5 w-5 text-orange-500" aria-hidden="true" />
      case 'xls':
      case 'xlsx':
        return <FileSpreadsheet className="h-5 w-5 text-emerald-500" aria-hidden="true" />
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'webp':
        return <FileImage className="h-5 w-5 text-sky-500" aria-hidden="true" />
      case 'zip':
        return <FileArchive className="h-5 w-5 text-amber-500" aria-hidden="true" />
      default:
        return <FileText className="h-5 w-5 text-slate-400" aria-hidden="true" />
    }
  }

  const uploadFileToStorage = async (
    fileItem: UploadingFile
  ): Promise<UploadResultPayload> => {
    const file = fileItem.file

    // Hybrid Vercel-safe strategy:
    // - <= 4 MB: go through POST /api/admin/upload (full server-side magic-bytes verification + real XHR progress)
    // - > 4 MB .. 50 MB: request signed/direct storage path via POST /api/admin/upload/sign, then upload straight to Supabase Storage
    if (file.size <= SERVERLESS_UPLOAD_LIMIT) {
      updateFileItem(fileItem.id, {
        status: 'uploading',
        progress: 5,
        errorMessage: undefined,
        stepLabel: 'Envoi du fichier...',
      })
      return uploadViaServerlessXhr(file, (pct) => {
        updateFileItem(fileItem.id, { progress: pct })
      })
    }

    updateFileItem(fileItem.id, {
      status: 'uploading',
      progress: 5,
      errorMessage: undefined,
      stepLabel: 'Préparation du transfert...',
    })

    let signRes: Response
    try {
      signRes = await fetch('/api/admin/upload/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
        }),
      })
    } catch {
      throw new Error(ERR_NETWORK)
    }

    const signJson = (await signRes.json().catch(() => ({}))) as {
      success?: boolean
      error?: string
      data?: SignUploadResponse
    }

    if (!signRes.ok || !signJson.success || !signJson.data) {
      if (signRes.status === 413) throw new Error(ERR_TOO_LARGE)
      if (signRes.status === 400) throw new Error(signJson.error || ERR_UNSUPPORTED_FORMAT)
      throw new Error(signJson.error || ERR_STORAGE)
    }

    const signData = signJson.data
    const targetBucket = signData.bucket || STORAGE_BUCKET_DOCUMENTS

    if (signData.mode === 'signed' && signData.signedUrl) {
      updateFileItem(fileItem.id, {
        progress: 10,
        stepLabel: 'Transfert direct vers le stockage...',
      })
      try {
        await uploadToSignedUrlXhr(signData.signedUrl, file, signData.file_type, (pct) => {
          updateFileItem(fileItem.id, { progress: pct })
        })
      } catch (xhrErr) {
        // If XHR fails with a non-size error and a token is available, try SDK uploadToSignedUrl once
        const msg = xhrErr instanceof Error ? xhrErr.message : ERR_STORAGE
        if (msg === ERR_TOO_LARGE || !signData.token) {
          throw xhrErr
        }
        const supabase = createSupabaseBrowserClient()
        const { error: sdkErr } = await supabase.storage
          .from(targetBucket)
          .uploadToSignedUrl(signData.path, signData.token, file, {
            contentType: signData.file_type,
          })
        if (sdkErr) {
          throw new Error(ERR_STORAGE)
        }
        updateFileItem(fileItem.id, { progress: 88 })
      }
    } else {
      updateFileItem(fileItem.id, {
        progress: 25,
        stepLabel: 'Envoi sécurisé vers le stockage...',
      })
      const supabase = createSupabaseBrowserClient()
      const { error: directErr } = await supabase.storage
        .from(targetBucket)
        .upload(signData.path, file, {
          contentType: signData.file_type,
          upsert: false,
        })

      if (directErr) {
        const lower = (directErr.message || '').toLowerCase()
        if (lower.includes('maximum allowed size') || lower.includes('too large')) {
          throw new Error(ERR_TOO_LARGE)
        }
        throw new Error(ERR_STORAGE)
      }
      updateFileItem(fileItem.id, { progress: 88 })
    }

    return {
      storage_path: signData.path,
      file_url: signData.path,
      file_name: signData.file_name || file.name,
      file_size: file.size,
      file_type: signData.file_type || file.type || 'application/pdf',
    }
  }

  const handleSubmitMetadata = async (e: React.FormEvent) => {
    e.preventDefault()

    // Strict synchronous anti-double-click guard
    if (isPublishingRef.current) return

    if (files.length === 0) {
      toast.error('Veuillez sélectionner au moins un fichier à téléverser.')
      return
    }

    const currentFile = files.find((f) => f.id === activeFileId) || files[0]
    if (!currentFile || currentFile.status === 'uploading') {
      return
    }

    if (categories.length > 0 && !formData.category_id) {
      toast.error('Veuillez sélectionner une catégorie pour cette ressource.')
      return
    }

    const clientError = validateClientFile(currentFile.file)
    if (clientError) {
      updateFileItem(currentFile.id, { status: 'error', progress: 0, errorMessage: clientError })
      toast.error(clientError)
      return
    }

    const trimmedTitle = (formData.title || '').trim()
    if (!trimmedTitle) {
      toast.error('Veuillez saisir un titre pour cette ressource.')
      return
    }

    const publishSignature = `${currentFile.file.name}::${currentFile.file.size}::${formData.category_id}::${trimmedTitle.toLowerCase()}`
    if (publishedSignaturesRef.current.has(publishSignature)) {
      toast.error('Ce fichier a déjà été publié dans cette session.')
      return
    }

    isPublishingRef.current = true
    setIsSubmitting(true)

    let uploadedStoragePath: string | null = null

    try {
      const userTags = formData.tags
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0)

      const mergedTagsSet = new Set<string>(userTags)
      if (formData.semester && formData.semester !== 'TOUS') {
        mergedTagsSet.add(formData.semester)
      }
      const tagsArray =
        mergedTagsSet.size > 0
          ? Array.from(mergedTagsSet).slice(0, 30)
          : ['Géologie', 'Université de Nouakchott']

      // 1. Upload file to Supabase Storage (hybrid serverless <= 4MB / direct > 4MB)
      const uploadedData = await uploadFileToStorage(currentFile)
      uploadedStoragePath = uploadedData.storage_path

      // 2. Persist document metadata in PostgreSQL
      updateFileItem(currentFile.id, {
        progress: 92,
        stepLabel: 'Enregistrement des métadonnées...',
      })

      let createRes: Response
      try {
        createRes = await fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({
            title: trimmedTitle,
            title_ar: formData.title_ar.trim() || null,
            description: formData.description.trim() || null,
            category_id: formData.category_id || null,
            source: 'local',
            file_url: uploadedData.storage_path,
            file_name: uploadedData.file_name || currentFile.file.name,
            file_size: uploadedData.file_size || currentFile.file.size,
            file_type: uploadedData.file_type || currentFile.file.type || 'application/pdf',
            tags: tagsArray,
            language: formData.language,
            status: formData.status,
            is_featured: formData.is_featured,
          }),
        })
      } catch {
        // Network error during DB insert -> rollback uploaded storage object
        if (uploadedStoragePath) {
          await rollbackUploadedStorageObject(uploadedStoragePath)
          uploadedStoragePath = null
        }
        throw new Error(ERR_NETWORK)
      }

      const createJson = (await createRes.json().catch(() => ({}))) as {
        success?: boolean
        error?: string
        data?: Document
      }

      if (!createRes.ok || !createJson.success || !createJson.data) {
        // DB persistence failed -> rollback uploaded storage object to prevent orphans
        if (uploadedStoragePath) {
          await rollbackUploadedStorageObject(uploadedStoragePath)
          uploadedStoragePath = null
        }
        throw new Error(
          createJson.error || "Une erreur est survenue lors de l'enregistrement du document."
        )
      }

      const createdDoc = createJson.data
      publishedSignaturesRef.current.add(publishSignature)

      updateFileItem(currentFile.id, {
        status: 'completed',
        progress: 100,
        errorMessage: undefined,
        stepLabel: 'Publié',
      })

      toast.success(MSG_PUBLISH_SUCCESS, {
        description: `"${createdDoc.title}" est maintenant disponible dans les ressources.`,
      })

      if (onUploadSuccess) {
        onUploadSuccess(createdDoc)
      }

      const remaining = files.filter((f) => f.id !== currentFile.id)
      setFiles(remaining)
      if (remaining.length > 0) {
        setActiveFileId(remaining[0].id)
        setFormData((prev) => ({
          ...prev,
          title: remaining[0].file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
          title_ar: '',
          description: '',
        }))
      } else {
        setActiveFileId(null)
        if (onClose) onClose()
      }
    } catch (err) {
      const errorMsg = err instanceof Error && err.message ? err.message : ERR_STORAGE
      updateFileItem(currentFile.id, {
        status: 'error',
        progress: 0,
        errorMessage: errorMsg,
        stepLabel: undefined,
      })
      toast.error('Échec du téléversement du fichier', {
        description: errorMsg,
      })
    } finally {
      isPublishingRef.current = false
      setIsSubmitting(false)
    }
  }

  const activeEntry = files.find((f) => f.id === activeFileId)

  return (
    <div className="space-y-6">
      <div
        {...getRootProps()}
        className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-all ${
          isSubmitting
            ? 'opacity-60 cursor-not-allowed border-slate-800 bg-slate-900/40'
            : isDragActive
            ? 'border-sky-500 bg-sky-950/20 text-sky-300 scale-[0.99] cursor-pointer'
            : isDragReject
            ? 'border-red-500 bg-red-950/20 text-red-300 cursor-pointer'
            : 'border-slate-700 bg-slate-900/60 hover:border-slate-500 hover:bg-slate-900 cursor-pointer'
        }`}
      >
        <input {...getInputProps()} aria-label="Sélectionner des fichiers à téléverser" />
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sky-900/40 text-sky-400 border border-sky-800">
          <UploadCloud className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="text-base font-semibold text-slate-100">
          Glissez-déposez vos fichiers ici, ou{' '}
          <span className="text-sky-400 underline">parcourez</span>
        </p>
        <p className="mt-1 text-xs text-slate-400">
          PDF, PPTX, DOCX, XLSX, Images (PNG, JPG, WEBP), Archives ZIP jusqu&apos;à{' '}
          {formatBytes(MAX_FILE_SIZE)}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Badge
            variant="outline"
            className="text-[10px] bg-slate-800/80 border-slate-700 text-slate-300"
          >
            PDF Thèses &amp; Livres
          </Badge>
          <Badge
            variant="outline"
            className="text-[10px] bg-slate-800/80 border-slate-700 text-slate-300"
          >
            PPTX Diaporamas
          </Badge>
          <Badge
            variant="outline"
            className="text-[10px] bg-slate-800/80 border-slate-700 text-slate-300"
          >
            Cartes HD &amp; Archives ZIP
          </Badge>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Fichiers sélectionnés ({files.length})
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onClick={() => {
                setFiles([])
                setActiveFileId(null)
              }}
              className="h-7 text-xs text-slate-300 hover:bg-slate-800 hover:text-red-400"
            >
              Tout effacer
            </Button>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
            {files.map((item) => {
              const isActive = item.id === activeFileId
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (isSubmitting) return
                    setActiveFileId(item.id)
                    setFormData((prev) => ({
                      ...prev,
                      title: item.file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
                    }))
                  }}
                  className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-all ${
                    isSubmitting ? 'cursor-default' : 'cursor-pointer'
                  } ${
                    isActive
                      ? 'border-sky-500 bg-sky-950/30'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex-shrink-0">{getFormatIcon(item.file.name)}</div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-200">
                        {item.file.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{formatBytes(item.file.size)}</span>
                        <span>•</span>
                        {item.status === 'pending' && (
                          <span className="text-slate-300">Prêt à publier</span>
                        )}
                        {item.status === 'completed' && (
                          <span className="flex items-center text-emerald-400">
                            <CheckCircle2 className="h-3 w-3 me-1" aria-hidden="true" /> Publié
                          </span>
                        )}
                        {item.status === 'uploading' && (
                          <span className="flex items-center text-sky-400">
                            <Loader2 className="h-3 w-3 me-1 animate-spin" aria-hidden="true" />{' '}
                            {item.stepLabel ? `${item.stepLabel} (${item.progress}%)` : `${item.progress}%`}
                          </span>
                        )}
                        {item.status === 'error' && (
                          <span className="flex items-center text-red-400">
                            <AlertCircle className="h-3 w-3 me-1 shrink-0" aria-hidden="true" />{' '}
                            {item.errorMessage || 'Échec'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {item.status === 'uploading' && (
                      <div className="w-24 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-sky-500 h-1.5 rounded-full transition-all duration-150"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={(e) => handleRemoveFile(item.id, e)}
                      aria-label={`Retirer ${item.file.name}`}
                      className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-slate-800 disabled:opacity-40"
                      title="Retirer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {activeEntry && (
        <form
          onSubmit={handleSubmitMetadata}
          className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/40 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <FolderPlus className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-slate-200 truncate">
                Métadonnées : <span className="text-sky-400">{activeEntry.file.name}</span>
              </h4>
            </div>
            <Badge
              variant="outline"
              className="border-sky-800 text-sky-400 bg-sky-950/40 text-xs shrink-0"
            >
              {activeEntry.file.size > SERVERLESS_UPLOAD_LIMIT
                ? 'Stockage direct'
                : 'Stockage sécurisé'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="upl-title-fr" className="text-xs font-medium text-slate-300">
                Titre en Français <span className="text-red-400">*</span>
              </label>
              <input
                id="upl-title-fr"
                type="text"
                required
                disabled={isSubmitting}
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Carte Géologique d'Aleg"
                className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="upl-title-ar" className="text-xs font-medium text-slate-300">
                Titre en Arabe (العنوان بالعربية)
              </label>
              <input
                id="upl-title-ar"
                type="text"
                dir="rtl"
                disabled={isSubmitting}
                value={formData.title_ar}
                onChange={(e) => setFormData({ ...formData, title_ar: e.target.value })}
                placeholder="مثال: الخريطة الجيولوجية لألاك"
                className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="upl-desc" className="text-xs font-medium text-slate-300">
              Description / Résumé académique
            </label>
            <textarea
              id="upl-desc"
              rows={2}
              disabled={isSubmitting}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brève description du contenu géoscientifique..."
              className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label htmlFor="upl-category" className="text-xs font-medium text-slate-300">
                Catégorie <span className="text-red-400">*</span>
              </label>
              <select
                id="upl-category"
                required={categories.length > 0}
                disabled={isSubmitting || categories.length === 0}
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {categories.length === 0 ? (
                  <option value="">Aucune catégorie disponible</option>
                ) : (
                  categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name_fr}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="upl-semester" className="text-xs font-medium text-slate-300">
                Semestre / Niveau
              </label>
              <select
                id="upl-semester"
                disabled={isSubmitting}
                value={formData.semester}
                onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="S1">Semestre 1 (L1 BG)</option>
                <option value="S2">Semestre 2 (L1 BG)</option>
                <option value="S3">Semestre 3 (L2 Géologie)</option>
                <option value="S4">Semestre 4 (L2 Géologie)</option>
                <option value="S5">Semestre 5 (L3 Géosciences)</option>
                <option value="S6">Semestre 6 (L3 Géosciences)</option>
                <option value="M1">Master 1</option>
                <option value="M2">Master 2</option>
                <option value="TOUS">Tous semestres / Général</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="upl-language" className="text-xs font-medium text-slate-300">
                Langue du document
              </label>
              <select
                id="upl-language"
                disabled={isSubmitting}
                value={formData.language}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    language: e.target.value as 'fr' | 'ar' | 'mixed',
                  })
                }
                className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="fr">Français</option>
                <option value="ar">Arabe (العربية)</option>
                <option value="mixed">Bilingue (FR / AR)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="upl-status" className="text-xs font-medium text-slate-300">
                Statut initial
              </label>
              <select
                id="upl-status"
                disabled={isSubmitting}
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as 'published' | 'draft' })
                }
                className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="published">Publié immédiatement</option>
                <option value="draft">Brouillon (non visible)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <label htmlFor="upl-tags" className="text-xs font-medium text-slate-300">
                Mots-clés (séparés par des virgules)
              </label>
            </div>
            <input
              id="upl-tags"
              type="text"
              disabled={isSubmitting}
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="Ex: Tectonique, Mauritanides, Pétrologie, QGIS"
              className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {activeEntry.status === 'uploading' && (
            <div className="space-y-1.5 rounded-lg border border-sky-900/60 bg-sky-950/30 p-3">
              <div className="flex items-center justify-between text-xs text-sky-300">
                <span className="flex items-center gap-1.5 font-medium">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  {activeEntry.stepLabel || 'Téléversement en cours...'}
                </span>
                <span className="font-semibold tabular-nums">{activeEntry.progress}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-sky-500 h-2 rounded-full transition-all duration-150"
                  style={{ width: `${activeEntry.progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <label
              htmlFor="upl-featured"
              className="flex items-center gap-2 cursor-pointer text-xs text-slate-300"
            >
              <input
                id="upl-featured"
                type="checkbox"
                disabled={isSubmitting}
                checked={formData.is_featured}
                onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                className="rounded border-slate-700 text-sky-600 focus:ring-sky-500"
              />
              Mettre en avant sur la page d&apos;accueil (En vedette)
            </label>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {onClose && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  Fermer
                </Button>
              )}
              <Button
                type="submit"
                disabled={isSubmitting || activeEntry.status === 'uploading'}
                className="bg-sky-600 hover:bg-sky-500 text-white"
                size="sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />{' '}
                    Publication en cours...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="me-2 h-4 w-4" aria-hidden="true" /> Publier dans les
                    ressources
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
