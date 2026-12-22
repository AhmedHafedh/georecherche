'use client'

import React, { useCallback, useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  FileText,
  Calendar,
  Layers,
  Search,
  Archive,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { emitAdminDataChanged } from '@/lib/admin-data'
import { formatBytes, formatDate } from '@/lib/utils'
import { Document } from '@/types/database'

const TRASH_PAGE_SIZE = 50

export default function AdminTrashPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const [trashItems, setTrashItems] = useState<Document[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [isEmptying, setIsEmptying] = useState(false)
  const [search, setSearch] = useState('')

  const [docToDelete, setDocToDelete] = useState<Document | null>(null)
  const [isEmptyTrashOpen, setIsEmptyTrashOpen] = useState(false)

  // A slow answer to an earlier filter must not replace the current list
  const latestRequestRef = useRef(0)

  const fetchTrash = useCallback(
    async (options?: { silent?: boolean }) => {
      const requestId = ++latestRequestRef.current
      const isStale = () => requestId !== latestRequestRef.current
      if (options?.silent) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setErrorMessage(null)

      try {
        const sp = new URLSearchParams({
          deletedOnly: 'true',
          page: String(page),
          limit: String(TRASH_PAGE_SIZE),
        })
        if (search.trim()) sp.set('q', search.trim())

        const res = await fetch(`/api/documents?${sp.toString()}`, { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))
        if (isStale()) return
        if (!res.ok || !json.success) {
          const msg = json.error || 'Impossible de charger la corbeille depuis la base de données.'
          setErrorMessage(msg)
          toast.error(msg)
          return
        }
        const list = Array.isArray(json.data) ? (json.data as Document[]) : []
        const total = Number(json.pagination?.total ?? json.total ?? list.length)
        const pages = Math.max(
          1,
          Number(json.pagination?.totalPages ?? json.totalPages ?? Math.ceil(total / TRASH_PAGE_SIZE))
        )
        setTrashItems(list)
        setTotalCount(total)
        setTotalPages(pages)
        if (page > pages) {
          setPage(pages)
        }
      } catch {
        if (isStale()) return
        const msg = 'Erreur réseau lors du chargement de la corbeille.'
        setErrorMessage(msg)
        toast.error(msg)
      } finally {
        if (!isStale()) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    },
    [page, search]
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTrash()
    }, search ? 250 : 0)
    return () => clearTimeout(timer)
  }, [fetchTrash, search])

  const handleRestore = async (doc: Document) => {
    setBusyId(doc.id)
    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(doc.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ is_deleted: false, deleted_at: null }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error(json.error || 'Impossible de restaurer le document.')
        return
      }
      toast.success('Document restauré avec succès !', {
        description: `"${doc.title}" a été réintégré dans les ressources actives.`,
      })
      await fetchTrash({ silent: true })
      emitAdminDataChanged('trash')
    } catch {
      toast.error('Erreur réseau lors de la restauration.')
    } finally {
      setBusyId(null)
    }
  }

  const handlePermanentDelete = async () => {
    if (!docToDelete) return
    setBusyId(docToDelete.id)
    try {
      const res = await fetch(
        `/api/documents/${encodeURIComponent(docToDelete.id)}?permanent=true`,
        {
          method: 'DELETE',
          cache: 'no-store',
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error(json.error || 'Impossible de supprimer définitivement le document.')
        return
      }
      toast.success('Document supprimé définitivement', {
        description: `"${docToDelete.title}" a été effacé de la base de données.`,
      })
      setDocToDelete(null)
      await fetchTrash({ silent: true })
      emitAdminDataChanged('trash')
    } catch {
      toast.error('Erreur réseau lors de la suppression définitive.')
    } finally {
      setBusyId(null)
    }
  }

  const handleEmptyTrash = async () => {
    setIsEmptying(true)
    try {
      const res = await fetch('/api/documents?emptyTrash=true', {
        method: 'DELETE',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error(json.error || 'Impossible de vider la corbeille.')
        return
      }
      setIsEmptyTrashOpen(false)
      toast.success('Corbeille vidée avec succès', {
        description: `${json.deletedCount ?? totalCount} document(s) supprimé(s) définitivement.`,
      })
      setPage(1)
      await fetchTrash({ silent: true })
      emitAdminDataChanged('trash')
    } catch {
      toast.error('Erreur réseau lors de la vidange de la corbeille.')
    } finally {
      setIsEmptying(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-red-900/30 bg-gradient-to-r from-red-950/20 via-slate-900 to-slate-900/90 p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-950/80 border border-red-800 text-red-400 shrink-0">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">Corbeille des Documents</h2>
            <p className="text-xs text-slate-400">
              Documents supprimés temporairement en base de données. Vous pouvez les restaurer ou les purger.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchTrash({ silent: true })}
            disabled={isRefreshing || isLoading}
            className="border-slate-700 bg-slate-800 text-xs text-slate-100 hover:bg-slate-700 hover:text-white min-h-[36px]"
          >
            <RefreshCw
              className={`me-1.5 h-3.5 w-3.5 ${isRefreshing || isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Actualiser
          </Button>
          {totalCount > 0 && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setIsEmptyTrashOpen(true)}
              className="flex-1 sm:flex-none bg-red-600 hover:bg-red-500 text-white text-xs min-h-[36px]"
            >
              <Trash2 className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Vider la corbeille
            </Button>
          )}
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
            onClick={() => fetchTrash()}
            className="h-7 border-red-700 bg-red-900/60 text-xs text-red-100 hover:bg-red-800 hover:text-white"
          >
            Réessayer
          </Button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-3">
        <div className="relative w-full sm:w-80">
          <Search
            className="absolute start-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Rechercher dans la corbeille"
            placeholder="Rechercher dans la corbeille..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-md border border-slate-700 bg-slate-900/80 ps-10 pe-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-2">
          <span>{totalCount.toLocaleString('fr-FR')} élément(s) dans la corbeille</span>
        </div>
      </div>

      {isLoading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
          <span>Chargement de la corbeille...</span>
        </div>
      ) : trashItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800/80 text-slate-400 mb-3">
            <Archive className="h-8 w-8" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-slate-200">
            {search.trim() ? 'Aucun document trouvé' : 'La corbeille est vide'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            {search.trim()
              ? 'Aucun document dans la corbeille ne correspond à votre recherche.'
              : 'Aucun document supprimé. Lorsque vous déplacez une ressource dans la corbeille, elle apparaît ici pour vous permettre de la restaurer à tout moment.'}
          </p>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 gap-3">
          {trashItems.map((item) => {
            const isBusy = busyId === item.id
            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition-all"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-950/40 border border-red-900/50 text-red-400 flex-shrink-0 mt-0.5">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-200 truncate">{item.title}</p>
                      <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                        {item.file_size ? formatBytes(item.file_size) : 'Taille inconnue'}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-amber-900 text-amber-400 bg-amber-950/30"
                      >
                        Corbeille
                      </Badge>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-1">
                      {item.description || 'Aucune description'}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                      <span className="flex items-center gap-1">
                        <Layers className="h-3 w-3 text-sky-400" aria-hidden="true" />
                        {item.category?.name_fr || 'Sans catégorie'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1" suppressHydrationWarning>
                        <Calendar className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        Supprimé le {formatDate(item.deleted_at || item.updated_at, locale)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-center flex-shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => handleRestore(item)}
                    className="min-h-[36px] border-slate-700 bg-slate-800/80 text-xs text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/30 hover:border-emerald-800"
                  >
                    <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Restaurer
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => setDocToDelete(item)}
                    className="min-h-[36px] text-xs text-red-400 hover:text-red-300 hover:bg-red-950/40"
                  >
                    <Trash2 className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Supprimer définitivement
                  </Button>
                </div>
              </div>
            )
          })}
        </div>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 px-4 py-3 bg-slate-950/60">
            <div className="text-xs text-slate-400">
              Page {page} sur {totalPages} ({totalCount.toLocaleString('fr-FR')} élément(s) au total)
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
        )}
        </>
      )}

      {docToDelete && (
        <Dialog open={!!docToDelete} onOpenChange={(open) => !busyId && !open && setDocToDelete(null)}>
          <DialogContent className="dark max-w-md bg-slate-950 border-slate-800 text-slate-100">
            <DialogHeader>
              <div className="flex items-center gap-3 text-red-400 mb-2">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                <DialogTitle className="text-base font-bold text-white">
                  Suppression irréversible
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-slate-400">
                Êtes-vous absolument certain de vouloir supprimer définitivement ce document ? Cette
                action ne pourra pas être annulée.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 my-2">
              <p className="text-xs font-semibold text-slate-200">{docToDelete.title}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Fichier : {docToDelete.file_name || '—'}
              </p>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!!busyId}
                onClick={() => setDocToDelete(null)}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={!!busyId}
                onClick={handlePermanentDelete}
                className="bg-red-600 hover:bg-red-500 text-white"
              >
                Supprimer pour toujours
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <Dialog open={isEmptyTrashOpen} onOpenChange={(open) => !isEmptying && setIsEmptyTrashOpen(open)}>
        <DialogContent className="dark max-w-md bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <div className="flex items-center gap-3 text-red-400 mb-2">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              <DialogTitle className="text-base font-bold text-white">
                Vider toute la corbeille ?
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-400">
              Vous allez supprimer définitivement l&apos;ensemble des {totalCount.toLocaleString('fr-FR')}{' '}
              document(s) présents dans la corbeille. Aucune récupération ne sera possible.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isEmptying}
              onClick={() => setIsEmptyTrashOpen(false)}
              className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isEmptying}
              onClick={handleEmptyTrash}
              className="bg-red-600 hover:bg-red-500 text-white"
            >
              {isEmptying
                ? 'Suppression...'
                : `Vider définitivement (${totalCount.toLocaleString('fr-FR')})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
