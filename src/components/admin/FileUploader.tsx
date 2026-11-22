'use client'

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useDropzone, FileRejection } from 'react-dropzone'
import {
  UploadCloud,
  FileText,
  FileType,
  FileSpreadsheet,
  FileImage,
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
import { MAX_FILE_SIZE } from '@/lib/constants'
import { adminStore } from '@/lib/admin-data'
import { Document, Category } from '@/types/database'

interface UploadingFile {
  id: string
  file: File
  progress: number
  status: 'pending' | 'uploading' | 'completed' | 'error'
  errorMessage?: string
}

interface FileUploaderProps {
  categories?: Category[]
  onUploadSuccess?: (doc: Document) => void
  onClose?: () => void
}

export function FileUploader({
  categories: propCategories,
  onUploadSuccess,
  onClose,
}: FileUploaderProps) {
  const categories =
    propCategories && propCategories.length > 0 ? propCategories : adminStore.getCategories()

  const [files, setFiles] = useState<UploadingFile[]>([])
  const [activeFileId, setActiveFileId] = useState<string | null>(null)
  const intervalsRef = useRef<Set<ReturnType<typeof setInterval>>>(new Set())

  const [formData, setFormData] = useState({
    title: '',
    title_ar: '',
    description: '',
    category_id: categories[0]?.id || 'cat-bg',
    program: 'licence',
    semester: 'S1',
    tags: '',
    language: 'fr' as 'fr' | 'ar' | 'mixed',
    status: 'published' as 'published' | 'draft',
    is_featured: false,
  })

  const [isSubmitting, setIsSubmitting] = useState(false)

  // Cleanup all intervals on unmount
  useEffect(() => {
    const intervals = intervalsRef.current
    return () => {
      intervals.forEach((id) => clearInterval(id))
      intervals.clear()
    }
  }, [])

  const prepareFileProgress = useCallback((fileId: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, status: 'uploading', progress: 25 } : f))
    )

    const interval = setInterval(() => {
      setFiles((prev) => {
        const item = prev.find((f) => f.id === fileId)
        if (!item || item.status !== 'uploading') {
          clearInterval(interval)
          intervalsRef.current.delete(interval)
          return prev
        }

        const nextProgress = Math.min(item.progress + 35, 100)
        if (nextProgress >= 100) {
          clearInterval(interval)
          intervalsRef.current.delete(interval)
          return prev.map((f) =>
            f.id === fileId ? { ...f, progress: 100, status: 'completed' } : f
          )
        }
        return prev.map((f) => (f.id === fileId ? { ...f, progress: nextProgress } : f))
      })
    }, 150)

    intervalsRef.current.add(interval)
  }, [])

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (fileRejections.length > 0) {
        fileRejections.forEach((rej) => {
          const errMsg = rej.errors.map((e) => e.message).join(', ')
          toast.error(`Fichier rejeté : ${rej.file.name}`, { description: errMsg })
        })
      }

      if (acceptedFiles.length === 0) return

      const newEntries: UploadingFile[] = acceptedFiles.map((file) => ({
        id: `upl-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        file,
        progress: 0,
        status: 'pending',
      }))

      setFiles((prev) => [...prev, ...newEntries])

      newEntries.forEach((entry) => {
        prepareFileProgress(entry.id)
      })

      if (!activeFileId && newEntries[0]) {
        setActiveFileId(newEntries[0].id)
        setFormData((prev) => ({
          ...prev,
          title: newEntries[0].file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
        }))
      }
    },
    [activeFileId, prepareFileProgress]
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
    },
    multiple: true,
  })

  const handleRemoveFile = (fileId: string, e: React.MouseEvent) => {
    e.stopPropagation()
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
    const ext = fileName.split('.').pop()?.toLowerCase()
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
        return <FileImage className="h-5 w-5 text-sky-500" aria-hidden="true" />
      default:
        return <FileText className="h-5 w-5 text-slate-400" aria-hidden="true" />
    }
  }

  const handleSubmitMetadata = async (e: React.FormEvent) => {
    e.preventDefault()
    if (files.length === 0) {
      toast.error('Veuillez sélectionner au moins un fichier à téléverser.')
      return
    }

    const currentFile = files.find((f) => f.id === activeFileId) || files[0]
    if (!currentFile || currentFile.status === 'uploading') {
      toast.error('Veuillez patienter pendant la préparation du fichier.')
      return
    }

    setIsSubmitting(true)
    try {
      const tagsArray = formData.tags
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0)

      let createdDoc: Document | null = null

      // 1. Attempt real upload to /api/admin/upload + persistence via POST /api/documents
      try {
        const uploadBody = new FormData()
        uploadBody.append('file', currentFile.file)

        const uploadRes = await fetch('/api/admin/upload', {
          method: 'POST',
          body: uploadBody,
        })

        if (uploadRes.ok) {
          const uploadJson = await uploadRes.json()
          const uploadedData = uploadJson?.data || uploadJson

          const createRes = await fetch('/api/documents', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: formData.title || currentFile.file.name,
              title_ar: formData.title_ar || null,
              description: formData.description || null,
              category_id: formData.category_id,
              source: 'local',
              file_url: uploadedData?.storage_path || uploadedData?.file_url || null,
              file_name: uploadedData?.file_name || currentFile.file.name,
              file_size: uploadedData?.file_size || currentFile.file.size,
              file_type: uploadedData?.file_type || currentFile.file.type || 'application/pdf',
              tags: tagsArray.length > 0 ? tagsArray : ['Géologie', 'Université de Nouakchott'],
              language: formData.language,
              status: formData.status,
              is_featured: formData.is_featured,
            }),
          })

          if (createRes.ok) {
            const createJson = await createRes.json()
            if (createJson?.success && createJson.data) {
              createdDoc = createJson.data as Document
            }
          }
        }
      } catch {
        // Network/unconfigured Supabase fallback handled below
      }

      // 2. Fallback to local adminStore when Supabase is not configured in local dev
      if (!createdDoc) {
        createdDoc = adminStore.addDocument({
          title: formData.title || currentFile.file.name,
          title_ar: formData.title_ar || null,
          description: formData.description || null,
          category_id: formData.category_id,
          source: 'local',
          file_name: currentFile.file.name,
          file_size: currentFile.file.size,
          file_type: currentFile.file.type || 'application/pdf',
          tags: tagsArray.length > 0 ? tagsArray : ['Géologie', 'Université de Nouakchott'],
          language: formData.language,
          status: formData.status,
          is_featured: formData.is_featured,
        })
      }

      toast.success('Document ajouté avec succès !', {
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
        }))
      } else {
        setActiveFileId(null)
        if (onClose) onClose()
      }
    } catch {
      toast.error("Erreur lors de l'enregistrement du document.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const activeEntry = files.find((f) => f.id === activeFileId)

  return (
    <div className="space-y-6">
      <div
        {...getRootProps()}
        className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-all cursor-pointer ${
          isDragActive
            ? 'border-sky-500 bg-sky-950/20 text-sky-300 scale-[0.99]'
            : isDragReject
            ? 'border-red-500 bg-red-950/20 text-red-300'
            : 'border-slate-700 bg-slate-900/60 hover:border-slate-500 hover:bg-slate-900'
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
          PDF, PPTX, DOCX, XLSX, Cartes géologiques (PNG, JPG) jusqu&apos;à{' '}
          {formatBytes(MAX_FILE_SIZE)}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Badge
            variant="outline"
            className="text-[10px] bg-slate-800/80 border-slate-700 text-slate-300"
          >
            PDF Thèses & Livres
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
            Cartes HD Aleg & Akjoujt
          </Badge>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Fichiers en cours ({files.length})
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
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
                    setActiveFileId(item.id)
                    setFormData((prev) => ({
                      ...prev,
                      title: item.file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
                    }))
                  }}
                  className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-all cursor-pointer ${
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
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>{formatBytes(item.file.size)}</span>
                        <span>•</span>
                        {item.status === 'completed' && (
                          <span className="flex items-center text-emerald-400">
                            <CheckCircle2 className="h-3 w-3 me-1" aria-hidden="true" /> Prêt
                          </span>
                        )}
                        {item.status === 'uploading' && (
                          <span className="flex items-center text-sky-400">
                            <Loader2 className="h-3 w-3 me-1 animate-spin" aria-hidden="true" />{' '}
                            {item.progress}%
                          </span>
                        )}
                        {item.status === 'error' && (
                          <span className="flex items-center text-red-400">
                            <AlertCircle className="h-3 w-3 me-1" aria-hidden="true" /> Échec
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {item.status === 'uploading' && (
                      <div className="w-20 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-sky-500 h-1.5 rounded-full transition-all duration-200"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleRemoveFile(item.id, e)}
                      aria-label={`Retirer ${item.file.name}`}
                      className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-slate-800"
                      title="Annuler"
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
              Local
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
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brève description du contenu géoscientifique..."
              className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="upl-category" className="text-xs font-medium text-slate-300">
                Catégorie <span className="text-red-400">*</span>
              </label>
              <select
                id="upl-category"
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name_fr}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="upl-semester" className="text-xs font-medium text-slate-300">
                Semestre / Niveau
              </label>
              <select
                id="upl-semester"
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
              <label htmlFor="upl-status" className="text-xs font-medium text-slate-300">
                Statut initial
              </label>
              <select
                id="upl-status"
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
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="Ex: Tectonique, Mauritanides, Pétrologie, QGIS"
              className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <label
              htmlFor="upl-featured"
              className="flex items-center gap-2 cursor-pointer text-xs text-slate-300"
            >
              <input
                id="upl-featured"
                type="checkbox"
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
                    Enregistrement...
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
