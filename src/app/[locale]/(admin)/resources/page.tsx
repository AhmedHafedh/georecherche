'use client'

import React, { useState, useMemo, useCallback, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useParams, usePathname, useRouter } from 'next/navigation'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  SortingState,
} from '@tanstack/react-table'
import {
  Cloud,
  Upload,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  ExternalLink,
  ArrowUpDown,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { emitAdminDataChanged } from '@/lib/admin-data'
import { formatBytes, formatDate } from '@/lib/utils'
import { Category, Document, DocumentStatus, DocumentSource } from '@/types/database'

const FileUploader = dynamic(
  () => import('@/components/admin/FileUploader').then((m) => m.FileUploader),
  { ssr: false }
)
const GoogleDriveImporter = dynamic(
  () => import('@/components/admin/GoogleDriveImporter').then((m) => m.GoogleDriveImporter),
  { ssr: false }
)
const QuickEditModal = dynamic(
  () => import('@/components/admin/QuickEditModal').then((m) => m.QuickEditModal),
  { ssr: false }
)

const RESOURCES_PAGE_SIZE = 25

export default function AdminResourcesPage() {
  const params = useParams()
  const router = useRouter()
  const pathname = usePathname()
  const locale = (params?.locale as string) || 'fr'

  // Modals state
  const [isLocalUploadOpen, setIsLocalUploadOpen] = useState(false)
  const [isDriveImportOpen, setIsDriveImportOpen] = useState(false)
  const [editingDoc, setEditingDoc] = useState<Document | null>(null)

  // Filters & server pagination state
  const [searchFilter, setSearchFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [sorting, setSorting] = useState<SortingState>([])

  // Live DB data
  const [categories, setCategories] = useState<Category[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [busyDocId, setBusyDocId] = useState<string | null>(null)

  // Handle Google Drive OAuth callback query params (?gdrive=connected / ?gdrive_error=...)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    const gdriveStatus = sp.get('gdrive')
    const gdriveError = sp.get('gdrive_error')

    if (!gdriveStatus && !gdriveError) return

    if (gdriveStatus === 'connected') {
      toast.success('Compte Google Drive connecté avec succès !')
      setIsDriveImportOpen(true)
    } else if (gdriveError) {
      const errorMessages: Record<string, string> = {
        oauth_denied: "Autorisation Google Drive annulée par l'utilisateur.",
        invalid_state: 'Session OAuth expirée ou invalide. Veuillez réessayer.',
        user_mismatch: 'Votre session GeoRecherche a changé pendant la connexion Google.',
        token_storage_failed: "Impossible d'enregistrer les jetons Google Drive dans Supabase.",
        supabase_not_configured: "Supabase n'est pas configuré sur le serveur.",
        no_code_provided: "Aucun code d'autorisation Google reçu.",
        oauth_failed: 'Erreur lors de la connexion à Google Drive. Vérifiez la configuration OAuth.',
      }
      toast.error(errorMessages[gdriveError] || 'Erreur lors de la connexion Google Drive.')
    }

    sp.delete('gdrive')
    sp.delete('gdrive_error')
    const remaining = sp.toString()
    const cleanTarget = remaining ? `${pathname}?${remaining}` : pathname
    router.replace(cleanTarget, { scroll: false })
  }, [pathname, router])

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/categories?includeInactive=true', { cache: 'no-store' })
      const json = await res.json().catch(() => ({}))
      if (res.ok && json.success) {
        const list = Array.isArray(json.flat)
          ? (json.flat as Category[])
          : Array.isArray(json.data)
          ? (json.data as Category[])
          : []
        setCategories(list)
      }
    } catch {
      // Non-blocking
    }
  }, [])

  const fetchDocuments = useCallback(
    async (options?: { silent?: boolean }) => {
      if (options?.silent) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setErrorMessage(null)

      try {
        const query = new URLSearchParams({
          limit: String(RESOURCES_PAGE_SIZE),
          page: String(page),
        })
        if (categoryFilter !== 'all') query.set('categoryId', categoryFilter)
        if (sourceFilter !== 'all') query.set('source', sourceFilter)
        if (statusFilter !== 'all') query.set('status', statusFilter)
        if (searchFilter.trim()) query.set('q', searchFilter.trim())

        const res = await fetch(`/api/documents?${query.toString()}`, { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || !json.success) {
          const msg = json.error || 'Impossible de charger les ressources depuis la base de données.'
          setErrorMessage(msg)
          toast.error(msg)
          return
        }

        const list = Array.isArray(json.data) ? (json.data as Document[]) : []
        const total = Number(json.pagination?.total ?? json.total ?? list.length)
        const pages = Math.max(
          1,
          Number(
            json.pagination?.totalPages ??
              json.totalPages ??
              Math.ceil(total / RESOURCES_PAGE_SIZE)
          )
        )
        setDocuments(list)
        setTotalCount(total)
        setTotalPages(pages)
        if (page > pages) {
          setPage(pages)
        }
      } catch {
        const msg = 'Erreur réseau lors du chargement des ressources.'
        setErrorMessage(msg)
        toast.error(msg)
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [page, categoryFilter, sourceFilter, statusFilter, searchFilter]
  )

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDocuments()
    }, searchFilter ? 250 : 0)
    return () => clearTimeout(timer)
  }, [fetchDocuments, searchFilter])

  const handleToggleStatus = useCallback(
    async (doc: Document) => {
      const nextStatus: DocumentStatus = doc.status === 'published' ? 'draft' : 'published'
      setBusyDocId(doc.id)
      try {
        const res = await fetch(`/api/documents/${encodeURIComponent(doc.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ status: nextStatus }),
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok || !json.success) {
          toast.error(json.error || 'Impossible de modifier le statut du document.')
          return
        }
        toast.success(
          nextStatus === 'published' ? 'Document publié en ligne' : 'Document passé en brouillon',
          { description: doc.title }
        )
        await fetchDocuments({ silent: true })
        emitAdminDataChanged('documents')
      } catch {
        toast.error('Erreur réseau lors du changement de statut.')
      } finally {
        setBusyDocId(null)
      }
    },
    [fetchDocuments]
  )

  const handleSoftDelete = useCallback(
    async (doc: Document) => {
      setBusyDocId(doc.id)
      try {
        const res = await fetch(`/api/documents/${encodeURIComponent(doc.id)}`, {
          method: 'DELETE',
          cache: 'no-store',
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok || !json.success) {
          toast.error(json.error || 'Impossible de déplacer le document dans la corbeille.')
          return
        }
        toast.success('Document déplacé dans la corbeille', {
          description: `"${doc.title}" peut être restauré depuis la Corbeille.`,
        })
        await fetchDocuments({ silent: true })
        emitAdminDataChanged('documents')
      } catch {
        toast.error('Erreur réseau lors de la suppression.')
      } finally {
        setBusyDocId(null)
      }
    },
    [fetchDocuments]
  )

  const getFormatBadge = (doc: Document) => {
    const type = doc.file_type || ''
    if (type.includes('pdf')) return <Badge variant="pdf" className="text-[10px]">PDF</Badge>
    if (type.includes('presentation') || type.includes('powerpoint'))
      return <Badge variant="ppt" className="text-[10px]">PPTX</Badge>
    if (type.includes('spreadsheet') || type.includes('excel'))
      return <Badge variant="xls" className="text-[10px]">XLSX</Badge>
    if (type.includes('image')) return <Badge variant="mineral" className="text-[10px]">IMAGE</Badge>
    return <Badge variant="outline" className="text-[10px]">DOC</Badge>
  }

  const getSourceBadge = (source: DocumentSource) => {
    switch (source) {
      case 'gdrive':
        return (
          <Badge className="bg-emerald-950/70 border-emerald-800 text-emerald-400 text-[10px] gap-1">
            <Cloud className="h-3 w-3" aria-hidden="true" /> Google Drive
          </Badge>
        )
      case 'local':
        return (
          <Badge className="bg-sky-950/70 border-sky-800 text-sky-400 text-[10px] gap-1">
            <Upload className="h-3 w-3" aria-hidden="true" /> Ordinateur
          </Badge>
        )
      case 'external':
        return (
          <Badge className="bg-amber-950/70 border-amber-800 text-amber-400 text-[10px] gap-1">
            <ExternalLink className="h-3 w-3" aria-hidden="true" /> Lien externe
          </Badge>
        )
    }
  }

  const columns = useMemo<ColumnDef<Document, unknown>[]>(
    () => [
      {
        accessorKey: 'title',
        header: ({ column }) => (
          <button
            type="button"
            className="flex items-center gap-1 font-semibold text-slate-300 hover:text-white"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Titre de la ressource
            <ArrowUpDown className="h-3 w-3 ms-1" aria-hidden="true" />
          </button>
        ),
        cell: ({ row }) => {
          const doc = row.original
          const category = doc.category || categories.find((c) => c.id === doc.category_id)
          return (
            <div className="space-y-1 max-w-sm">
              <p className="font-semibold text-slate-100 line-clamp-1">{doc.title}</p>
              {doc.title_ar && (
                <p className="text-[11px] text-slate-400 line-clamp-1" dir="rtl">
                  {doc.title_ar}
                </p>
              )}
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <span className="text-sky-400">{category?.name_fr || 'Sans catégorie'}</span>
                {doc.is_featured && (
                  <Badge
                    variant="outline"
                    className="text-[9px] border-amber-800 text-amber-400 bg-amber-950/30"
                  >
                    Vedette
                  </Badge>
                )}
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'category_id',
        header: 'Catégorie',
        cell: ({ row }) => {
          const cat = row.original.category || categories.find((c) => c.id === row.original.category_id)
          return (
            <span className="text-xs text-slate-300 font-medium">
              {cat?.name_fr || 'Sans catégorie'}
            </span>
          )
        },
      },
      {
        accessorKey: 'file_type',
        header: 'Format',
        cell: ({ row }) => getFormatBadge(row.original),
      },
      {
        accessorKey: 'file_size',
        header: 'Taille',
        cell: ({ row }) => (
          <span className="text-xs text-slate-400">
            {row.original.file_size ? formatBytes(row.original.file_size) : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'source',
        header: 'Source',
        cell: ({ row }) => getSourceBadge(row.original.source),
      },
      {
        accessorKey: 'status',
        header: 'Statut',
        cell: ({ row }) => {
          const status = row.original.status
          const isBusy = busyDocId === row.original.id
          return (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleToggleStatus(row.original)}
              title="Cliquer pour changer le statut"
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium transition-all disabled:opacity-50 ${
                status === 'published'
                  ? 'border-emerald-800 bg-emerald-950/40 text-emerald-400'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {status === 'published' ? '● Publié' : status === 'draft' ? '○ Brouillon' : '○ Archivé'}
            </button>
          )
        },
      },
      {
        accessorKey: 'download_count',
        header: ({ column }) => (
          <button
            type="button"
            className="flex items-center gap-1 font-semibold text-slate-300 hover:text-white"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Téléch.
            <ArrowUpDown className="h-3 w-3 ms-1" aria-hidden="true" />
          </button>
        ),
        cell: ({ row }) => (
          <span className="text-xs font-semibold text-sky-400">{row.original.download_count}</span>
        ),
      },
      {
        accessorKey: 'created_at',
        header: "Date d'ajout",
        cell: ({ row }) => (
          <span className="text-xs text-slate-400" suppressHydrationWarning>
            {formatDate(row.original.created_at, locale)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const doc = row.original
          const isBusy = busyDocId === doc.id
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isBusy}
                  aria-label={`Actions pour ${doc.title}`}
                  className="h-8 w-8 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <MoreVertical className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="dark w-48 bg-slate-900 border-slate-800 text-slate-200"
              >
                <DropdownMenuLabel className="text-xs text-slate-400">Actions document</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-slate-800" />
                <DropdownMenuItem
                  onClick={() => setEditingDoc({ ...doc })}
                  className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800"
                >
                  <Edit className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" /> Modifier les détails
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleToggleStatus(doc)}
                  className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800"
                >
                  {doc.status === 'published' ? (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" /> Dépublier
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> Publier
                    </>
                  )}
                </DropdownMenuItem>
                {doc.gdrive_view_url && (
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800"
                  >
                    <a href={doc.gdrive_view_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /> Ouvrir dans Drive
                    </a>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="bg-slate-800" />
                <DropdownMenuItem
                  onClick={() => handleSoftDelete(doc)}
                  className="cursor-pointer text-xs text-red-400 flex items-center gap-2 hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-400" aria-hidden="true" /> Déplacer dans la corbeille
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    [categories, locale, busyDocId, handleToggleStatus, handleSoftDelete]
  )

  const table = useReactTable({
    data: documents,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    pageCount: totalPages,
  })

  return (
    <div className="space-y-6">
      {/* Action Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Ressources & Documents Académiques</h2>
          <p className="text-xs text-slate-400">
            {isLoading
              ? 'Chargement depuis la base de données...'
              : `${totalCount.toLocaleString('fr-FR')} ressource(s) active(s) enregistrée(s) dans Supabase.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              fetchCategories()
              fetchDocuments({ silent: true })
            }}
            disabled={isRefreshing || isLoading}
            className="border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white text-xs h-9"
          >
            <RefreshCw
              className={`me-1.5 h-3.5 w-3.5 ${isRefreshing || isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Actualiser
          </Button>
          <Button
            type="button"
            onClick={() => setIsLocalUploadOpen(true)}
            size="sm"
            className="flex-1 sm:flex-none bg-sky-600 hover:bg-sky-500 text-white text-xs h-9"
          >
            <Upload className="me-2 h-4 w-4" aria-hidden="true" /> Ajouter depuis l&apos;ordinateur
          </Button>
          <Button
            type="button"
            onClick={() => setIsDriveImportOpen(true)}
            size="sm"
            variant="outline"
            className="flex-1 sm:flex-none border-emerald-700/80 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50 text-xs h-9"
          >
            <Cloud className="me-2 h-4 w-4 text-emerald-400" aria-hidden="true" /> Importer Google Drive
          </Button>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-800/70 bg-red-950/40 px-4 py-3 text-xs text-red-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => fetchDocuments()}
            className="h-7 border-red-700 bg-red-900/60 text-xs text-red-100 hover:bg-red-800 hover:text-white"
          >
            Réessayer
          </Button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search
              className="absolute start-3 top-2.5 h-4 w-4 text-slate-500 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Rechercher par titre..."
              value={searchFilter}
              onChange={(e) => {
                setSearchFilter(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 ps-9 pe-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Toutes les catégories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_fr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Toutes les sources</option>
              <option value="local">Ordinateur local</option>
              <option value="gdrive">Google Drive</option>
              <option value="external">Lien externe</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Tous les statuts</option>
              <option value="published">Publiés uniquement</option>
              <option value="draft">Brouillons uniquement</option>
              <option value="archived">Archivés uniquement</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <span>
            {documents.length} affiché(s) sur {totalCount.toLocaleString('fr-FR')} document(s) trouvé(s)
          </span>
          {(searchFilter || categoryFilter !== 'all' || sourceFilter !== 'all' || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchFilter('')
                setCategoryFilter('all')
                setSourceFilter('all')
                setStatusFilter('all')
                setPage(1)
              }}
              className="text-sky-400 hover:underline"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      </div>

      {/* TanStack Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="py-3 px-4 font-semibold text-start">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
                      <span>Chargement des ressources depuis Supabase...</span>
                    </div>
                  </td>
                </tr>
              ) : table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-800/30 transition-colors">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="py-3 px-4">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="py-12 text-center text-slate-400">
                    Aucun document correspondant à vos critères de recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Server-side pagination controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-4 py-3 bg-slate-950/60">
          <div className="text-xs text-slate-400">
            Page {page} sur {totalPages} ({totalCount.toLocaleString('fr-FR')} document(s) au total)
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page <= 1 || isLoading}
              className="h-7 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Précédent
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages || isLoading}
              className="h-7 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Suivant
            </Button>
          </div>
        </div>
      </div>

      {/* Local Upload Modal */}
      <Dialog open={isLocalUploadOpen} onOpenChange={setIsLocalUploadOpen}>
        <DialogContent className="dark max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white">
              Téléverser des documents depuis l&apos;ordinateur
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Ajoutez des fichiers PDF, cours, diaporamas ou cartes haute résolution dans Supabase.
            </DialogDescription>
          </DialogHeader>
          <FileUploader
            categories={categories}
            onUploadSuccess={() => {
              fetchDocuments({ silent: true })
              emitAdminDataChanged('documents')
            }}
            onClose={() => setIsLocalUploadOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Google Drive Import Modal */}
      <Dialog open={isDriveImportOpen} onOpenChange={setIsDriveImportOpen}>
        <DialogContent className="dark max-w-3xl max-h-[90vh] overflow-y-auto bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Cloud className="h-5 w-5 text-emerald-400" aria-hidden="true" /> Importer depuis Google Drive
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Sélectionnez les cours et cartes à importer dans la base de données GeoRecherche.
            </DialogDescription>
          </DialogHeader>
          <GoogleDriveImporter
            categories={categories}
            onImportSuccess={() => {
              fetchDocuments({ silent: true })
              emitAdminDataChanged('documents')
            }}
            onClose={() => setIsDriveImportOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Quick Edit Modal */}
      <QuickEditModal
        document={editingDoc}
        isOpen={!!editingDoc}
        onClose={() => setEditingDoc(null)}
        onSuccess={() => {
          fetchDocuments({ silent: true })
          emitAdminDataChanged('documents')
          setEditingDoc(null)
        }}
        categories={categories}
      />
    </div>
  )
}
