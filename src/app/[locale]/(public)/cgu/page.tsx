'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { ShieldCheck, BookOpen, AlertCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export default function CguPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-3">
        <Badge variant="geo" className="text-xs">
          {isAr ? 'الإطار القانوني' : 'Conditions Générales'}
        </Badge>
        <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">
          {isAr ? 'شروط الاستخدام الأكاديمي' : 'Conditions d’Utilisation'}
        </h1>
        <p className="text-xs text-muted-foreground">
          {isAr ? 'آخر تحديث : يناير 2025' : 'Dernière mise à jour : Janvier 2025'}
        </p>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-sm space-y-6 text-xs sm:text-sm text-muted-foreground leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-foreground">
            {isAr ? '1. الغرض الأكاديمي والتعليمي' : '1. Vocation Académique'}
          </h2>
          <p>
            {isAr
              ? 'تعتبر منصة GeoRecherche مستودعاً رقمياً مخصصاً حصراً للتعليم العالي والبحث العلمي بجامعة نواكشوط. يُمنع منعاً باتاً أي استغلال تجاري للوثائق المتاحة.'
              : 'La plateforme GeoRecherche est dédiée exclusivement aux besoins d’apprentissage, d’enseignement et de recherche des étudiants et enseignants. Tout usage commercial des documents est formellement interdit.'}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-foreground">
            {isAr ? '2. حقوق الملكية الفكرية' : '2. Propriété Intellectuelle'}
          </h2>
          <p>
            {isAr
              ? 'تظل الحقوق الفكرية للأطروحات والمذكرات والكتب محفوظة لأصحابها ومؤسساتهم الأكاديمية أو الصناعية (SNIM, Kinross, MCM). يجب الاستشهاد الدقيق بالمصادر في أي بحث أو تقرير.'
              : 'Les droits d’auteur des thèses, mémoires d’ingénieurs et cartes restent la propriété exclusive de leurs auteurs et institutions de rattachement. Toute citation doit mentionner explicitement la source.'}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-foreground">
            {isAr ? '3. مسؤولية المستخدم' : '3. Responsabilité de l’Utilisateur'}
          </h2>
          <p>
            {isAr
              ? 'يلتزم كل مستخدم بالحفاظ على سرية بيانات حسابه واستخدام الموارد المحملة بما يتوافق مع ميثاق النزاهة الأكاديمية.'
              : 'Chaque utilisateur s’engage à conserver la confidentialité de ses identifiants de connexion et à respecter les règles d’intégrité scientifique et déontologique.'}
          </p>
        </section>
      </div>
    </div>
  )
}
