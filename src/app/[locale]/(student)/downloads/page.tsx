'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Download, Calendar, FileText, ExternalLink, RefreshCw, BookOpen } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import { isSafeHttpUrl } from '@/lib/security'
import { toast } from 'sonner'

export default function StudentDownloadsPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''
  const { user } = useAuth()

  const [downloads, setDownloads] = React.useState<any[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null)

  const supabase = React.useMemo(() => createClient(), [])

  const fetchDownloads = React.useCallback(async () => {
    if (!user) return
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from('downloads')
        .select(`
          id,
          downloaded_at,
          document:documents(
            id,
            title,
            title_ar,
            slug,
            file_type,
            file_size,
            category:categories(name_fr, name_ar, slug)
          )
        `)
        .eq('user_id', user.id)
        .order('downloaded_at', { ascending: false })
        .limit(50)

      if (error) throw error
      setDownloads(data || [])
    } catch {
      toast.error(
        isAr
          ? 'حدث خطأ أثناء تحميل سجل التنزيلات'
          : 'Erreur lors du chargement de l’historique'
      )
    } finally {
      setIsLoading(false)
    }
  }, [user, supabase, isAr])

  React.useEffect(() => {
    fetchDownloads()
  }, [fetchDownloads])

  const handleReDownload = async (docId: string, title: string) => {
    setDownloadingId(docId)
    try {
      const res = await fetch(`/api/download/${encodeURIComponent(docId)}`)
      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.error || (isAr ? 'فشل التحميل' : 'Erreur de téléchargement'))
      }

      if (!isSafeHttpUrl(data.downloadUrl)) {
        throw new Error(isAr ? 'رابط التحميل غير آمن' : 'Lien de téléchargement invalide')
      }

      const link = window.document.createElement('a')
      link.href = data.downloadUrl
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.download = data.fileName || `${title}.pdf`
      window.document.body.appendChild(link)
      link.click()
      window.document.body.removeChild(link)
      toast.success(isAr ? 'تم إعادة بدء التحميل' : 'Téléchargement relancé')
    } catch (err: any) {
      toast.error(
        err.message ||
          (isAr ? 'تعذر إعادة تحميل الملف' : 'Impossible de retélécharger la ressource')
      )
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight flex items-center gap-3">
            <Download className="w-7 h-7 text-emerald-500" aria-hidden="true" />
            {isAr ? 'سجل التحميلات' : 'Historique de Téléchargements'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAr
              ? 'جميع الوثائق والدروس التي قمت بتحميلها سابقاً'
              : 'Retrouvez tous les documents et cours que vous avez consultés ou téléchargés'}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={fetchDownloads}
          className="gap-2 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>{isAr ? 'تحديث' : 'Actualiser'}</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" aria-hidden="true" />
          <p className="text-sm">
            {isAr ? 'جاري تحميل السجل...' : 'Chargement de votre historique...'}
          </p>
        </div>
      ) : downloads.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-2xl p-10 sm:p-12 text-center max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto mb-4">
            <Download className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground mb-2">
            {isAr ? 'لا توجد تحميلات مسجلة بعد' : 'Aucun téléchargement enregistré'}
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            {isAr
              ? 'ستظهر هنا كل الملفات التي تقوم بتحميلها لتتمكن من الوصول إليها بسهولة لاحقاً.'
              : 'Tous les fichiers que vous téléchargerez apparaîtront ici pour vous permettre de les récupérer facilement.'}
          </p>
          <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 font-medium">
            <Link href={isAr ? '/ar' : '/'}>
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>{isAr ? 'تصفح الموارد' : 'Consulter les ressources'}</span>
            </Link>
          </Button>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm text-foreground">
              <thead className="bg-muted/60 border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-4 text-start">
                    {isAr ? 'المورد' : 'Ressource'}
                  </th>
                  <th scope="col" className="px-6 py-4 hidden md:table-cell text-start">
                    {isAr ? 'القسم' : 'Catégorie'}
                  </th>
                  <th scope="col" className="px-6 py-4 hidden sm:table-cell text-start">
                    {isAr ? 'الصيغة' : 'Format'}
                  </th>
                  <th scope="col" className="px-6 py-4 text-start">
                    {isAr ? 'التاريخ' : 'Date'}
                  </th>
                  <th scope="col" className="px-6 py-4 text-end">
                    {isAr ? 'إجراءات' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {downloads.map((item) => {
                  const doc = item.document
                  if (!doc) return null
                  const isBusy = downloadingId === doc.id
                  return (
                    <tr key={item.id} className="hover:bg-muted/40 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <FileText className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
                          <div className="max-w-xs sm:max-w-md truncate">
                            <Link
                              href={`${prefix}/documents/${doc.id}`}
                              className="font-medium text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                            >
                              {isAr && doc.title_ar ? doc.title_ar : doc.title}
                            </Link>
                            {!isAr && doc.title_ar && (
                              <p className="text-xs text-muted-foreground truncate font-arabic" dir="rtl">
                                {doc.title_ar}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 hidden md:table-cell text-muted-foreground">
                        {isAr
                          ? doc.category?.name_ar || doc.category?.name_fr || '—'
                          : doc.category?.name_fr || '—'}
                      </td>

                      <td className="px-6 py-4 hidden sm:table-cell">
                        <Badge variant="outline" className="text-[10px]">
                          {doc.file_type
                            ? doc.file_type.toUpperCase().replace('APPLICATION/', '')
                            : 'PDF'}
                        </Badge>
                      </td>

                      <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{formatDate(item.downloaded_at, locale)}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-end">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          >
                            <Link
                              href={`${prefix}/documents/${doc.id}`}
                              aria-label={isAr ? 'عرض المورد' : 'Voir la ressource'}
                              title={isAr ? 'عرض المورد' : 'Voir la ressource'}
                            >
                              <ExternalLink className="w-4 h-4" aria-hidden="true" />
                            </Link>
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => handleReDownload(doc.id, doc.title)}
                            className="text-xs h-8 px-3 gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">
                              {isBusy
                                ? isAr
                                  ? 'جاري التحميل...'
                                  : 'Téléchargement...'
                                : isAr
                                ? 'تحميل'
                                : 'Télécharger'}
                            </span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
