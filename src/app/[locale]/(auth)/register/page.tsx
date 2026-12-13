'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Eye,
  EyeOff,
  Compass,
  ArrowRight,
  ArrowLeft,
  Lock,
  Mail,
  User,
  CheckCircle2,
  Globe,
  GraduationCap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { createClient, isSupabaseConfiguredClient } from '@/lib/supabase/client'

type RegisterFormValues = {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  acceptTerms: boolean
}

export default function RegisterPage() {
  const params = useParams()
  const router = useRouter()

  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const defaultHome = isAr ? '/ar' : '/'

  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = React.useState(false)
  const [emailConfirmationSent, setEmailConfirmationSent] = React.useState<string | null>(null)

  const registerSchema = React.useMemo(
    () =>
      z
        .object({
          fullName: z
            .string()
            .min(
              3,
              isAr
                ? 'يجب أن يحتوي الاسم الكامل على 3 أحرف على الأقل'
                : 'Le nom complet doit contenir au moins 3 caractères'
            ),
          email: z
            .string()
            .min(1, isAr ? 'البريد الإلكتروني مطلوب' : 'L’adresse email est requise')
            .email(isAr ? 'صيغة البريد الإلكتروني غير صالحة' : 'Format d’adresse email invalide'),
          password: z
            .string()
            .min(
              8,
              isAr
                ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل'
                : 'Le mot de passe doit contenir au moins 8 caractères'
            )
            .regex(
              /[a-zA-Z]/,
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
          acceptTerms: z.boolean().refine((val) => val === true, {
            message: isAr
              ? 'يجب الموافقة على شروط الاستخدام'
              : 'Vous devez accepter les conditions d’utilisation',
          }),
        })
        .refine((data) => data.password === data.confirmPassword, {
          message: isAr
            ? 'كلمتا المرور غير متطابقتين'
            : 'Les mots de passe ne correspondent pas',
          path: ['confirmPassword'],
        }),
    [isAr]
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  })

  const onSubmit = async (data: RegisterFormValues) => {
    if (!isSupabaseConfiguredClient()) {
      toast.error(
        isAr
          ? 'خدمة التسجيل غير مهيأة حالياً. يرجى المحاولة لاحقاً.'
          : 'Le service d’inscription n’est pas configuré. Veuillez réessayer plus tard.'
      )
      return
    }

    setIsLoading(true)
    try {
      const supabase = createClient()
      const normalizedEmail = data.email.trim().toLowerCase()
      const trimmedName = data.fullName.trim()

      const { error, data: authData } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/${locale}/auth/callback?next=${encodeURIComponent(defaultHome)}`,
          data: {
            full_name: trimmedName,
            preferred_locale: locale,
          },
        },
      })

      if (error) {
        const msg = error.message?.toLowerCase() || ''
        if (
          msg.includes('already registered') ||
          msg.includes('already exists') ||
          msg.includes('user_already_exists')
        ) {
          toast.error(
            isAr
              ? 'هذا البريد الإلكتروني مستخدم بالفعل. يرجى تسجيل الدخول.'
              : 'Cet email est déjà utilisé. Veuillez vous connecter.'
          )
        } else if (msg.includes('rate limit') || msg.includes('too many')) {
          toast.error(
            isAr
              ? 'عدد المحاولات كبير جداً. يرجى الانتظار بضع دقائق ثم المحاولة مجدداً.'
              : 'Trop de tentatives. Veuillez patienter quelques minutes avant de réessayer.'
          )
        } else if (msg.includes('password')) {
          toast.error(
            isAr
              ? 'كلمة المرور لا تستوفي شروط الأمان المطلوبة.'
              : 'Le mot de passe ne respecte pas les exigences de sécurité.'
          )
        } else {
          toast.error(
            isAr
              ? 'فشل إنشاء الحساب. يرجى التحقق من البيانات والمحاولة مجدداً.'
              : 'Échec de l’inscription. Vérifiez vos informations et réessayez.'
          )
        }
        return
      }

      // Supabase returns a user with an empty identities array when email confirmation
      // is enabled and the email is already registered (no error is returned).
      if (
        authData.user &&
        Array.isArray(authData.user.identities) &&
        authData.user.identities.length === 0
      ) {
        toast.error(
          isAr
            ? 'هذا البريد الإلكتروني مستخدم بالفعل. يرجى تسجيل الدخول أو استعادة كلمة المرور.'
            : 'Cet email est déjà utilisé. Connectez-vous ou réinitialisez votre mot de passe.'
        )
        return
      }

      if (!authData.user) {
        toast.error(
          isAr
            ? 'تعذر إنشاء الحساب. يرجى المحاولة مجدداً.'
            : 'Impossible de créer le compte. Veuillez réessayer.'
        )
        return
      }

      if (!authData.session) {
        setEmailConfirmationSent(normalizedEmail)
        toast.success(
          isAr
            ? 'تم إنشاء حسابك ! يرجى التحقق من بريدك الإلكتروني لتأكيد التسجيل.'
            : 'Compte créé ! Vérifiez votre boîte email pour confirmer votre adresse.'
        )
        return
      }

      toast.success(
        isAr
          ? 'تم إنشاء حسابك بنجاح ! مرحباً بك في مجتمع GeoRecherche'
          : 'Compte créé avec succès ! Bienvenue sur GeoRecherche'
      )
      router.push(defaultHome)
      router.refresh()
    } catch {
      toast.error(
        isAr
          ? 'حدث خطأ غير متوقع أثناء إنشاء الحساب'
          : 'Une erreur inattendue est survenue'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSignup = async () => {
    if (!isSupabaseConfiguredClient()) {
      toast.error(
        isAr
          ? 'خدمة التسجيل عبر Google غير متاحة حالياً.'
          : 'L’inscription via Google n’est pas disponible actuellement.'
      )
      return
    }

    setIsGoogleLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/${locale}/auth/callback?next=${encodeURIComponent(defaultHome)}`,
        },
      })
      if (error) {
        toast.error(isAr ? 'فشل التسجيل عبر Google' : 'Erreur inscription Google')
      }
    } catch {
      toast.error(isAr ? 'تعذر الاتصال بخدمة Google' : 'Erreur Google OAuth')
    } finally {
      setIsGoogleLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* LEFT COLUMN: Academic split-screen presentation */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-mineral-950 via-slate-900 to-geo-950 p-12 text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        <div className="absolute -top-32 -start-32 h-96 w-96 rounded-full bg-mineral-600/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -end-32 h-96 w-96 rounded-full bg-geo-600/25 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href={defaultHome} className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-mineral-700 to-geo-700 text-white shadow-lg">
              <Compass className="h-6 w-6 text-emerald-300" aria-hidden="true" />
            </div>
            <span className="text-2xl font-black tracking-tight text-white">
              Geo<span className="text-mineral-400">Recherche</span>
            </span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 backdrop-blur-md">
            <span aria-hidden="true">🇲🇷</span>
            <span>{isAr ? 'التعليم العالي والبحث' : 'Enseignement Supérieur'}</span>
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-xl bg-geo-500/10 border border-geo-500/20 px-3 py-1.5 text-xs font-semibold text-geo-300">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'عضوية مجانية ومفتوحة' : 'Rejoignez la communauté géoscientifique'}</span>
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl leading-tight">
            {isAr
              ? 'انضم إلى منصة الباحثين ومهندسي المعادن والجيولوجيا'
              : 'Accédez instantanément à toutes les ressources universitaires.'}
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            {isAr
              ? 'أنشئ حسابك خلال دقيقة واحدة للاستفادة من تحميل الخرائط والكتب، وتتبع تحديثات المدرسة الحقلية.'
              : 'Créez votre compte gratuit pour télécharger les données géoscientifiques, sauvegarder vos favoris et suivre vos modules.'}
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'تحميل مباشر لكافة الملفات دون قيود' : 'Téléchargements illimités et rapides'}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'مستودع متجدد للمذكرات والرسائل' : 'Accès aux mémoires de soutenance FST'}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'بيانات مؤمنة ومحمية بالكامل' : 'Espace personnel synchronisé'}</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-6">
          <span>© 2025 GeoRecherche</span>
          <span>{isAr ? 'جامعة نواكشوط' : 'Université de Nouakchott'}</span>
        </div>
      </div>

      {/* RIGHT COLUMN: Registration Form */}
      <div className="flex flex-col justify-between p-6 sm:p-12 lg:p-16 bg-background">
        <div className="flex items-center justify-between mb-8">
          <Link
            href={defaultHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            {isAr ? (
              <>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                <span>العودة إلى الصفحة الرئيسية</span>
              </>
            ) : (
              <>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Retour à l’accueil</span>
              </>
            )}
          </Link>

          <button
            type="button"
            onClick={() => {
              const targetLocale = isAr ? 'fr' : 'ar'
              document.cookie = `NEXT_LOCALE=${targetLocale}; path=/; max-age=31536000; samesite=lax`
              const search = typeof window !== 'undefined' ? window.location.search : ''
              router.push(`${isAr ? '/register' : '/ar/register'}${search}`)
              router.refresh()
            }}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-geo-600 transition-colors"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'Français' : 'العربية'}</span>
          </button>
        </div>

        <div className="mx-auto w-full max-w-md space-y-6">
          {emailConfirmationSent ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-bold text-foreground">
                {isAr ? 'تحقق من بريدك الإلكتروني' : 'Vérifiez votre boîte email'}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? `لقد أرسلنا رابط التأكيد إلى ${emailConfirmationSent}. يرجى النقر عليه لتفعيل حسابك قبل تسجيل الدخول.`
                  : `Un lien de confirmation a été envoyé à ${emailConfirmationSent}. Cliquez dessus pour activer votre compte avant de vous connecter.`}
              </p>
              <Button asChild variant="geo" className="w-full rounded-xl text-white hover:text-white">
                <Link href={`${isAr ? '/ar' : ''}/login`}>
                  {isAr ? 'الانتقال إلى تسجيل الدخول' : 'Aller à la page de connexion'}
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-2 text-center sm:text-start">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  {isAr ? 'إنشاء حساب جديد' : 'Créer votre compte'}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {isAr
                    ? 'سجل مجاناً للوصول الفوري لكافة محتويات المنصة'
                    : 'Remplissez le formulaire ci-dessous pour créer votre profil étudiant ou chercheur.'}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleSignup}
                disabled={isGoogleLoading || isLoading}
                className="w-full h-11 rounded-xl border-border text-foreground hover:bg-muted hover:text-foreground font-medium text-sm flex items-center justify-center gap-3 transition-colors shadow-sm"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>
                  {isGoogleLoading
                    ? isAr
                      ? 'جاري الاتصال بـ Google...'
                      : 'Inscription avec Google...'
                    : isAr
                    ? 'التسجيل بواسطة Google'
                    : 'S’inscrire avec Google'}
                </span>
              </Button>

              <div className="relative flex items-center justify-center my-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <span className="relative bg-background px-3 text-xs uppercase text-muted-foreground font-semibold">
                  {isAr ? 'أو عبر البريد الإلكتروني' : 'ou par formulaire'}
                </span>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="register-fullname" className="text-xs font-semibold text-foreground">
                    {isAr ? 'الاسم الكامل' : 'Nom complet'}
                  </label>
                  <div className="relative">
                    <Input
                      id="register-fullname"
                      {...register('fullName')}
                      type="text"
                      autoComplete="name"
                      placeholder={isAr ? 'محمد الأمين' : 'Ahmedou Ould Mohamed'}
                      disabled={isLoading}
                      className={`h-11 rounded-xl ps-10 ${
                        errors.fullName ? 'border-destructive focus-visible:ring-destructive' : ''
                      }`}
                    />
                    <User
                      className="absolute start-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                  {errors.fullName && (
                    <p className="text-xs text-destructive font-medium mt-1">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="register-email" className="text-xs font-semibold text-foreground">
                    {isAr ? 'البريد الإلكتروني' : 'Adresse e-mail'}
                  </label>
                  <div className="relative">
                    <Input
                      id="register-email"
                      {...register('email')}
                      type="email"
                      autoComplete="email"
                      placeholder="etudiant@georecherche.mr"
                      disabled={isLoading}
                      className={`h-11 rounded-xl ps-10 ${
                        errors.email ? 'border-destructive focus-visible:ring-destructive' : ''
                      }`}
                    />
                    <Mail
                      className="absolute start-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-destructive font-medium mt-1">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="register-password" className="text-xs font-semibold text-foreground">
                    {isAr
                      ? 'كلمة المرور (8 أحرف على الأقل، حرف ورقم)'
                      : 'Mot de passe (8 caractères min., lettre + chiffre)'}
                  </label>
                  <div className="relative">
                    <Input
                      id="register-password"
                      {...register('password')}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      disabled={isLoading}
                      className={`h-11 rounded-xl ps-10 pe-10 ${
                        errors.password ? 'border-destructive focus-visible:ring-destructive' : ''
                      }`}
                    />
                    <Lock
                      className="absolute start-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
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
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-destructive font-medium mt-1">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="register-confirm-password"
                    className="text-xs font-semibold text-foreground"
                  >
                    {isAr ? 'تأكيد كلمة المرور' : 'Confirmer le mot de passe'}
                  </label>
                  <div className="relative">
                    <Input
                      id="register-confirm-password"
                      {...register('confirmPassword')}
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      disabled={isLoading}
                      className={`h-11 rounded-xl ps-10 pe-10 ${
                        errors.confirmPassword
                          ? 'border-destructive focus-visible:ring-destructive'
                          : ''
                      }`}
                    />
                    <Lock
                      className="absolute start-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={
                        showConfirmPassword
                          ? isAr
                            ? 'إخفاء تأكيد كلمة المرور'
                            : 'Masquer la confirmation du mot de passe'
                          : isAr
                          ? 'إظهار تأكيد كلمة المرور'
                          : 'Afficher la confirmation du mot de passe'
                      }
                      className="absolute end-3 top-3 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-xs text-destructive font-medium mt-1">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1 pt-1">
                  <label
                    htmlFor="register-terms"
                    className="flex items-start gap-2.5 cursor-pointer text-xs text-muted-foreground"
                  >
                    <input
                      id="register-terms"
                      type="checkbox"
                      {...register('acceptTerms')}
                      className="mt-0.5 h-4 w-4 rounded border-border text-geo-600 focus:ring-geo-500"
                    />
                    <span>
                      {isAr ? (
                        <>
                          أوافق على{' '}
                          <Link href="/ar/cgu" className="text-geo-600 underline">
                            شروط الاستخدام
                          </Link>{' '}
                          و{' '}
                          <Link href="/ar/confidentialite" className="text-geo-600 underline">
                            سياسة الخصوصية
                          </Link>
                        </>
                      ) : (
                        <>
                          J’accepte les{' '}
                          <Link href="/cgu" className="text-geo-600 underline">
                            conditions d’utilisation
                          </Link>{' '}
                          et la{' '}
                          <Link href="/confidentialite" className="text-geo-600 underline">
                            politique de confidentialité
                          </Link>
                        </>
                      )}
                    </span>
                  </label>
                  {errors.acceptTerms && (
                    <p className="text-xs text-destructive font-medium">
                      {errors.acceptTerms.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="geo"
                  disabled={isLoading}
                  className="w-full h-11 rounded-xl font-semibold shadow-md text-sm mt-3 text-white hover:text-white"
                >
                  {isLoading
                    ? isAr
                      ? 'جاري إنشاء الحساب...'
                      : 'Création en cours...'
                    : isAr
                    ? 'إنشاء الحساب مجاناً'
                    : 'Créer mon compte'}
                </Button>
              </form>

              <div className="text-center text-xs text-muted-foreground pt-4 border-t border-border/60">
                <span>{isAr ? 'لديك حساب بالفعل ؟' : 'Vous possédez déjà un compte ?'} </span>
                <Link
                  href={`${isAr ? '/ar' : ''}/login`}
                  className="font-bold text-geo-700 hover:underline dark:text-geo-400"
                >
                  {isAr ? 'تسجيل الدخول' : 'Se connecter'}
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="text-center text-xs text-muted-foreground mt-8">
          {isAr
            ? 'منصة GeoRecherche الأكاديمية • جامعة نواكشوط (موريتانيا)'
            : 'Plateforme académique GeoRecherche • Université de Nouakchott (Mauritanie)'}
        </div>
      </div>
    </div>
  )
}
