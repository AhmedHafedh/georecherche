'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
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
  CheckCircle2,
  Sparkles,
  Globe,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { createClient, isSupabaseConfiguredClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { sanitizeRedirectPath } from '@/lib/security'

type LoginFormValues = {
  email: string
  password: string
}

function LoginFormContent() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { refreshAuth } = useAuth()

  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''
  const defaultHome = prefix || '/'
  const redirectTo = sanitizeRedirectPath(searchParams?.get('redirect'), defaultHome)
  const urlErrorCode = searchParams?.get('error')
  const currentYear = new Date().getFullYear()

  const urlErrorMessage = React.useMemo(() => {
    switch (urlErrorCode) {
      case 'account_inactive':
        return isAr
          ? 'حسابك معلق حالياً. يرجى التواصل مع إدارة المنصة للمساعدة.'
          : 'Votre compte est actuellement suspendu. Veuillez contacter l’administration.'
      case 'auth_callback_failed':
        return isAr
          ? 'فشل التحقق من جلسة المصادقة. يرجى إعادة المحاولة.'
          : 'La validation de votre connexion a échoué. Veuillez réessayer.'
      case 'auth_unavailable':
        return isAr
          ? 'خدمة المصادقة غير متاحة مؤقتاً. يرجى المحاولة لاحقاً.'
          : 'Le service d’authentification est temporairement indisponible.'
      case 'missing_code':
        return isAr
          ? 'رابط المصادقة غير مكتمل أو منتهي الصلاحية. يرجى إعادة المحاولة.'
          : 'Lien d’authentification incomplet ou expiré. Veuillez réessayer.'
      default:
        return null
    }
  }, [urlErrorCode, isAr])

  const [showPassword, setShowPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = React.useState(false)

  const loginSchema = React.useMemo(
    () =>
      z.object({
        email: z
          .string()
          .min(1, isAr ? 'البريد الإلكتروني مطلوب' : 'L’adresse email est requise')
          .email(isAr ? 'صيغة البريد الإلكتروني غير صالحة' : 'Format d’adresse email invalide'),
        password: z
          .string()
          .min(
            6,
            isAr
              ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل'
              : 'Le mot de passe doit contenir au moins 6 caractères'
          ),
      }),
    [isAr]
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true)
    try {
      if (!isSupabaseConfiguredClient()) {
        const res = await fetch('/api/auth/local', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: data.email,
            password: data.password,
          }),
        })
        const payload = await res.json().catch(() => null)

        if (!res.ok || !payload?.success) {
          toast.error(
            isAr
              ? 'فشل تسجيل الدخول : البريد الإلكتروني أو كلمة المرور غير صحيحة'
              : 'Échec de la connexion : Identifiants incorrects'
          )
          return
        }

        await refreshAuth()
        toast.success(
          isAr ? 'تم تسجيل الدخول بنجاح ! مرحباً بك' : 'Connexion réussie ! Bienvenue'
        )
        const hasExplicitRedirect = Boolean(searchParams?.get('redirect'))
        const target =
          !hasExplicitRedirect && payload?.profile?.role === 'admin'
            ? isAr
              ? '/ar/dashboard'
              : '/dashboard'
            : redirectTo
        router.push(target)
        router.refresh()
        return
      }

      const supabase = createClient()
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      })

      if (error || !authData.user) {
        toast.error(
          isAr
            ? 'فشل تسجيل الدخول : البريد الإلكتروني أو كلمة المرور غير صحيحة'
            : 'Échec de la connexion : Identifiants incorrects'
        )
        return
      }

      const { data: userProfile } = await supabase
        .from('profiles')
        .select('role, is_active')
        .eq('id', authData.user.id)
        .maybeSingle()

      if (userProfile && userProfile.is_active === false) {
        await supabase.auth.signOut()
        toast.error(
          isAr
            ? 'حسابك معلق حالياً. يرجى التواصل مع الإدارة.'
            : 'Votre compte est actuellement suspendu. Veuillez contacter l’administration.'
        )
        return
      }

      await refreshAuth()
      toast.success(
        isAr ? 'تم تسجيل الدخول بنجاح ! مرحباً بك' : 'Connexion réussie ! Bienvenue'
      )
      const hasExplicitRedirect = Boolean(searchParams?.get('redirect'))
      const target =
        !hasExplicitRedirect && userProfile?.role === 'admin'
          ? `${prefix}/dashboard`
          : redirectTo
      router.push(target)
      router.refresh()
    } catch {
      toast.error(
        isAr
          ? 'حدث خطأ غير متوقع أثناء تسجيل الدخول'
          : 'Une erreur inattendue est survenue'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    if (!isSupabaseConfiguredClient()) {
      toast.error(
        isAr
          ? 'تسجيل الدخول عبر Google غير متاح في الوضع المحلي.'
          : 'La connexion via Google n’est pas disponible actuellement.'
      )
      return
    }

    setIsGoogleLoading(true)
    try {
      const supabase = createClient()
      const callbackUrl = `${window.location.origin}/${locale}/auth/callback?next=${encodeURIComponent(
        redirectTo
      )}`
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
        },
      })
      if (error) {
        toast.error(isAr ? 'فشل تسجيل الدخول عبر Google' : 'Erreur de connexion avec Google')
      }
    } catch {
      toast.error(isAr ? 'تعذر الاتصال بخدمة Google' : 'Erreur Google OAuth')
    } finally {
      setIsGoogleLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* LEFT COLUMN: Geological split-screen visual showcase */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-geo-950 via-slate-900 to-mineral-950 p-12 text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        <div className="absolute -top-32 -start-32 h-96 w-96 rounded-full bg-geo-600/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -end-32 h-96 w-96 rounded-full bg-mineral-600/25 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href={defaultHome} className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-geo-700 to-mineral-600 text-white shadow-lg">
              <Compass className="h-6 w-6 text-emerald-300" aria-hidden="true" />
            </div>
            <span className="text-2xl font-black tracking-tight text-white">
              Geo<span className="text-mineral-400">Recherche</span>
            </span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 backdrop-blur-md">
            <span aria-hidden="true">🇲🇷</span>
            <span>{isAr ? 'جامعة نواكشوط' : 'Univ. Nouakchott'}</span>
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'وصول أكاديمي متكامل' : 'Espace Étudiants & Chercheurs'}</span>
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl leading-tight">
            {isAr
              ? 'بوابتك الشاملة لكل مصادر الجيولوجيا والتعدين في موريتانيا'
              : 'La référence académique pour les géosciences et l’industrie minière.'}
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            {isAr
              ? 'سجل دخولك لتنزيل الخرائط الجيولوجية عالية الدقة، والمشاركة في الحلقات الدراسية وحفظ مستنداتك المفضلة.'
              : 'Connectez-vous pour télécharger les thèses, diaporamas de cours et notices géologiques de terrain.'}
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? 'مئات الوثائق والمذكرات والمراجع العلمية المعتمدة'
                  : 'Des centaines de thèses, mémoires et fascicules universitaires'}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'خرائط رقمية عالية الجودة للدرع الموريتاني' : 'Cartes géologiques haute fidélité (BRGM & DMG)'}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'تكوينات تطبيقية في QGIS و ArcGIS' : 'Modules vidéos SIG et télédétection'}</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-6">
          <span>© {currentYear} GeoRecherche</span>
          <span>
            {isAr ? 'كلية العلوم والتقنيات (FST)' : 'Faculté des Sciences et Techniques (FST)'}
          </span>
        </div>
      </div>

      {/* RIGHT COLUMN: Form & OAuth */}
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
              router.push(`${isAr ? '/login' : '/ar/login'}${search}`)
              router.refresh()
            }}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-geo-600 transition-colors"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'Français' : 'العربية'}</span>
          </button>
        </div>

        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="space-y-2 text-center sm:text-start">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {isAr ? 'تسجيل الدخول' : 'Connexion à votre compte'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {isAr
                ? 'أدخل بيانات حسابك للوصول إلى المستودع الأكاديمي'
                : 'Accédez à votre espace documentaire et téléchargez vos ressources.'}
            </p>
          </div>

          {urlErrorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs font-medium text-destructive"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{urlErrorMessage}</span>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading || isLoading}
            className="w-full h-11 rounded-xl border-border hover:bg-muted font-medium text-sm flex items-center justify-center gap-3 transition-colors shadow-sm"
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
                  : 'Connexion avec Google...'
                : isAr
                ? 'المتابعة باستخدام Google'
                : 'Se connecter avec Google'}
            </span>
          </Button>

          <div className="relative flex items-center justify-center my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <span className="relative bg-background px-3 text-xs uppercase text-muted-foreground font-semibold">
              {isAr ? 'أو عبر البريد الإلكتروني' : 'ou par email'}
            </span>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-semibold text-foreground flex items-center justify-between"
              >
                <span>{isAr ? 'البريد الإلكتروني الجامعي أو الشخصي' : 'Adresse e-mail'}</span>
              </label>
              <div className="relative">
                <Input
                  id="login-email"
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
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold text-foreground">
                  {isAr ? 'كلمة المرور' : 'Mot de passe'}
                </label>
                <Link
                  href={`${isAr ? '/ar' : ''}/forgot-password`}
                  className="text-xs font-medium text-geo-600 hover:underline dark:text-geo-400"
                >
                  {isAr ? 'نسيت كلمة المرور ؟' : 'Mot de passe oublié ?'}
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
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

            <Button
              type="submit"
              variant="geo"
              disabled={isLoading}
              className="w-full h-11 rounded-xl font-semibold shadow-md text-sm mt-2 transition-transform active:scale-[0.99]"
            >
              {isLoading
                ? isAr
                  ? 'جاري التحقق...'
                  : 'Vérification en cours...'
                : isAr
                ? 'تسجيل الدخول'
                : 'Se connecter'}
            </Button>
          </form>

          <div className="text-center text-xs text-muted-foreground pt-4 border-t border-border/60">
            <span>{isAr ? 'ليس لديك حساب بعد ؟' : 'Vous n’avez pas encore de compte ?'} </span>
            <Link
              href={`${isAr ? '/ar' : ''}/register`}
              className="font-bold text-geo-700 hover:underline dark:text-geo-400"
            >
              {isAr ? 'أنشئ حسابك مجاناً' : 'Créer un compte'}
            </Link>
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground mt-8">
          {isAr
            ? 'بتسجيل الدخول، فإنك تقبل شروط الاستخدام وسياسة الخصوصية الخاصة بمنصة GeoRecherche.'
            : 'En vous connectant, vous acceptez les conditions d’utilisation de la plateforme académique.'}
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="w-10 h-10 border-4 border-geo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginFormContent />
    </React.Suspense>
  )
}
