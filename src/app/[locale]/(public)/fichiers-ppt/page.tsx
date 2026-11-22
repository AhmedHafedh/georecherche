'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { Presentation, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'

const PPT_DOCS = [
  {
    id: 'ppt-1',
    title: 'Complexes alcalins et carbonatites de Mauritanie (Soutenance)',
    title_ar: 'المركبات القلوية وصخور الكاربوناتايت في موريتانيا (عرض تخرج)',
    description:
      'Diaporama complet analysant les massifs intrusifs alcalins du Bou Naga et de Richat.',
    file_type: 'application/vnd.ms-powerpoint',
    file_size: 14200000,
    category_id: 'ppt',
    category_name: 'Fichiers PPT',
    semester_name: 'Master 2',
    download_count: 512,
    created_at: '2024-02-10',
  },
  {
    id: 'ppt-2',
    title: 'Cours magistral : Cristallographie géométrique et lois de symétrie',
    title_ar: 'محاضرة : علم البلورات الهندسي وقوانين التناظر البلوري',
    description:
      'Présentation PPT illustrée avec projections stéréographiques et systèmes cristallins.',
    file_type: 'application/vnd.ms-powerpoint',
    file_size: 18500000,
    category_id: 'ppt',
    category_name: 'Fichiers PPT',
    semester_name: 'BG S1',
    download_count: 730,
    created_at: '2024-01-15',
  },
  {
    id: 'ppt-3',
    title: 'Exploration minérale et échantillonnage géochimique de surface',
    title_ar: 'الاستكشاف المعدني وأخذ العينات الجيوكيميائية السطحية',
    description:
      'Présentation des protocoles de tarière, tranchées et sédiments de ruisseau (Stream Sediments).',
    file_type: 'application/vnd.ms-powerpoint',
    file_size: 21800000,
    category_id: 'ppt',
    category_name: 'Fichiers PPT',
    semester_name: 'Géomine S5',
    download_count: 620,
    year: 2023,
    created_at: '2023-11-20',
  },
  {
    id: 'ppt-4',
    title: 'Diaporama : Géophysique appliquée (Méthodes Électriques & Sismiques)',
    title_ar: 'عرض : الجيوفيزياء التطبيقية (الطرق الكهربائية والزلزالية الانكسارية)',
    description:
      'Panneaux de résistivité électrique Schlumberger/Wenner appliqués à la détection d’aquifères fissurés.',
    file_type: 'application/vnd.ms-powerpoint',
    file_size: 16400000,
    category_id: 'ppt',
    category_name: 'Fichiers PPT',
    semester_name: 'Géosciences S6',
    download_count: 890,
    created_at: '2024-03-05',
  },
]

export default function FichiersPptPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [search, setSearch] = React.useState('')

  const filtered = PPT_DOCS.filter((d) => {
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
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-950 via-slate-900 to-geo-950 border border-border/80 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 max-w-3xl space-y-3">
          <Badge variant="ppt" className="font-mono text-xs uppercase">
            PowerPoint (.pptx)
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {isAr ? 'عروض المحاضرات والندوات (PPT)' : 'Diaporamas & Présentations PPT'}
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            {isAr
              ? 'مجموعة من العروض التقديمية المصورة الخاصة بالمحاضرات الجامعية، حلقات البحث ومشاريع التخرج.'
              : 'Supports de projection officiels des cours magistraux de la FST et soutenances étudiantes.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={isAr ? 'بحث في العروض' : 'Filtrer les présentations PPT'}
            placeholder={isAr ? 'بحث في العروض...' : 'Filtrer les présentations PPT...'}
            className="ps-10 h-10 rounded-xl text-start"
          />
          <Search
            className="absolute start-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
        </div>
        <span className="text-xs text-muted-foreground font-medium">
          {filtered.length} {isAr ? 'عرض متاح' : 'diaporama(s)'}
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
            <Presentation className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'لا توجد عروض مطابقة للبحث' : 'Aucun diaporama correspondant'}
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
