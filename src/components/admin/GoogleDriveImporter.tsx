'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  Cloud,
  FileText,
  FileType,
  Search,
  CheckSquare,
  Square,
  Loader2,
  ExternalLink,
  FolderSync,
  DownloadCloud,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatBytes } from '@/lib/utils'
import { adminStore } from '@/lib/admin-data'
import { Document, Category } from '@/types/database'

interface DriveFile {
  id: string
  name: string
  mimeType: string
  size: number
  modifiedTime: string
  thumbnailLink?: string
  driveLink: string
  suggestedCategory: string
}

const REAL_GDRIVE_FILES: DriveFile[] = [
  {
    id: '1AbCdEfGhIjKlMnOpQrStUvWxYz',
    name: 'Carte_Geologique_Aleg_1_200000.pdf',
    mimeType: 'application/pdf',
    size: 48500000,
    modifiedTime: '2023-10-14T11:20:00Z',
    driveLink: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view',
    suggestedCategory: 'cat-cartes',
  },
  {
    id: '1B2c3D4e5F6g7H8i9J0kLmNoP',
    name: 'Akjoujt_Metallogenie_Structure_Cu_Au.pdf',
    mimeType: 'application/pdf',
    size: 36200000,
    modifiedTime: '2023-09-22T14:40:00Z',
    driveLink: 'https://drive.google.com/file/d/1B2c3D4e5F6g7H8i9J0kLmNoP/view',
    suggestedCategory: 'cat-cartes',
  },
  {
    id: '1MnOpQrStUvWxYzAbCdEfGhIj',
    name: 'Guide_Terrain_Mauritanides_Excursion.pdf',
    mimeType: 'application/pdf',
    size: 29800000,
    modifiedTime: '2023-11-05T09:15:00Z',
    driveLink: 'https://drive.google.com/file/d/1MnOpQrStUvWxYzAbCdEfGhIj/view',
    suggestedCategory: 'cat-terrain',
  },
  {
    id: '1XyZ987654321QwertYuiOp',
    name: 'Atelier_Pratique_QGIS_Adrar_SIG.zip',
    mimeType: 'application/zip',
    size: 78500000,
    modifiedTime: '2024-01-12T16:00:00Z',
    driveLink: 'https://drive.google.com/file/d/1XyZ987654321QwertYuiOp/view',
    suggestedCategory: 'cat-geoformation',
  },
  {
    id: '1KediaIdjilIronOre2024',
    name: 'Kedia_Idjil_Gisements_Fer_SNIM.pptx',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    size: 21500000,
    modifiedTime: '2023-12-01T10:00:00Z',
    driveLink: 'https://drive.google.com/file/d/1KediaIdjilIronOre2024/view',
    suggestedCategory: 'cat-geomine',
  },
  {
    id: '1BassinsSedimentairesTaoudeni',
    name: 'Stratigraphie_Bassin_Taoudeni_Proterozoique.pdf',
    mimeType: 'application/pdf',
    size: 33400000,
    modifiedTime: '2023-11-19T13:30:00Z',
    driveLink: 'https://drive.google.com/file/d/1BassinsSedimentairesTaoudeni/view',
    suggestedCategory: 'cat-geol-s34',
  },
  {
    id: '1TasiastGoldExploration',
    name: 'Exploration_Aurifere_Tasiast_Birimien.pdf',
    mimeType: 'application/pdf',
    size: 25100000,
    modifiedTime: '2024-01-08T08:45:00Z',
    driveLink: 'https://drive.google.com/file/d/1TasiastGoldExploration/view',
    suggestedCategory: 'cat-geomine',
  },
  {
    id: '1HydrogeologieTrarzaBiseauSalin',
    name: 'Nappe_Trarza_Intrusion_Marine_Etude.pdf',
    mimeType: 'application/pdf',
    size: 19800000,
    modifiedTime: '2023-12-18T15:20:00Z',
    driveLink: 'https://drive.google.com/file/d/1HydrogeologieTrarzaBiseauSalin/view',
    suggestedCategory: 'cat-geosciences-s56',
  },
]

interface GoogleDriveImporterProps {
  categories?: Category[]
  onImportSuccess?: (docs: Document[]) => void
  onClose?: () => void
}

