'use client'

import React, { useState } from 'react'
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
import { adminStore } from '@/lib/admin-data'
import { formatBytes, formatDate } from '@/lib/utils'
import { Document } from '@/types/database'

export default function AdminTrashPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const [trashItems, setTrashItems] = useState<Document[]>(() => adminStore.getTrash())
  const [search, setSearch] = useState('')

  const [docToDelete, setDocToDelete] = useState<Document | null>(null)
  const [isEmptyTrashOpen, setIsEmptyTrashOpen] = useState(false)

  const refreshTrash = () => {
    setTrashItems([...adminStore.getTrash()])
  }

  const handleRestore = (doc: Document) => {
    adminStore.restoreDocument(doc.id)
    refreshTrash()
    toast.success('Document restauré avec succès !', {
      description: `"${doc.title}" a été réintégré dans les ressources actives.`,
    })
  }

  const handlePermanentDelete = () => {
    if (!docToDelete) return
    adminStore.permanentDelete(docToDelete.id)
    refreshTrash()
    toast.success('Document supprimé définitivement', {
      description: `"${docToDelete.title}" a été effacé du système.`,
    })
    setDocToDelete(null)
  }

  const handleEmptyTrash = () => {
    const count = adminStore.emptyTrash()
    refreshTrash()
    setIsEmptyTrashOpen(false)
    toast.success('Corbeille vidée avec succès', {
      description: `${count} document(s) supprimé(s) définitivement.`,
    })
  }

  const filteredTrash = trashItems.filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      (item.title_ar && item.title_ar.toLowerCase().includes(search.toLowerCase()))
  )

  const categories = adminStore.getCategories()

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
              Documents désactivés ou supprimés temporairement. Vous pouvez les restaurer ou les purger.
            </p>
          </div>
        </div>

        {trashItems.length > 0 && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setIsEmptyTrashOpen(true)}
            className="w-full sm:w-auto bg-red-600 hover:bg-red-500 text-white text-xs min-h-[36px]"
          >
            <Trash2 className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Vider la corbeille
          </Button>
        )}
      </div>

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
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-slate-700 bg-slate-900/80 ps-10 pe-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-2">
          <span>{trashItems.length} élément(s) dans la corbeille</span>
        </div>
      </div>

      {filteredTrash.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800/80 text-slate-400 mb-3">
            <Archive className="h-8 w-8" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-slate-200">La corbeille est vide</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Aucun document supprimé. Lorsque vous supprimez une ressource, elle apparaît ici pour
            vous permettre de la restaurer à tout moment.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredTrash.map((item) => {
            const cat = categories.find((c) => c.id === item.category_id)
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
                        Archivé
                      </Badge>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-1">
                      {item.description || 'Aucune description'}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                      <span className="flex items-center gap-1">
                        <Layers className="h-3 w-3 text-sky-400" aria-hidden="true" />
                        {cat?.name_fr || 'Géosciences'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1" suppressHydrationWarning>
                        <Calendar className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        Supprimé le {formatDate(item.updated_at, locale)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-center flex-shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleRestore(item)}
                    className="min-h-[36px] border-slate-700 bg-slate-800/80 text-xs text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/30 hover:border-emerald-800"
                  >
                    <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Restaurer
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDocToDelete(item)}
                    className="min-h-[36px] text-xs text-red-400 hover:text-red-300 hover:bg-red-950/40"
                  >
                    <Trash2 className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Supprimer
                    définitivement
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {docToDelete && (
        <Dialog open={!!docToDelete} onOpenChange={() => setDocToDelete(null)}>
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
              <p className="text-[11px] text-slate-400 mt-1">Fichier : {docToDelete.file_name}</p>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDocToDelete(null)}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handlePermanentDelete}
                className="bg-red-600 hover:bg-red-500 text-white"
              >
                Supprimer pour toujours
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <Dialog open={isEmptyTrashOpen} onOpenChange={setIsEmptyTrashOpen}>
        <DialogContent className="dark max-w-md bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <div className="flex items-center gap-3 text-red-400 mb-2">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              <DialogTitle className="text-base font-bold text-white">
                Vider toute la corbeille ?
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-400">
              Vous allez supprimer définitivement l&apos;ensemble des {trashItems.length} documents
              présents dans la corbeille. Aucune récupération ne sera possible.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEmptyTrashOpen(false)}
              className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleEmptyTrash}
              className="bg-red-600 hover:bg-red-500 text-white"
            >
              Vider définitivement ({trashItems.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
