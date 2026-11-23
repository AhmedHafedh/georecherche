'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { GraduationCap, Globe, Layers } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { PublicPlatformStats } from '@/lib/admin-data'

export default function AboutPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [stats, setStats] = React.useState<PublicPlatformStats | null>(null)

  React.useEffect(() => {
    const controller = new AbortController()
    fetch('/api/stats', { cache: 'no-store', signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json.data) {
          setStats(json.data as PublicPlatformStats)
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-16">
      {/* Hero */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <Badge variant="geo" className="font-semibold text-xs">
          {isAr ? 'عن مبادرة GeoRecherche' : 'Projet Académique & Universitaire'}
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-foreground leading-tight">
          {isAr
            ? 'بوابة المعرفة الجيوعلمية في الجمهورية الإسلامية الموريتانية'
            : 'Démocratiser l’Accès aux Ressources Géoscientifiques'}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          {isAr
            ? 'منصة وطنية متخصصة تهدف إلى تسهيل وصول طلبة وباحثي ومهندسي علوم الأرض إلى المراجع والخرائط النادرة والأطروحات الميدانية.'
            : 'Conçue pour accompagner la formation des géologues et ingénieurs des mines à la Faculté des Sciences et Techniques de l’Université de Nouakchott.'}
        </p>
      </div>

      {/* 3 Pillars */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-geo-100 text-geo-700 dark:bg-geo-950 dark:text-geo-300">
            <Globe className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'الوصول المفتوح الحر' : 'Accès Libre et Universel'}
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isAr
              ? 'إتاحة كافة الوثائق والكتب والخرائط بجودة أصلية دون أي اشتراكات مدفوعة أو عوائق تقنية.'
              : 'Toutes les ressources documentaires sont mises à disposition gratuitement pour la communauté éducative.'}
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mineral-100 text-mineral-700 dark:bg-mineral-950 dark:text-mineral-300">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'التوافق مع نظام LMD' : 'Conformité Cursus LMD'}
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isAr
              ? 'تصنيف بيداغوجي دقيق يتبع المستويات الدراسية من الجذع المشترك حتى الدكتوراه.'
              : 'Organisation rigoureuse par cycles L1, L2, L3, Masters spécialisés et école de terrain.'}
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-earth-100 text-earth-700 dark:bg-earth-950 dark:text-earth-300">
            <Layers className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'حفظ الذاكرة المنجمية' : 'Patrimoine Minier'}
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isAr
              ? 'أرشفة رقمية للأطروحات والدراسات الميدانية الخاصة بمواقع كينروس وسنيم وتازيازت.'
              : 'Préservation des mémoires d’ingénieurs et rapports de stages miniers SNIM, MCM et Kinross Tasiast.'}
          </p>
        </div>
      </div>

      {/* History and Context (real DB numbers when available) */}
      <div className="rounded-3xl border border-border bg-muted/30 p-8 sm:p-12 space-y-6">
        <h2 className="text-2xl font-bold text-foreground">
          {isAr ? 'سياق المشروع وتطوره' : 'Du Site Original à GeoRecherche 2.0'}
        </h2>
        <div className="space-y-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <p>
            {isAr
              ? 'بدأ هذا العمل التوثيقي بمبادرة طلابية تطوعية لجمع المقررات والمذكرات ومشاركتها مع دفعات الطلاب المتعاقبة. ومن أجل ضمان استدامة هذه الثروة المعرفية وتحسين جودة البحث والتحميل، تمت إعادة هندسة وتطوير GeoRecherche على قاعدة بيانات مركزية حديثة.'
              : stats
              ? `Initié comme une bibliothèque collaborative pour les étudiants de géologie à Nouakchott, GeoRecherche rassemble actuellement ${stats.totalDocuments.toLocaleString('fr-FR')} document(s) publié(s) réparti(s) dans ${stats.totalCategories} catégorie(s) active(s).`
              : 'Initié comme une bibliothèque collaborative pour les étudiants de géologie à Nouakchott, GeoRecherche centralise les ouvrages, cartes géologiques, supports de cours et formations SIG au sein d’une plateforme unique.'}
          </p>
          <p>
            {isAr
              ? 'تعتمد المنصة اليوم على بنية متكاملة توفر التصفح ثنائي اللغة (العربية والفرنسية)، والبحث الفوري المتقدم، وتوافقاً كاملاً مع الهواتف الذكية.'
              : 'La nouvelle architecture garantit un hébergement sécurisé, un support bilingue intégral français/arabe, ainsi qu’une interface optimisée pour ordinateurs et mobiles.'}
          </p>
        </div>
      </div>
    </div>
  )
}
