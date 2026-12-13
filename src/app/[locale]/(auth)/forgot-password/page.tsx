'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Compass,
  ArrowLeft,
  ArrowRight,
  Mail,
  CheckCircle2,
  KeyRound,
  Globe,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { resetPasswordAction } from '@/app/actions/auth'

function createForgotPasswordSchema(isAr: boolean) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, isAr ? 'البريد الإلكتروني مطلوب' : 'L’adresse email est requise')
      .email(isAr ? 'صيغة البريد الإلكتروني غير صالحة' : 'Format d’adresse email invalide'),
  })
}

type ForgotPasswordValues = {
  email: string
}

export default function ForgotPasswordPage() {
  const params = useParams()
  const router = useRouter()
  const locale = (params?.locale as string) === 'ar' ? 'ar' : 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''
  const homeHref = prefix || '/'
  const currentYear = new Date().getFullYear()

  const [isLoading, setIsLoading] = React.useState(false)
  const [isSubmitted, setIsSubmitted] = React.useState(false)

  const schema = React.useMemo(() => createForgotPasswordSchema(isAr), [isAr])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
    },
  })

  const onSubmit = async (data: ForgotPasswordValues) => {
    setIsLoading(true)
    try {
      const res = await resetPasswordAction({
        email: data.email,
        locale,
      })

      if (!res.success) {
        toast.error(
          res.error ||
            (isAr
              ? 'تعذر إرسال رابط إعادة التعيين حالياً'
              : 'Impossible d’envoyer le lien de réinitialisation')
        )
        return
      }

      setIsSubmitted(true)
      toast.success(
        isAr
          ? 'تم إرسال تعليمات إعادة تعيين كلمة المرور'
          : 'Instructions de réinitialisation envoyées'
      )
    } catch {
      toast.error(
        isAr ? 'حدث خطأ غير متوقع، يرجى المحاولة لاحقاً' : 'Une erreur inattendue est survenue'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* LEFT COLUMN: Geological showcase */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-geo-950 via-slate-900 to-mineral-950 p-12 text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        <div className="absolute -top-32 -start-32 h-96 w-96 rounded-full bg-geo-600/25 blur-3xl" />
        <div className="absolute -bottom-32 -end-32 h-96 w-96 rounded-full bg-mineral-600/25 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href={homeHref} className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-geo-700 to-mineral-600 text-white shadow-lg">
              <Compass className="h-6 w-6 text-emerald-300" />
            </div>
            <span className="text-2xl font-black tracking-tight text-white">
              Geo<span className="text-mineral-400">Recherche</span>
            </span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 backdrop-blur-md">
            <span>{isAr ? 'جامعة نواكشوط' : 'Univ. Nouakchott'}</span>
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            <span>{isAr ? 'استعادة آمنة للحساب' : 'Récupération sécurisée du compte'}</span>
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl leading-tight">
            {isAr
              ? 'استعد الوصول إلى حسابك الأكاديمي بكل أمان'
              : 'Retrouvez l’accès à votre espace académique en toute sécurité.'}
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            {isAr
              ? 'سنرسل لك رابطاً مؤقتاً وآمناً عبر البريد الإلكتروني لتحديث كلمة المرور الخاصة بك.'
              : 'Nous vous enverrons un lien temporaire sécurisé par email pour définir un nouveau mot de passe.'}
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-6">
          <span>© {currentYear} GeoRecherche</span>
          <span>
            {isAr ? 'كلية العلوم والتقنيات (FST)' : 'Faculté des Sciences et Techniques (FST)'}
          </span>
        </div>
      </div>

      {/* RIGHT COLUMN: Form */}
      <div className="flex flex-col justify-between p-6 sm:p-12 lg:p-16 bg-background">
        <div className="flex items-center justify-between mb-8">
          <Link
            href={`${prefix}/login`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            {isAr ? (
              <>
                <ArrowRight className="h-4 w-4" />
                <span>العودة إلى تسجيل الدخول</span>
              </>
            ) : (
              <>
                <ArrowLeft className="h-4 w-4" />
                <span>Retour à la connexion</span>
              </>
            )}
          </Link>

          <button
            type="button"
            onClick={() => {
              const targetLocale = isAr ? 'fr' : 'ar'
              document.cookie = `NEXT_LOCALE=${targetLocale}; path=/; max-age=31536000; samesite=lax`
              const search = typeof window !== 'undefined' ? window.location.search : ''
              router.push(`${isAr ? '/forgot-password' : '/ar/forgot-password'}${search}`)
              router.refresh()
            }}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-geo-600 transition-colors"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{isAr ? 'Français' : 'العربية'}</span>
          </button>
        </div>

        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="space-y-2 text-center sm:text-start">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-geo-500/10 text-geo-600 dark:text-geo-400 mb-2">
              <KeyRound className="h-6 w-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {isAr ? 'نسيت كلمة المرور؟' : 'Mot de passe oublié ?'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {isAr
                ? 'أدخل عنوان بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.'
                : 'Saisissez votre adresse email pour recevoir un lien de réinitialisation sécurisé.'}
            </p>
          </div>

          {isSubmitted ? (
            <div
              role="status"
              className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-4 text-center"
            >
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-base font-bold text-foreground">
                  {isAr ? 'تحقق من بريدك الإلكتروني' : 'Vérifiez votre boîte mail'}
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isAr
                    ? 'إذا كان هناك حساب مرتبط بهذا البريد الإلكتروني، فستتلقى رسالة تحتوي على رابط إعادة التعيين خلال دقائق.'
                    : 'Si un compte est associé à cette adresse, vous recevrez un lien de réinitialisation dans quelques instants.'}
                </p>
              </div>
              <Button asChild variant="outline" className="w-full h-11 rounded-xl">
                <Link href={`${prefix}/login`}>
                  {isAr ? 'العودة إلى تسجيل الدخول' : 'Retourner à la connexion'}
                </Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="forgot-email"
                  className="text-xs font-semibold text-foreground block text-start"
                >
                  {isAr ? 'البريد الإلكتروني' : 'Adresse e-mail'}
                </label>
                <div className="relative">
                  <Input
                    id="forgot-email"
                    {...register('email')}
                    type="email"
                    autoComplete="email"
                    placeholder="etudiant@georecherche.mr"
                    disabled={isLoading}
                    aria-invalid={Boolean(errors.email)}
                    className={`h-11 rounded-xl ps-10 ${
                      errors.email ? 'border-destructive focus-visible:ring-destructive' : ''
                    }`}
                  />
                  <Mail className="absolute start-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none" />
                </div>
                {errors.email && (
                  <p role="alert" className="text-xs text-destructive font-medium mt-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="geo"
                disabled={isLoading}
                className="w-full h-11 rounded-xl font-semibold shadow-md text-sm"
              >
                {isLoading
                  ? isAr
                    ? 'جاري الإرسال...'
                    : 'Envoi en cours...'
                  : isAr
                  ? 'إرسال رابط إعادة التعيين'
                  : 'Envoyer le lien de réinitialisation'}
              </Button>
            </form>
          )}

          <div className="text-center text-xs text-muted-foreground pt-4 border-t border-border/60">
            <span>
              {isAr ? 'تذكرت كلمة المرور؟' : 'Vous vous souvenez de votre mot de passe ?'}{' '}
            </span>
            <Link
              href={`${prefix}/login`}
              className="font-bold text-geo-700 hover:underline dark:text-geo-400"
            >
              {isAr ? 'تسجيل الدخول' : 'Se connecter'}
            </Link>
          </div>
        </div>

        <div className="text-center text-[11px] text-muted-foreground/70 mt-8">
          {isAr
            ? 'منصة GeoRecherche الأكاديمية • جامعة نواكشوط (موريتانيا)'
            : 'Plateforme académique GeoRecherche • Université de Nouakchott (Mauritanie)'}
        </div>
      </div>
    </div>
  )
}
