'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  Minimize2,
  Download,
  ExternalLink,
  FileText,
  AlertCircle,
  RefreshCw,
  Share2,
  Lock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { isSafeHttpUrl } from '@/lib/security'

export interface DocumentViewerProps {
  documentId: string
  title: string
  fileUrl?: string | null
  fileType?: string | null
  gdriveId?: string | null
  externalUrl?: string | null
  isAuthenticated?: boolean
  onDownload?: () => void
  className?: string
  locale?: string
}

function isSafeViewerSource(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true
  if (isSafeHttpUrl(trimmed)) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co')
  } catch {
    return false
  }
}

function isUnembeddableExternalImage(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false
  return url.includes('sites.google.com/sitesv-images-rt/')
}

function getCleanPathLower(url: string): string {
  return url.split(/[?#]/)[0].toLowerCase()
}

export function DocumentViewer({
  title,
  fileUrl,
  fileType = 'application/pdf',
  gdriveId,
  externalUrl,
  isAuthenticated,
  onDownload,
  className,
  locale,
}: DocumentViewerProps) {
  const pathname = usePathname()
  const isAr = locale === 'ar' || pathname === '/ar' || pathname?.startsWith('/ar/')
  const prefix = isAr ? '/ar' : ''

  const [zoom, setZoom] = React.useState<number>(100)
  const [rotation, setRotation] = React.useState<number>(0)
  const [isFullscreen, setIsFullscreen] = React.useState<boolean>(false)
  const [isLoading, setIsLoading] = React.useState<boolean>(true)
  const [hasError, setHasError] = React.useState<boolean>(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  const safeFileUrl = isSafeViewerSource(fileUrl) ? fileUrl!.trim() : ''
  const safeExternalUrl = isSafeViewerSource(externalUrl) ? externalUrl!.trim() : ''

  // Determine media category
  const isYouTube = React.useMemo(() => {
    const url = safeExternalUrl || safeFileUrl
    return url.includes('youtube.com') || url.includes('youtu.be')
  }, [safeExternalUrl, safeFileUrl])

  const isImage = React.useMemo(() => {
    const type = (fileType || '').toLowerCase()
    const cleanUrl = getCleanPathLower(safeFileUrl)
    return (
      type.startsWith('image/') ||
      cleanUrl.endsWith('.png') ||
      cleanUrl.endsWith('.jpg') ||
      cleanUrl.endsWith('.jpeg') ||
      cleanUrl.endsWith('.webp')
    )
  }, [fileType, safeFileUrl])

  const youtubeEmbedUrl = React.useMemo(() => {
    if (!isYouTube) return ''
    const url = safeExternalUrl || safeFileUrl
    if (url.includes('youtu.be/')) {
      const id = url.split('youtu.be/')[1]?.split('?')[0]
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=0&rel=0` : ''
    }
    if (url.includes('watch?v=')) {
      const id = url.split('watch?v=')[1]?.split('&')[0]
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=0&rel=0` : ''
    }
    return url.includes('youtube.com/embed/') ? url : ''
  }, [isYouTube, safeExternalUrl, safeFileUrl])

  // Compute validated viewer source URL
  const { viewerUrl } = React.useMemo(() => {
    if (isYouTube && youtubeEmbedUrl) {
      return { viewerUrl: youtubeEmbedUrl }
    }

    if (gdriveId && /^[a-zA-Z0-9_-]+$/.test(gdriveId)) {
      return {
        viewerUrl: `https://drive.google.com/file/d/${gdriveId}/preview`,
      }
    }

    if (safeFileUrl) {
      const cleanUrl = getCleanPathLower(safeFileUrl)
      const lowerType = (fileType || '').toLowerCase()
      if (isImage || cleanUrl.endsWith('.pdf') || lowerType.includes('pdf')) {
        return { viewerUrl: safeFileUrl }
      }
      return {
        viewerUrl: `https://docs.google.com/viewer?url=${encodeURIComponent(safeFileUrl)}&embedded=true`,
      }
    }

    if (safeExternalUrl) {
      return { viewerUrl: safeExternalUrl }
    }

    return { viewerUrl: '' }
  }, [isYouTube, youtubeEmbedUrl, gdriveId, safeFileUrl, isImage, fileType, safeExternalUrl])

  const needsLoginPrompt = isAuthenticated === false && !viewerUrl
  const isBlockedEmbedSource = isUnembeddableExternalImage(safeFileUrl || viewerUrl)

  // Immediately stop spinner and show error/login state when no valid viewer URL exists
  React.useEffect(() => {
    if (!viewerUrl || isBlockedEmbedSource) {
      setIsLoading(false)
      setHasError(!needsLoginPrompt)
    } else {
      setHasError(false)
      setIsLoading(true)
    }
  }, [viewerUrl, needsLoginPrompt, isBlockedEmbedSource])

  // Fullscreen handler with WebKit/iOS Safari guard
  const toggleFullscreen = () => {
    const el = containerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null
    if (!el) return

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void> | void
    }

    const activeFullscreen = doc.fullscreenElement || doc.webkitFullscreenElement

    if (!activeFullscreen) {
      if (typeof el.requestFullscreen === 'function') {
        el.requestFullscreen()
          .then(() => setIsFullscreen(true))
          .catch(() =>
            toast.error(isAr ? 'وضع ملء الشاشة غير مدعوم' : 'Plein écran non supporté sur cet appareil')
          )
      } else if (typeof el.webkitRequestFullscreen === 'function') {
        try {
          el.webkitRequestFullscreen()
          setIsFullscreen(true)
        } catch {
          toast.error(isAr ? 'وضع ملء الشاشة غير مدعوم' : 'Plein écran non supporté sur cet appareil')
        }
      } else {
        toast.info(
          isAr
            ? 'وضع ملء الشاشة غير متاح على هذا المتصفح'
            : 'Le plein écran n’est pas disponible sur ce navigateur'
        )
      }
    } else {
      if (typeof doc.exitFullscreen === 'function') {
        doc.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => setIsFullscreen(false))
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        doc.webkitExitFullscreen()
        setIsFullscreen(false)
      }
    }
  }

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null }
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange)
    }
  }, [])

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 25, 200))
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 25, 50))
  const handleResetZoom = () => {
    setZoom(100)
    setRotation(0)
  }
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360)

  const handleShare = async () => {
    if (typeof window === 'undefined') return
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(window.location.href)
        toast.success(
          isAr ? 'تم نسخ الرابط إلى الحافظة!' : 'Lien copié dans le presse-papiers !'
        )
      } else {
        throw new Error('Clipboard API unavailable')
      }
    } catch {
      toast.error(
        isAr
          ? 'تعذر نسخ الرابط تلقائياً، يرجى نسخه من شريط العنوان'
          : 'Impossible de copier le lien automatiquement'
      )
    }
  }

  const canOpenInNewTab = Boolean(viewerUrl && isSafeViewerSource(viewerUrl))
  const loginHref = `${prefix}/login?redirect=${encodeURIComponent(pathname || '/')}`

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex flex-col bg-card border border-border rounded-xl overflow-hidden shadow-xl relative',
        isFullscreen
          ? 'fixed inset-0 z-50 rounded-none border-none'
          : 'min-h-[360px] h-[65dvh] sm:h-[750px]',
        className
      )}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 bg-muted/60 backdrop-blur border-b border-border z-10">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-medium text-foreground truncate">{title}</span>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 shrink-0">
          {!isYouTube && !hasError && !needsLoginPrompt && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleZoomOut}
                disabled={zoom <= 50}
                className="text-foreground/80 hover:text-foreground hover:bg-accent h-8 w-8 sm:h-9 sm:w-9"
                title={isAr ? 'تصغير (-25%)' : 'Zoom arrière (-25%)'}
                aria-label={isAr ? 'تصغير العرض' : 'Zoom arrière'}
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </Button>
              <button
                type="button"
                onClick={handleResetZoom}
                className="text-xs font-medium text-muted-foreground hover:text-foreground px-2 py-1 rounded bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title={isAr ? 'إعادة ضبط التكبير' : 'Réinitialiser le zoom'}
                aria-label={isAr ? `نسبة التكبير ${zoom}%، اضغط لإعادة الضبط` : `Zoom ${zoom}%, réinitialiser`}
              >
                {zoom}%
              </button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleZoomIn}
                disabled={zoom >= 200}
                className="text-foreground/80 hover:text-foreground hover:bg-accent h-8 w-8 sm:h-9 sm:w-9"
                title={isAr ? 'تكبير (+25%)' : 'Zoom avant (+25%)'}
                aria-label={isAr ? 'تكبير العرض' : 'Zoom avant'}
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </Button>

              <div className="h-4 w-px bg-border mx-0.5 hidden sm:block" aria-hidden="true" />

              <Button
                variant="ghost"
                size="icon"
                onClick={handleRotate}
                className="text-foreground/80 hover:text-foreground hover:bg-accent h-8 w-8 sm:h-9 sm:w-9"
                title={isAr ? 'تدوير 90 درجة' : 'Pivoter de 90°'}
                aria-label={isAr ? 'تدوير المستند 90 درجة' : 'Pivoter le document de 90 degrés'}
              >
                <RotateCw className="w-4 h-4" aria-hidden="true" />
              </Button>
            </>
          )}

          {canOpenInNewTab && (
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="text-foreground/80 hover:text-foreground hover:bg-accent h-8 w-8 sm:h-9 sm:w-9"
              title={isAr ? 'فتح في علامة تبويب جديدة' : 'Ouvrir dans un nouvel onglet'}
              aria-label={isAr ? 'فتح في علامة تبويب جديدة' : 'Ouvrir dans un nouvel onglet'}
            >
              <a href={viewerUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={handleShare}
            className="text-foreground/80 hover:text-foreground hover:bg-accent h-8 w-8 sm:h-9 sm:w-9"
            title={isAr ? 'مشاركة الرابط' : 'Partager'}
            aria-label={isAr ? 'نسخ رابط المشاركة' : 'Copier le lien de partage'}
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            className="text-foreground/80 hover:text-foreground hover:bg-accent h-8 w-8 sm:h-9 sm:w-9"
            title={
              isFullscreen
                ? isAr
                  ? 'خروج من ملء الشاشة'
                  : 'Quitter le plein écran'
                : isAr
                ? 'ملء الشاشة'
                : 'Plein écran'
            }
            aria-label={
              isFullscreen
                ? isAr
                  ? 'خروج من وضع ملء الشاشة'
                  : 'Quitter le plein écran'
                : isAr
                ? 'تفعيل وضع ملء الشاشة'
                : 'Afficher en plein écran'
            }
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
          </Button>

          {onDownload && (
            <Button
              size="sm"
              onClick={onDownload}
              className="bg-emerald-600 hover:bg-emerald-700 text-white ms-1 text-xs font-semibold gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isAr ? 'تحميل' : 'Télécharger'}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Viewer Body */}
      <div className="relative flex-1 bg-muted/30 dark:bg-slate-950 overflow-auto flex items-center justify-center p-2 sm:p-4 select-none">
        {isLoading && !hasError && !needsLoginPrompt && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/85 z-20">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {isAr ? 'جاري تحميل المستند الآمن...' : 'Chargement du document sécurisé...'}
            </p>
          </div>
        )}

        {needsLoginPrompt ? (
          <div className="flex flex-col items-center justify-center text-center p-6 sm:p-8 max-w-md rounded-xl border border-border bg-card/80 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-3">
              <Lock className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-1">
              {isAr ? 'تسجيل الدخول مطلوب للمعاينة' : 'Connexion requise pour consulter ce document'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {isAr
                ? 'يرجى تسجيل الدخول بحسابك الطلابي لمعاينة هذا المورد الأكاديمي وتحميله.'
                : 'Connectez-vous à votre compte GeoRecherche pour prévisualiser et télécharger cette ressource académique.'}
            </p>
            <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Link href={loginHref}>
                {isAr ? 'تسجيل الدخول' : 'Se connecter'}
              </Link>
            </Button>
          </div>
        ) : hasError || !viewerUrl || isBlockedEmbedSource ? (
          <div className="flex flex-col items-center justify-center text-center p-6 sm:p-8 max-w-md">
            <AlertCircle className="w-12 h-12 text-rose-500 mb-3" aria-hidden="true" />
            <h3 className="text-base font-semibold text-foreground mb-1">
              {isAr ? 'المعاينة المباشرة غير متاحة' : 'Aperçu direct indisponible'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {isAr
                ? 'لا يمكن عرض هذا المستند مباشرة في المتصفح حالياً أو لا يتوفر رابط معاينة صالح.'
                : 'Ce document ne peut pas être prévisualisé directement dans le navigateur ou aucun lien d’aperçu valide n’est configuré.'}
            </p>
            {canOpenInNewTab && (
              <a
                href={viewerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-medium transition"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>{isAr ? 'فتح في علامة تبويب جديدة' : 'Ouvrir dans un nouvel onglet'}</span>
              </a>
            )}
          </div>
        ) : isYouTube ? (
          <div className="w-full h-full max-w-4xl aspect-video rounded-lg overflow-hidden shadow-2xl">
            <iframe
              src={youtubeEmbedUrl}
              title={title}
              loading="lazy"
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false)
                setHasError(true)
              }}
            />
          </div>
        ) : isImage ? (
          <div
            className="transition-transform duration-200 ease-out origin-center max-w-full max-h-full flex items-center justify-center"
            style={{
              transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safeFileUrl || viewerUrl}
              alt={title}
              className="max-h-[85vh] max-w-full object-contain rounded shadow-lg pointer-events-none"
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false)
                setHasError(true)
              }}
            />
          </div>
        ) : (
          <div
            className="w-full h-full transition-transform duration-200 ease-out origin-top flex justify-center"
            style={{
              transform:
                zoom !== 100 || rotation !== 0
                  ? `scale(${zoom / 100}) rotate(${rotation}deg)`
                  : undefined,
            }}
          >
            <iframe
              src={viewerUrl}
              title={title}
              className="w-full h-full border-0 rounded-lg shadow-inner bg-white"
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false)
                setHasError(true)
              }}
              sandbox="allow-scripts allow-same-origin allow-popups allow-downloads"
            />
          </div>
        )}
      </div>

      {/* Security Watermark footer */}
      <div className="px-3 sm:px-4 py-2 bg-muted/50 text-xs text-muted-foreground border-t border-border flex flex-wrap items-center justify-between gap-2">
        <span>
          {isAr
            ? 'مورد أكاديمي GeoRecherche • جامعة نواكشوط'
            : 'Ressource académique GeoRecherche • Université de Nouakchott'}
        </span>
        <span>{isAr ? 'معاينة محمية' : 'Aperçu protégé'}</span>
      </div>
    </div>
  )
}
