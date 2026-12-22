'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Cloud,
  FileText,
  FileType,
  FileSpreadsheet,
  Image as ImageIcon,
  Archive,
  Folder,
  ChevronRight,
  Search,
  CheckSquare,
  Square,
  Loader2,
  ExternalLink,
  DownloadCloud,
  RefreshCw,
  LogOut,
  AlertTriangle,
  Copy,
  Check,
  ShieldCheck,
  Home,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatBytes } from '@/lib/utils'
import { Document, Category } from '@/types/database'

const GOOGLE_FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface DriveStatusResponse {
  success: boolean
  configured: boolean
  connected: boolean
  googleEmail?: string
  googleName?: string
  redirectUri: string
  missingEnvVars?: string[]
  storageCopyConfigured?: boolean
  supabaseConfigured?: boolean
  reauthRequired?: boolean
  message?: string
  error?: string
}

interface DriveApiFile {
  id: string
  name: string
  mimeType: string
  size?: string
  modifiedTime?: string
  thumbnailLink?: string
  webViewLink?: string
  webContentLink?: string
  iconLink?: string
  fileExtension?: string
  parents?: string[]
  isFolder?: boolean
}

interface BreadcrumbItem {
  id: string
  name: string
}

interface GoogleDriveImporterProps {
  categories?: Category[]
  onImportSuccess?: (docs: Document[]) => void
  onClose?: () => void
}

function getWorkspaceTypeLabel(mimeType: string): string | null {
  if (mimeType === 'application/vnd.google-apps.document') return 'Google Docs (export PDF)'
  if (mimeType === 'application/vnd.google-apps.presentation') return 'Google Slides (export PPTX)'
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheets (export PDF)'
  return null
}

function getFileIcon(mimeType: string) {
  if (mimeType === GOOGLE_FOLDER_MIME_TYPE) {
    return <Folder className="h-5 w-5 text-amber-400" aria-hidden="true" />
  }
  if (mimeType.includes('pdf')) {
    return <FileText className="h-5 w-5 text-red-400" aria-hidden="true" />
  }
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) {
    return <FileType className="h-5 w-5 text-orange-400" aria-hidden="true" />
  }
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
    return <FileSpreadsheet className="h-5 w-5 text-emerald-400" aria-hidden="true" />
  }
  if (mimeType.startsWith('image/')) {
    return <ImageIcon className="h-5 w-5 text-sky-400" aria-hidden="true" />
  }
  if (mimeType.includes('zip')) {
    return <Archive className="h-5 w-5 text-purple-400" aria-hidden="true" />
  }
  return <FileText className="h-5 w-5 text-sky-400" aria-hidden="true" />
}

