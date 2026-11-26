'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import {
  FolderPlus,
  Edit,
  Trash2,
  BookOpen,
  Compass,
  GraduationCap,
  Layers,
  Mountain,
  Pickaxe,
  Award,
  FileText,
  Map,
  Presentation,
  Footprints,
  MonitorPlay,
  AlertCircle,
  Folder,
  RefreshCw,
  Loader2,
  Flame,
  FlaskConical,
  Tent,
  MapPin,
  Cpu,
  Globe,
  CornerDownRight,
  Landmark,
  AlertTriangle,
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
import { DEDICATED_CATEGORY_ROUTES } from '@/lib/categories'
import { Category } from '@/types/database'

const ICON_OPTIONS = [
  { value: 'BookOpen', label: 'Livre (BookOpen)' },
  { value: 'Landmark', label: 'Monument / Patrimoine (Landmark)' },
  { value: 'Layers', label: 'Couches géologiques (Layers)' },
  { value: 'Mountain', label: 'Montagne / Relief (Mountain)' },
  { value: 'Pickaxe', label: 'Mines / Marteau (Pickaxe)' },
  { value: 'Map', label: 'Carte (Map)' },
  { value: 'MapPin', label: 'Repère SIG (MapPin)' },
  { value: 'GraduationCap', label: 'Diplôme (GraduationCap)' },
  { value: 'Compass', label: 'Boussole (Compass)' },
  { value: 'Presentation', label: 'Diaporama (Presentation)' },
  { value: 'Award', label: 'Distinction / Master (Award)' },
  { value: 'FlaskConical', label: 'Recherche (FlaskConical)' },
  { value: 'Tent', label: 'Terrain (Tent)' },
  { value: 'Footprints', label: 'Excursion terrain (Footprints)' },
  { value: 'MonitorPlay', label: 'Logiciels SIG (MonitorPlay)' },
  { value: 'Cpu', label: 'Télédétection / Calcul (Cpu)' },
  { value: 'Flame', label: 'Flamme / Culture (Flame)' },
  { value: 'Globe', label: 'Globe (Globe)' },
  { value: 'FileText', label: 'Document (FileText)' },
  { value: 'Folder', label: 'Dossier (Folder)' },
]

