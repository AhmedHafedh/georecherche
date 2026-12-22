import type { Metadata } from 'next'
import { SITE_NAME } from '@/lib/constants'

/** Public address of the site, without a trailing slash */
export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '')
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (configured && !(vercel && configured.includes('//localhost'))) return configured
  return vercel ? `https://${vercel}` : 'http://localhost:3000'
}

/** French pages have no prefix, Arabic ones live under /ar */
export function localizedPath(locale: string, path: string): string {
  return locale === 'ar' ? `/ar${path === '/' ? '' : path}` : path
}

export function publicMetadata({
  locale,
  path,
  title,
  description,
}: {
  locale: string
  path: string
  title: string
  description?: string | null
}): Metadata {
  const canonical = localizedPath(locale, path)
  const summary = description?.trim().slice(0, 200) || undefined
  return {
    // Absolute: a title set by a layout would drop the site name from the pages below it
    title: { absolute: `${title} | ${SITE_NAME}` },
    description: summary,
    alternates: {
      canonical,
      languages: { fr: path, ar: localizedPath('ar', path), 'x-default': path },
    },
    openGraph: {
      title,
      description: summary,
      url: canonical,
      siteName: SITE_NAME,
      locale: locale === 'ar' ? 'ar_MR' : 'fr_FR',
      type: 'website',
    },
  }
}

type Text = { title: string; description: string }

/** Public pages whose text does not come from the database */
export const STATIC_PAGES: Record<string, { fr: Text; ar: Text }> = {
  '/recherche': {
    fr: { title: 'Rechercher un document', description: 'Cherchez un cours, une carte ou un mémoire de géologie par titre, catégorie ou format.' },
    ar: { title: 'البحث عن مستند', description: 'ابحث عن درس أو خريطة أو مذكرة في الجيولوجيا حسب العنوان أو التصنيف أو الصيغة.' },
  },
  '/geoformation': {
    fr: { title: 'GeoFormation : QGIS, ArcGIS et ENVI', description: 'Des leçons en vidéo et des supports pratiques pour apprendre la cartographie numérique.' },
    ar: { title: 'GeoFormation : QGIS و ArcGIS و ENVI', description: 'دروس بالفيديو ومواد تطبيقية لتعلّم رسم الخرائط الرقمية.' },
  },
  '/geoformation/qgis': {
    fr: { title: 'Cours QGIS pour géologues', description: 'Géoréférencer une carte, numériser des failles et mettre en page une carte géologique avec QGIS.' },
    ar: { title: 'دورة QGIS للجيولوجيين', description: 'إسقاط الخرائط ورقمنة الصدوع وإخراج خريطة جيولوجية ببرنامج QGIS.' },
  },
  '/geoformation/arcgis': {
    fr: { title: 'Cours ArcGIS pour géologues', description: 'Cartographier des permis et gérer des forages avec ArcGIS.' },
    ar: { title: 'دورة ArcGIS للجيولوجيين', description: 'رسم خرائط الرخص وإدارة آبار التنقيب ببرنامج ArcGIS.' },
  },
  '/geoformation/envi': {
    fr: { title: 'Cours ENVI : télédétection', description: 'Traiter des images Landsat, ASTER et Sentinel avec ENVI pour repérer des minéraux.' },
    ar: { title: 'دورة ENVI : الاستشعار عن بعد', description: 'معالجة صور Landsat و ASTER و Sentinel ببرنامج ENVI لتحديد المعادن.' },
  },
  '/a-propos': {
    fr: { title: 'À propos', description: 'La bibliothèque numérique du Département de Géologie de l’Université de Nouakchott.' },
    ar: { title: 'حول المنصة', description: 'المكتبة الرقمية لقسم الجيولوجيا بجامعة نواكشوط.' },
  },
  '/faq': {
    fr: { title: 'Questions fréquentes', description: 'Les réponses aux questions courantes sur GeoRecherche.' },
    ar: { title: 'الأسئلة الشائعة', description: 'إجابات عن الأسئلة الشائعة حول GeoRecherche.' },
  },
  '/contact': {
    fr: { title: 'Contact', description: 'Écrire à l’équipe GeoRecherche.' },
    ar: { title: 'اتصل بنا', description: 'راسل فريق GeoRecherche.' },
  },
  '/cgu': {
    fr: { title: 'Conditions d’utilisation', description: 'Les conditions d’utilisation de GeoRecherche.' },
    ar: { title: 'شروط الاستخدام', description: 'شروط استخدام منصة GeoRecherche.' },
  },
  '/confidentialite': {
    fr: { title: 'Confidentialité', description: 'La politique de confidentialité de GeoRecherche.' },
    ar: { title: 'الخصوصية', description: 'سياسة الخصوصية لمنصة GeoRecherche.' },
  },
}

/** `generateMetadata` of a page listed in STATIC_PAGES */
export function staticPageMetadata(path: keyof typeof STATIC_PAGES) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params
    return publicMetadata({ locale, path, ...STATIC_PAGES[path][locale === 'ar' ? 'ar' : 'fr'] })
  }
}
