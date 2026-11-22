'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import {
  MapPin,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Download,
  Compass,
  Info,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface GeologicalMap {
  id: string
  title: string
  title_ar: string
  scale: string
  feuille: string
  year: number
  domain: string
  domain_ar: string
  mineralizations: string[]
  mineralizations_ar: string[]
  description: string
  description_ar: string
  imageUrl: string
  fileName: string
  fileSize: string
}

const GEOLOGICAL_MAPS: GeologicalMap[] = [
  {
    id: 'akjoujt-200k',
    title: 'Carte Géologique d’Akjoujt au 1/200 000 (Feuille NE-28-VIII)',
    title_ar: 'الخريطة الجيولوجية لأكجوجت مقياس 1/200 000 (ورقة NE-28-VIII)',
    scale: '1/200 000',
    feuille: 'NE-28-VIII (Inchiri)',
    year: 1975,
    domain: 'Chaîne des Mauritanides & Socle Précambrien',
    domain_ar: 'سلسلة الموريتانيد وصخور القاعدة ما قبل الكامبري',
    mineralizations: ['Or (Au)', 'Cuivre (Cu)', 'Fer (BIF)', 'Nickel-Cobalt'],
    mineralizations_ar: ['ذهب (Au)', 'نحاس (Cu)', 'حديد (Fe)', 'نيكل وكوبالت'],
    description:
      'Levé géologique fondamental de la province métallogénique d’Akjoujt comprenant le gîte de Guelb Moghrein, les quartzites à magnétite et les séries volcanosédimentaires métamorphisées.',
    description_ar:
      'الرفع الجيولوجي الأساسي للمنطقة المنجمية بأكجوجت، ويشمل مكمن قلب امغرين، الكوارتزيت الممغنط وسلاسل الصخور البركانية الرسوبية المتحولة.',
    imageUrl:
      'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1600&q=80',
    fileName: 'Carte_Geologique_Akjoujt_200k.jpg',
    fileSize: '42.8 Mo',
  },
  {
    id: 'aleg-200k',
    title: 'Carte Géologique d’Aleg au 1/200 000 (Feuille ND-28-XX)',
    title_ar: 'الخريطة الجيولوجية لألاك مقياس 1/200 000 (ورقة ND-28-XX)',
    scale: '1/200 000',
    feuille: 'ND-28-XX (Brakna)',
    year: 1968,
    domain: 'Front des Mauritanides & Bassin Sédimentaire Côtier',
    domain_ar: 'جبهة الموريتانيد والحوض الرسوبي الساحلي',
    mineralizations: ['Phosphates (Bofal)', 'Substances utiles', 'Eaux souterraines'],
    mineralizations_ar: ['فوسفات (بوفال)', 'مواد صناعية مفيدة', 'مياه جوفية عميقة'],
    description:
      'Cartographie détaillée des contacts anormaux, des nappes de charriage de la chaîne hercynienne des Mauritanides et de la couverture sédimentaire crétacée à quaternaire.',
    description_ar:
      'الخرائطية الدقيقة للتراكب التكتوني لجبهة الموريتانيد وسلاسل الدفع، مع الغطاء الرسوبي من الكريتاسي إلى الرباعي.',
    imageUrl:
      'https://images.unsplash.com/photo-1569336415962-a4bd9f69cd83?auto=format&fit=crop&w=1600&q=80',
    fileName: 'Carte_Geologique_Aleg_200k.jpg',
    fileSize: '38.4 Mo',
  },
]

