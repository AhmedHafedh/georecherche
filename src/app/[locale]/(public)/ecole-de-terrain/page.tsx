'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { Compass, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'

const TERRAIN_DOCS = [
  {
    id: 'terr-1',
    title: 'Rapport de Mission : École de terrain FST Axe Nouakchott - Akjoujt - Atar',
    title_ar: 'تقرير المدرسة الحقلية : مسار نواكشوط - أكجوجت - أطار',
    description:
      'Rapport officiel de campagne géologique : levés lithostratigraphiques de la chaîne des Mauritanides, cuesta de l’Adrar et cratère de Richat.',
    file_type: 'application/pdf',
    file_size: 26400000,
    category_id: 'terrain',
    category_name: 'École de terrain',
    semester_name: 'Licence 2 & 3',
    download_count: 890,
    created_at: '2024-02-15',
  },
  {
    id: 'terr-2',
    title:
      'Guide méthodologique de terrain : Utilisation de la boussole de géologue et confection de coupes',
    title_ar: 'دليل العمل الميداني : استخدام بوصلة الجيولوجي ورسم المقاطع التكتونية',
    description:
      'Protocoles de mesure du pendage, direction, linéations d’étirement et confection du carnet de terrain.',
    file_type: 'application/pdf',
    file_size: 14800000,
    category_id: 'terrain',
    category_name: 'École de terrain',
    semester_name: 'Tous cycles',
    download_count: 1120,
    created_at: '2024-01-20',
  },
  {
    id: 'terr-3',
    title: 'Étude pétrographique et structurale des formations précambriennes d’Akjoujt',
    title_ar: 'دراسة بتروغرافية وبنيوية لتكوينات ما قبل الكامبري في أكجوجت',
    description:
      'Rapport d’excursion minière sur les quartzites ferrifères, schistes et intrusions basiques.',
    file_type: 'application/pdf',
    file_size: 19500000,
    category_id: 'terrain',
    category_name: 'École de terrain',
    semester_name: 'Géomine',
    download_count: 760,
    created_at: '2023-12-10',
  },
  {
    id: 'terr-4',
    title: 'Coupe géologique synthétique de la falaise d’Atar et du bassin de Taoudeni',
    title_ar: 'المقطع الجيولوجي التركيبي لجرف أطار وحوض تاودني',
    description:
      'Analyse stratigraphique des grès, calcaires stromatolithiques et argilites néoprotérozoïques.',
    file_type: 'application/pdf',
    file_size: 22100000,
    category_id: 'terrain',
    category_name: 'École de terrain',
    semester_name: 'Licence 3',
    download_count: 640,
    created_at: '2023-11-28',
  },
]

export default function EcoleDeTerrainPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [search, setSearch] = React.useState('')

  const filtered = TERRAIN_DOCS.filter((d) => {
    const q = search.trim().toLowerCase()
    return (
      !q ||
      d.title.toLowerCase().includes(q) ||
      (d.title_ar && d.title_ar.toLowerCase().includes(q)) ||
      d.description.toLowerCase().includes(q)
    )
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-earth-950 via-slate-900 to-mineral-950 border border-border/80 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 max-w-3xl space-y-3">
          <Badge variant="earth" className="font-mono text-xs uppercase">
            {isAr ? 'الميدان الصحراوي' : 'Stages de Terrain FST'}
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {isAr ? 'المدرسة الحقلية والرحلات الجيولوجية' : 'École Pratique de Terrain'}
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            {isAr
              ? 'تقارير الرحلات الميدانية والحملات الاستكشافية السنوية لطلاب كلية العلوم والتقنيات عبر المسارات الجيولوجية الكبرى في موريتانيا.'
              : 'Retrouvez les guides méthodologiques, rapports de levés géologiques et coupes structurales des campagnes de terrain en Adrar et Inchiri.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={isAr ? 'بحث في تقارير الميدان' : 'Filtrer les rapports de terrain'}
            placeholder={isAr ? 'بحث في تقارير الميدان...' : 'Filtrer les rapports de terrain...'}
            className="ps-10 h-10 rounded-xl text-start"
          />
          <Search
            className="absolute start-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
        </div>
        <span className="text-xs text-muted-foreground font-medium">
          {filtered.length} {isAr ? 'تقرير متوفر' : 'rapport(s)'}
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
            <DocumentCard key={doc.id} document={doc} locale={locale} />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-border p-12 text-center space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted mx-auto text-muted-foreground">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'لا توجد تقارير مطابقة للبحث' : 'Aucun rapport trouvé'}
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSearch('')}
            className="rounded-xl"
          >
            {isAr ? 'إعادة ضبط البحث' : 'Réinitialiser'}
          </Button>
        </div>
      )}
    </div>
  )
}