function slugifyCategory(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export default function AdminCategoriesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name_fr: '',
    name_ar: '',
    slug: '',
    description_fr: '',
    description_ar: '',
    icon: 'Folder',
    color: '#0284c7',
    parent_id: '',
    sort_order: 1,
    is_active: true,
  })

  const fetchCategories = useCallback(async (options?: { silent?: boolean }) => {
    if (options?.silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setErrorMessage(null)

    try {
      const res = await fetch('/api/categories?includeInactive=true', {
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))

      if (!res.ok || !json.success) {
        const msg =
          json.error ||
          (res.status === 401
            ? 'Session expirée. Veuillez vous reconnecter.'
            : res.status === 403
            ? 'Permissions administrateur requises.'
            : 'Impossible de charger les catégories depuis la base de données.')
        setErrorMessage(msg)
        toast.error(msg)
        return
      }

      const flatList = Array.isArray(json.flat)
        ? (json.flat as Category[])
        : Array.isArray(json.data)
        ? (json.data as Category[])
        : []
      setCategories(flatList)
    } catch {
      const msg = 'Erreur réseau : impossible de joindre le serveur de base de données.'
      setErrorMessage(msg)
      toast.error(msg)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const getLucideIcon = (iconName: string | null) => {
    switch (iconName) {
      case 'BookOpen':
        return <BookOpen className="h-5 w-5 text-sky-400" />
      case 'Landmark':
        return <Landmark className="h-5 w-5 text-amber-400" />
      case 'Compass':
        return <Compass className="h-5 w-5 text-teal-400" />
      case 'GraduationCap':
        return <GraduationCap className="h-5 w-5 text-emerald-400" />
      case 'Layers':
        return <Layers className="h-5 w-5 text-yellow-400" />
      case 'Mountain':
        return <Mountain className="h-5 w-5 text-orange-400" />
      case 'Pickaxe':
        return <Pickaxe className="h-5 w-5 text-amber-400" />
      case 'Award':
        return <Award className="h-5 w-5 text-purple-400" />
      case 'FileText':
        return <FileText className="h-5 w-5 text-fuchsia-400" />
      case 'Map':
        return <Map className="h-5 w-5 text-cyan-400" />
      case 'Presentation':
        return <Presentation className="h-5 w-5 text-amber-500" />
      case 'Footprints':
        return <Footprints className="h-5 w-5 text-lime-400" />
      case 'MonitorPlay':
        return <MonitorPlay className="h-5 w-5 text-blue-400" />
      case 'Flame':
        return <Flame className="h-5 w-5 text-red-400" />
      case 'FlaskConical':
        return <FlaskConical className="h-5 w-5 text-indigo-400" />
      case 'Tent':
        return <Tent className="h-5 w-5 text-amber-400" />
      case 'MapPin':
        return <MapPin className="h-5 w-5 text-emerald-400" />
      case 'Cpu':
        return <Cpu className="h-5 w-5 text-purple-400" />
      case 'Globe':
        return <Globe className="h-5 w-5 text-sky-400" />
      default:
        return <Folder className="h-5 w-5 text-sky-400" />
    }
  }

  const handleOpenAdd = () => {
    const rootCount = categories.filter((c) => !c.parent_id).length
    setFormData({
      name_fr: '',
      name_ar: '',
      slug: '',
      description_fr: '',
      description_ar: '',
      icon: 'BookOpen',
      color: '#0284c7',
      parent_id: '',
      sort_order: rootCount + 1,
      is_active: true,
    })
    setIsAddOpen(true)
  }

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat)
    setFormData({
      name_fr: cat.name_fr,
      name_ar: cat.name_ar || '',
      slug: cat.slug,
      description_fr: cat.description_fr || '',
      description_ar: cat.description_ar || '',
      icon: cat.icon || 'Folder',
      color: cat.color || '#0284c7',
      parent_id: cat.parent_id || '',
      sort_order: cat.sort_order ?? 0,
      is_active: cat.is_active ?? true,
    })
  }

  const handleSubmitAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanNameFr = formData.name_fr.trim()
    const autoSlug = slugifyCategory(formData.slug.trim() || cleanNameFr)

    if (!cleanNameFr) {
      toast.error('Le nom en français est obligatoire.')
      return
    }
    if (!autoSlug) {
      toast.error('Veuillez renseigner un identifiant slug valide (lettres latines, chiffres ou tirets).')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          name_fr: cleanNameFr,
          name_ar: formData.name_ar.trim() || cleanNameFr,
          slug: autoSlug,
          description_fr: formData.description_fr.trim() || null,
          description_ar: formData.description_ar.trim() || null,
          icon: formData.icon || 'Folder',
          color: formData.color || '#0284c7',
          parent_id: formData.parent_id || null,
          sort_order: Number(formData.sort_order) || 0,
          is_active: formData.is_active,
        }),
      })

      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error('Échec de la création', {
          description: json.error || `Erreur serveur (HTTP ${res.status})`,
        })
        return
      }

      setIsAddOpen(false)
      toast.success('Catégorie enregistrée dans la base de données !', {
        description: `"${json.data?.name_fr || cleanNameFr}" est désormais synchronisée sur le site public.`,
      })
      await fetchCategories({ silent: true })
      emitAdminDataChanged('categories')
    } catch {
      toast.error('Erreur réseau : impossible de créer la catégorie.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCategory) return

    const cleanNameFr = formData.name_fr.trim()
    const cleanSlug = slugifyCategory(formData.slug.trim() || cleanNameFr)

    if (!cleanNameFr) {
      toast.error('Le nom en français est obligatoire.')
      return
    }
    if (!cleanSlug) {
      toast.error('Le slug doit contenir uniquement des lettres latines, chiffres ou tirets.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          id: editingCategory.id,
          name_fr: cleanNameFr,
          name_ar: formData.name_ar.trim() || cleanNameFr,
          slug: cleanSlug,
          description_fr: formData.description_fr.trim() || null,
          description_ar: formData.description_ar.trim() || null,
          icon: formData.icon || 'Folder',
          color: formData.color || '#0284c7',
          parent_id: formData.parent_id || null,
          sort_order: Number(formData.sort_order) || 0,
          is_active: formData.is_active,
        }),
      })

      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error('Échec de la mise à jour', {
          description: json.error || `Erreur serveur (HTTP ${res.status})`,
        })
        return
      }

      setEditingCategory(null)
      toast.success('Catégorie mise à jour dans la base de données !', {
        description: 'Les modifications sont immédiatement visibles pour tous les utilisateurs.',
      })
      await fetchCategories({ silent: true })
      emitAdminDataChanged('categories')
    } catch {
      toast.error('Erreur réseau : impossible de mettre à jour la catégorie.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteCategory = async () => {
    if (!categoryToDelete) return

    setIsDeleting(true)
    try {
      const res = await fetch(`/api/categories?id=${encodeURIComponent(categoryToDelete.id)}`, {
        method: 'DELETE',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))

      if (!res.ok || !json.success) {
        toast.error('Suppression impossible', {
          description: json.error || `Erreur serveur (HTTP ${res.status})`,
        })
        return
      }

      setCategoryToDelete(null)
      toast.success('Catégorie supprimée de la base de données', {
        description: `"${categoryToDelete.name_fr}" a été retirée du site public.`,
      })
      await fetchCategories({ silent: true })
      emitAdminDataChanged('categories')
    } catch {
      toast.error('Erreur réseau : impossible de supprimer la catégorie.')
    } finally {
      setIsDeleting(false)
    }
  }

  const rootCategories = categories.filter((c) => !c.parent_id)
  const activeCount = categories.filter((c) => c.is_active).length

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-100">
            {isAr ? 'التصنيفات والشعب الجيوعلمية' : 'Catégories & Filières Géoscientifiques'}
          </h2>
          <p className="text-xs text-slate-400">
            {isLoading
              ? 'Synchronisation avec la base de données...'
              : `${categories.length} catégorie(s) enregistrée(s) (${activeCount} active(s), ${rootCategories.length} principale(s)) — synchronisées en temps réel avec le site public.`}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchCategories({ silent: true })}
            disabled={isRefreshing || isLoading}
            className="border-slate-700 bg-slate-800 text-xs text-slate-100 hover:bg-slate-700 hover:text-white h-9"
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
            className="flex-1 sm:flex-none bg-sky-600 hover:bg-sky-500 text-white text-xs h-9"
          >
            <FolderPlus className="me-2 h-4 w-4" aria-hidden="true" /> Ajouter une catégorie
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
            onClick={() => fetchCategories()}
            className="h-7 border-red-700 bg-red-900/60 text-xs text-red-100 hover:bg-red-800 hover:text-white"
          >
            Réessayer
          </Button>
        </div>
      )}

      {/* Categories Tree Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-xl border border-slate-800 bg-slate-900/40 animate-pulse"
            />
          ))}
        </div>
      ) : rootCategories.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center space-y-3">
          <Folder className="h-10 w-10 mx-auto text-slate-500" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-200">Aucune catégorie enregistrée</h3>
          <p className="text-xs text-slate-400">
            Ajoutez votre première catégorie pour organiser les ressources de GeoRecherche.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rootCategories.map((cat) => {
            const children = categories.filter((c) => c.parent_id === cat.id)

            return (
              <div
                key={cat.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-all shadow-sm ${
                  cat.is_active
                    ? 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    : 'border-slate-800/50 bg-slate-950/50 opacity-70'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: `${cat.color || '#0284c7'}15`,
                        borderColor: `${cat.color || '#0284c7'}40`,
                      }}
                    >
                      {getLucideIcon(cat.icon)}
                    </div>

                    <div className="flex items-center gap-1">
                      {!cat.is_active && (
                        <Badge
                          variant="outline"
                          className="border-amber-800 bg-amber-950/40 text-amber-400 text-[10px] me-1"
                        >
                          Masquée
                        </Badge>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEdit(cat)}
                        aria-label={`Modifier ${cat.name_fr}`}
                        className="h-8 w-8 text-slate-300 hover:bg-slate-800 hover:text-sky-400"
                      >
                        <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setCategoryToDelete(cat)}
                        aria-label={`Supprimer ${cat.name_fr}`}
                        className="h-8 w-8 text-slate-300 hover:bg-slate-800 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-100 text-sm line-clamp-1">{cat.name_fr}</h3>
                    <p className="text-xs text-slate-400 line-clamp-1" dir="rtl">
                      {cat.name_ar}
                    </p>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-2">
                    {cat.description_fr || 'Aucune description'}
                  </p>

                  {children.length > 0 && (
                    <div className="pt-2 space-y-1.5 border-t border-slate-800/60">
                      <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                        Sous-catégories ({children.length})
                      </span>
                      {children.map((child) => (
                        <div
                          key={child.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs border border-slate-800/70"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <CornerDownRight className="h-3 w-3 text-slate-500 shrink-0" aria-hidden="true" />
                            <span className="truncate text-slate-200">{child.name_fr}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[10px] text-slate-400">{child.document_count || 0}</span>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(child)}
                              aria-label={`Modifier ${child.name_fr}`}
                              className="p-1 text-slate-400 hover:text-sky-400"
                            >
                              <Edit className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setCategoryToDelete(child)}
                              aria-label={`Supprimer ${child.name_fr}`}
                              className="p-1 text-slate-400 hover:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-mono text-[11px]">{cat.slug}</span>
                  <Badge
                    variant="outline"
                    className="border-slate-700 bg-slate-950 text-slate-300 text-[10px]"
                  >
                    {cat.document_count || 0} doc(s)
                  </Badge>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add Category Modal */}
      <Dialog open={isAddOpen} onOpenChange={(open) => !isSubmitting && setIsAddOpen(open)}>
        <DialogContent className="dark max-w-lg bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white">
              Créer une nouvelle catégorie
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Enregistrée directement dans Supabase et synchronisée sur le site public.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitAdd} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">
                Nom en Français <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name_fr}
                onChange={(e) => {
                  const val = e.target.value
                  setFormData((prev) => ({
                    ...prev,
                    name_fr: val,
                    slug: prev.slug === '' || prev.slug === slugifyCategory(prev.name_fr) ? slugifyCategory(val) : prev.slug,
                  }))
                }}
                placeholder="Ex: Minéralogie et Cristallographie"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Nom en Arabe</label>
              <input
                type="text"
                dir="rtl"
                value={formData.name_ar}
                onChange={(e) => setFormData({ ...formData, name_ar: e.target.value })}
                placeholder="مثال: علم المعادن والبلورات"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">
                  Identifiant Slug <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="mineralogie-s3"
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Icône Lucide</label>
                <select
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Catégorie parente</label>
                <select
                  value={formData.parent_id}
                  onChange={(e) => setFormData({ ...formData, parent_id: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="">Aucune (principale)</option>
                  {rootCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_fr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Ordre</label>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={formData.sort_order}
                  onChange={(e) => setFormData({ ...formData, sort_order: Number(e.target.value) })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Couleur</label>
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-[38px] w-full rounded-md border border-slate-700 bg-slate-900 px-1 py-1 cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Description (Français)</label>
              <textarea
                rows={2}
                value={formData.description_fr}
                onChange={(e) => setFormData({ ...formData, description_fr: e.target.value })}
                placeholder="Description des enseignements associés..."
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Description (Arabe)</label>
              <textarea
                rows={2}
                dir="rtl"
                value={formData.description_ar}
                onChange={(e) => setFormData({ ...formData, description_ar: e.target.value })}
                placeholder="وصف التصنيف والموارد المرتبطة به..."
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="rounded border-slate-700 text-sky-600 focus:ring-sky-500"
              />
              Visible sur le site public (active)
            </label>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setIsAddOpen(false)}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="bg-sky-600 hover:bg-sky-500 text-white"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Enregistrement...
                  </>
                ) : (
                  'Créer la catégorie'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Category Modal */}
      {editingCategory && (() => {
        const editingHasChildren = categories.some((c) => c.parent_id === editingCategory.id)
        const isSystemCategory = Object.prototype.hasOwnProperty.call(
          DEDICATED_CATEGORY_ROUTES,
          editingCategory.slug
        )
        const slugChanged = slugifyCategory(formData.slug) !== editingCategory.slug
        const selectableParents = rootCategories.filter(
          (c) => c.id !== editingCategory.id && !c.parent_id
        )

        return (
        <Dialog
          open={!!editingCategory}
          onOpenChange={(open) => !isSubmitting && !open && setEditingCategory(null)}
        >
          <DialogContent className="dark max-w-lg max-h-[90vh] overflow-y-auto bg-slate-950 border-slate-800 text-slate-100">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-white">
                Modifier la catégorie
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Met à jour l&apos;enregistrement original dans la base de données sans créer de doublon.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmitEdit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Nom en Français</label>
                <input
                  type="text"
                  required
                  value={formData.name_fr}
                  onChange={(e) => setFormData({ ...formData, name_fr: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Nom en Arabe</label>
                <input
                  type="text"
                  dir="rtl"
                  value={formData.name_ar}
                  onChange={(e) => setFormData({ ...formData, name_ar: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Slug</label>
                  <input
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Icône</label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {isSystemCategory && slugChanged && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-800/70 bg-amber-950/30 px-3 py-2 text-[11px] text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Attention : <code className="font-mono text-amber-300">{editingCategory.slug}</code> est un
                    slug système lié à une page dédiée du site public. Sa modification peut interrompre le lien
                    public correspondant.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Parent</label>
                  <select
                    value={formData.parent_id}
                    disabled={editingHasChildren}
                    onChange={(e) => setFormData({ ...formData, parent_id: e.target.value })}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">Aucun (principale)</option>
                    {!editingHasChildren &&
                      selectableParents.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name_fr}
                        </option>
                      ))}
                  </select>
                  {editingHasChildren && (
                    <p className="text-[10px] text-slate-400">
                      Contient des sous-catégories (max 2 niveaux).
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Ordre</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={formData.sort_order}
                    onChange={(e) => setFormData({ ...formData, sort_order: Number(e.target.value) })}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Couleur</label>
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="h-[38px] w-full rounded-md border border-slate-700 bg-slate-900 px-1 py-1 cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Description (Français)</label>
                <textarea
                  rows={2}
                  value={formData.description_fr}
                  onChange={(e) => setFormData({ ...formData, description_fr: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Description (Arabe)</label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={formData.description_ar}
                  onChange={(e) => setFormData({ ...formData, description_ar: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded border-slate-700 text-sky-600 focus:ring-sky-500"
                />
                Visible sur le site public (active)
              </label>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => setEditingCategory(null)}
                  className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="bg-sky-600 hover:bg-sky-500 text-white"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Enregistrement...
                    </>
                  ) : (
                    'Enregistrer les modifications'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        )
      })()}

      {/* Delete Confirmation Modal */}
      {categoryToDelete && (
        <Dialog
          open={!!categoryToDelete}
          onOpenChange={(open) => !isDeleting && !open && setCategoryToDelete(null)}
        >
          <DialogContent className="dark max-w-md bg-slate-950 border-slate-800 text-slate-100">
            <DialogHeader>
              <div className="flex items-center gap-2 text-red-400 mb-1">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
                <DialogTitle className="text-base font-bold text-white">
                  Supprimer la catégorie ?
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-slate-400">
                Êtes-vous sûr de vouloir supprimer définitivement &quot;{categoryToDelete.name_fr}&quot; de la base de données ? Les documents actifs associés empêcheront la suppression s&apos;il en reste.
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="gap-2 sm:gap-0 mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={() => setCategoryToDelete(null)}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isDeleting}
                onClick={handleDeleteCategory}
                className="bg-red-600 hover:bg-red-500 text-white"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Suppression...
                  </>
                ) : (
                  'Confirmer la suppression'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