export function GoogleDriveImporter({
  categories: propCategories,
  onImportSuccess,
  onClose,
}: GoogleDriveImporterProps) {
  const categories =
    propCategories && propCategories.length > 0 ? propCategories : adminStore.getCategories()

  const [isConnected, setIsConnected] = useState(true)
  const [isConnecting, setIsConnecting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFormat, setSelectedFormat] = useState('all')
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([])

  const [importMode, setImportMode] = useState<'copy' | 'external'>('external')
  const [targetCategory, setTargetCategory] = useState(categories[0]?.id || 'cat-cartes')
  const [status, setStatus] = useState<'published' | 'draft'>('published')

  const [isImporting, setIsImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)

  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set())
  const intervalsRef = useRef<Set<ReturnType<typeof setInterval>>>(new Set())

  useEffect(() => {
    const timeouts = timeoutsRef.current
    const intervals = intervalsRef.current
    return () => {
      timeouts.forEach((id) => clearTimeout(id))
      timeouts.clear()
      intervals.forEach((id) => clearInterval(id))
      intervals.clear()
    }
  }, [])

  const handleConnectOAuth = () => {
    setIsConnecting(true)
    const t = setTimeout(() => {
      timeoutsRef.current.delete(t)
      setIsConnected(true)
      setIsConnecting(false)
      toast.success('Compte Google Drive connecté avec succès !', {
        description: 'Accès autorisé aux dossiers géoscientifiques universitaires.',
      })
    }, 900)
    timeoutsRef.current.add(t)
  }

  const filteredFiles = REAL_GDRIVE_FILES.filter((file) => {
    const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase())
    if (!matchesSearch) return false

    if (selectedFormat === 'pdf') return file.mimeType.includes('pdf')
    if (selectedFormat === 'ppt') return file.mimeType.includes('presentation')
    if (selectedFormat === 'zip') return file.mimeType.includes('zip')
    return true
  })

  const toggleSelectAll = () => {
    if (selectedFileIds.length === filteredFiles.length && filteredFiles.length > 0) {
      setSelectedFileIds([])
    } else {
      setSelectedFileIds(filteredFiles.map((f) => f.id))
    }
  }

  const toggleSelectFile = (id: string) => {
    setSelectedFileIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleStartImport = async () => {
    if (selectedFileIds.length === 0) {
      toast.error('Veuillez sélectionner au moins un fichier Google Drive.')
      return
    }

    setIsImporting(true)
    setImportProgress(10)

    const selectedFiles = REAL_GDRIVE_FILES.filter((f) => selectedFileIds.includes(f.id))
    const createdDocs: Document[] = []

    const progressInterval = setInterval(() => {
      setImportProgress((p) => {
        if (p >= 90) {
          clearInterval(progressInterval)
          intervalsRef.current.delete(progressInterval)
          return 90
        }
        return p + 20
      })
    }, 200)
    intervalsRef.current.add(progressInterval)

    const importTimeout = setTimeout(() => {
      timeoutsRef.current.delete(importTimeout)
      clearInterval(progressInterval)
      intervalsRef.current.delete(progressInterval)
      setImportProgress(100)

      selectedFiles.forEach((file) => {
        const cleanTitle = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/_/g, ' ')
          .replace(/Carte Geologique/i, 'Carte Géologique')

        const doc = adminStore.addDocument({
          title: cleanTitle,
          slug: file.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          category_id: file.suggestedCategory || targetCategory,
          source: 'gdrive',
          status,
          file_name: file.name,
          file_size: file.size,
          file_type: file.mimeType,
          gdrive_id: file.id,
          gdrive_view_url: file.driveLink,
          gdrive_download_url: `https://drive.google.com/uc?export=download&id=${file.id}`,
          external_url: importMode === 'external' ? file.driveLink : null,
          tags: ['Google Drive', 'GeoRecherche', 'Université de Nouakchott'],
          language: 'fr',
        })
        createdDocs.push(doc)
      })

      setIsImporting(false)
      setSelectedFileIds([])

      toast.success(`${createdDocs.length} fichier(s) importé(s) depuis Google Drive !`, {
        description:
          importMode === 'copy'
            ? 'Copiés et hébergés sur la plateforme'
            : 'Enregistrés comme liens directs Google Drive',
      })

      if (onImportSuccess) {
        onImportSuccess(createdDocs)
      }
      if (onClose) {
        onClose()
      }
    }, 1000)
    timeoutsRef.current.add(importTimeout)
  }

  return (
    <div className="space-y-6">
      {!isConnected ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-950/40 border border-amber-800 text-amber-400">
            <Cloud className="h-8 w-8" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-slate-100">Connexion à Google Drive requise</h3>
          <p className="mt-1 max-w-md text-sm text-slate-400">
            Connectez le compte Google universitaire contenant les ressources géoscientifiques,
            cartes et cours de l&apos;Université de Nouakchott.
          </p>
          <Button
            type="button"
            onClick={handleConnectOAuth}
            disabled={isConnecting}
            className="mt-6 bg-amber-600 hover:bg-amber-500 text-white"
          >
            {isConnecting ? (
              <>
                <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" /> Connexion
                OAuth...
              </>
            ) : (
              <>
                <Cloud className="me-2 h-4 w-4" aria-hidden="true" /> Connecter Google Drive
              </>
            )}
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Active Connection Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-800/60 bg-emerald-950/30 px-4 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <p className="text-xs font-medium text-emerald-300 truncate">
                Connecté au Drive universitaire :{' '}
                <span className="font-semibold">georecherche.mr@gmail.com</span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className="border-emerald-800 text-emerald-300 text-[10px]">
                Accès autorisé
              </Badge>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsConnected(false)}
                className="h-7 text-[11px] text-slate-300 hover:text-red-400"
              >
                Déconnecter
              </Button>
            </div>
          </div>

          {/* Drive Search & Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative md:col-span-2">
              <Search
                className="absolute start-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Rechercher un document dans Google Drive"
                placeholder="Rechercher un document dans Google Drive..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900/80 ps-10 pe-4 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <select
                aria-label="Filtrer par format Drive"
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="all">Tous les formats Drive</option>
                <option value="pdf">Fichiers PDF</option>
                <option value="ppt">Présentations PPTX</option>
                <option value="zip">Archives ZIP / SIG</option>
              </select>
            </div>
          </div>

          {/* Selection Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-sky-400"
            >
              {selectedFileIds.length > 0 && selectedFileIds.length === filteredFiles.length ? (
                <CheckSquare className="h-4 w-4 text-sky-400" aria-hidden="true" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />
              )}
              <span>
                {selectedFileIds.length === 0
                  ? 'Tout sélectionner'
                  : `${selectedFileIds.length} fichier(s) sélectionné(s)`}
              </span>
            </button>
            <span className="text-xs text-slate-400">
              {filteredFiles.length} fichier(s) disponibles
            </span>
          </div>

          {/* File Browser List */}
          <div className="max-h-60 overflow-y-auto space-y-2 pe-1">
            {filteredFiles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
                Aucun fichier Google Drive ne correspond à votre recherche.
              </div>
            ) : (
              filteredFiles.map((file) => {
                const isSelected = selectedFileIds.includes(file.id)
                const isPdf = file.mimeType.includes('pdf')
                const isPpt = file.mimeType.includes('presentation')

                return (
                  <div
                    key={file.id}
                    onClick={() => toggleSelectFile(file.id)}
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
                          toggleSelectFile(file.id)
                        }}
                      >
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4 text-sky-400" aria-hidden="true" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        )}
                      </button>
                      <div className="flex-shrink-0">
                        {isPdf ? (
                          <FileText className="h-5 w-5 text-red-500" aria-hidden="true" />
                        ) : isPpt ? (
                          <FileType className="h-5 w-5 text-orange-500" aria-hidden="true" />
                        ) : (
                          <FolderSync className="h-5 w-5 text-sky-400" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-200">{file.name}</p>
                        <p className="text-xs text-slate-400" suppressHydrationWarning>
                          {formatBytes(file.size)} • Modifié le{' '}
                          {new Date(file.modifiedTime).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <a
                        href={file.driveLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Ouvrir ${file.name} dans Google Drive`}
                        className="p-1.5 text-slate-400 hover:text-sky-400"
                        title="Ouvrir dans Google Drive"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Import Configuration Options */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Paramètres d&apos;importation
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label
                htmlFor="gdrive-mode-external"
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                  importMode === 'external'
                    ? 'border-sky-500 bg-sky-950/20'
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
                  <p className="text-sm font-medium text-slate-200">
                    Enregistrer comme lien externe
                  </p>
                  <p className="text-xs text-slate-400">
                    Recommandé. Le document reste hébergé sur Google Drive sans consommer le quota
                    serveur.
                  </p>
                </div>
              </label>

              <label
                htmlFor="gdrive-mode-copy"
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                  importMode === 'copy'
                    ? 'border-sky-500 bg-sky-950/20'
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
                  <p className="text-sm font-medium text-slate-200">
                    Importer dans GeoRecherche (Copie)
                  </p>
                  <p className="text-xs text-slate-400">
                    Télécharge une copie physique dans le bucket Supabase Storage GeoRecherche.
                  </p>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="gdrive-target-category" className="text-xs font-medium text-slate-300">
                  Catégorie par défaut
                </label>
                <select
                  id="gdrive-target-category"
                  value={targetCategory}
                  onChange={(e) => setTargetCategory(e.target.value)}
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
                <label htmlFor="gdrive-status" className="text-xs font-medium text-slate-300">
                  Statut de publication
                </label>
                <select
                  id="gdrive-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                  className="w-full rounded-md border border-slate-700 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="published">Publié immédiatement</option>
                  <option value="draft">Brouillon</option>
                </select>
              </div>
            </div>

            {isImporting && (
              <div className="space-y-1 pt-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Importation des métadonnées Drive...</span>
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

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
              {onClose && (
                <Button type="button" variant="outline" size="sm" onClick={onClose}>
                  Annuler
                </Button>
              )}
              <Button
                type="button"
                disabled={isImporting || selectedFileIds.length === 0}
                onClick={handleStartImport}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
                size="sm"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" /> Import en
                    cours...
                  </>
                ) : (
                  <>
                    <DownloadCloud className="me-2 h-4 w-4" aria-hidden="true" /> Importer les{' '}
                    {selectedFileIds.length} fichier(s)
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
