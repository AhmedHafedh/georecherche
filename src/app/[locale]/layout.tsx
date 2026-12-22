import type { Metadata } from 'next'
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from 'next/font/google'
import { notFound } from 'next/navigation'
import { Toaster } from 'sonner'
import { ThemeProvider } from '@/components/providers/ThemeProvider'
import { AuthProvider } from '@/components/providers/AuthProvider'
import { LOCALES } from '@/lib/constants'
import { siteUrl } from '@/lib/seo'
import '../globals.css'

// One family drawn for both scripts, so French and Arabic pages share the same voice
const plex = IBM_Plex_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plex',
})
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plex-arabic',
})

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('georecherche-theme')||'light';var r=document.documentElement;r.classList.remove('light','dark');if(t==='system'){var d=window.matchMedia('(prefers-color-scheme: dark)').matches;r.classList.add(d?'dark':'light');}else if(t==='dark'||t==='light'){r.classList.add(t);}else{r.classList.add('light');}}catch(e){}})();`

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }))

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const isAr = locale === 'ar'

  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: isAr
        ? 'GeoRecherche — الموارد الجيوعلمية الجامعية | جامعة نواكشوط'
        : 'GeoRecherche — Ressources Géoscientifiques Universitaires',
      template: '%s | GeoRecherche',
    },
    description: isAr
      ? 'منصة جامعية موريتانية متخصصة في الموارد الجيوعلمية والخرائط والكتب لطلبة وباحثي علوم الأرض بجامعة نواكشوط'
      : 'Plateforme universitaire mauritanienne de ressources géoscientifiques pour étudiants et chercheurs',
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (locale !== 'fr' && locale !== 'ar') notFound()

  const isRtl = locale === 'ar'

  return (
    <html lang={locale} dir={isRtl ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${plex.variable} ${plexArabic.variable} ${
          isRtl ? 'font-arabic' : 'font-sans'
        } antialiased min-h-screen bg-background text-foreground`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {isRtl ? 'الانتقال إلى المحتوى الرئيسي' : 'Aller au contenu principal'}
        </a>
        <ThemeProvider defaultTheme="light">
          <AuthProvider>
            {children}
            <Toaster richColors position={isRtl ? 'bottom-left' : 'bottom-right'} />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
