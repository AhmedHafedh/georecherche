'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { ShieldCheck, Lock, Eye } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export default function ConfidentialitePage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-3">
        <Badge variant="geo" className="text-xs">
          {isAr ? 'الخصوصية والبيانات' : 'Protection des Données'}
        </Badge>
        <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">
          {isAr ? 'سياسة الخصوصية وحماية البيانات' : 'Politique de Confidentialité'}
        </h1>
        <p className="text-xs text-muted-foreground">
          {isAr ? 'معايير الأمان المعمول بها' : 'Engagements de sécurité et respect de la vie privée'}
        </p>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-sm space-y-6 text-xs sm:text-sm text-muted-foreground leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-foreground">
            {isAr ? '1. جمع البيانات الشخصية' : '1. Données Collectées'}
          </h2>
          <p>
            {isAr
              ? 'نجمع فقط المعلومات الضرورية لتشغيل الحساب (الاسم، البريد الإلكتروني، واللغة المفضلة). لا نقوم ببيع أو مشاركة بياناتك الشخصية مع أي طرف ثالث لأغراض تسويقية.'
              : 'Seules les données strictement indispensables à l’authentification (nom, adresse email, langue de préférence) sont enregistrées lors de l’inscription.'}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-foreground">
            {isAr ? '2. أمان الحساب وتشفير كلمات المرور' : '2. Sécurité et Chiffrement'}
          </h2>
          <p>
            {isAr
              ? 'تتم إدارة عمليات المصادقة وتشفير كلمات المرور عبر بروتوكولات أمان Supabase Auth العالمية المشفرة، مع دعم تسجيل الدخول الآمن عبر Google OAuth.'
              : 'Les mots de passe sont hashés avec des algorithmes cryptographiques robustes (Bcrypt via Supabase Auth) et ne sont jamais stockés en clair.'}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-foreground">
            {isAr ? '3. حقوق التعديل والحذف' : '3. Vos Droits'}
          </h2>
          <p>
            {isAr
              ? 'يحق لكل طالب أو باحث تعديل بياناته الشخصية أو طلب حذف حسابه نهائياً في أي وقت عبر التواصل مع إدارة المنصة.'
              : 'Conformément aux réglementations, vous disposez d’un droit d’accès, de rectification et de suppression de vos données personnelles.'}
          </p>
        </section>
      </div>
    </div>
  )
}
