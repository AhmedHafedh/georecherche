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
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  Globe,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

function createResetPasswordSchema(isAr: boolean) {
  return z
    .object({
      password: z
        .string()
        .min(
          8,
          isAr
            ? 'يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل'
            : 'Le mot de passe doit contenir au moins 8 caractères'
        )
        .max(128, isAr ? 'كلمة المرور طويلة جداً' : 'Le mot de passe est trop long')
        .regex(
          /[A-Za-z]/,
          isAr
            ? 'يجب أن تحتوي كلمة المرور على حرف واحد على الأقل'
            : 'Le mot de passe doit contenir au moins une lettre'
        )
        .regex(
          /[0-9]/,
          isAr
            ? 'يجب أن تحتوي كلمة المرور على رقم واحد على الأقل'
            : 'Le mot de passe doit contenir au moins un chiffre'
        ),
      confirmPassword: z
        .string()
        .min(1, isAr ? 'يرجى تأكيد كلمة المرور' : 'Veuillez confirmer votre mot de passe'),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: isAr ? 'كلمتا المرور غير متطابقتين' : 'Les mots de passe ne correspondent pas',
      path: ['confirmPassword'],
    })
}

type ResetPasswordValues = {
  password: string
  confirmPassword: string
}

export default function ResetPasswordPage() {
  const params = useParams()
  const router = useRouter()
  const locale = (params?.locale as string) === 'ar' ? 'ar' : 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''
  const homeHref = prefix || '/'
  const currentYear = new Date().getFullYear()

  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirm, setShowConfirm] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [isCheckingSession, setIsCheckingSession] = React.useState(true)
  const [hasValidSession, setHasValidSession] = React.useState(false)
  const [isUpdated, setIsUpdated] = React.useState(false)

  const schema = React.useMemo(() => createResetPasswordSchema(isAr), [isAr])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  React.useEffect(() => {
    let mounted = true

    async function verifyRecoverySession() {
      try {
        const supabase = createClient()
        const { data, error } = await supabase.auth.getUser()
        if (mounted) {
          setHasValidSession(!error && Boolean(data.user))
        }
      } catch {
        if (mounted) setHasValidSession(false)
      } finally {
        if (mounted) setIsCheckingSession(false)
      }
    }

    verifyRecoverySession()
    return () => {
      mounted = false
    }
  }, [])

  const onSubmit = async (data: ResetPasswordValues) => {
    setIsLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      })

      if (error) {
        toast.error(
          isAr
            ? 'تعذر تحديث كلمة المرور. يرجى طلب رابط جديد.'
            : 'Impossible de mettre à jour le mot de passe. Demandez un nouveau lien.'
        )
        return
      }

      setIsUpdated(true)
      toast.success(
        isAr ? 'تم تحديث كلمة المرور بنجاح!' : 'Mot de passe mis à jour avec succès !'
      )

      setTimeout(() => {
        router.push(`${prefix}/login`)
      }, 2000)
    } catch {
      toast.error(
        isAr ? 'حدث خطأ غير متوقع أثناء التحديث' : 'Une erreur inattendue est survenue'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* LEFT COLUMN: Showcase */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-mineral-950 via-slate-900 to-geo-950 p-12 text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        <div className="absolute -top-32 -start-32 h-96 w-96 rounded-full bg-mineral-600/25 blur-3xl" />
        <div className="absolute -bottom-32 -end-32 h-96 w-96 rounded-full bg-geo-600/25 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href={homeHref} className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-mineral-700 to-geo-700 text-white shadow-lg">
              <Compass className="h-6 w-6 text-emerald-300" />
            </div>
            <span className="text-2xl font-black tracking-tight text-white">
              Geo<span className="text-mineral-400">Recherche</span>
            </span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 backdrop-blur-md">
            <span>{isAr ? 'حماية الحساب' : 'Sécurité du compte'}</span>
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-xl bg-geo-500/10 border border-geo-500/20 px-3 py-1.5 text-xs font-semibold text-geo-300">
            <ShieldCheck className="h-4 w-4" />
            <span>{isAr ? 'كلمة مرور جديدة قوية' : 'Nouveau mot de passe renforcé'}</span>
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl leading-tight">
            {isAr
              ? 'اختر كلمة مرور قوية لحماية بياناتك ومواردك'
              : 'Choisissez un mot de passe robuste pour protéger votre compte.'}
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            {isAr
              ? 'استخدم 8 أحرف على الأقل تتضمن حروفاً وأرقاماً لضمان أمان حسابك الجامعي.'
              : 'Utilisez au moins 8 caractères combinant lettres et chiffres pour sécuriser votre espace étudiant.'}
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-6">
          <span>© {currentYear} GeoRecherche</span>
          <span>{isAr ? 'جامعة نواكشوط' : 'Université de Nouakchott'}</span>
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
              router.push(`${isAr ? '/reset-password' : '/ar/reset-password'}${search}`)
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
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {isAr ? 'إعادة تعيين كلمة المرور' : 'Nouveau mot de passe'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {isAr
                ? 'أدخل كلمة المرور الجديدة لتأمين حسابك'
                : 'Définissez votre nouveau mot de passe (8 caractères minimum, lettres et chiffres).'}
            </p>
          </div>

          {isCheckingSession ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3 text-muted-foreground">
              <div className="w-8 h-8 border-4 border-geo-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">
                {isAr ? 'جاري التحقق من صلاحية الرابط...' : 'Vérification du lien de sécurité...'}
              </p>
            </div>
          ) : isUpdated ? (
            <div
              role="status"
              className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-4 text-center"
            >
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-base font-bold text-foreground">
                  {isAr ? 'تم التحديث بنجاح' : 'Mot de passe mis à jour'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isAr
                    ? 'سيتم توجيهك الآن إلى صفحة تسجيل الدخول...'
                    : 'Vous allez être redirigé vers la page de connexion...'}
                </p>
              </div>
              <Button asChild variant="geo" className="w-full h-11 rounded-xl">
                <Link href={`${prefix}/login`}>
                  {isAr ? 'تسجيل الدخول الآن' : 'Se connecter maintenant'}
                </Link>
              </Button>
            </div>
          ) : !hasValidSession ? (
            <div
              role="alert"
              className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 space-y-4 text-center"
            >
              <AlertCircle className="h-10 w-10 text-amber-500 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-base font-bold text-foreground">
                  {isAr ? 'رابط غير صالح أو منتهي الصلاحية' : 'Lien expiré ou invalide'}
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isAr
                    ? 'يرجى طلب رابط جديد لإعادة تعيين كلمة المرور من الصفحة المخصصة.'
                    : 'Votre session de réinitialisation a expiré ou le lien est invalide. Demandez un nouveau lien.'}
                </p>
              </div>
              <Button asChild variant="geo" className="w-full h-11 rounded-xl">
                <Link href={`${prefix}/forgot-password`}>
                  {isAr ? 'طلب رابط جديد' : 'Demander un nouveau lien'}
                </Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="reset-password"
                  className="text-xs font-semibold text-foreground block text-start"
                >
                  {isAr ? 'كلمة المرور الجديدة' : 'Nouveau mot de passe'}
                </label>
                <div className="relative">
                  <Input
                    id="reset-password"
                    {...register('password')}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    disabled={isLoading}
                    aria-invalid={Boolean(errors.password)}
                    className={`h-11 rounded-xl ps-10 pe-10 ${
                      errors.password ? 'border-destructive focus-visible:ring-destructive' : ''
                    }`}
                  />
                  <Lock className="absolute start-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none" />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? isAr
                          ? 'إخفاء كلمة المرور'
                          : 'Masquer le mot de passe'
                        : isAr
                        ? 'إظهار كلمة المرور'
                        : 'Afficher le mot de passe'
                    }
                    className="absolute end-3 top-3 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.password && (
                  <p role="alert" className="text-xs text-destructive font-medium mt-1">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reset-confirm-password"
                  className="text-xs font-semibold text-foreground block text-start"
                >
                  {isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirmer le nouveau mot de passe'}
                </label>
                <div className="relative">
                  <Input
                    id="reset-confirm-password"
                    {...register('confirmPassword')}
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    disabled={isLoading}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    className={`h-11 rounded-xl ps-10 pe-10 ${
                      errors.confirmPassword ? 'border-destructive focus-visible:ring-destructive' : ''
                    }`}
                  />
                  <Lock className="absolute start-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none" />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={
                      showConfirm
                        ? isAr
                          ? 'إخفاء تأكيد كلمة المرور'
                          : 'Masquer la confirmation'
                        : isAr
                        ? 'إظهار تأكيد كلمة المرور'
                        : 'Afficher la confirmation'
                    }
                    className="absolute end-3 top-3 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p role="alert" className="text-xs text-destructive font-medium mt-1">
                    {errors.confirmPassword.message}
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
                    ? 'جاري التحديث...'
                    : 'Mise à jour en cours...'
                  : isAr
                  ? 'حفظ كلمة المرور الجديدة'
                  : 'Enregistrer le nouveau mot de passe'}
              </Button>
            </form>
          )}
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
