'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import {
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Info,
  Calendar,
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
import { formatDate } from '@/lib/utils'
import { Announcement, NotificationType } from '@/types/database'

export default function AdminAnnouncementsPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null)
  const [annToDelete, setAnnToDelete] = useState<Announcement | null>(null)

  const [formData, setFormData] = useState({
    title_fr: '',
    title_ar: '',
    content_fr: '',
    content_ar: '',
    type: 'info' as NotificationType,
    is_active: true,
  })

  const fetchAnnouncements = useCallback(async (options?: { silent?: boolean }) => {
    if (options?.silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setErrorMessage(null)

    try {
      const res = await fetch('/api/announcements?all=true', { cache: 'no-store' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        const msg = json.error || 'Impossible de charger les annonces depuis la base de données.'
        setErrorMessage(msg)
        toast.error(msg)
        return
      }
      setAnnouncements(Array.isArray(json.data) ? (json.data as Announcement[]) : [])
    } catch {
      const msg = 'Erreur réseau lors du chargement des annonces.'
      setErrorMessage(msg)
      toast.error(msg)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchAnnouncements()
  }, [fetchAnnouncements])

  const handleOpenAdd = () => {
    setEditingAnn(null)
    setFormData({
      title_fr: '',
      title_ar: '',
      content_fr: '',
      content_ar: '',
      type: 'info',
      is_active: true,
    })
    setIsEditorOpen(true)
  }

  const handleOpenEdit = (ann: Announcement) => {
    setEditingAnn(ann)
    setFormData({
      title_fr: ann.title_fr,
      title_ar: ann.title_ar || '',
      content_fr: ann.content_fr,
      content_ar: ann.content_ar || '',
      type: ann.type,
      is_active: ann.is_active,
    })
    setIsEditorOpen(true)
  }

  const handleToggleActive = async (ann: Announcement) => {
    setBusyId(ann.id)
    try {
      const nextActive = !ann.is_active
      const res = await fetch('/api/announcements', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ id: ann.id, is_active: nextActive }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error(json.error || "Impossible de modifier l'état de l'annonce.")
        return
      }
      if (nextActive) {
        toast.success('Annonce publiée en ligne sur le site')
      } else {
        toast.warning('Annonce retirée du site (mise en brouillon)')
      }
      await fetchAnnouncements({ silent: true })
      emitAdminDataChanged('announcements')
    } catch {
      toast.error('Erreur réseau lors de la mise à jour.')
    } finally {
      setBusyId(null)
    }
  }

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const isEdit = !!editingAnn
      const res = await fetch('/api/announcements', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          ...(isEdit ? { id: editingAnn!.id } : {}),
          title_fr: formData.title_fr.trim(),
          title_ar: formData.title_ar.trim() || null,
          content_fr: formData.content_fr.trim(),
          content_ar: formData.content_ar.trim() || null,
          type: formData.type,
          is_active: formData.is_active,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error(json.error || "Impossible d'enregistrer l'annonce.")
        return
      }

      setIsEditorOpen(false)
      toast.success(isEdit ? 'Annonce mise à jour avec succès !' : 'Annonce créée avec succès !')
      await fetchAnnouncements({ silent: true })
      emitAdminDataChanged('announcements')
    } catch {
      toast.error("Erreur réseau lors de l'enregistrement de l'annonce.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteAnnouncement = async () => {
    if (!annToDelete) return
    setBusyId(annToDelete.id)
    try {
      const res = await fetch(`/api/announcements?id=${encodeURIComponent(annToDelete.id)}`, {
        method: 'DELETE',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error(json.error || "Impossible de supprimer l'annonce.")
        return
      }
      setAnnToDelete(null)
      toast.success('Annonce supprimée définitivement')
      await fetchAnnouncements({ silent: true })
      emitAdminDataChanged('announcements')
    } catch {
      toast.error('Erreur réseau lors de la suppression.')
    } finally {
      setBusyId(null)
    }
  }

  const getTypeBadge = (type: NotificationType) => {
    switch (type) {
      case 'info':
        return (
          <Badge className="bg-sky-950/80 text-sky-400 border-sky-800 text-[10px] gap-1">
            <Info className="h-3 w-3" aria-hidden="true" /> Information
          </Badge>
        )
      case 'success':
        return (
          <Badge className="bg-emerald-950/80 text-emerald-400 border-emerald-800 text-[10px] gap-1">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Pédagogie
          </Badge>
        )
      case 'warning':
        return (
          <Badge className="bg-amber-950/80 text-amber-400 border-amber-800 text-[10px] gap-1">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Important
          </Badge>
        )
      case 'error':
        return (
          <Badge className="bg-red-950/80 text-red-400 border-red-800 text-[10px] gap-1">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Urgent
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Annonces & Communications Académiques</h2>
          <p className="text-xs text-slate-400">
            Publiez des alertes, dates d&apos;examens, ateliers SIG et informations synchronisées sur l&apos;accueil.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchAnnouncements({ silent: true })}
            disabled={isRefreshing || isLoading}
            className="border-slate-700 bg-slate-800 text-xs text-slate-100 hover:bg-slate-700 hover:text-white min-h-[36px]"
          >
            <RefreshCw
              className={`me-1.5 h-3.5 w-3.5 ${isRefreshing || isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Actualiser
          </Button>
          <Button
            type="button"
            onClick={handleOpenAdd}
            size="sm"
            className="flex-1 sm:flex-none bg-sky-600 hover:bg-sky-500 text-white text-xs min-h-[36px]"
          >
            <Plus className="me-1.5 h-4 w-4" aria-hidden="true" /> Nouvelle annonce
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
            onClick={() => fetchAnnouncements()}
            className="h-7 border-red-700 bg-red-900/60 text-xs text-red-100 hover:bg-red-800 hover:text-white"
          >
            Réessayer
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-36 rounded-xl border border-slate-800 bg-slate-900/40 animate-pulse" />
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center text-sm text-slate-400">
          Aucune annonce enregistrée dans la base de données pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {announcements.map((ann) => {
            const isBusy = busyId === ann.id
            return (
              <div
                key={ann.id}
                className={`rounded-xl border p-5 transition-all shadow-sm ${
                  ann.is_active
                    ? 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                    : 'border-slate-800/40 bg-slate-950/40 opacity-75'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/60">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getTypeBadge(ann.type)}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleActive(ann)}
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-50 ${
                        ann.is_active
                          ? 'border-emerald-800 bg-emerald-950/40 text-emerald-400'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {ann.is_active ? '● Publiée en direct' : '○ Brouillon masqué'}
                    </button>
                    <span
                      className="text-[11px] text-slate-400 flex items-center gap-1"
                      suppressHydrationWarning
                    >
                      <Calendar className="h-3 w-3" aria-hidden="true" />{' '}
                      {formatDate(ann.created_at, locale)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleToggleActive(ann)}
                      className="min-h-[36px] text-xs border-slate-700 bg-slate-800/60 text-slate-200 hover:bg-slate-800 hover:text-white"
                    >
                      {ann.is_active ? 'Dépublier' : 'Publier'}
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy}
                      onClick={() => handleOpenEdit(ann)}
                      aria-label={`Modifier ${ann.title_fr}`}
                      className="h-9 w-9 text-slate-300 hover:bg-slate-800 hover:text-sky-400"
                    >
                      <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy}
                      onClick={() => setAnnToDelete(ann)}
                      aria-label={`Supprimer ${ann.title_fr}`}
                      className="h-9 w-9 text-slate-300 hover:bg-slate-800 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-slate-100">{ann.title_fr}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{ann.content_fr}</p>
                  </div>

                  <div className="space-y-1 md:border-s md:border-slate-800 md:ps-4" dir="rtl">
                    <h3 className="text-sm font-semibold text-slate-100">
                      {ann.title_ar || 'بدون عنوان بالعربية'}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {ann.content_ar || 'لا يوجد نص بالعربية'}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Editor Modal */}
      <Dialog open={isEditorOpen} onOpenChange={(open) => !isSaving && setIsEditorOpen(open)}>
        <DialogContent className="dark max-w-2xl bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white">
              {editingAnn ? "Modifier l'annonce" : 'Créer une nouvelle annonce'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Rédigez l&apos;annonce bilingue qui sera enregistrée dans Supabase et visible sur l&apos;accueil.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveAnnouncement} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="ann-title-fr" className="text-xs font-medium text-slate-300">
                  Titre (Français) <span className="text-red-400">*</span>
                </label>
                <input
                  id="ann-title-fr"
                  type="text"
                  required
                  value={formData.title_fr}
                  onChange={(e) => setFormData({ ...formData, title_fr: e.target.value })}
                  placeholder="Ex: Atelier QGIS ce samedi"
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ann-title-ar" className="text-xs font-medium text-slate-300">
                  العنوان (بالعربية)
                </label>
                <input
                  id="ann-title-ar"
                  type="text"
                  dir="rtl"
                  value={formData.title_ar}
                  onChange={(e) => setFormData({ ...formData, title_ar: e.target.value })}
                  placeholder="مثال: ورشة تدريبية على برنامج QGIS"
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="ann-content-fr" className="text-xs font-medium text-slate-300">
                  Contenu détaillé (Français) <span className="text-red-400">*</span>
                </label>
                <textarea
                  id="ann-content-fr"
                  rows={4}
                  required
                  value={formData.content_fr}
                  onChange={(e) => setFormData({ ...formData, content_fr: e.target.value })}
                  placeholder="Description complète, horaires, salle, etc."
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ann-content-ar" className="text-xs font-medium text-slate-300">
                  نص الإعلان (بالعربية)
                </label>
                <textarea
                  id="ann-content-ar"
                  rows={4}
                  dir="rtl"
                  value={formData.content_ar}
                  onChange={(e) => setFormData({ ...formData, content_ar: e.target.value })}
                  placeholder="التفاصيل، التوقيت، القاعة..."
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="ann-type" className="text-xs font-medium text-slate-300">
                  Type d&apos;annonce
                </label>
                <select
                  id="ann-type"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value as NotificationType })
                  }
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="info">Information générale</option>
                  <option value="success">Pédagogique / Nouveau cours</option>
                  <option value="warning">Important / Date limite</option>
                  <option value="error">Urgent / Alerte</option>
                </select>
              </div>

              <div className="flex items-center sm:pt-5">
                <label
                  htmlFor="ann-active"
                  className="flex items-center gap-2 cursor-pointer text-xs text-slate-300"
                >
                  <input
                    id="ann-active"
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded border-slate-700 text-sky-600 focus:ring-sky-500"
                  />
                  Publier immédiatement en ligne (visible par tous)
                </label>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={() => setIsEditorOpen(false)}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="bg-sky-600 hover:bg-sky-500 text-white"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Enregistrement...
                  </>
                ) : editingAnn ? (
                  'Enregistrer les modifications'
                ) : (
                  "Créer l'annonce"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      {annToDelete && (
        <Dialog open={!!annToDelete} onOpenChange={(open) => !busyId && !open && setAnnToDelete(null)}>
          <DialogContent className="dark max-w-md bg-slate-950 border-slate-800 text-slate-100">
            <DialogHeader>
              <div className="flex items-center gap-2 text-red-400 mb-1">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                <DialogTitle className="text-base font-bold text-white">
                  Supprimer l&apos;annonce ?
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-slate-400">
                Êtes-vous sûr de vouloir supprimer définitivement &quot;{annToDelete.title_fr}&quot; ?
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="gap-2 mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!!busyId}
                onClick={() => setAnnToDelete(null)}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={!!busyId}
                onClick={handleDeleteAnnouncement}
                className="bg-red-600 hover:bg-red-500 text-white"
              >
                Confirmer la suppression
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
