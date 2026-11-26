'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { Mail, MapPin, Send, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

export default function ContactPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [subject, setSubject] = React.useState('')
  const [message, setMessage] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error(
        isAr
          ? 'يرجى ملء جميع الحقول المطلوبة'
          : 'Veuillez remplir tous les champs obligatoires'
      )
      return
    }

    if (name.trim().length < 2) {
      toast.error(
        isAr
          ? 'يجب أن يحتوي الاسم على حرفين على الأقل'
          : 'Le nom doit contenir au moins 2 caractères'
      )
      return
    }

    if (message.trim().length < 10) {
      toast.error(
        isAr
          ? 'الرسالة قصيرة جداً (10 أحرف على الأقل)'
          : 'Votre message est trop court (minimum 10 caractères)'
      )
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok || !data.success) {
        const apiError = typeof data.error === 'string' && data.error.trim() ? data.error : ''
        throw new Error(
          apiError ||
            (isAr
              ? 'تعذر إرسال الرسالة حالياً. يرجى المحاولة لاحقاً.'
              : 'Impossible d’envoyer votre message pour le moment.')
        )
      }

      toast.success(
        isAr
          ? 'تم إرسال رسالتك بنجاح ! سيتواصل معك فريق الإشراف قريباً'
          : 'Message envoyé avec succès ! L’équipe vous répondra sous peu'
      )
      setName('')
      setEmail('')
      setSubject('')
      setMessage('')
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : ''
      toast.error(
        errMsg ||
          (isAr
            ? 'حدث خطأ أثناء إرسال الرسالة'
            : 'Une erreur est survenue lors de l’envoi du message')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <Badge variant="geo" className="text-xs font-semibold">
          {isAr ? 'تواصل معنا' : 'Contact & Support'}
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-foreground">
          {isAr ? 'فريق الإشراف الأكاديمي' : 'Contactez l’Équipe GeoRecherche'}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {isAr
            ? 'هل لديك وثيقة ترغب في مشاركتها ؟ أو سؤال حول أحد المقررات ؟ نحن في الخدمة.'
            : 'Une question sur les ressources, une suggestion d’ajout de mémoire ou une demande technique ? Écrivez-nous.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 items-start">
        <div className="rounded-3xl border border-border bg-card p-8 shadow-sm space-y-8">
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">
              {isAr ? 'بيانات التواصل المباشر' : 'Coordonnées Institutionnelles'}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr
                ? 'قسم الجيولوجيا، كلية العلوم والتقنيات (FST)، جامعة نواكشوط، الجمهورية الإسلامية الموريتانية.'
                : 'Département de Géologie, Faculté des Sciences et Techniques, Université de Nouakchott, Mauritanie.'}
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-geo-50 text-geo-700 dark:bg-geo-950 dark:text-geo-300 shrink-0">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {isAr ? 'العنوان الأكاديمي' : 'Campus Universitaire'}
                </p>
                <p className="text-muted-foreground">
                  {isAr ? 'ص.ب 5026، نواكشوط، موريتانيا' : 'BP 5026, Nouakchott, Mauritanie'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-mineral-50 text-mineral-700 dark:bg-mineral-950 dark:text-mineral-300 shrink-0">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {isAr ? 'البريد الإلكتروني' : 'Courriel'}
                </p>
                <p className="text-muted-foreground">contact@georecherche.mr</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-earth-50 text-earth-700 dark:bg-earth-950 dark:text-earth-300 shrink-0">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {isAr ? 'القسم المختص' : 'Département'}
                </p>
                <p className="text-muted-foreground">
                  {isAr ? 'علوم الأرض وهندسة المناجم' : 'Sciences de la Terre & Génie Minier'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-border bg-card p-8 shadow-sm space-y-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="contact-name" className="text-xs font-semibold text-foreground">
              {isAr ? 'الاسم الكامل' : 'Nom et Prénom'}
            </label>
            <Input
              id="contact-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isAr ? 'اسمك هنا...' : 'Votre nom...'}
              className="h-10 rounded-xl"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-email" className="text-xs font-semibold text-foreground">
              {isAr ? 'البريد الإلكتروني' : 'Adresse e-mail'}
            </label>
            <Input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="etudiant@georecherche.mr"
              className="h-10 rounded-xl"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-subject" className="text-xs font-semibold text-foreground">
              {isAr ? 'الموضوع' : 'Objet'}
            </label>
            <Input
              id="contact-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isAr ? 'موضوع الرسالة...' : 'Objet de votre message...'}
              className="h-10 rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-message" className="text-xs font-semibold text-foreground">
              {isAr ? 'نص الرسالة' : 'Votre message'}
            </label>
            <textarea
              id="contact-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              placeholder={isAr ? 'اكتب رسالتك هنا...' : 'Écrivez votre message...'}
              className="w-full rounded-xl border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              required
            />
          </div>

          <Button
            type="submit"
            variant="geo"
            disabled={submitting}
            className="w-full h-11 rounded-xl font-semibold gap-2 mt-2"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? isAr
                  ? 'جاري الإرسال...'
                  : 'Envoi en cours...'
                : isAr
                ? 'إرسال الرسالة'
                : 'Envoyer le message'}
            </span>
          </Button>
        </form>
      </div>
    </div>
  )
}
