'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  FileText,
  Download,
  Heart,
  Eye,
  Calendar,
  HardDrive,
  ArrowLeft,
  ArrowRight,
  Tag,
  ShieldCheck,
  BookOpen,
} from 'lucide-react'
import { DocumentViewer } from '@/components/documents/DocumentViewer'
import { DocumentCard } from '@/components/documents/DocumentCard'
import { ReportDialog } from '@/components/documents/ReportDialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatBytes, formatDate } from '@/lib/utils'
import { isSafeHttpUrl } from '@/lib/security'
import { useAuth } from '@/hooks/useAuth'
import { useFavorites } from '@/hooks/useFavorites'
import { getCategoryPublicHref } from '@/lib/categories'
import { toast } from 'sonner'

export default function DocumentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id as string
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  const { isAuthenticated } = useAuth()
  const { isFavorite, toggleFavorite } = useFavorites()

  const [document, setDocument] = React.useState<any | null>(null)
  const [localFavorited, setLocalFavorited] = React.useState<boolean | null>(null)
  const [similarDocs, setSimilarDocs] = React.useState<any[]>([])
  const [isLoading, setIsLoading] = React.useState<boolean>(true)
  const [isDownloading, setIsDownloading] = React.useState<boolean>(false)

  React.useEffect(() => {
    if (!id) return
    const controller = new AbortController()

    async function loadDocument() {
      setIsLoading(true)
      try {
        const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        const data = await res.json().catch(() => ({}))
        if (controller.signal.aborted) return

        if (!res.ok || !data.success) {
          throw new Error(isAr ? 'الوثيقة غير موجودة' : 'Document introuvable')
        }

        setDocument(data.data)
        setLocalFavorited(typeof data.data?.is_favorited === 'boolean' ? data.data.is_favorited : null)

        if (data.data?.category_id) {
          const simRes = await fetch(
            `/api/documents?categoryId=${encodeURIComponent(data.data.category_id)}&limit=4`,
            { cache: 'no-store', signal: controller.signal }
          )
          const simData = await simRes.json().catch(() => ({}))
          if (!controller.signal.aborted && simRes.ok && simData.success) {
            setSimilarDocs(
              (simData.data || [])
                .filter((d: any) => d.id !== data.data.id)
                .slice(0, 3)
            )
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return
        setDocument(null)
        toast.error(isAr ? 'تعذر تحميل الوثيقة حالياً' : 'Erreur lors du chargement du document')
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadDocument()

    return () => {
      controller.abort()
    }
  }, [id, isAr])

  const isSafeDownloadTarget = (url: unknown): url is string => {
    if (typeof url !== 'string' || !url.trim()) return false
    if (url.startsWith('/') && !url.startsWith('//')) return true
    return isSafeHttpUrl(url)
  }

  const handleDownload = async () => {
    if (!isAuthenticated) {
      toast.error(isAr ? 'يرجى تسجيل الدخول أولاً' : 'Authentification requise', {
        description: isAr
          ? 'يرجى تسجيل الدخول لتحميل هذه الوثيقة.'
          : 'Veuillez vous connecter pour télécharger cette ressource.',
        action: {
          label: isAr ? 'دخول' : 'Connexion',
          onClick: () =>
            router.push(`${prefix}/login?redirect=${encodeURIComponent(`${prefix}/documents/${id}`)}`),
        },
      })
      return
    }

    setIsDownloading(true)
    try {
      const res = await fetch(`/api/download/${encodeURIComponent(document.id)}`, {
        cache: 'no-store',
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok || !data.success) {
        throw new Error(isAr ? 'تعذر التحميل حالياً' : 'Téléchargement impossible pour le moment')
      }

      if (!isSafeDownloadTarget(data.downloadUrl)) {
        throw new Error(isAr ? 'رابط التحميل غير آمن' : 'Lien de téléchargement invalide')
      }

      toast.success(isAr ? 'جاري التحميل...' : 'Téléchargement en cours...')

      const link = window.document.createElement('a')
      link.href = data.downloadUrl
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.download = data.fileName || `${document.title}.pdf`
      window.document.body.appendChild(link)
      link.click()
      window.document.body.removeChild(link)
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : ''
      toast.error(msg || (isAr ? 'خطأ أثناء التحميل' : 'Erreur de téléchargement'))
    } finally {
      setIsDownloading(false)
    }
  }

  const handleFavoriteClick = async () => {
    if (!isAuthenticated) {
      toast.error(
        isAr
          ? 'يرجى تسجيل الدخول لحفظ المستند في المفضلة'
          : 'Connexion requise pour ajouter aux favoris',
        {
          action: {
            label: isAr ? 'دخول' : 'Connexion',
            onClick: () =>
              router.push(
                `${prefix}/login?redirect=${encodeURIComponent(`${prefix}/documents/${id}`)}`
              ),
          },
        }
      )
      return
    }
    const wasFav = localFavorited !== null ? localFavorited : isFavorite(document.id)
    setLocalFavorited(!wasFav)
    const res = await toggleFavorite(document.id)
    if (res.success) {
      toast.success(
        wasFav
          ? isAr
            ? 'تمت الإزالة من المفضلة'
            : 'Retiré de vos favoris'
          : isAr
          ? 'تمت الإضافة إلى المفضلة'
          : 'Ajouté à vos favoris'
      )
    } else {
      setLocalFavorited(wasFav)
      toast.error(isAr ? 'تعذر تحديث المفضلة حالياً' : 'Impossible de mettre à jour vos favoris')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-[70vh] bg-background flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">
            {isAr ? 'جاري تحميل الوثيقة...' : 'Chargement de la ressource...'}
          </p>
        </div>
      </div>
    )
  }

  if (!document) {
    return (
      <div className="min-h-[70vh] bg-background flex flex-col items-center justify-center py-20 px-4 text-center">
        <FileText className="w-16 h-16 text-muted-foreground mb-4" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-foreground mb-2">
          {isAr ? 'الوثيقة غير موجودة' : 'Ressource introuvable'}
        </h1>
        <p className="text-muted-foreground mb-6 max-w-md text-sm">
          {isAr
            ? 'ربما تم نقل هذا المستند أو أرشفته أو حذفه من قاعدة البيانات.'
            : 'Le document demandé a peut-être été déplacé, archivé ou supprimé.'}
        </p>
        <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white">
          <Link href={prefix || '/'}>
            {isAr ? 'العودة إلى الرئيسية' : "Retour à l'accueil"}
          </Link>
        </Button>
      </div>
    )
  }

  const favorited = localFavorited !== null ? localFavorited : isFavorite(document.id) || Boolean(document.is_favorited)
  const displayTitle = isAr && document.title_ar ? document.title_ar : document.title
  const categorySlug = document.category?.slug || ''
  const categoryHref = categorySlug
    ? getCategoryPublicHref(categorySlug, prefix)
    : prefix || '/'

  return (
    <div className="min-h-screen bg-background text-foreground py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Navigation Breadcrumb */}
        <nav
          aria-label={isAr ? 'مسار التصفح' : "Fil d'Ariane"}
          className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
        >
          <Link
            href={prefix || '/'}
            className="flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
          >
            {isAr ? (
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isAr ? 'الرئيسية' : 'Accueil'}</span>
          </Link>
          <span aria-hidden="true">/</span>
          {document.category && (
            <>
              <Link
                href={categoryHref}
                className="hover:text-emerald-600 dark:hover:text-emerald-400 transition"
              >
                {isAr
                  ? document.category.name_ar || document.category.name_fr
                  : document.category.name_fr}
              </Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="text-foreground font-medium truncate max-w-xs">
            {isAr && document.title_ar ? document.title_ar : document.title}
          </span>
        </nav>

        {/* Document Header & Metadata Bar */}
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="space-y-4 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {document.category && (
                  <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                    {isAr
                      ? document.category.name_ar || document.category.name_fr
                      : document.category.name_fr}
                  </Badge>
                )}
                {document.file_type && (
                  <Badge variant="outline">
                    {document.file_type.toUpperCase().replace('APPLICATION/', '')}
                  </Badge>
                )}
                {document.language && (
                  <Badge variant="outline">
                    {document.language === 'fr'
                      ? isAr
                        ? 'فرنسية'
                        : 'Français'
                      : document.language === 'ar'
                      ? isAr
                        ? 'عربية'
                        : 'Arabe'
                      : isAr
                      ? 'ثنائي اللغة'
                      : 'Bilingue'}
                  </Badge>
                )}
                {document.is_featured && (
                  <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    {isAr ? 'مورد مميز' : 'Ressource mise en avant'}
                  </Badge>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                {isAr && document.title_ar ? document.title_ar : document.title}
              </h1>
              {!isAr && document.title_ar && (
                <p className="text-lg sm:text-xl font-semibold text-muted-foreground font-arabic" dir="rtl">
                  {document.title_ar}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-sm text-muted-foreground pt-2 border-t border-border">
                {document.created_at && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                    <span>{formatDate(document.created_at, locale)}</span>
                  </div>
                )}
                {document.file_size && (
                  <div className="flex items-center gap-1.5">
                    <HardDrive className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                    <span>{formatBytes(document.file_size)}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  <span>
                    {document.download_count || 0}{' '}
                    {isAr ? 'تحميل' : 'téléchargements'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  <span>
                    {document.view_count || 0} {isAr ? 'مشاهدة' : 'consultations'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
              <ReportDialog
                documentId={document.id}
                documentTitle={displayTitle}
                locale={locale}
              />

              <Button
                type="button"
                variant="outline"
                onClick={handleFavoriteClick}
                className={`gap-2 ${
                  favorited
                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                    : ''
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${favorited ? 'fill-rose-500 text-rose-500' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {favorited
                    ? isAr
                      ? 'في المفضلة'
                      : 'Dans vos favoris'
                    : isAr
                    ? 'إضافة للمفضلة'
                    : 'Favoris'}
                </span>
              </Button>

              <Button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2 shadow-sm px-6"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isDownloading
                    ? isAr
                      ? 'جاري التحضير...'
                      : 'Préparation...'
                    : isAr
                    ? 'تحميل'
                    : 'Télécharger'}
                </span>
              </Button>
            </div>
          </div>

          {(document.description || document.description_ar) && (
            <div className="mt-6 pt-6 border-t border-border space-y-3">
              <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                {isAr ? 'الوصف والملخص' : 'Description & Résumé'}
              </h2>
              {document.description && (
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line text-sm sm:text-base">
                  {document.description}
                </p>
              )}
              {document.description_ar && (
                <p
                  className="text-muted-foreground leading-relaxed font-arabic text-sm sm:text-base"
                  dir="rtl"
                >
                  {document.description_ar}
                </p>
              )}
            </div>
          )}

          {Array.isArray(document.tags) && document.tags.length > 0 && (
            <div className="mt-6 pt-4 border-t border-border flex items-center gap-2 flex-wrap">
              <Tag className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
              {document.tags.map((tag: string, idx: number) => (
                <Link
                  key={idx}
                  href={`${prefix}/recherche?q=${encodeURIComponent(tag)}`}
                  className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Badge
                    variant="secondary"
                    className="text-xs hover:bg-geo-100 hover:text-geo-800 dark:hover:bg-geo-950 dark:hover:text-geo-200 transition-colors cursor-pointer"
                  >
                    #{tag}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Document Viewer */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-500" aria-hidden="true" />
              {isAr ? 'معاينة المورد' : 'Aperçu de la ressource'}
            </h2>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="w-4 h-4 text-emerald-500" aria-hidden="true" />
              <span>
                {isAr ? 'استعراض أكاديمي مؤمن' : 'Consultation académique sécurisée'}
              </span>
            </div>
          </div>

          <DocumentViewer
            documentId={document.id}
            title={displayTitle}
            fileUrl={document.preview_url || document.file_url || undefined}
            fileType={document.file_type}
            gdriveId={document.gdrive_id}
            externalUrl={document.external_url}
            isAuthenticated={isAuthenticated}
            onDownload={handleDownload}
            locale={locale}
          />
        </div>

        {/* Similar Resources Section */}
        {similarDocs.length > 0 && (
          <div className="space-y-6 pt-6 border-t border-border">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                {isAr ? 'موارد مشابهة' : 'Ressources similaires'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isAr
                  ? `وثائق أخرى ضمن قسم ${document.category?.name_ar || document.category?.name_fr || ''}`
                  : `D'autres documents de la catégorie ${document.category?.name_fr || ''}`}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {similarDocs.map((simDoc) => (
                <DocumentCard
                  key={simDoc.id}
                  locale={locale}
                  isLoggedIn={isAuthenticated}
                  document={{
                    ...simDoc,
                    is_favorited: Boolean(simDoc.is_favorited) || isFavorite(simDoc.id),
                    category_name: isAr
                      ? simDoc.category?.name_ar || simDoc.category?.name_fr
                      : simDoc.category?.name_fr,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
