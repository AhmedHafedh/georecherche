'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { AlertTriangle, Send, ShieldAlert } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export interface ReportDialogProps {
  documentId: string
  documentTitle: string
  trigger?: React.ReactNode
  locale?: string
}

const REPORT_REASONS = [
  {
    value: 'broken_link',
    fr: 'Lien de téléchargement brisé / inaccessible',
    ar: 'رابط التحميل معطّل أو لا يعمل',
  },
  {
    value: 'unreadable',
    fr: 'Fichier corrompu, illisible ou incomplet',
    ar: 'الملف تالف أو غير قابل للقراءة أو ناقص',
  },
  {
    value: 'wrong_category',
    fr: 'Mauvaise catégorie ou filière académique',
    ar: 'تصنيف خاطئ أو شعبة أكاديمية غير مطابقة',
  },
  {
    value: 'inappropriate',
    fr: 'Contenu inapproprié ou non académique',
    ar: 'محتوى غير لائق أو غير أكاديمي',
  },
  {
    value: 'other',
    fr: 'Autre remarque ou suggestion',
    ar: 'ملاحظة أو اقتراح آخر',
  },
]

export function ReportDialog({
  documentId,
  documentTitle,
  trigger,
  locale,
}: ReportDialogProps) {
  const pathname = usePathname()
  const isAr = locale
    ? locale === 'ar'
    : pathname === '/ar' || pathname?.startsWith('/ar/')

  const [open, setOpen] = React.useState(false)
  const [reason, setReason] = React.useState('broken_link')
  const [description, setDescription] = React.useState('')
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const descId = React.useId()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason) {
      toast.error(
        isAr ? 'يرجى اختيار سبب الإبلاغ' : 'Veuillez sélectionner un motif de signalement'
      )
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: documentId,
          reason,
          description: description.trim() || null,
        }),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok || !data.success) {
        if (res.status === 429) {
          throw new Error(
            isAr
              ? 'تم إرسال عدد كبير من البلاغات. يرجى المحاولة لاحقاً.'
              : 'Trop de signalements envoyés. Veuillez réessayer plus tard.'
          )
        }
        throw new Error(
          isAr ? 'تعذر إرسال البلاغ حالياً. يرجى المحاولة لاحقاً.' : 'Impossible d’envoyer le signalement pour le moment.'
        )
      }

      toast.success(
        isAr ? 'تم إرسال البلاغ بنجاح' : 'Signalement transmis avec succès',
        {
          description: isAr
            ? 'سيقوم الفريق الأكاديمي بمراجعة هذا المستند قريباً.'
            : 'L’équipe pédagogique vérifiera ce document rapidement.',
        }
      )

      setOpen(false)
      setDescription('')
      setReason('broken_link')
    } catch (err: unknown) {
      const safeMessage =
        err instanceof Error && !/Unexpected token|JSON|fetch/i.test(err.message)
          ? err.message
          : ''
      toast.error(
        safeMessage ||
          (isAr ? 'تعذر إرسال البلاغ حالياً' : 'Impossible d’envoyer le signalement')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10 gap-1.5 text-xs"
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAr ? 'الإبلاغ عن مشكلة' : 'Signaler un problème'}</span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-md bg-card border-border text-foreground">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="space-y-2">
            <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-1 mx-auto sm:mx-0">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <DialogTitle className="text-lg font-bold text-foreground">
              {isAr ? 'الإبلاغ عن مشكلة' : 'Signaler un problème'}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {isAr ? 'أنت تبلغ عن المورد :' : 'Vous signalez la ressource :'}{' '}
              <span className="font-medium text-foreground block truncate mt-0.5">
                {documentTitle}
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-foreground">
                {isAr ? 'سبب الإبلاغ *' : 'Motif du signalement *'}
              </legend>
              <div className="space-y-2 pt-1">
                {REPORT_REASONS.map((r) => (
                  <label
                    key={r.value}
                    className={`flex items-center gap-3 p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                      reason === r.value
                        ? 'bg-amber-500/10 border-amber-500/40 text-foreground font-medium'
                        : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                    }`}
                  >
                    <input
                      type="radio"
                      name="report_reason"
                      value={r.value}
                      checked={reason === r.value}
                      onChange={(e) => setReason(e.target.value)}
                      className="accent-amber-600 text-amber-600"
                    />
                    <span>{isAr ? r.ar : r.fr}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="space-y-2">
              <label htmlFor={descId} className="text-xs font-semibold text-foreground block">
                {isAr ? 'تفاصيل إضافية (اختياري)' : 'Précisions supplémentaires (facultatif)'}
              </label>
              <textarea
                id={descId}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder={
                  isAr
                    ? 'مثال: الملف تالف في الصفحة 14...'
                    : 'Ex: Le fichier est corrompu à la page 14...'
                }
                className="w-full bg-background border border-input rounded-lg p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              className="text-muted-foreground hover:text-foreground text-xs"
            >
              {isAr ? 'إلغاء' : 'Annuler'}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold gap-1.5"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isSubmitting
                  ? isAr
                    ? 'جاري الإرسال...'
                    : 'Envoi...'
                  : isAr
                  ? 'إرسال البلاغ'
                  : 'Envoyer le signalement'}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
