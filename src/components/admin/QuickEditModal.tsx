'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Edit3, CheckCircle2, Tag, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Document, DocumentStatus, Category } from '@/types/database'

interface QuickEditModalProps {
  document: Document | null
  isOpen: boolean
  onClose: () => void
  onSuccess: (updated: Document) => void
  categories?: Category[]
}

export function QuickEditModal({
  document,
  isOpen,
  onClose,
  onSuccess,
  categories: propCategories,
}: QuickEditModalProps) {
  const categories = useMemo(() => propCategories ?? [], [propCategories])

  const [title, setTitle] = useState('')
  const [titleAr, setTitleAr] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState<DocumentStatus>('published')
  const [language, setLanguage] = useState<'fr' | 'ar' | 'mixed'>('fr')
  const [year, setYear] = useState('')
  const [tags, setTags] = useState('')
  const [isFeatured, setIsFeatured] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (document) {
      setTitle(document.title)
      setTitleAr(document.title_ar || '')
      setDescription(document.description || '')
      setCategoryId(document.category_id || '')
      setStatus(document.status)
      setLanguage(document.language || 'fr')
      setYear(document.year ? String(document.year) : '')
      setTags(document.tags ? document.tags.join(', ') : '')
      setIsFeatured(document.is_featured || false)
    }
  }, [document])

  if (!document) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    const trimmedYear = year.trim()
    let parsedYear: number | null = null
    if (trimmedYear !== '') {
      const num = Number.parseInt(trimmedYear, 10)
      if (!Number.isFinite(num) || num < 1900 || num > 2100) {
        toast.error("L'année doit être comprise entre 1900 et 2100.")
        return
      }
      parsedYear = num
    }

    setIsSubmitting(true)

    try {
      const tagsArray = tags
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0)

      const payload = {
        title: title.trim(),
        title_ar: titleAr.trim() || null,
        description: description.trim() || null,
        category_id: categoryId || null,
        status,
        language,
        year: parsedYear,
        tags: tagsArray,
        is_featured: isFeatured,
      }

      const res = await fetch(`/api/documents/${encodeURIComponent(document.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(payload),
      })
      const json = await res.json().catch(() => ({}))

      if (!res.ok || !json?.success || !json.data) {
        toast.error('Échec de la mise à jour', {
          description: json?.error || `Erreur serveur (HTTP ${res.status})`,
        })
        return
      }

      const updated = json.data as Document
      toast.success('Modifications enregistrées !', {
        description: `"${updated.title}" a été mis à jour dans la base de données.`,
      })
      onSuccess(updated)
      onClose()
    } catch {
      toast.error('Une erreur est survenue.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="dark max-w-lg max-h-[90vh] overflow-y-auto bg-slate-950 border-slate-800 text-slate-100">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-950 border border-sky-800 text-sky-400 shrink-0">
              <Edit3 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-white">
                Édition Rapide de Ressource
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Ajustez rapidement les informations clés sans recharger la page.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 py-2">
          <div className="space-y-1">
            <label htmlFor="qe-title-fr" className="text-xs font-medium text-slate-300">
              Titre du document (Français) <span className="text-red-400">*</span>
            </label>
            <input
              id="qe-title-fr"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="qe-title-ar" className="text-xs font-medium text-slate-300">
              العنوان بالعربية (Optionnel)
            </label>
            <input
              id="qe-title-ar"
              type="text"
              dir="rtl"
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="qe-description" className="text-xs font-medium text-slate-300">
              Description / Résumé
            </label>
            <textarea
              id="qe-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Résumé ou informations académiques complémentaires..."
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="qe-category" className="text-xs font-medium text-slate-300">
                Catégorie
              </label>
              <select
                id="qe-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">Aucune catégorie</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_fr}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="qe-status" className="text-xs font-medium text-slate-300">
                Statut de publication
              </label>
              <select
                id="qe-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="published">Publié (visible)</option>
                <option value="draft">Brouillon (masqué)</option>
                <option value="archived">Archivé</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="qe-language" className="text-xs font-medium text-slate-300">
                Langue du document
              </label>
              <select
                id="qe-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'fr' | 'ar' | 'mixed')}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="fr">Français</option>
                <option value="ar">Arabe (العربية)</option>
                <option value="mixed">Bilingue (FR / AR)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="qe-year" className="text-xs font-medium text-slate-300">
                Année de publication
              </label>
              <input
                id="qe-year"
                type="number"
                min={1900}
                max={2100}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="Ex: 2025"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <Tag className="h-3 w-3 text-slate-400" aria-hidden="true" />
              <label htmlFor="qe-tags" className="text-xs font-medium text-slate-300">
                Mots-clés (séparés par des virgules)
              </label>
            </div>
            <input
              id="qe-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Ex: Tectonique, Mauritanides, Sédimentologie"
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <label
            htmlFor="qe-featured"
            className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 pt-1"
          >
            <input
              id="qe-featured"
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="rounded border-slate-700 text-sky-600 focus:ring-sky-500"
            />
            <span className="flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" /> Mettre en
              vedette sur l&apos;accueil
            </span>
          </label>

          <DialogFooter className="gap-2 pt-3 border-t border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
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
              <CheckCircle2 className="me-1.5 h-4 w-4" aria-hidden="true" /> Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
