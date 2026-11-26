'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { resetPasswordAction, updateProfileAction } from '@/app/actions/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  User,
  Mail,
  GraduationCap,
  Building,
  Globe,
  Lock,
  Save,
  CheckCircle,
  BookMarked,
} from 'lucide-react'
import { toast } from 'sonner'

const FIELD_OPTIONS = [
  { value: 'Biologie-Géologie', fr: 'Biologie - Géologie (BG)', ar: 'البيولوجيا والجيولوجيا (BG)' },
  { value: 'Géologie', fr: 'Licence Géologie', ar: 'ليسانس الجيولوجيا' },
  { value: 'Géosciences', fr: 'Licence Géosciences', ar: 'ليسانس علوم الأرض' },
  { value: 'GéoMine', fr: 'Licence Pro GéoMine', ar: 'الليسانس المهني جيومين (GéoMine)' },
  { value: 'Master 1 Géosciences', fr: 'Master 1 Géosciences', ar: 'ماستر 1 علوم الأرض' },
  { value: 'Master 2 Recherche', fr: 'Master 2 Recherche', ar: 'ماستر 2 بحث علمي' },
] as const

export default function StudentProfilePage() {
  const params = useParams()
  const routeLocale = (params?.locale as string) || 'fr'
  const isAr = routeLocale === 'ar'

  const { user, profile, refreshAuth } = useAuth()

  const [fullName, setFullName] = React.useState(profile?.full_name || '')
  const [university, setUniversity] = React.useState(
    profile?.university || (isAr ? 'جامعة نواكشوط' : 'Université de Nouakchott')
  )
  const [fieldOfStudy, setFieldOfStudy] = React.useState(profile?.field_of_study || 'Géosciences')
  const [yearOfStudy, setYearOfStudy] = React.useState(profile?.year_of_study?.toString() || '3')
  const [preferredLocale, setPreferredLocale] = React.useState<'fr' | 'ar'>(
    profile?.preferred_locale || (isAr ? 'ar' : 'fr')
  )

  const [isSaving, setIsSaving] = React.useState(false)
  const [isResettingPassword, setIsResettingPassword] = React.useState(false)

  React.useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '')
      setUniversity(profile.university || (isAr ? 'جامعة نواكشوط' : 'Université de Nouakchott'))
      setFieldOfStudy(profile.field_of_study || 'Géosciences')
      setYearOfStudy(profile.year_of_study?.toString() || '3')
      setPreferredLocale(profile.preferred_locale || (isAr ? 'ar' : 'fr'))
    }
  }, [profile, isAr])

  const displayFieldOfStudy = React.useMemo(() => {
    const match = FIELD_OPTIONS.find((opt) => opt.value === fieldOfStudy)
    if (!match) return fieldOfStudy
    return isAr ? match.ar : match.fr
  }, [fieldOfStudy, isAr])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const parsedYear = Number.parseInt(yearOfStudy, 10)
      const payload = {
        full_name: fullName.trim(),
        university: university.trim(),
        field_of_study: fieldOfStudy,
        year_of_study: Number.isFinite(parsedYear) ? parsedYear : 1,
        preferred_locale: preferredLocale,
      }

      const res = await updateProfileAction(payload as Parameters<typeof updateProfileAction>[0])

      if (!res.success) {
        throw new Error(
          res.error || (isAr ? 'خطأ أثناء تحديث الملف الشخصي' : 'Erreur lors de la mise à jour')
        )
      }

      await refreshAuth()
      toast.success(
        isAr ? 'تم تحديث الملف الشخصي بنجاح' : 'Profil mis à jour avec succès'
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ''
      toast.error(
        msg ||
          (isAr ? 'تعذر تحديث الملف الشخصي' : 'Impossible de mettre à jour le profil')
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handlePasswordReset = async () => {
    if (!user?.email) return
    setIsResettingPassword(true)
    try {
      const res = await resetPasswordAction({
        email: user.email,
        locale: isAr ? 'ar' : 'fr',
      })
      if (res.success) {
        toast.success(
          isAr
            ? 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.'
            : 'Un email de réinitialisation de mot de passe a été envoyé à votre adresse.'
        )
      } else {
        throw new Error(res.error)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ''
      toast.error(
        msg ||
          (isAr ? 'تعذر إرسال رسالة إعادة التعيين' : 'Erreur lors de l’envoi de l’email')
      )
    } finally {
      setIsResettingPassword(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
          {isAr ? 'ملفي الشخصي الجامعي' : 'Mon Profil Étudiant'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {isAr
            ? 'أدر معلوماتك الجامعية وتفضيلات حسابك'
            : 'Gérez vos informations universitaires et vos préférences de compte'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Card Summary */}
        <div className="bg-card border border-border rounded-2xl p-6 h-fit space-y-6 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-3xl mb-3 shadow-sm">
              {fullName ? fullName[0].toUpperCase() : user?.email?.[0].toUpperCase()}
            </div>
            <h2 className="text-lg font-bold text-foreground">
              {fullName || (isAr ? 'طالب GeoRecherche' : 'Étudiant GeoRecherche')}
            </h2>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
            <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold rounded-full border border-emerald-500/20">
              <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {isAr ? 'حساب نشط' : 'Compte Actif'}
            </span>
          </div>

          <div className="space-y-3 pt-4 border-t border-border text-sm">
            <div className="flex justify-between gap-2 text-muted-foreground">
              <span>{isAr ? 'الجامعة :' : 'Université :'}</span>
              <span className="text-foreground font-medium text-end max-w-[160px] truncate">
                {university}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-muted-foreground">
              <span>{isAr ? 'الشعبة :' : 'Filière :'}</span>
              <span className="text-foreground font-medium text-end">{displayFieldOfStudy}</span>
            </div>
            <div className="flex justify-between gap-2 text-muted-foreground">
              <span>{isAr ? 'المستوى :' : 'Niveau :'}</span>
              <span className="text-foreground font-medium text-end">
                {isAr ? `السنة ${yearOfStudy}` : `Année ${yearOfStudy}`}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={handlePasswordReset}
              disabled={isResettingPassword}
              className="w-full gap-2 text-xs"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isResettingPassword
                  ? isAr
                    ? 'جاري الإرسال...'
                    : 'Envoi...'
                  : isAr
                  ? 'تغيير كلمة المرور'
                  : 'Changer de mot de passe'}
              </span>
            </Button>
          </div>
        </div>

        {/* Profile Edit Form */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-foreground">
                {isAr ? 'المعلومات الشخصية' : 'Informations Personnelles'}
              </h2>

              <div className="space-y-2">
                <label
                  htmlFor="profile-fullname"
                  className="text-xs font-medium text-foreground flex items-center gap-2"
                >
                  <User className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  {isAr ? 'الاسم الكامل' : 'Nom complet'}
                </label>
                <Input
                  id="profile-fullname"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isAr ? 'مثال: محمد ولد أحمد' : 'Ex: Mohamed Ould Ahmed'}
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="profile-email"
                  className="text-xs font-medium text-foreground flex items-center gap-2"
                >
                  <Mail className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  {isAr ? 'البريد الإلكتروني' : 'Adresse email'}
                </label>
                <Input
                  id="profile-email"
                  value={user?.email || ''}
                  disabled
                  className="bg-muted/60 text-muted-foreground cursor-not-allowed"
                />
                <p className="text-xs text-muted-foreground">
                  {isAr
                    ? 'البريد الإلكتروني مرتبط بحساب المصادقة الخاص بك.'
                    : "L'adresse email est associée à votre compte d'authentification."}
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-6 border-t border-border">
              <h2 className="text-base font-semibold text-foreground">
                {isAr ? 'المسار الجامعي' : 'Cursus Universitaire'}
              </h2>

              <div className="space-y-2">
                <label
                  htmlFor="profile-university"
                  className="text-xs font-medium text-foreground flex items-center gap-2"
                >
                  <Building className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  {isAr ? 'الجامعة أو الكلية' : 'Université ou Faculté'}
                </label>
                <Input
                  id="profile-university"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="Université de Nouakchott"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label
                    htmlFor="profile-field"
                    className="text-xs font-medium text-foreground flex items-center gap-2"
                  >
                    <GraduationCap className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                    {isAr ? 'التخصص' : "Filière d'études"}
                  </label>
                  <select
                    id="profile-field"
                    value={fieldOfStudy}
                    onChange={(e) => setFieldOfStudy(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-input rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {FIELD_OPTIONS.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {isAr ? opt.ar : opt.fr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="profile-year"
                    className="text-xs font-medium text-foreground flex items-center gap-2"
                  >
                    <BookMarked className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                    {isAr ? 'السنة الدراسية' : "Année d'études"}
                  </label>
                  <select
                    id="profile-year"
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-input rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="1" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      {isAr ? 'السنة 1 (ليسانس 1)' : 'Année 1 (L1)'}
                    </option>
                    <option value="2" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      {isAr ? 'السنة 2 (ليسانس 2)' : 'Année 2 (L2)'}
                    </option>
                    <option value="3" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      {isAr ? 'السنة 3 (ليسانس 3)' : 'Année 3 (L3)'}
                    </option>
                    <option value="4" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      {isAr ? 'السنة 4 (ماستر 1)' : 'Année 4 (M1)'}
                    </option>
                    <option value="5" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      {isAr ? 'السنة 5 (ماستر 2)' : 'Année 5 (M2)'}
                    </option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="profile-locale"
                    className="text-xs font-medium text-foreground flex items-center gap-2"
                  >
                    <Globe className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                    {isAr ? 'اللغة المفضلة' : 'Langue préférée'}
                  </label>
                  <select
                    id="profile-locale"
                    value={preferredLocale}
                    onChange={(e) => setPreferredLocale(e.target.value as 'fr' | 'ar')}
                    className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-input rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="fr" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      Français (FR)
                    </option>
                    <option value="ar" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      العربية (AR)
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium gap-2 px-6"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isSaving
                    ? isAr
                      ? 'جاري الحفظ...'
                      : 'Enregistrement...'
                    : isAr
                    ? 'حفظ التعديلات'
                    : 'Enregistrer les modifications'}
                </span>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
