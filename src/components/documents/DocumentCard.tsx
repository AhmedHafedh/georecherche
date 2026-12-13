'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Presentation,
  Download,
  Eye,
  Heart,
  Layers,
  GraduationCap,
  HardDrive,
  BookOpen,
  MapPin,
  ExternalLink,
} from 'lucide-react'
import { cn, formatBytes } from '@/lib/utils'
import { isSafeHttpUrl } from '@/lib/security'
import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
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

  // Format badge mapping
  const getFormatBadge = (fileType?: string | null, title?: string) => {
    const type = fileType?.toLowerCase() || ''
    const t = title?.toLowerCase() || ''

    if (type.includes('pdf') || t.endsWith('.pdf')) {
      return (
        <Badge variant="pdf" className="font-mono uppercase tracking-wider text-[11px]">
          PDF
        </Badge>
      )
    }
    if (
      type.includes('ppt') ||
      type.includes('presentation') ||
      t.endsWith('.ppt') ||
      t.endsWith('.pptx')
    ) {
      return (
        <Badge variant="ppt" className="font-mono uppercase tracking-wider text-[11px]">
          PPT
        </Badge>
      )
    }
    if (
      type.includes('word') ||
      type.includes('doc') ||
      t.endsWith('.doc') ||
      t.endsWith('.docx')
    ) {
      return (
        <Badge variant="doc" className="font-mono uppercase tracking-wider text-[11px]">
          DOC
        </Badge>
      )
    }
    if (type.includes('image') || type.includes('map') || t.includes('carte')) {
      return (
        <Badge variant="mineral" className="font-mono uppercase tracking-wider text-[11px]">
          {isAr ? 'خريطة' : 'CARTE'}
        </Badge>
      )
    }
    return (
      <Badge variant="geo" className="font-mono uppercase tracking-wider text-[11px]">
        DOC
      </Badge>
    )
  }

  // Cover image / Icon representation
  const renderThumbnail = () => {
    const rawThumb = document.thumbnail_url?.trim() || ''
    const isBlockedGoogleSitesImage = rawThumb.includes('sites.google.com/sitesv-images-rt/')
    if (rawThumb && !thumbnailFailed && !isBlockedGoogleSitesImage && isSafeHttpUrl(rawThumb)) {
      return (
        <div className="relative h-44 w-full overflow-hidden rounded-t-xl bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={rawThumb}
            alt={isAr && document.title_ar ? document.title_ar : document.title}
            loading="lazy"
            onError={() => setThumbnailFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        </div>
      )
    }

    // Default geological illustration pattern
    const lowerType = (document.file_type || '').toLowerCase()
    const lowerTitle = document.title.toLowerCase()
    const isPpt =
      lowerType.includes('ppt') ||
      lowerType.includes('presentation') ||
      lowerTitle.endsWith('.ppt') ||
      lowerTitle.endsWith('.pptx')
    const isMap =
      document.category?.slug === 'cartes' ||
      lowerType.startsWith('image/') ||
      lowerTitle.includes('carte') ||
      (document.title_ar || '').includes('خريطة')

    return (
      <div
        className={cn(
          'relative flex h-40 w-full items-center justify-center overflow-hidden rounded-t-xl border-b border-border/50 transition-colors',
          isMap
            ? 'bg-gradient-to-br from-mineral-900 via-mineral-950 to-slate-950 text-mineral-300'
            : isPpt
            ? 'bg-gradient-to-br from-orange-950 via-earth-950 to-slate-950 text-orange-300'
            : 'bg-gradient-to-br from-geo-950 via-slate-900 to-geo-900 text-geo-300'
        )}
      >
        {/* Abstract geological grid background */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="relative z-10 flex w-full flex-col items-center gap-2 p-4 text-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md shadow-inner ring-1 ring-white/20">
            {isMap ? (
              <MapPin className="h-6 w-6 text-emerald-400" aria-hidden="true" />
            ) : isPpt ? (
              <Presentation className="h-6 w-6 text-orange-400" aria-hidden="true" />
            ) : (
              <BookOpen className="h-6 w-6 text-geo-300" aria-hidden="true" />
            )}
          </div>
          <span className="text-xs font-medium tracking-wide text-white/85 truncate max-w-full px-3">
            {document.category_name || (isAr ? 'وثيقة جامعية' : 'Ressource Géologique')}
          </span>
        </div>
      </div>
    )
  }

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
    try {
      let targetUrl: string | null = null

      try {
        const res = await fetch(`/api/download/${encodeURIComponent(document.id)}`, {
          cache: 'no-store',
        })
        if (res.ok) {
          const data = await res.json().catch(() => ({}))
          if (data?.success && typeof data.downloadUrl === 'string') {
            targetUrl = data.downloadUrl
          }
        }
      } catch {
        // Fallback to direct document URL below
      }

      if (!targetUrl) {
        targetUrl =
          document.gdrive_download_url ||
          (document.gdrive_id
            ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(document.gdrive_id)}`
            : null) ||
          document.file_url ||
          document.external_url ||
          null
      }

      if (
        targetUrl &&
        ((targetUrl.startsWith('/') && !targetUrl.startsWith('//')) || isSafeHttpUrl(targetUrl))
      ) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer')
        toast.success(isAr ? 'بدأ التحميل بنجاح !' : 'Téléchargement démarré !')
      } else {
        setPreviewOpen(false)
        router.push(`${prefix}/documents/${document.id}`)
      }
    } catch {
      toast.error(isAr ? 'فشل التحميل' : 'Erreur lors du téléchargement')
    } finally {
      setDownloading(false)
    }
  }

  const handlePreview = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setPreviewOpen(true)
  }

  const title = isAr && document.title_ar ? document.title_ar : document.title
  const description = isAr && document.description_ar ? document.description_ar : document.description

  return (
    <>
      <div className="group relative flex h-full flex-col transition-transform duration-200 hover:-translate-y-1">
        <Card className="flex h-full flex-col overflow-hidden border-border/80 bg-card/90 shadow-sm transition-all duration-300 hover:border-geo-400 hover:shadow-xl dark:bg-card/70 backdrop-blur-sm">
          {/* Top image or geology crest */}
          <div className="relative">
            {renderThumbnail()}

            {/* Format badge overlay */}
            <div className="absolute top-3 start-3 z-20">
              {getFormatBadge(document.file_type, document.title)}
            </div>

            {/* Favorite button */}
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
                'absolute top-2.5 end-2.5 z-20 flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-full backdrop-blur-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isFavorited
                  ? 'bg-red-500 text-white shadow-md shadow-red-500/20'
                  : 'bg-black/45 text-white/95 hover:bg-black/75 hover:text-red-400'
              )}
            >
              <Heart
                className={cn(
                  'h-4 w-4 transition-transform',
                  isFavorited && 'fill-current scale-110'
                )}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Card Body */}
          <CardHeader className="p-4 pb-2">
            {/* Meta Tags: Category / Program / Semester */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground mb-2">
              {document.category_name && (
                <span className="inline-flex items-center gap-1 max-w-[165px] font-medium text-[11px] text-geo-700 dark:text-geo-300 bg-geo-50 dark:bg-geo-950/80 px-2 py-0.5 rounded-md">
                  <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{document.category_name}</span>
                </span>
              )}
              {document.semester_name && (
                <span className="inline-flex items-center gap-1 max-w-[140px] text-[11px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md">
                  <GraduationCap className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{document.semester_name}</span>
                </span>
              )}
            </div>

            {/* Document Title */}
            <Link
              href={`${prefix}/documents/${document.id}`}
              className="text-base font-bold leading-snug text-foreground transition-colors group-hover:text-geo-600 dark:group-hover:text-geo-400 line-clamp-2 break-words"
            >
              {title}
            </Link>
          </CardHeader>

          <CardContent className="flex-1 p-4 pt-0">
            {/* Snippet Description */}
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {description ||
                (isAr
                  ? 'وثيقة علمية مخصصة لطلاب وأكاديميي الجيولوجيا والتعدين بجامعة نواكشوط.'
                  : 'Ressource académique officielle disponible en libre accès pour la formation universitaire.')}
            </p>

            {/* Extra meta info (Size, Downloads) */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {document.file_size
                    ? formatBytes(document.file_size)
                    : isAr
                    ? 'متاح عبر الإنترنت'
                    : 'En ligne'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Download
                  className="h-3.5 w-3.5 shrink-0 text-mineral-600 dark:text-mineral-400"
                  aria-hidden="true"
                />
                <span className="font-semibold text-foreground">{document.download_count || 0}</span>
                <span>{isAr ? 'تحميل' : 'téléchargements'}</span>
              </div>
            </div>
          </CardContent>

          {/* Card Action Buttons */}
          <CardFooter className="grid grid-cols-2 gap-2 p-3 pt-2.5 border-t border-border/40 bg-muted/20">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePreview}
              className="rounded-lg text-xs font-medium border-border/80 hover:bg-accent"
            >
              <Eye className="h-3.5 w-3.5 me-1.5 text-geo-600 shrink-0" aria-hidden="true" />
              <span className="truncate">{isAr ? 'معاينة' : 'Aperçu'}</span>
            </Button>

            <Button
              variant="geo"
              size="sm"
              onClick={handleDownload}
              disabled={downloading}
              className="rounded-lg text-xs font-semibold shadow-sm hover:shadow"
            >
              <Download className="h-3.5 w-3.5 me-1.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{isAr ? 'تحميل' : 'Télécharger'}</span>
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Quick Preview Modal Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl p-5 sm:p-6 rounded-3xl bg-background/95 backdrop-blur-xl border border-border shadow-2xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {getFormatBadge(document.file_type, document.title)}
              <span className="text-xs text-muted-foreground">{document.category_name}</span>
            </div>
            <DialogTitle className="text-lg sm:text-xl font-bold leading-tight break-words">
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm pt-2 text-foreground/80 leading-relaxed">
              {description ||
                (isAr
                  ? 'لا يوجد وصف تفصيلي إضافي متاح لهذه الوثيقة حالياً.'
                  : 'Ce document contient les cours magistraux, fiches pratiques et illustrations relatives au programme officiel.')}
            </DialogDescription>
          </DialogHeader>

          {/* Document metadata table preview */}
          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2 py-1 border-b border-border/40">
              <span className="text-muted-foreground">{isAr ? 'الصيغة :' : 'Format de fichier :'}</span>
              <span className="font-mono font-medium uppercase truncate">
                {document.file_type || 'PDF'}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-border/40">
              <span className="text-muted-foreground">{isAr ? 'الحجم :' : 'Taille :'}</span>
              <span className="font-medium">
                {document.file_size ? formatBytes(document.file_size) : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-border/40">
              <span className="text-muted-foreground">
                {isAr ? 'القسم / المستوى :' : 'Catégorie / Cycle :'}
              </span>
              <span className="font-medium truncate">
                {document.semester_name ||
                  document.category_name ||
                  (isAr ? 'مورد جامعي' : 'Ressource universitaire')}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1">
              <span className="text-muted-foreground">
                {isAr ? 'إجمالي التحميلات :' : 'Téléchargements :'}
              </span>
              <span className="font-bold text-geo-600">{document.download_count || 0}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-3">
            <Button
              asChild
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen(false)}
            >
              <Link href={`${prefix}/documents/${document.id}`}>
                <ExternalLink className="h-4 w-4 me-1.5" aria-hidden="true" />
                <span>{isAr ? 'عرض الصفحة الكاملة' : 'Voir la fiche complète'}</span>
              </Link>
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setPreviewOpen(false)}>
                {isAr ? 'إغلاق' : 'Fermer'}
              </Button>
              <Button variant="geo" size="sm" onClick={handleDownload} disabled={downloading}>
                <Download className="h-4 w-4 me-1.5" aria-hidden="true" />
                <span>{isAr ? 'تحميل الملف كاملاً' : 'Télécharger le fichier'}</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
})