export function GoogleDriveImporter({
  categories: propCategories,
  onImportSuccess,
  onClose,
}: GoogleDriveImporterProps) {
  const categories = propCategories && propCategories.length > 0 ? propCategories : []

  // OAuth / connection state
  const [statusLoading, setStatusLoading] = useState(true)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [driveStatus, setDriveStatus] = useState<DriveStatusResponse | null>(null)
  const [isDisconnecting, setIsDisconnecting] = useState(false)
  const [copiedUri, setCopiedUri] = useState(false)

  // File browser state
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { id: 'root', name: 'Mon Drive' },
  ])
  const [files, setFiles] = useState<DriveApiFile[]>([])
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined)
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [filesError, setFilesError] = useState<string | null>(null)

  // Search & filter state
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedFormat, setSelectedFormat] = useState('all')

  // Selection & import state
  const [selectedFileMap, setSelectedFileMap] = useState<Record<string, DriveApiFile>>({})
  const [importMode, setImportMode] = useState<'copy' | 'external'>('external')
  const [targetCategoryValue, setTargetCategoryValue] = useState(categories[0]?.id || '')
  const [publishStatus, setPublishStatus] = useState<'published' | 'draft'>('published')
  const [isImporting, setIsImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [importErrors, setImportErrors] = useState<string[]>([])

  const currentFolderId = breadcrumbs[breadcrumbs.length - 1]?.id || 'root'
  const oauthToastShownRef = useRef(false)

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Show OAuth redirect feedback once if URL contains ?gdrive=connected or ?gdrive_error=...
  useEffect(() => {
    if (oauthToastShownRef.current || typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const gdriveResult = params.get('gdrive')
    const gdriveErr = params.get('gdrive_error')

    if (gdriveResult === 'connected') {
      oauthToastShownRef.current = true
      toast.success('Compte Google Drive connecté avec succès !')
    } else if (gdriveErr) {
      oauthToastShownRef.current = true
      const errorMessages: Record<string, string> = {
        oauth_denied: 'Autorisation Google Drive annulée par l’utilisateur.',
        invalid_state: 'Session OAuth expirée ou invalide. Veuillez réessayer.',
        user_mismatch: 'Votre session GeoRecherche a changé pendant la connexion Google.',
        token_storage_failed: 'Impossible d’enregistrer les jetons Google Drive dans Supabase.',
        supabase_not_configured: 'Supabase n’est pas configuré sur le serveur.',
        oauth_failed: 'Erreur lors de la connexion à Google Drive. Vérifiez la configuration OAuth.',
      }
      toast.error(errorMessages[gdriveErr] || 'Erreur de connexion Google Drive.')
    }
  }, [])

  const fetchDriveStatus = useCallback(async () => {
    setStatusLoading(true)
    setStatusError(null)
    try {
      const res = await fetch('/api/admin/gdrive/status', {
        method: 'GET',
        cache: 'no-store',
      })
      const data = (await res.json()) as DriveStatusResponse
      if (!res.ok) {
        setStatusError(data.error || 'Impossible de vérifier le statut Google Drive.')
        setDriveStatus(null)
        return
      }
      setDriveStatus(data)
    } catch {
      setStatusError('Erreur réseau lors de la vérification du statut Google Drive.')
      setDriveStatus(null)
    } finally {
      setStatusLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDriveStatus()
  }, [fetchDriveStatus])

  // A slow answer for a folder already left must not replace the current one
  const latestFilesRequestRef = useRef(0)

  const fetchDriveFiles = useCallback(
    async (opts?: { pageToken?: string; append?: boolean }) => {
      if (!driveStatus?.configured || !driveStatus?.connected) return

      const requestId = ++latestFilesRequestRef.current
      const isStale = () => requestId !== latestFilesRequestRef.current
      const append = Boolean(opts?.append && opts?.pageToken)
      if (append) {
        setIsLoadingMore(true)
      } else {
        setIsLoadingFiles(true)
        setFilesError(null)
      }

      try {
        const params = new URLSearchParams({
          folderId: currentFolderId,
          pageSize: '25',
        })
        if (debouncedSearch) {
          params.set('q', debouncedSearch)
        }
        if (selectedFormat !== 'all') {
          params.set('mimeType', selectedFormat)
        }
        if (opts?.pageToken) {
          params.set('pageToken', opts.pageToken)
        }

        const res = await fetch(`/api/admin/gdrive/files?${params.toString()}`, {
          method: 'GET',
          cache: 'no-store',
        })
        const data = await res.json()
        if (isStale()) return

        if (!res.ok) {
          throw new Error(data.error || 'Impossible de charger les fichiers Google Drive.')
        }

        if (data.connected === false) {
          setDriveStatus((prev) =>
            prev
              ? {
                  ...prev,
                  connected: false,
                  reauthRequired: Boolean(data.reauthRequired),
                  message: data.message,
                }
              : prev
          )
          setFiles([])
          setNextPageToken(undefined)
          return
        }

        const incoming: DriveApiFile[] = Array.isArray(data.files) ? data.files : []
        setFiles((prev) => (append ? [...prev, ...incoming] : incoming))
        setNextPageToken(data.nextPageToken || undefined)
      } catch (err) {
        if (isStale()) return
        const msg = err instanceof Error ? err.message : 'Erreur lors du chargement Google Drive.'
        setFilesError(msg)
      } finally {
        if (!isStale()) {
          setIsLoadingFiles(false)
          setIsLoadingMore(false)
        }
      }
    },
    [driveStatus?.configured, driveStatus?.connected, currentFolderId, debouncedSearch, selectedFormat]
  )

  useEffect(() => {
    if (driveStatus?.configured && driveStatus?.connected) {
      fetchDriveFiles()
    }
  }, [driveStatus?.configured, driveStatus?.connected, fetchDriveFiles])

  const handleConnectOAuth = () => {
    const returnTo = typeof window !== 'undefined' ? window.location.pathname : '/fr/resources'
    window.location.href = `/api/admin/gdrive/auth?returnTo=${encodeURIComponent(returnTo)}`
  }

  const handleDisconnect = async () => {
    setIsDisconnecting(true)
    try {
      const res = await fetch('/api/admin/gdrive/auth', {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Échec de la déconnexion Google Drive.')
      }

      setFiles([])
      setNextPageToken(undefined)
      setSelectedFileMap({})
      setBreadcrumbs([{ id: 'root', name: 'Mon Drive' }])
      setSearchInput('')
      setDebouncedSearch('')
      setDriveStatus((prev) =>
        prev
          ? {
              ...prev,
              connected: false,
              googleEmail: undefined,
              googleName: undefined,
              reauthRequired: false,
              message: undefined,
            }
          : prev
      )
      toast.success('Compte Google Drive déconnecté.', {
        description: 'Vous pouvez maintenant connecter un autre compte Google.',
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la déconnexion.')
    } finally {
      setIsDisconnecting(false)
    }
  }

  const handleCopyRedirectUri = async () => {
    if (!driveStatus?.redirectUri) return
    try {
      await navigator.clipboard.writeText(driveStatus.redirectUri)
      setCopiedUri(true)
      toast.success('URI de redirection copiée dans le presse-papiers.')
      setTimeout(() => setCopiedUri(false), 2000)
    } catch {
      toast.error('Impossible de copier automatiquement. Copiez l’URI manuellement.')
    }
  }

  const handleOpenFolder = (folder: DriveApiFile) => {
    setSearchInput('')
    setDebouncedSearch('')
    setBreadcrumbs((prev) => {
      const existingIdx = prev.findIndex((b) => b.id === folder.id)
      if (existingIdx !== -1) {
        return prev.slice(0, existingIdx + 1)
      }
      return [...prev, { id: folder.id, name: folder.name }]
    })
  }

  const handleNavigateBreadcrumb = (index: number) => {
    setSearchInput('')
    setDebouncedSearch('')
    setBreadcrumbs((prev) => prev.slice(0, index + 1))
  }

  const importableFiles = files.filter(
    (f) => !f.isFolder && f.mimeType !== GOOGLE_FOLDER_MIME_TYPE
  )
  const selectedFileIds = Object.keys(selectedFileMap)

  const toggleSelectFile = (file: DriveApiFile) => {
    if (file.isFolder || file.mimeType === GOOGLE_FOLDER_MIME_TYPE) return
    setSelectedFileMap((prev) => {
      const next = { ...prev }
      if (next[file.id]) {
        delete next[file.id]
      } else {
        next[file.id] = file
      }
      return next
    })
  }

  const allVisibleSelected =
    importableFiles.length > 0 && importableFiles.every((f) => Boolean(selectedFileMap[f.id]))

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedFileMap((prev) => {
        const next = { ...prev }
        for (const f of importableFiles) {
          delete next[f.id]
        }
        return next
      })
    } else {
      setSelectedFileMap((prev) => {
        const next = { ...prev }
        for (const f of importableFiles) {
          next[f.id] = f
        }
        return next
      })
    }
  }

  const handleStartImport = async () => {
    const selectedFiles = Object.values(selectedFileMap)
    if (selectedFiles.length === 0) {
      toast.error('Veuillez sélectionner au moins un fichier Google Drive.')
      return
    }

    if (importMode === 'copy' && driveStatus && driveStatus.storageCopyConfigured === false) {
      toast.error(
        'Le mode Copie nécessite SUPABASE_SERVICE_ROLE_KEY sur le serveur. Utilisez le mode Lien externe ou configurez la clé.'
      )
      return
    }

    setIsImporting(true)
    setImportProgress(20)
    setImportErrors([])

    try {
      const selectedCategory = categories.find((c) => c.id === targetCategoryValue)
      const categoryId =
        selectedCategory && UUID_REGEX.test(selectedCategory.id) ? selectedCategory.id : null
      const categorySlug = selectedCategory && !categoryId ? selectedCategory.slug : null

      const payload = {
        mode: importMode,
        files: selectedFiles.map((file) => ({
          id: file.id,
          name: file.name,
          title: file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim() || file.name,
          mimeType: file.mimeType,
          size: file.size ?? null,
          webViewLink: file.webViewLink,
          webContentLink: file.webContentLink,
          category_id: categoryId,
          category_slug: categorySlug,
          status: publishStatus,
          tags: ['Google Drive'],
        })),
      }

      setImportProgress(55)
      const res = await fetch('/api/admin/gdrive/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      setImportProgress(100)

      if (!res.ok) {
        const failedDetails: string[] = Array.isArray(data.results)
          ? data.results
              .filter((r: { success: boolean; error?: string }) => !r.success && r.error)
              .map((r: { error: string }) => r.error)
          : []
        if (failedDetails.length > 0) {
          setImportErrors(failedDetails)
        }
        throw new Error(data.error || 'Échec de l’importation depuis Google Drive.')
      }

      const importedCount: number = data.imported || 0
      const failedCount: number = data.failed || 0
      const createdDocs: Document[] = Array.isArray(data.documents) ? data.documents : []

      if (failedCount > 0 && Array.isArray(data.results)) {
        const errs = data.results
          .filter((r: { success: boolean; error?: string }) => !r.success && r.error)
          .map((r: { error: string }) => r.error)
        setImportErrors(errs)
      }

      if (importedCount > 0) {
        toast.success(`${importedCount} fichier(s) importé(s) depuis Google Drive !`, {
          description:
            importMode === 'copy'
              ? 'Copiés dans Supabase Storage et enregistrés dans la bibliothèque.'
              : 'Enregistrés comme liens externes vérifiés Google Drive.',
        })
        setSelectedFileMap({})
        if (onImportSuccess) {
          onImportSuccess(createdDocs)
        }
        if (failedCount === 0 && onClose) {
          onClose()
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de l’importation.')
    } finally {
      setIsImporting(false)
      setTimeout(() => setImportProgress(0), 600)
    }
  }

  // 1. Loading status
  if (statusLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 p-10 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-sky-400" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-300">
          Vérification de votre connexion Google Drive...
        </p>
      </div>
    )
  }

  // 2. Status check error (e.g., 401/403 or network error)
  if (statusError || !driveStatus) {
    return (
      <div className="rounded-xl border border-red-800/70 bg-red-950/30 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-red-200">
              Impossible de vérifier l&apos;intégration Google Drive
            </h3>
            <p className="text-xs text-red-300/90">
              {statusError || 'Une erreur est survenue lors de la communication avec le serveur.'}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          {onClose && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white"
            >
              Fermer
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={fetchDriveStatus}
            className="bg-sky-600 hover:bg-sky-500 text-white"
          >
            <RefreshCw className="me-2 h-4 w-4" aria-hidden="true" /> Réessayer
          </Button>
        </div>
      </div>
    )
  }

  // 3. Server OAuth not configured (honest setup guide, never simulated)
  if (!driveStatus.configured) {
    const missing = driveStatus.missingEnvVars || ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']
    return (
      <div className="rounded-xl border border-amber-700/70 bg-slate-900/90 p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-950/80 border border-amber-700 text-amber-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">
              Configuration Google OAuth 2.0 requise sur le serveur
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              L&apos;importation Google Drive utilise une connexion OAuth 2.0 réelle par utilisateur.
              Ajoutez vos identifiants Google Cloud dans <code className="text-amber-300">.env.local</code> puis redémarrez le serveur.
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/80 p-4 text-xs">
          <div>
            <p className="font-semibold text-slate-200 mb-1.5">
              1. Variables d&apos;environnement manquantes :
            </p>
            <div className="flex flex-wrap gap-2">
              {missing.map((envName) => (
                <code
                  key={envName}
                  className="rounded bg-red-950/80 border border-red-800 px-2 py-1 text-red-200 font-mono"
                >
                  {envName}
                </code>
              ))}
            </div>
          </div>

          <div>
            <p className="font-semibold text-slate-200 mb-1.5">
              2. URI de redirection autorisée (Authorized redirect URI) à déclarer dans Google Cloud Console :
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sky-300 font-mono">
                {driveStatus.redirectUri}
              </code>
              <Button
                type="button"
                size="sm"
                onClick={handleCopyRedirectUri}
                className="bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 shrink-0"
              >
                {copiedUri ? (
                  <>
                    <Check className="me-1.5 h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Copier
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="text-slate-300 space-y-1 pt-1">
            <p className="font-semibold text-slate-200">3. Étapes Google Cloud Console :</p>
            <ol className="list-decimal list-inside space-y-1 text-slate-400">
              <li>Activez l&apos;API <span className="text-slate-200">Google Drive API</span> dans votre projet Google Cloud.</li>
              <li>Configurez l&apos;écran de consentement OAuth (scopes : <code className="text-slate-200">drive.readonly</code>, <code className="text-slate-200">openid</code>, <code className="text-slate-200">email</code>).</li>
              <li>Créez un ID client OAuth 2.0 de type <span className="text-slate-200">Application Web</span> avec l&apos;URI de redirection ci-dessus.</li>
              <li>Renseignez <code className="text-slate-200">GOOGLE_CLIENT_ID</code> et <code className="text-slate-200">GOOGLE_CLIENT_SECRET</code> dans <code className="text-slate-200">.env.local</code> et redémarrez Next.js.</li>
            </ol>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {onClose && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white"
            >
              Fermer
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={fetchDriveStatus}
            className="bg-sky-600 hover:bg-sky-500 text-white"
          >
            <RefreshCw className="me-2 h-4 w-4" aria-hidden="true" /> Vérifier à nouveau
          </Button>
        </div>
      </div>
    )
  }

  // 4. Configured, not yet connected for this user
  if (!driveStatus.connected) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-950/60 border border-sky-700 text-sky-400">
          <Cloud className="h-8 w-8" aria-hidden="true" />
        </div>

        <div className="space-y-1.5 max-w-md">
          <h3 className="text-lg font-semibold text-white">
            Connectez votre compte Google Drive
          </h3>
          <p className="text-sm text-slate-300">
            Chaque administrateur connecte son propre compte Google (personnel ou Google Workspace)
            en lecture seule afin de parcourir et importer ses documents dans GeoRecherche.
          </p>
        </div>

        {driveStatus.message && (
          <div className="w-full max-w-md rounded-lg border border-amber-700/70 bg-amber-950/40 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2 text-start">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span>{driveStatus.message}</span>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>Accès strictement en lecture seule (drive.readonly) • Révocable à tout moment</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {onClose && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white"
            >
              Annuler
            </Button>
          )}
          <Button
            type="button"
            onClick={handleConnectOAuth}
            disabled={driveStatus.supabaseConfigured === false}
            className="bg-sky-600 hover:bg-sky-500 text-white font-semibold px-5"
          >
            <Cloud className="me-2 h-4 w-4" aria-hidden="true" />
            Connecter mon compte Google Drive
          </Button>
        </div>
      </div>
    )
  }

  // 5. Connected to the current user's Google Drive
  return (
    <div className="space-y-5">
      {/* Connected Account Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-800/70 bg-emerald-950/30 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-emerald-200 truncate">
              Connecté en tant que :{' '}
              <span className="font-semibold text-white">
                {driveStatus.googleEmail || driveStatus.googleName || 'Compte Google connecté'}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="outline" className="border-emerald-700 text-emerald-200 text-[10px]">
            Lecture seule
          </Badge>
          <Button
            type="button"
            size="sm"
            disabled={isDisconnecting}
            onClick={handleDisconnect}
            className="h-8 bg-slate-800 hover:bg-red-900/80 text-slate-100 hover:text-white border border-slate-600 hover:border-red-700 text-xs"
          >
            {isDisconnecting ? (
              <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            )}
            Changer de compte / Déconnecter
          </Button>
        </div>
      </div>

      {/* Folder Breadcrumbs + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
        <nav aria-label="Fil d'Ariane Google Drive" className="flex flex-wrap items-center gap-1 text-xs">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1
            return (
              <React.Fragment key={crumb.id}>
                {index > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => handleNavigateBreadcrumb(index)}
                  disabled={isLast && !debouncedSearch}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 transition-colors ${
                    isLast && !debouncedSearch
                      ? 'font-semibold text-white bg-slate-800'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  {index === 0 && <Home className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />}
                  <span className="max-w-[160px] truncate">{crumb.name}</span>
                </button>
              </React.Fragment>
            )
          })}
          {debouncedSearch && (
            <span className="ms-2 text-[11px] text-sky-300">
              • Recherche globale : « {debouncedSearch} »
            </span>
          )}
        </nav>

        <Button
          type="button"
          size="sm"
          disabled={isLoadingFiles}
          onClick={() => fetchDriveFiles()}
          className="h-7 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs"
        >
          <RefreshCw
            className={`me-1.5 h-3.5 w-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Actualiser
        </Button>
      </div>

      {/* Search & MIME Type Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search
            className="absolute start-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Rechercher un document dans Google Drive"
            placeholder="Rechercher dans votre Google Drive..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full rounded-md border border-slate-700 bg-slate-900/90 ps-10 pe-4 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div>
          <select
            aria-label="Filtrer par format Drive"
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value)}
            className="w-full rounded-md border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="all">Tous les formats autorisés</option>
            <option value="pdf">Fichiers PDF</option>
            <option value="document">Documents (Google Docs / Word)</option>
            <option value="presentation">Présentations (Slides / PPTX)</option>
            <option value="spreadsheet">Tableurs (Sheets / Excel)</option>
            <option value="image">Images (JPG / PNG)</option>
            <option value="zip">Archives ZIP</option>
          </select>
        </div>
      </div>

      {/* Selection Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSelectAllVisible}
            disabled={importableFiles.length === 0}
            className="flex items-center gap-2 text-xs font-medium text-slate-200 hover:text-sky-300 disabled:opacity-50"
          >
            {allVisibleSelected ? (
              <CheckSquare className="h-4 w-4 text-sky-400" aria-hidden="true" />
            ) : (
              <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />
            )}
            <span>
              {selectedFileIds.length === 0
                ? 'Tout sélectionner dans ce dossier'
                : `${selectedFileIds.length} fichier(s) sélectionné(s)`}
            </span>
          </button>
          {selectedFileIds.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedFileMap({})}
              className="text-xs text-slate-400 hover:text-slate-200 underline"
            >
              Effacer la sélection
            </button>
          )}
        </div>
        <span className="text-xs text-slate-400">
          {importableFiles.length} fichier(s) importable(s)
        </span>
      </div>

      {/* File & Folder Browser List */}
      <div className="max-h-64 overflow-y-auto space-y-2 pe-1">
        {isLoadingFiles ? (
          <div className="flex items-center justify-center rounded-lg border border-slate-800 p-8 text-xs text-slate-300 gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
            <span>Chargement des fichiers Google Drive...</span>
          </div>
        ) : filesError ? (
          <div className="rounded-lg border border-red-800/70 bg-red-950/30 p-4 text-xs text-red-200 flex items-center justify-between gap-3">
            <span>{filesError}</span>
            <Button
              type="button"
              size="sm"
              onClick={() => fetchDriveFiles()}
              className="bg-red-800 hover:bg-red-700 text-white text-xs shrink-0"
            >
              Réessayer
            </Button>
          </div>
        ) : files.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
            Aucun dossier ou fichier compatible trouvé dans cet emplacement.
          </div>
        ) : (
          <>
            {files.map((file) => {
              const isFolder = file.isFolder || file.mimeType === GOOGLE_FOLDER_MIME_TYPE
              const isSelected = Boolean(selectedFileMap[file.id])
              const numericSize = file.size ? Number.parseInt(file.size, 10) : NaN
              const workspaceLabel = getWorkspaceTypeLabel(file.mimeType)

              if (isFolder) {
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => handleOpenFolder(file)}
                    className="w-full flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-800 bg-slate-900/60 hover:border-amber-600/70 hover:bg-slate-900 text-start transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex-shrink-0 ms-1">{getFileIcon(file.mimeType)}</div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-100">{file.name}</p>
                        <p className="text-xs text-slate-400">
                          Dossier Google Drive
                          {file.modifiedTime
                            ? ` • Modifié le ${new Date(file.modifiedTime).toLocaleDateString('fr-FR')}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </button>
                )
              }

              return (
                <div
                  key={file.id}
                  onClick={() => toggleSelectFile(file)}
                  className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-sky-500 bg-sky-950/30'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      aria-label={`Sélectionner ${file.name}`}
                      className="p-1 text-slate-400"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleSelectFile(file)
                      }}
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-sky-400" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      )}
                    </button>
                    <div className="flex-shrink-0">{getFileIcon(file.mimeType)}</div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100">{file.name}</p>
                      <p className="text-xs text-slate-400" suppressHydrationWarning>
                        {Number.isFinite(numericSize)
                          ? formatBytes(numericSize)
                          : workspaceLabel || 'Fichier Drive'}
                        {file.modifiedTime
                          ? ` • Modifié le ${new Date(file.modifiedTime).toLocaleDateString('fr-FR')}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Ouvrir ${file.name} dans Google Drive`}
                        className="p-1.5 text-slate-300 hover:text-sky-400"
                        title="Ouvrir dans Google Drive"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              )
            })}

            {nextPageToken && (
              <div className="pt-2 flex justify-center">
                <Button
                  type="button"
                  size="sm"
                  disabled={isLoadingMore}
                  onClick={() => fetchDriveFiles({ pageToken: nextPageToken, append: true })}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 text-xs"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Chargement...
                    </>
                  ) : (
                    'Charger plus de fichiers'
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Import Configuration */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-4">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Paramètres d&apos;importation
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label
            htmlFor="gdrive-mode-external"
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
              importMode === 'external'
                ? 'border-sky-500 bg-sky-950/25'
                : 'border-slate-800 bg-slate-900/60'
            }`}
          >
            <input
              id="gdrive-mode-external"
              type="radio"
              name="importMode"
              value="external"
              checked={importMode === 'external'}
              onChange={() => setImportMode('external')}
              className="mt-1 text-sky-600 focus:ring-sky-500"
            />
            <div>
              <p className="text-sm font-medium text-slate-100">
                Enregistrer comme lien externe
              </p>
              <p className="text-xs text-slate-400">
                Recommandé. Référence directement votre fichier Google Drive sans consommer le
                stockage serveur.
              </p>
            </div>
          </label>

          <label
            htmlFor="gdrive-mode-copy"
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
              importMode === 'copy'
                ? 'border-sky-500 bg-sky-950/25'
                : 'border-slate-800 bg-slate-900/60'
            }`}
          >
            <input
              id="gdrive-mode-copy"
              type="radio"
              name="importMode"
              value="copy"
              checked={importMode === 'copy'}
              onChange={() => setImportMode('copy')}
              className="mt-1 text-sky-600 focus:ring-sky-500"
            />
            <div>
              <p className="text-sm font-medium text-slate-100">
                Importer dans GeoRecherche (Copie)
              </p>
              <p className="text-xs text-slate-400">
                Télécharge une copie physique dans Supabase Storage (bucket privé documents).
              </p>
              {driveStatus.storageCopyConfigured === false && (
                <p className="mt-1 text-[11px] text-amber-300">
                  Requiert SUPABASE_SERVICE_ROLE_KEY sur le serveur.
                </p>
              )}
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="gdrive-target-category" className="text-xs font-medium text-slate-200">
              Catégorie par défaut
            </label>
            <select
              id="gdrive-target-category"
              value={targetCategoryValue}
              onChange={(e) => setTargetCategoryValue(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">Aucune catégorie</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name_fr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="gdrive-status" className="text-xs font-medium text-slate-200">
              Statut de publication
            </label>
            <select
              id="gdrive-status"
              value={publishStatus}
              onChange={(e) => setPublishStatus(e.target.value as 'published' | 'draft')}
              className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="published">Publié immédiatement</option>
              <option value="draft">Brouillon</option>
            </select>
          </div>
        </div>

        {isImporting && (
          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-xs text-slate-300">
              <span>
                {importMode === 'copy'
                  ? 'Téléchargement et copie vers Supabase Storage...'
                  : 'Enregistrement des documents Google Drive...'}
              </span>
              <span>{importProgress}%</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
              <div
                className="bg-sky-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${importProgress}%` }}
              />
            </div>
          </div>
        )}

        {importErrors.length > 0 && (
          <div className="rounded-lg border border-red-800/70 bg-red-950/30 p-3 text-xs text-red-200 space-y-1">
            <p className="font-semibold">Erreurs d&apos;importation :</p>
            <ul className="list-disc list-inside space-y-0.5">
              {importErrors.slice(0, 5).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
          {onClose && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white"
            >
              Annuler
            </Button>
          )}
          <Button
            type="button"
            disabled={isImporting || selectedFileIds.length === 0}
            onClick={handleStartImport}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50"
            size="sm"
          >
            {isImporting ? (
              <>
                <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" /> Import en
                cours...
              </>
            ) : (
              <>
                <DownloadCloud className="me-2 h-4 w-4" aria-hidden="true" /> Importer{' '}
                {selectedFileIds.length > 0
                  ? `${selectedFileIds.length} fichier(s)`
                  : 'les fichiers sélectionnés'}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