export default function CartesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [selectedMap, setSelectedMap] = React.useState<GeologicalMap>(GEOLOGICAL_MAPS[0])
  const [zoomLevel, setZoomLevel] = React.useState(1)
  const [isFullscreen, setIsFullscreen] = React.useState(false)

  const handleZoomIn = () => setZoomLevel((z) => Math.min(+(z + 0.3).toFixed(2), 3))
  const handleZoomOut = () => setZoomLevel((z) => Math.max(+(z - 0.3).toFixed(2), 0.7))
  const handleResetZoom = () => setZoomLevel(1)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-mineral-950 via-slate-900 to-geo-950 border border-border/80 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'المكتبة الخرائطية' : 'Cartothèque Numérique'}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {isAr ? 'الخرائط الجيولوجية لموريتانيا' : 'Cartes Géologiques Haute Résolution'}
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            {isAr
              ? 'الخرائط المرجعية الرسمية لمصلحة الأبحاث الجيولوجية والتعدين (DMG) والمكتب الفرنسي للأبحاث الجيولوجية (BRGM).'
              : 'Consultez, analysez et zoomez sur les feuilles géologiques historiques restaurées au 1/200 000.'}
          </p>
        </div>
      </div>

      {/* Map Selector Pills */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider me-2">
          {isAr ? 'اختر الخريطة :' : 'Sélectionner une feuille :'}
        </span>
        {GEOLOGICAL_MAPS.map((mapItem) => (
          <button
            key={mapItem.id}
            type="button"
            onClick={() => {
              setSelectedMap(mapItem)
              setZoomLevel(1)
            }}
            className={cn(
              'rounded-xl px-4 py-2.5 text-xs font-bold transition-all shadow-sm flex items-center gap-2 text-start',
              selectedMap.id === mapItem.id
                ? 'bg-geo-700 text-white shadow-geo-900/20 dark:bg-geo-600'
                : 'bg-card border border-border text-foreground hover:bg-muted'
            )}
          >
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isAr ? mapItem.title_ar : mapItem.title}</span>
            <Badge variant="outline" className="text-[10px] bg-background/50 shrink-0">
              {mapItem.scale}
            </Badge>
          </button>
        ))}
      </div>

      {/* Interactive Map Visualizer */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 items-start">
        <div className="lg:col-span-2 rounded-3xl border border-border bg-slate-950 overflow-hidden shadow-2xl flex flex-col">
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-3 text-white backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-emerald-400">{selectedMap.scale}</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-300 font-mono text-[11px]">{selectedMap.feuille}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleZoomOut}
                className="h-9 w-9 text-slate-300 hover:text-white hover:bg-slate-800"
                aria-label={isAr ? 'تصغير الخريطة' : 'Zoom arrière'}
                title={isAr ? 'تصغير' : 'Zoom arrière'}
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </Button>
              <span className="text-[11px] font-mono px-2 text-slate-300">
                {Math.round(zoomLevel * 100)}%
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleZoomIn}
                className="h-9 w-9 text-slate-300 hover:text-white hover:bg-slate-800"
                aria-label={isAr ? 'تكبير الخريطة' : 'Zoom avant'}
                title={isAr ? 'تكبير' : 'Zoom avant'}
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleResetZoom}
                className="h-9 w-9 text-slate-300 hover:text-white hover:bg-slate-800"
                aria-label={isAr ? 'إعادة ضبط التكبير' : 'Réinitialiser le zoom'}
                title={isAr ? 'إعادة ضبط' : 'Réinitialiser'}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </Button>
              <div className="h-4 w-px bg-slate-800 mx-1" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsFullscreen(true)}
                className="h-9 w-9 text-slate-300 hover:text-white hover:bg-slate-800"
                aria-label={isAr ? 'ملء الشاشة' : 'Plein écran'}
                title={isAr ? 'ملء الشاشة' : 'Plein écran'}
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Interactive Zoomable Viewport */}
          <div
            className={cn(
              'relative h-[380px] sm:h-[480px] w-full flex items-center justify-center bg-slate-950 p-4',
              zoomLevel > 1 ? 'overflow-auto' : 'overflow-hidden'
            )}
          >
            <div
              style={{
                width: zoomLevel > 1 ? `${Math.round(zoomLevel * 100)}%` : '100%',
                transition: 'width 0.25s ease-out',
              }}
              className="relative flex items-center justify-center select-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedMap.imageUrl}
                alt={isAr ? selectedMap.title_ar : selectedMap.title}
                style={{
                  transform: zoomLevel < 1 ? `scale(${zoomLevel})` : undefined,
                  transition: 'transform 0.25s ease-out',
                }}
                className="rounded-lg shadow-2xl object-contain max-h-[440px] w-auto"
              />
            </div>

            <div className="absolute bottom-3 start-3 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-xl text-[11px] text-white/90 border border-white/10 flex items-center gap-1.5 pointer-events-none">
              <Info className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? 'استخدم أزرار التحكم للتكبير وتمرير التفاصيل'
                  : 'Utilisez les commandes pour zoomer et faire défiler'}
              </span>
            </div>
          </div>
        </div>

        {/* Right col: Map Geological Specs & Download */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-6">
          <div className="space-y-2 text-start">
            <Badge variant="mineral" className="font-mono text-xs">
              {selectedMap.scale}
            </Badge>
            <h2 className="text-xl font-extrabold text-foreground leading-snug">
              {isAr ? selectedMap.title_ar : selectedMap.title}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr ? selectedMap.description_ar : selectedMap.description}
            </p>
          </div>

          <div className="space-y-3 text-xs border-t border-border pt-4">
            <div className="flex justify-between gap-2 py-1 border-b border-border/40">
              <span className="text-muted-foreground">
                {isAr ? 'المجال البنيوي :' : 'Domaine structural :'}
              </span>
              <span className="font-semibold text-foreground text-end">
                {isAr ? selectedMap.domain_ar : selectedMap.domain}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-border/40">
              <span className="text-muted-foreground">
                {isAr ? 'تاريخ الرفع :' : 'Année d’édition :'}
              </span>
              <span className="font-mono font-medium">{selectedMap.year}</span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-border/40">
              <span className="text-muted-foreground">
                {isAr ? 'حجم الملف :' : 'Taille haute définition :'}
              </span>
              <span className="font-mono font-bold text-geo-600">{selectedMap.fileSize}</span>
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {isAr ? 'المعادن والمؤشرات الاقتصادية :' : 'Minéralisations majeures :'}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(isAr ? selectedMap.mineralizations_ar : selectedMap.mineralizations).map((min) => (
                <Badge key={min} variant="earth" className="text-xs">
                  {min}
                </Badge>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Button asChild variant="geo" size="lg" className="w-full rounded-2xl font-bold shadow-md gap-2">
              <a
                href={selectedMap.imageUrl}
                download={selectedMap.fileName}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'تحميل الخريطة بدقة عالية' : 'Télécharger la carte HD'}</span>
              </a>
            </Button>
          </div>
        </div>
      </div>

      {/* Fullscreen Dialog Modal */}
      <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
        <DialogContent className="dark max-w-[95vw] h-[90vh] p-4 bg-slate-950 text-white border-slate-800 rounded-3xl flex flex-col">
          <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b border-slate-800">
            <DialogTitle className="text-base font-bold text-white">
              {isAr ? selectedMap.title_ar : selectedMap.title} ({selectedMap.scale})
            </DialogTitle>
          </DialogHeader>
          <div className="relative flex-1 overflow-auto flex items-center justify-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedMap.imageUrl}
              alt={isAr ? selectedMap.title_ar : selectedMap.title}
              className="max-h-full max-w-full object-contain rounded-xl"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
