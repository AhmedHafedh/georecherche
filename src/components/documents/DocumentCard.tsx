'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Download, ExternalLink, Eye, Heart, Play } from 'lucide-react'
import { cn, countFr, formatBytes } from '@/lib/utils'
import { isSafeHttpUrl } from '@/lib/security'
import { getDocumentFormat } from '@/lib/document-format'
import { downloadDocument } from '@/lib/download-document'
import { useAuth } from '@/hooks/useAuth'
import { StrataCover } from '@/components/documents/StrataCover'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import type { Document } from '@/types/database'

export interface DocumentCardProps {
  document: Omit<Partial<Document>, 'author'> & {
    id: string
    title: string
    title_ar?: string | null
    description?: string | null
    description_ar?: string | null
    author?: any
    file_type?: string | null
    file_size?: number | null
    category_id?: string | null
    category_name?: string
    program_name?: string
    semester_name?: string
    download_count?: number
    view_count?: number
    created_at?: string
    thumbnail_url?: string | null
    gdrive_id?: string | null
    gdrive_view_url?: string | null
    external_url?: string | null
    is_favorited?: boolean
  }
  locale?: string
  isLoggedIn?: boolean
  onFavoriteToggle?: (
    id: string,
    isFav: boolean
  ) =>
    | void
    | boolean
    | { success: boolean; error?: string }
    | Promise<void | boolean | { success: boolean; error?: string }>
}

