'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { Award, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'

const MANARA_DOCS = [
  {
    id: 'manara-1',
    title: 'أمير الظل : مهندس على الطريق',
    title_ar: 'أمير الظل : مهندس على الطريق',
    description: 'كتاب ومذكرات وثائقية ملهمة تم حفظها ضمن قسم منارة المقاومة في الموقع الأصلي.',
    file_type: 'application/pdf',
    file_size: 16500000,
    category_id: 'manara',
    category_name: 'منارة المقاومة',
    gdrive_id: '1ks1MHWKgpCEQAHO-4QaO3LWzJV2oIkVl',
    download_count: 890,
    created_at: '2024-01-10',
  },
  {
    id: 'manara-2',
    title: 'الشوك والقرنفل (رواية يحيى السنوار)',
    title_ar: 'الشوك والقرنفل (رواية يحيى السنوار)',
    description: 'رواية وثائقية تاريخية وثقافية تجسد المسار النضالي.',
    file_type: 'application/pdf',
    file_size: 22400000,
    category_id: 'manara',
    category_name: 'منارة المقاومة',
    gdrive_id: '1kRcfGHF3wKtfjrEhetF3u_1QIp8fAK5O',
    download_count: 1450,
    created_at: '2024-02-14',
  },
  {
    id: 'manara-3',
    title: 'المهندسة ملاك',
    title_ar: 'المهندسة ملاك',
    description: 'سيرة وثائقية تكريمية للمهندسة الفلسطينية الشابة.',
    file_type: 'application/pdf',
    file_size: 11200000,
    category_id: 'manara',
    category_name: 'منارة المقاومة',
    gdrive_id: '1l3OMgcmzwMFC1ZWkc0YjdYLdxLoCXseA',
    download_count: 530,
    created_at: '2024-01-22',
  },
  {
    id: 'manara-4',
    title: 'دعوة المجاهدين',
    title_ar: 'دعوة المجاهدين',
    description: 'وثيقة تاريخية وفكرية ضمن رصيد منارة المقاومة.',
    file_type: 'application/pdf',
    file_size: 9800000,
    category_id: 'manara',
    category_name: 'منارة المقاومة',
    gdrive_id: '1l3DcYxcS3XSogW8DFxy8Ln2EL7UmIc1r',
    download_count: 420,
    created_at: '2024-01-15',
  },
  {
    id: 'manara-5',
    title: 'مهندس على طريق',
    title_ar: 'مهندس على طريق',
    description: 'كتاب ومسار توثيقي في الهندسة والنضال الوطني.',
    file_type: 'application/pdf',
    file_size: 14700000,
    category_id: 'manara',
    category_name: 'منارة المقاومة',
    gdrive_id: '1l0qsanH6HgQSBIe2AuLNj1usA21oMvj7',
    download_count: 610,
    created_at: '2024-02-01',
  },
]

export default function ManaraPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [search, setSearch] = React.useState('')

  const filtered = MANARA_DOCS.filter((d) => {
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
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-950 via-slate-900 to-geo-950 border border-border/80 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 max-w-3xl space-y-3">
          <Badge variant="earth" className="font-mono text-xs uppercase">
            {isAr ? 'قسم توثيقي خاص' : 'Section Spéciale'}
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {isAr ? 'منارة المقاومة' : 'Manara Al-Muqawama'}
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            {isAr
              ? 'قسم ثقافي وتوثيقي خاص موروث من المنصة الأصلية، يضم كتباً وروايات تاريخية وفكرية.'
              : 'Collection documentaire et historique préservée du site original dans le respect de l’héritage de la plateforme.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={isAr ? 'بحث في كتب منارة المقاومة' : 'Filtrer les ouvrages'}
            placeholder={isAr ? 'بحث في كتب منارة المقاومة...' : 'Filtrer les ouvrages...'}
            className="ps-10 h-10 rounded-xl text-start"
          />
          <Search
            className="absolute start-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
        </div>
        <span className="text-xs text-muted-foreground font-medium">
          {filtered.length} {isAr ? 'مؤلف متوفر' : 'ouvrage(s)'}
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
            <Award className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'لا توجد مؤلفات مطابقة للبحث' : 'Aucun ouvrage trouvé'}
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
