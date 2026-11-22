'use client'

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import {
  FolderTree,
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
  CheckCircle2,
  AlertCircle,
  Folder,
  ArrowRight,
  Plus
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
import { Category } from '@/types/database'

export default function AdminCategoriesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isRtl = locale === 'ar'
  const [categories, setCategories] = useState<Category[]>(() => adminStore.getCategories())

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
  })

  const refreshCategories = () => {
    setCategories([...adminStore.getCategories()])
  }

  const getLucideIcon = (iconName: string | null) => {
    switch (iconName) {
      case 'BookOpen':
        return <BookOpen className="h-5 w-5 text-sky-400" />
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
      default:
        return <Folder className="h-5 w-5 text-sky-400" />
    }
  }

  const handleOpenAdd = () => {
    setFormData({
      name_fr: '',
      name_ar: '',
      slug: '',
      description_fr: '',
      description_ar: '',
      icon: 'BookOpen',
      color: '#0284c7',
      parent_id: '',
      sort_order: categories.length + 1,
    })
    setIsAddOpen(true)
  }

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat)
    setFormData({
      name_fr: cat.name_fr,
      name_ar: cat.name_ar,
      slug: cat.slug,
      description_fr: cat.description_fr || '',
      description_ar: cat.description_ar || '',
      icon: cat.icon || 'Folder',
      color: cat.color || '#0284c7',
      parent_id: cat.parent_id || '',
      sort_order: cat.sort_order,
    })
  }

  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const autoSlug =
      formData.slug ||
      formData.name_fr
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')

    adminStore.addCategory({
      name_fr: formData.name_fr,
      name_ar: formData.name_ar,
      slug: autoSlug,
      description_fr: formData.description_fr || null,
      description_ar: formData.description_ar || null,
      icon: formData.icon,
      color: formData.color,
      parent_id: formData.parent_id || null,
      sort_order: Number(formData.sort_order),
    })

    refreshCategories()
    setIsAddOpen(false)
    toast.success('Nouvelle catégorie créée avec succès !')
  }

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCategory) return

    adminStore.updateCategory(editingCategory.id, {
      name_fr: formData.name_fr,
      name_ar: formData.name_ar,
      slug: formData.slug,
      description_fr: formData.description_fr || null,
      description_ar: formData.description_ar || null,
      icon: formData.icon,
      color: formData.color,
      sort_order: Number(formData.sort_order),
    })

    refreshCategories()
    setEditingCategory(null)
    toast.success('Catégorie mise à jour avec succès !')
  }

  const handleDeleteCategory = () => {
    if (!categoryToDelete) return
    const res = adminStore.deleteCategory(categoryToDelete.id)
    if (!res.success) {
      toast.error('Suppression impossible', { description: res.message })
    } else {
      toast.success('Catégorie supprimée avec succès')
      refreshCategories()
    }
    setCategoryToDelete(null)
  }

  // Hierarchy grouping
  const rootCategories = categories.filter(c => !c.parent_id)

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Catégories & Filières Géoscientifiques</h2>
          <p className="text-xs text-slate-400">
            Arborescence des 13 catégories de ressources académiques de l'Université de Nouakchott.
          </p>
        </div>

        <Button
          onClick={handleOpenAdd}
          size="sm"
          className="bg-sky-600 hover:bg-sky-500 text-white text-xs h-9"
        >
          <FolderPlus className="mr-2 h-4 w-4" /> Ajouter une catégorie
        </Button>
      </div>

      {/* Categories Tree Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rootCategories.map(cat => {
          const children = categories.filter(c => c.parent_id === cat.id)

          return (
            <div
              key={cat.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-slate-700 transition-all shadow-sm"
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
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEdit(cat)}
                      className="h-7 w-7 text-slate-300 hover:bg-slate-800 hover:text-sky-400"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setCategoryToDelete(cat)}
                      className="h-7 w-7 text-slate-300 hover:bg-slate-800 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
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

      {/* Add Category Modal */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="dark max-w-lg bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white">
              Créer une nouvelle catégorie
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Configurez l'intitulé bilingue et l'identifiant de la nouvelle catégorie.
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
                onChange={e => setFormData({ ...formData, name_fr: e.target.value })}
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
                onChange={e => setFormData({ ...formData, name_ar: e.target.value })}
                placeholder="مثال: علم المعادن والبلورات"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Identifiant Slug</label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={e => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="mineralogie-s3"
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Icône Lucide</label>
                <select
                  value={formData.icon}
                  onChange={e => setFormData({ ...formData, icon: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="BookOpen">Livre (BookOpen)</option>
                  <option value="Layers">Couches géologiques (Layers)</option>
                  <option value="Mountain">Montagne / Relief (Mountain)</option>
                  <option value="Pickaxe">Mines / Marteau (Pickaxe)</option>
                  <option value="Map">Carte (Map)</option>
                  <option value="GraduationCap">Diplôme (GraduationCap)</option>
                  <option value="Compass">Boussole (Compass)</option>
                  <option value="Presentation">Diaporama (Presentation)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Description</label>
              <textarea
                rows={2}
                value={formData.description_fr}
                onChange={e => setFormData({ ...formData, description_fr: e.target.value })}
                placeholder="Description des enseignements associés..."
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAddOpen(false)}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </Button>
              <Button type="submit" size="sm" className="bg-sky-600 hover:bg-sky-500 text-white">
                Créer la catégorie
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Category Modal */}
      {editingCategory && (
        <Dialog open={!!editingCategory} onOpenChange={() => setEditingCategory(null)}>
          <DialogContent className="dark max-w-lg bg-slate-950 border-slate-800 text-slate-100">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-white">
                Modifier la catégorie
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Mise à jour des libellés et paramètres d'affichage.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmitEdit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Nom en Français</label>
                <input
                  type="text"
                  required
                  value={formData.name_fr}
                  onChange={e => setFormData({ ...formData, name_fr: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Nom en Arabe</label>
                <input
                  type="text"
                  dir="rtl"
                  value={formData.name_ar}
                  onChange={e => setFormData({ ...formData, name_ar: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Slug</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={e => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Icône</label>
                  <select
                    value={formData.icon}
                    onChange={e => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="BookOpen">Livre (BookOpen)</option>
                    <option value="Layers">Couches (Layers)</option>
                    <option value="Mountain">Montagne (Mountain)</option>
                    <option value="Pickaxe">Mines (Pickaxe)</option>
                    <option value="Map">Carte (Map)</option>
                    <option value="GraduationCap">Diplôme (GraduationCap)</option>
                    <option value="Compass">Boussole (Compass)</option>
                    <option value="Presentation">Diaporama (Presentation)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={formData.description_fr}
                  onChange={e => setFormData({ ...formData, description_fr: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingCategory(null)}
                  className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  Annuler
                </Button>
                <Button type="submit" size="sm" className="bg-sky-600 hover:bg-sky-500 text-white">
                  Enregistrer les modifications
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Modal */}
      {categoryToDelete && (
        <Dialog open={!!categoryToDelete} onOpenChange={() => setCategoryToDelete(null)}>
          <DialogContent className="dark max-w-md bg-slate-950 border-slate-800 text-slate-100">
            <DialogHeader>
              <div className="flex items-center gap-2 text-red-400 mb-1">
                <AlertCircle className="h-5 w-5" />
                <DialogTitle className="text-base font-bold text-white">
                  Supprimer la catégorie ?
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-slate-400">
                Êtes-vous sûr de vouloir supprimer "{categoryToDelete.name_fr}" ? Les documents associés empêcheront la suppression s'il en reste.
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="gap-2 sm:gap-0 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCategoryToDelete(null)}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteCategory}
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