export const DocumentCard = React.memo(function DocumentCard({
  document,
  locale = 'fr',
  isLoggedIn,
  onFavoriteToggle,
}: DocumentCardProps) {
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''
  const effectiveLoggedIn = isLoggedIn !== undefined ? isLoggedIn : isAuthenticated

  const [isFavorited, setIsFavorited] = React.useState(Boolean(document.is_favorited))
  const [favoriteBusy, setFavoriteBusy] = React.useState(false)
  const [downloading, setDownloading] = React.useState(false)
  const [previewOpen, setPreviewOpen] = React.useState(false)
  const [thumbnailFailed, setThumbnailFailed] = React.useState(false)

  React.useEffect(() => {
    setIsFavorited(Boolean(document.is_favorited))
  }, [document.is_favorited])

  React.useEffect(() => {
    setThumbnailFailed(false)
  }, [document.thumbnail_url])

  const title = isAr && document.title_ar ? document.title_ar : document.title
  const description = isAr && document.description_ar ? document.description_ar : document.description
  const format = getDocumentFormat(document, locale)
  const isExternal = document.source === 'external'
  const downloads = document.download_count || 0
  const fileSize = document.file_size ? formatBytes(document.file_size) : null
  const context = [document.category_name, document.semester_name].filter(Boolean).join(', ')

  // `maxresdefault` is missing for many YouTube videos, `hqdefault` exists for all of them.
  // Google Sites refuses to serve its images to other sites.
  const thumbnail = (document.thumbnail_url?.trim() || '').replace(
    /^(https:\/\/img\.youtube\.com\/vi\/[\w-]+\/)maxresdefault\.jpg$/,
    '$1hqdefault.jpg'
  )
  const showThumbnail =
    !thumbnailFailed &&
    isSafeHttpUrl(thumbnail) &&
    !thumbnail.includes('sites.google.com/sitesv-images-rt/')

  const ActionIcon = isExternal ? ExternalLink : Download
  const actionLabel = isExternal ? (isAr ? 'فتح' : 'Ouvrir') : isAr ? 'تحميل' : 'Télécharger'

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!effectiveLoggedIn) {
      toast.info(
        isAr
          ? 'يرجى تسجيل الدخول لحفظ المستند في المفضلة'
          : 'Connectez-vous pour ajouter ce document aux favoris'
      )
      router.push(`${prefix}/login?redirect=${encodeURIComponent(window.location.pathname)}`)
      return
    }

    if (favoriteBusy) return
    const nextState = !isFavorited
    setIsFavorited(nextState)
    setFavoriteBusy(true)

    try {
      if (onFavoriteToggle) {
        const result = await onFavoriteToggle(document.id, nextState)
        if (
          result === false ||
          (typeof result === 'object' && result !== null && result.success === false)
        ) {
          throw new Error('Favorite toggle failed')
        }
      } else {
        const res = nextState
          ? await fetch('/api/favorites', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ document_id: document.id }),
            })
          : await fetch(`/api/favorites?document_id=${encodeURIComponent(document.id)}`, {
              method: 'DELETE',
            })

        const payload = await res.json().catch(() => ({}))
        if (!res.ok || payload?.success === false) {
          throw new Error('Favorite API error')
        }
      }

      toast.success(
        nextState
          ? isAr
            ? 'تمت إضافة المستند إلى المفضلة'
            : 'Document ajouté aux favoris'
          : isAr
          ? 'تمت إزالة المستند من المفضلة'
          : 'Document retiré des favoris'
      )
    } catch {
      setIsFavorited(!nextState)
      toast.error(
        isAr
          ? 'تعذر تحديث المفضلة حالياً'
          : 'Impossible de mettre à jour vos favoris pour le moment'
      )
    } finally {
      setFavoriteBusy(false)
    }
  }

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!effectiveLoggedIn) {
      toast.info(
        isAr
          ? 'يرجى تسجيل الدخول للتحميل'
          : 'Veuillez vous connecter pour télécharger cette ressource'
      )
      setPreviewOpen(false)
      router.push(`${prefix}/login?redirect=${encodeURIComponent(window.location.pathname)}`)
      return
    }

    setDownloading(true)
    const result = await downloadDocument(document.id, locale)
    setDownloading(false)
    if (!result.success) {
      toast.error(result.error)
    } else if (!isExternal) {
      toast.success(isAr ? 'بدأ التحميل' : 'Téléchargement démarré')
    }
  }

  const handlePreview = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setPreviewOpen(true)
  }

  return (
    <>
      <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-geo-500/60 hover:shadow-md focus-within:border-geo-500/60 motion-reduce:transition-none">
        <div className="relative h-36 shrink-0 overflow-hidden border-b border-border/60 bg-muted">
          {showThumbnail ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnail}
                alt=""
                loading="lazy"
                onError={() => setThumbnailFailed(true)}
                onLoad={(e) => {
                  // For a removed video, YouTube serves a 120px grey placeholder instead of an error
                  if (e.currentTarget.naturalWidth <= 120) setThumbnailFailed(true)
                }}
                className="h-full w-full object-cover"
              />
              {format.kind === 'video' && (
                <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/65 text-white">
                    <Play className="h-5 w-5 translate-x-px fill-current" />
                  </span>
                </span>
              )}
            </>
          ) : (
            <StrataCover seed={document.id} kind={format.kind} />
          )}

          <Badge variant={format.badge} className="absolute start-3 top-3">
            {format.short}
          </Badge>
        </div>

        <button
          type="button"
          onClick={handleFavoriteClick}
          disabled={favoriteBusy}
          aria-label={
            isAr
              ? isFavorited
                ? 'إزالة من المفضلة'
                : 'إضافة إلى المفضلة'
              : isFavorited
              ? 'Retirer des favoris'
              : 'Ajouter aux favoris'
          }
          aria-pressed={isFavorited}
          className={cn(
            'absolute end-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border bg-card shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            isFavorited
              ? 'border-red-300 text-red-600 dark:border-red-800 dark:text-red-400'
              : 'border-border text-muted-foreground hover:text-red-600 dark:hover:text-red-400'
          )}
        >
          <Heart className={cn('h-4 w-4', isFavorited && 'fill-current')} aria-hidden="true" />
        </button>

        <div className="flex flex-1 flex-col p-4">
          {context && (
            <p className="mb-1.5 truncate text-xs font-medium text-geo-700 dark:text-geo-300">{context}</p>
          )}

          <h3 className="text-base font-semibold leading-snug">
            {/* The link covers the whole card; the buttons sit above it */}
            <Link
              href={`${prefix}/documents/${document.id}`}
              title={title}
              dir="auto"
              className="line-clamp-2 break-words transition-colors after:absolute after:inset-0 after:rounded-xl group-hover:text-geo-700 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring dark:group-hover:text-geo-300"
            >
              {title}
            </Link>
          </h3>

          {description && (
            <p dir="auto" className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-4 text-xs text-muted-foreground">
            <bdi>{fileSize ?? (isAr ? 'متاح عبر الإنترنت' : 'En ligne')}</bdi>
            {downloads > 0 && (
              <span>{isAr ? `${downloads} تحميل` : countFr(downloads, 'téléchargement')}</span>
            )}
          </div>

          <div className="relative z-10 mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handlePreview} className="flex-1 whitespace-nowrap px-3">
              <Eye className="me-1.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {isAr ? 'معاينة' : 'Aperçu'}
            </Button>
            <Button
              variant="geo"
              size="sm"
              onClick={handleDownload}
              disabled={downloading}
              className="flex-1 whitespace-nowrap px-3"
            >
              <ActionIcon className="me-1.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {actionLabel}
            </Button>
          </div>
        </div>
      </article>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-xl rounded-2xl p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="break-words pe-6 text-start text-lg font-bold leading-snug sm:text-xl">
              {title}
            </DialogTitle>
            <DialogDescription
              className={cn('text-start text-sm leading-relaxed', !description && 'sr-only')}
            >
              {description || format.label}
            </DialogDescription>
          </DialogHeader>

          <dl className="divide-y divide-border rounded-xl border border-border text-sm">
            {[
              { term: isAr ? 'الصيغة' : 'Format', value: format.label },
              { term: isAr ? 'الحجم' : 'Taille', value: fileSize },
              { term: isAr ? 'القسم' : 'Catégorie', value: context },
              { term: isAr ? 'التحميلات' : 'Téléchargements', value: String(downloads) },
            ]
              .filter((row) => row.value)
              .map((row) => (
                <div key={row.term} className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="shrink-0 text-muted-foreground">{row.term}</dt>
                  <dd className="min-w-0 break-words text-end font-medium">
                    <bdi>{row.value}</bdi>
                  </dd>
                </div>
              ))}
          </dl>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button asChild variant="outline" size="sm">
              <Link href={`${prefix}/documents/${document.id}`} onClick={() => setPreviewOpen(false)}>
                {isAr ? 'عرض الصفحة الكاملة' : 'Voir la fiche complète'}
              </Link>
            </Button>
            <Button variant="geo" size="sm" onClick={handleDownload} disabled={downloading}>
              <ActionIcon className="me-1.5 h-4 w-4" aria-hidden="true" />
              {actionLabel}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
})
