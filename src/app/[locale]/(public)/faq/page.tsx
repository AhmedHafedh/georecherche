'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export default function FaqPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [openIndex, setOpenIndex] = React.useState<number | null>(0)

  const faqItems = [
    {
      q: 'L’accès aux documents de GeoRecherche est-il totalement gratuit ?',
      q_ar: 'هل الوصول لكافة وثائق ومراجع المنصة مجاني بالكامل ؟',
      a: 'Oui, l’intégralité des livres, thèses, polycopiés et cartes géologiques hébergés sur la plateforme sont accessibles librement et gratuitement dans le cadre de la mission éducative universitaire.',
      a_ar: 'نعم، كافة الكتب والمذكرات والخرائط الجيولوجية المتاحة على المنصة مجانية 100% ومفتوحة المصدر لخدمة التعليم العالي والبحث العلمي.',
    },
    {
      q: 'Pourquoi dois-je créer un compte pour télécharger les documents ?',
      q_ar: 'لماذا يُطلب إنشاء حساب لتنزيل الملفات ؟',
      a: 'La création de compte permet de vous offrir un espace personnel pour enregistrer vos documents favoris, retrouver votre historique de téléchargements et assurer la traçabilité académique des ressources.',
      a_ar: 'يتيح لك الحساب الشخصي حفظ مراجعك في قائمة المفضلة، واسترجاع سجل التنزيلات السابقة، كما يساعد في توفير إحصائيات دقيقة عن استخدام الموارد.',
    },
    {
      q: 'Comment sont organisées les formations universitaires sur la plateforme ?',
      q_ar: 'كيف تم تنظيم المسارات التكوينية في الموقع ؟',
      a: 'La structure respecte scrupuleusement le système LMD de la Faculté des Sciences et Techniques de Nouakchott : du tronc commun Licence 1 (BG) jusqu’au Master 2 recherche et génie minier (Géomine).',
      a_ar: 'تم اعتماد التقسيم الرسمي لنظام LMD المطبق في كلية العلوم والتقنيات بجامعة نواكشوط : بدءاً من L1 (بيولوجيا وجيولوجيا) وحتى الماستر المتخصص والمدرسة الحقلية.',
    },
    {
      q: 'Puis-je proposer mon mémoire de fin d’études ou un rapport de stage ?',
      q_ar: 'هل يمكنني إرسال مذكرة تخرجي أو تقرير تدريبي لإضافته للمنصة ؟',
      a: 'Absolument ! Les étudiants diplômés de la FST peuvent soumettre leurs mémoires et rapports validés par leur jury via la rubrique Contact afin d’enrichir le patrimoine scientifique mauritanien.',
      a_ar: 'بالتأكيد ! نرحب بكافة مذكرات التخرج وتقارير التدريب الميداني المعتمدة من لجان المناقشة بالكلية لإدراجها بعد المراجعة الأكاديمية.',
    },
    {
      q: 'Comment utiliser les cours de la section GeoFormation ?',
      q_ar: 'كيف أستفيد من تكوينات قسم GeoFormation ؟',
      a: 'La section GeoFormation rassemble des cours vidéo YouTube intégrés (QGIS, ArcGIS, ENVI) accompagnés de supports de présentation PPTX et de notices d’exercices pratiques directement consultables.',
      a_ar: 'يضم هذا القسم دورات فيديو عملية لبرمجيات QGIS و ArcGIS و ENVI مرفقة بملفات عروض PPTX جاهزة للتحميل والمتابعة الذاتية.',
    },
  ]

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <Badge variant="geo" className="text-xs font-semibold">
          {isAr ? 'الأسئلة الشائعة' : 'Foire aux Questions'}
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-foreground">
          {isAr ? 'كل ما تود معرفته عن المنصة' : 'Questions Fréquentes'}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {isAr
            ? 'إجابات واضحة عن كيفية الاستفادة المثلى من المستودع العلمي لجامعة نواكشوط.'
            : 'Retrouvez toutes les réponses concernant l’accès, les téléchargements et l’utilisation académique.'}
        </p>
      </div>

      <div className="space-y-4">
        {faqItems.map((item, index) => {
          const isOpen = openIndex === index
          return (
            <div
              key={index}
              className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm transition-all"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex w-full items-center justify-between p-5 text-start font-bold text-sm sm:text-base text-foreground transition-colors hover:bg-muted/30"
              >
                <span>{isAr ? item.q_ar : item.q}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'h-5 w-5 text-muted-foreground transition-transform duration-200 shrink-0 ms-4',
                    isOpen && 'rotate-180 text-geo-600'
                  )}
                />
              </button>
              {isOpen && (
                <div className="border-t border-border/50 px-5 pb-5 pt-3 text-xs sm:text-sm text-muted-foreground leading-relaxed bg-muted/10 text-start">
                  {isAr ? item.a_ar : item.a}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
