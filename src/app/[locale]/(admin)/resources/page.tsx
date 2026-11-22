'use client'

import React, { useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  SortingState,
} from '@tanstack/react-table'
import {
  Plus,
  Cloud,
  Upload,
  Search,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  ExternalLink,
  FileText,
  FileType,
  FileSpreadsheet,
  FileImage,
  ArrowUpDown,
  Download,
  FolderSync,
  Layers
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
import { adminStore } from '@/lib/admin-data'
import { formatBytes, formatDate } from '@/lib/utils'
import { Document, DocumentStatus, DocumentSource } from '@/types/database'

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

export default function AdminResourcesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isRtl = locale === 'ar'

  // Modals state
  const [isLocalUploadOpen, setIsLocalUploadOpen] = useState(false)
  const [isDriveImportOpen, setIsDriveImportOpen] = useState(false)
  const [editingDoc, setEditingDoc] = useState<Document | null>(null)

  // Filters state
  const [searchFilter, setSearchFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sorting, setSorting] = useState<SortingState>([])

  // Documents and Categories data
  const categories = adminStore.getCategories()
  const [documents, setDocuments] = useState<Document[]>(() => adminStore.getDocuments())

  const refreshDocuments = () => {
    setDocuments(adminStore.getDocuments())
  }

  // Filtered dataset
  const filteredData = useMemo(() => {
    return documents.filter(doc => {
      // Search
      const matchesSearch =
        searchFilter === '' ||
        doc.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
        (doc.title_ar && doc.title_ar.toLowerCase().includes(searchFilter.toLowerCase())) ||
        doc.tags.some(t => t.toLowerCase().includes(searchFilter.toLowerCase()))

      if (!matchesSearch) return false

      // Category
      if (categoryFilter !== 'all' && doc.category_id !== categoryFilter) {
        return false
      }

      // Source
      if (sourceFilter !== 'all' && doc.source !== sourceFilter) {
        return false
      }

      // Status
      if (statusFilter !== 'all' && doc.status !== statusFilter) {
        return false
      }

      return true
    })
  }, [documents, searchFilter, categoryFilter, sourceFilter, statusFilter])

  // Handlers
  const handleToggleStatus = (doc: Document) => {
    const nextStatus: DocumentStatus = doc.status === 'published' ? 'draft' : 'published'
    adminStore.updateDocument(doc.id, { status: nextStatus })
    refreshDocuments()
    toast.success(
      nextStatus === 'published' ? 'Document publié en ligne' : 'Document passé en brouillon',
      { description: doc.title }
    )
  }

  const handleSoftDelete = (doc: Document) => {
    adminStore.softDeleteDocument(doc.id)
    refreshDocuments()
    toast.success('Document déplacé dans la corbeille', {
      description: `"${doc.title}" peut être restauré depuis la Corbeille.`,
    })
  }

  const getFormatBadge = (doc: Document) => {
    const type = doc.file_type || ''
    if (type.includes('pdf')) return <Badge variant="pdf" className="text-[10px]">PDF</Badge>
    if (type.includes('presentation') || type.includes('powerpoint')) return <Badge variant="ppt" className="text-[10px]">PPTX</Badge>
    if (type.includes('spreadsheet') || type.includes('excel')) return <Badge variant="xls" className="text-[10px]">XLSX</Badge>
    if (type.includes('image')) return <Badge variant="mineral" className="text-[10px]">IMAGE</Badge>
    return <Badge variant="outline" className="text-[10px]">DOC</Badge>
  }

  const getSourceBadge = (source: DocumentSource) => {
    switch (source) {
      case 'gdrive':
        return (
          <Badge className="bg-emerald-950/70 border-emerald-800 text-emerald-400 text-[10px] gap-1">
            <Cloud className="h-3 w-3" /> Google Drive
          </Badge>
        )
      case 'local':
        return (
          <Badge className="bg-sky-950/70 border-sky-800 text-sky-400 text-[10px] gap-1">
            <Upload className="h-3 w-3" /> Ordinateur
          </Badge>
        )
      case 'external':
        return (
          <Badge className="bg-amber-950/70 border-amber-800 text-amber-400 text-[10px] gap-1">
            <ExternalLink className="h-3 w-3" /> Lien externe
          </Badge>
        )
    }
  }

  const columns = useMemo<ColumnDef<Document, any>[]>(
    () => [
      {
        accessorKey: 'title',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold text-slate-300 hover:text-white"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Titre de la ressource
            <ArrowUpDown className="h-3 w-3 ml-1" />
          </button>
        ),
        cell: ({ row }) => {
          const doc = row.original
          const category = categories.find(c => c.id === doc.category_id)
          return (
            <div className="space-y-1 max-w-sm">
              <p className="font-semibold text-slate-100 line-clamp-1">{doc.title}</p>
              {doc.title_ar && (
                <p className="text-[11px] text-slate-400 line-clamp-1" dir="rtl">
                  {doc.title_ar}
                </p>
              )}
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <span className="text-sky-400">{category?.name_fr || 'Géosciences'}</span>
                {doc.is_featured && (
                  <Badge variant="outline" className="text-[9px] border-amber-800 text-amber-400 bg-amber-950/30">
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
          const cat = categories.find(c => c.id === row.original.category_id)
          return (
            <span className="text-xs text-slate-300 font-medium">
              {cat?.name_fr ? cat.name_fr.split(':')[0] : 'Général'}
            </span>
          )
        },
      },
      {
        accessorKey: 'format',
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
          return (
            <Badge
              variant="outline"
              className={`text-[10px] cursor-pointer transition-all ${
                status === 'published'
                  ? 'border-emerald-800 bg-emerald-950/40 text-emerald-400'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
              onClick={() => handleToggleStatus(row.original)}
              title="Cliquer pour changer le statut"
            >
              {status === 'published' ? '● Publié' : '○ Brouillon'}
            </Badge>
          )
        },
      },
      {
        accessorKey: 'download_count',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold text-slate-300 hover:text-white"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Téléch.
            <ArrowUpDown className="h-3 w-3 ml-1" />
          </button>
        ),
        cell: ({ row }) => (
          <span className="text-xs font-semibold text-sky-400">
            {row.original.download_count}
          </span>
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Date d\'ajout',
        cell: ({ row }) => (
          <span className="text-xs text-slate-400">
            {formatDate(row.original.created_at, locale)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const doc = row.original
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-300 hover:bg-slate-800 hover:text-white">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="dark w-48 bg-slate-900 border-slate-800 text-slate-200">
                <DropdownMenuLabel className="text-xs text-slate-400">Actions document</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-slate-800" />
                <DropdownMenuItem
                  onClick={() => setEditingDoc({ ...doc })}
                  className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800"
                >
                  <Edit className="h-3.5 w-3.5 text-sky-400" /> Modifier les détails
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleToggleStatus(doc)}
                  className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800"
                >
                  {doc.status === 'published' ? (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-amber-400" /> Dépublier
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-400" /> Publier
                    </>
                  )}
                </DropdownMenuItem>
                {doc.gdrive_view_url && (
                  <DropdownMenuItem asChild className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800">
                    <a href={doc.gdrive_view_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" /> Ouvrir dans Drive
                    </a>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="bg-slate-800" />
                <DropdownMenuItem
                  onClick={() => handleSoftDelete(doc)}
                  className="cursor-pointer text-xs text-red-400 flex items-center gap-2 hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-400" /> Déplacer dans la corbeille
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    [categories, locale]
  )

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  })

  return (
    <div className="space-y-6">
      {/* Action Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Ressources & Documents Académiques</h2>
          <p className="text-xs text-slate-400">
            Gestion, indexation et publication des {documents.length} cours, cartes et manuels.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <Button
            onClick={() => setIsLocalUploadOpen(true)}
            size="sm"
            className="flex-1 sm:flex-none bg-sky-600 hover:bg-sky-500 text-white text-xs h-9"
          >
            <Upload className="mr-2 h-4 w-4" /> Ajouter depuis l'ordinateur
          </Button>

          <Button
            onClick={() => setIsDriveImportOpen(true)}
            size="sm"
            variant="outline"
            className="flex-1 sm:flex-none border-emerald-700/80 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50 text-xs h-9"
          >
            <Cloud className="mr-2 h-4 w-4 text-emerald-400" /> Importer Google Drive
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Rechercher par titre, tag..."
              value={searchFilter}
              onChange={e => setSearchFilter(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Category filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Toutes les catégories</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name_fr}
                </option>
              ))}
            </select>
          </div>

          {/* Source filter */}
          <div>
            <select
              value={sourceFilter}
              onChange={e => setSourceFilter(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Toutes les sources</option>
              <option value="local">Ordinateur local</option>
              <option value="gdrive">Google Drive</option>
              <option value="external">Lien externe</option>
            </select>
          </div>

          {/* Status filter */}
          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Tous les statuts</option>
              <option value="published">Publiés uniquement</option>
              <option value="draft">Brouillons uniquement</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <span>{filteredData.length} document(s) trouvé(s)</span>
          {(searchFilter || categoryFilter !== 'all' || sourceFilter !== 'all' || statusFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchFilter('')
                setCategoryFilter('all')
                setSourceFilter('all')
                setStatusFilter('all')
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
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id} className="py-3 px-4 font-semibold">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map(row => (
                  <tr key={row.id} className="hover:bg-slate-800/30 transition-colors">
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="py-3 px-4">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="py-12 text-center text-slate-500">
                    Aucun document correspondant à vos critères de recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3 bg-slate-950/60">
          <div className="text-xs text-slate-400">
            Page {table.getState().pagination.pageIndex + 1} sur {table.getPageCount() || 1}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-7 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-7 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Suivant
            </Button>
          </div>
        </div>
      </div>

      {/* Local Upload Modal */}
      <Dialog open={isLocalUploadOpen} onOpenChange={setIsLocalUploadOpen}>
        <DialogContent className="dark max-w-2xl bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white">
              Téléverser des documents depuis l'ordinateur
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Ajoutez des fichiers PDF, cours, diaporamas ou cartes haute résolution dans GeoRecherche.
            </DialogDescription>
          </DialogHeader>
          <FileUploader
            categories={categories}
            onUploadSuccess={() => {
              refreshDocuments()
            }}
            onClose={() => setIsLocalUploadOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Google Drive Import Modal */}
      <Dialog open={isDriveImportOpen} onOpenChange={setIsDriveImportOpen}>
        <DialogContent className="dark max-w-3xl bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Cloud className="h-5 w-5 text-emerald-400" /> Importer depuis Google Drive
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Sélectionnez les cours et cartes répertoriés dans le Google Drive de l'Université de Nouakchott.
            </DialogDescription>
          </DialogHeader>
          <GoogleDriveImporter
            categories={categories}
            onImportSuccess={() => {
              refreshDocuments()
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
          refreshDocuments()
          setEditingDoc(null)
        }}
        categories={categories}
      />
    </div>
  )
}
