'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Compass,
  MapPin,
  Mail,
  Phone,
  BookOpen,
  GraduationCap,
  Layers,
  Shield,
  FileText,
  ExternalLink,
  Heart,
} from 'lucide-react'

export function Footer() {
  const pathname = usePathname()
  const isAr = pathname?.startsWith('/ar')
  const locale = isAr ? 'ar' : 'fr'

  return (
    <footer className="w-full border-t border-border bg-slate-950 text-slate-200">
      {/* Upper Footer: Main columns */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Mission column (4 cols) */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-4">
            <Link href={`/${locale}`} className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-geo-600 to-mineral-600 text-white shadow-md">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5 text-emerald-300"
                  aria-hidden="true"
                >
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                  <path d="M2 12l10 5 10-5" />
                </svg>
              </div>
              <span className="text-2xl font-black tracking-tight text-white">
                Geo<span className="text-mineral-400">Recherche</span>
              </span>
            </Link>

            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              {isAr
                ? 'منصة أكاديمية وطنية موريتانية مكرسة لطلبة وباحثي علوم الأرض والتعدين والبيئة في جامعة نواكشوط، توفر الوصول المفتوح للوثائق والخرائط والدروس الجامعية.'
                : 'Plateforme académique nationale mauritanienne dédiée aux étudiants et chercheurs en géosciences, génie minier et environnement de l’Université de Nouakchott.'}
            </p>

            <div className="pt-2 flex flex-col space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-earth-500 shrink-0" />
                <span>
                  {isAr
                    ? 'كلية العلوم والتقنيات، جامعة نواكشوط، موريتانيا'
                    : 'Faculté des Sciences et Techniques, Université de Nouakchott, Mauritanie'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-geo-400 shrink-0" />
                <span>contact@georecherche.mr</span>
              </div>
            </div>
          </div>

          {/* Column 2: Formations LMD (3 cols) */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold tracking-wider uppercase text-white mb-4 flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-mineral-400" />
              <span>{isAr ? 'المسارات الأكاديمية' : 'Formations LMD'}</span>
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href={`/${locale}/formations/bg-s1-s2`}
                  className="hover:text-white transition-colors"
                >
                  {isAr ? 'بيولوجيا جيولوجيا (S1-S2)' : 'Licence 1 - BG (S1-S2)'}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/formations/geologie-s3-s4`}
                  className="hover:text-white transition-colors"
                >
                  {isAr ? 'الجيولوجيا العامة (S3-S4)' : 'Licence 2 - Géologie'}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/formations/geosciences-s5-s6`}
                  className="hover:text-white transition-colors"
                >
                  {isAr ? 'الجيوعلوم والبيئة (S5-S6)' : 'Licence 3 - Géosciences'}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/formations/geomine`}
                  className="hover:text-white transition-colors"
                >
                  {isAr ? 'جيولوجيا المناجم (S5-S6)' : 'Licence 3 - Géomine'}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/formations/master1`}
                  className="hover:text-white transition-colors"
                >
                  {isAr ? 'ماستر 1 جيولوجيا تطبيقية' : 'Master 1 Géologie'}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/formations/master2`}
                  className="hover:text-white transition-colors"
                >
                  {isAr ? 'ماستر 2 بحوث وميتالوجينيا' : 'Master 2 Recherche'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Ressources Thématiques (3 cols) */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold tracking-wider uppercase text-white mb-4 flex items-center gap-2">
              <Layers className="h-4 w-4 text-geo-400" />
              <span>{isAr ? 'المكتبة والوسائط' : 'Ressources'}</span>
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href={`/${locale}/livres`} className="hover:text-white transition-colors">
                  {isAr ? 'كتب ومراجع جيولوجية' : 'Ouvrages & Manuels'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/cartes`} className="hover:text-white transition-colors">
                  {isAr ? 'خرائط موريتانيا الجيولوجية' : 'Cartes Géologiques'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/ppt`} className="hover:text-white transition-colors">
                  {isAr ? 'عروض المحاضرات PPT' : 'Diaporamas PPT'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/recherches`} className="hover:text-white transition-colors">
                  {isAr ? 'أطروحات ورسائل التخرج' : 'Mémoires & Thèses'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/terrain`} className="hover:text-white transition-colors">
                  {isAr ? 'تقارير المدرسة الحقلية' : 'École de Terrain'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/geoformation`} className="hover:text-white transition-colors">
                  {isAr ? 'دورات QGIS و ArcGIS' : 'Formations SIG & Télédétection'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Liens utiles & Légal (2 cols) */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold tracking-wider uppercase text-white mb-4 flex items-center gap-2">
              <Shield className="h-4 w-4 text-earth-400" />
              <span>{isAr ? 'معلومات قانونية' : 'Informations'}</span>
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href={`/${locale}/a-propos`} className="hover:text-white transition-colors">
                  {isAr ? 'عن مبادرة GeoRecherche' : 'À propos du projet'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/cgu`} className="hover:text-white transition-colors">
                  {isAr ? 'شروط الاستخدام الأكاديمي' : 'Conditions Générales'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/confidentialite`} className="hover:text-white transition-colors">
                  {isAr ? 'سياسة الخصوصية' : 'Politique de confidentialité'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/faq`} className="hover:text-white transition-colors">
                  {isAr ? 'الأسئلة الشائعة (FAQ)' : 'Foire aux Questions'}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/contact`} className="hover:text-white transition-colors">
                  {isAr ? 'اتصل بالمشرفين' : 'Contact & Assistance'}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar: Copyright & Mauritania pride */}
      <div className="w-full border-t border-slate-900 bg-slate-950/80 py-6">
        <div className="w-full max-w-7xl mx-auto flex flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8 xl:px-10 text-xs text-slate-400">
          <p className="text-center sm:text-start">
            {isAr
              ? '© 2025 GeoRecherche — جامعة نواكشوط (موريتانيا). جميع الحقوق محفوظة.'
              : '© 2025 GeoRecherche — Université de Nouakchott (Mauritanie). Tous droits réservés.'}
          </p>

          <div className="flex items-center gap-2 text-slate-300">
            <span>
              {isAr
                ? 'صُمم لطلبة وباحثي علوم الأرض في'
                : 'Fait pour les géologues et étudiants de'}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
              <span>{isAr ? 'موريتانيا' : 'Mauritanie'}</span>
              <span aria-hidden="true">🇲🇷</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
