'use client'

import React, { useCallback, useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  Flag,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Eye,
  ExternalLink,
  Calendar,
  User,
  FileText,
  Clock,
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
import { ReportStatus } from '@/types/database'

interface AdminReportItem {
  id: string
  document_id: string
  reporter_id: string | null
  reason: string
  description: string | null
  status: ReportStatus
  reviewed_by: string | null
  reviewed_at: string | null
  resolution_note: string | null
  created_at: string
  updated_at: string
  document?: {
    id: string
    title: string
    slug: string
    file_type: string | null
    source: string | null
  } | null
  reporter?: {
    id: string
    email: string
    full_name: string | null
  } | null
}

const REPORTS_PAGE_SIZE = 20

export default function AdminReportsPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const localePrefix = isAr ? '/ar' : ''

  const [reports, setReports] = useState<AdminReportItem[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Resolution modal state
  const [moderatingReport, setModeratingReport] = useState<AdminReportItem | null>(null)
  const [targetStatus, setTargetStatus] = useState<ReportStatus>('resolved')
  const [resolutionNote, setResolutionNote] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // A slow answer to an earlier filter must not replace the current list
  const latestRequestRef = useRef(0)

  const fetchReports = useCallback(
    async (options?: { silent?: boolean }) => {
      const requestId = ++latestRequestRef.current
      const isStale = () => requestId !== latestRequestRef.current
      if (options?.silent) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setErrorMessage(null)

      try {
        const sp = new URLSearchParams({
          page: String(page),
          limit: String(REPORTS_PAGE_SIZE),
        })
        if (statusFilter !== 'all') {
          sp.set('status', statusFilter)
        }

        const res = await fetch(`/api/reports?${sp.toString()}`, { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))
        if (isStale()) return

        if (!res.ok || !json.success) {
          const msg =
            json.error ||
            (isAr
              ? 'تعذر تحميل البلاغات من قاعدة البيانات.'
              : 'Impossible de charger les signalements depuis la base de données.')
          setErrorMessage(msg)
          toast.error(msg)
          return
        }

        const list = Array.isArray(json.data) ? (json.data as AdminReportItem[]) : []
        const total = Number(json.pagination?.total ?? json.total ?? list.length)
        const pages = Math.max(
          1,
          Number(
            json.pagination?.totalPages ??
              json.totalPages ??
              Math.ceil(total / REPORTS_PAGE_SIZE)
          )
        )

        setReports(list)
        setTotalCount(total)
        setTotalPages(pages)
        if (page > pages) {
          setPage(pages)
        }
      } catch {
        if (isStale()) return
        const msg = isAr
          ? 'خطأ في الشبكة أثناء تحميل البلاغات.'
          : 'Erreur réseau lors du chargement des signalements.'
        setErrorMessage(msg)
        toast.error(msg)
      } finally {
        if (!isStale()) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    },
    [page, statusFilter, isAr]
  )

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const openModerationModal = (report: AdminReportItem, nextStatus: ReportStatus) => {
    setModeratingReport(report)
    setTargetStatus(nextStatus)
    setResolutionNote(report.resolution_note || '')
  }

  const submitStatusUpdate = async (
    reportId: string,
    status: ReportStatus,
    note: string | null
  ): Promise<boolean> => {
    setBusyId(reportId)
    try {
      const res = await fetch('/api/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          id: reportId,
          status,
          resolution_note: note?.trim() || null,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        toast.error(
          json.error ||
            (isAr ? 'تعذر تحديث حالة البلاغ.' : 'Impossible de mettre à jour le signalement.')
        )
        return false
      }

      const statusLabels: Record<ReportStatus, string> = {
        pending: isAr ? 'قيد الانتظار' : 'remis en attente',
        reviewed: isAr ? 'قيد المراجعة' : "marqué en cours d'examen",
        resolved: isAr ? 'تم الحل' : 'marqué comme résolu',
        dismissed: isAr ? 'مرفوض' : 'rejeté',
      }

      toast.success(
        isAr
          ? `تم تحديث البلاغ (${statusLabels[status]})`
          : `Signalement ${statusLabels[status]}`
      )
      await fetchReports({ silent: true })
      emitAdminDataChanged('reports')
      return true
    } catch {
      toast.error(
        isAr ? 'خطأ في الشبكة أثناء التحديث.' : 'Erreur réseau lors de la mise à jour.'
      )
      return false
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmModeration = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!moderatingReport) return
    setIsSaving(true)
    try {
      const ok = await submitStatusUpdate(moderatingReport.id, targetStatus, resolutionNote)
      if (ok) {
        setModeratingReport(null)
      }
    } finally {
      setIsSaving(false)
    }
  }

  const getStatusBadge = (status: ReportStatus) => {
    switch (status) {
      case 'pending':
        return (
          <Badge className="bg-amber-950/80 text-amber-300 border-amber-800 text-[10px] gap-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {isAr ? 'قيد الانتظار' : 'En attente'}
          </Badge>
        )
      case 'reviewed':
        return (
          <Badge className="bg-sky-950/80 text-sky-300 border-sky-800 text-[10px] gap-1">
            <Eye className="h-3 w-3" aria-hidden="true" />
            {isAr ? 'قيد المراجعة' : 'Examiné'}
          </Badge>
        )
      case 'resolved':
        return (
          <Badge className="bg-emerald-950/80 text-emerald-300 border-emerald-800 text-[10px] gap-1">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            {isAr ? 'تم الحل' : 'Résolu'}
          </Badge>
        )
      case 'dismissed':
        return (
          <Badge className="bg-slate-800 text-slate-300 border-slate-700 text-[10px] gap-1">
            <XCircle className="h-3 w-3" aria-hidden="true" />
            {isAr ? 'مرفوض' : 'Rejeté'}
          </Badge>
        )
    }
  }

  const filterTabs: Array<{ value: 'all' | ReportStatus; label: string }> = [
    { value: 'all', label: isAr ? 'الكل' : 'Tous' },
    { value: 'pending', label: isAr ? 'قيد الانتظار' : 'En attente' },
    { value: 'reviewed', label: isAr ? 'قيد المراجعة' : 'Examinés' },
    { value: 'resolved', label: isAr ? 'تم الحل' : 'Résolus' },
    { value: 'dismissed', label: isAr ? 'مرفوضة' : 'Rejetés' },
  ]

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-950/80 border border-amber-800 text-amber-400 shrink-0">
            <Flag className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              {isAr ? 'إدارة البلاغات والمراجعة' : 'Signalements de Ressources'}
            </h2>
            <p className="text-xs text-slate-400">
              {isLoading
                ? isAr
                  ? 'جاري التحميل...'
                  : 'Chargement depuis la base de données...'
                : isAr
                ? `${totalCount} بلاغ(ات) مسجل(ة)`
                : `${totalCount.toLocaleString('fr-FR')} signalement(s) correspondant(s) au filtre actuel.`}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fetchReports({ silent: true })}
          disabled={isRefreshing || isLoading}
          className="border-slate-700 bg-slate-800 text-xs text-slate-100 hover:bg-slate-700 hover:text-white min-h-[36px]"
        >
          <RefreshCw
            className={`me-1.5 h-3.5 w-3.5 ${isRefreshing || isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {isAr ? 'تحديث' : 'Actualiser'}
        </Button>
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
            onClick={() => fetchReports()}
            className="h-7 border-red-700 bg-red-900/60 text-xs text-red-100 hover:bg-red-800 hover:text-white"
          >
            {isAr ? 'إعادة المحاولة' : 'Réessayer'}
          </Button>
        </div>
      )}

      {/* Status filter bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/40 p-3">
        {filterTabs.map((tab) => {
          const active = statusFilter === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value)
                setPage(1)
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors border ${
                active
                  ? 'bg-sky-600/20 text-sky-300 border-sky-500/40'
                  : 'bg-slate-900/60 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Reports list */}
      {isLoading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
          <span>{isAr ? 'جاري تحميل البلاغات...' : 'Chargement des signalements...'}</span>
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/80 text-slate-400 mb-3">
            <Flag className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-slate-200">
            {isAr ? 'لا توجد بلاغات مطابقة' : 'Aucun signalement trouvé'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            {isAr
              ? 'لا توجد بلاغات مسجلة ضمن هذا التصنيف حالياً.'
              : 'Aucun signalement étudiant ne correspond au statut sélectionné.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => {
            const isBusy = busyId === report.id
            return (
              <div
                key={report.id}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3 hover:border-slate-700 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/70">
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(report.status)}
                    <Badge
                      variant="outline"
                      className="border-slate-700 bg-slate-950 text-slate-200 text-[11px]"
                    >
                      {report.reason}
                    </Badge>
                    <span
                      className="text-[11px] text-slate-400 flex items-center gap-1"
                      suppressHydrationWarning
                    >
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {formatDate(report.created_at, locale)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {report.status === 'pending' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => submitStatusUpdate(report.id, 'reviewed', report.resolution_note)}
                        className="h-8 border-slate-700 bg-slate-800/80 text-xs text-sky-300 hover:bg-slate-800 hover:text-sky-200"
                      >
                        <Eye className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {isAr ? 'قيد المراجعة' : 'Examiner'}
                      </Button>
                    )}

                    {report.status !== 'resolved' && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => openModerationModal(report, 'resolved')}
                        className="h-8 bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
                      >
                        <CheckCircle2 className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {isAr ? 'تم الحل' : 'Marquer résolu'}
                      </Button>
                    )}

                    {report.status !== 'dismissed' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => openModerationModal(report, 'dismissed')}
                        className="h-8 border-slate-700 bg-slate-900 text-xs text-slate-300 hover:bg-red-950/50 hover:border-red-800 hover:text-red-300"
                      >
                        <XCircle className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {isAr ? 'رفض' : 'Rejeter'}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <FileText className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                      <span>{isAr ? 'الوثيقة المبلغ عنها :' : 'Document signalé :'}</span>
                    </div>
                    {report.document ? (
                      <Link
                        href={`${localePrefix}/documents/${report.document.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-sky-400 hover:text-sky-300 hover:underline"
                      >
                        <span>{report.document.title}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="text-slate-400 italic">
                        {isAr ? 'وثيقة غير متوفرة' : 'Document supprimé ou introuvable'}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 text-slate-400 pt-1">
                      <User className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span>
                        {isAr ? 'المُبلّغ :' : 'Signalé par :'}{' '}
                        <span className="text-slate-200">
                          {report.reporter?.full_name || report.reporter?.email || (isAr ? 'مستخدم مجهول' : 'Anonyme')}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-slate-400 font-medium">
                      {isAr ? 'تفاصيل البلاغ :' : 'Description du signalement :'}
                    </p>
                    <p className="text-slate-200 leading-relaxed">
                      {report.description || (isAr ? 'لا توجد تفاصيل إضافية.' : 'Aucune description supplémentaire.')}
                    </p>
                    {report.resolution_note && (
                      <div className="mt-2 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                        <p className="text-[11px] font-semibold text-emerald-400 mb-0.5">
                          {isAr ? 'ملاحظة المعالجة :' : 'Note de résolution :'}
                        </p>
                        <p className="text-[11px] text-slate-300">{report.resolution_note}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 px-4 py-3 bg-slate-950/60">
              <div className="text-xs text-slate-400">
                Page {page} sur {totalPages} ({totalCount.toLocaleString('fr-FR')} signalement(s))
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page <= 1 || isLoading}
                  className="h-7 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  {isAr ? 'السابق' : 'Précédent'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={page >= totalPages || isLoading}
                  className="h-7 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  {isAr ? 'التالي' : 'Suivant'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Moderation Dialog */}
      {moderatingReport && (
        <Dialog
          open={!!moderatingReport}
          onOpenChange={(open) => !isSaving && !open && setModeratingReport(null)}
        >
          <DialogContent className="dark max-w-md bg-slate-950 border-slate-800 text-slate-100">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-white">
                {targetStatus === 'resolved'
                  ? isAr
                    ? 'تأكيد حل البلاغ'
                    : 'Marquer le signalement comme résolu'
                  : isAr
                  ? 'رفض البلاغ'
                  : 'Rejeter le signalement'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                {moderatingReport.document?.title || moderatingReport.reason}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleConfirmModeration} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="report-resolution-note" className="text-xs font-medium text-slate-300">
                  {isAr ? 'ملاحظة المعالجة (اختياري)' : 'Note de résolution (optionnel)'}
                </label>
                <textarea
                  id="report-resolution-note"
                  rows={3}
                  maxLength={2000}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اشرح الإجراء المتخذ...'
                      : 'Ex: Lien vérifié et corrigé / Signalement non fondé...'
                  }
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => setModeratingReport(null)}
                  className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  {isAr ? 'إلغاء' : 'Annuler'}
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSaving}
                  className={
                    targetStatus === 'resolved'
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-red-600 hover:bg-red-500 text-white'
                  }
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      {isAr ? 'جاري الحفظ...' : 'Enregistrement...'}
                    </>
                  ) : targetStatus === 'resolved' ? (
                    isAr ? 'تأكيد الحل' : 'Confirmer la résolution'
                  ) : isAr ? (
                    'تأكيد الرفض'
                  ) : (
                    'Confirmer le rejet'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
