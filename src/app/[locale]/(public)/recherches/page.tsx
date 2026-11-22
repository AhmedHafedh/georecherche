'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { FileText, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DocumentCard } from '@/components/documents/DocumentCard'

const RECHERCHES_DATA = [
  {
    id: 'rech-1',
    title:
      'Thèse de Doctorat : Évolution géodynamique et métallogénie du craton Ouest-Africain en Mauritanie',
    title_ar:
      'أطروحة دكتوراه : التطور الجيوديناميكي والميتالوجيني للدرع الإفريقي الغربي في موريتانيا',
    description:
      'Thèse fondamentale du Dr. El Houssein Abdeina analysant la géochronologie U-Pb, la lithostratigraphie et les minéralisations du socle archéen.',
    file_type: 'application/pdf',
    file_size: 48500000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'or',
    company: 'Université',
    author: 'Dr. El Houssein Abdeina',
    download_count: 1420,
    year: 2021,
    created_at: '2024-01-10',
  },
  {
    id: 'rech-2',
    title:
      'Exploration des pegmatites à lithium de la zone de Tasiast-Tirijit : cas de Khneifissat',
    title_ar:
      'استكشاف صخور البغماتيت الحاملة لليثيوم في منطقة تازيازت-تيجيريت : حالة خنيفيسات',
    description:
      'PFE Ingénieur sur la caractérisation minéralogique du spodumène et lépidolite par diffraction des rayons X (DRX) et géochimie.',
    file_type: 'application/pdf',
    file_size: 32100000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'lithium',
    company: 'Kinross / Tasiast',
    author: 'Étudiant PFE Ingénieur',
    download_count: 1280,
    year: 2023,
    created_at: '2024-02-14',
  },
  {
    id: 'rech-3',
    title:
      'Enrichissement du minerai de fer en voie humide à l’usine Guelb El Rhein (SNIM)',
    title_ar:
      'تركيز خام الحديد بالطريقة الرطبة في مصنع قلب الغين (الشركة الوطنية للصناعة والمناجم - سنيم)',
    description:
      'Optimisation des séparateurs magnétiques haute intensité et bilans métallurgiques dans l’usine de valorisation du fer.',
    file_type: 'application/pdf',
    file_size: 29400000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'fer',
    company: 'SNIM',
    author: 'Ingénieur SNIM',
    download_count: 1560,
    year: 2022,
    created_at: '2023-11-25',
  },
  {
    id: 'rech-4',
    title: 'Gestion des stockpiles au gisement aurifère de Tasiast (Kinross Mauritanie)',
    title_ar: 'تسيير مخزونات خام الذهب (Stockpiles) في منجم تازيازت (كينروس)',
    description:
      'Contrôle des teneurs d’alimentation du broyeur, réconciliation géologique et modèles géostatistiques de krigeage ordinaire.',
    file_type: 'application/pdf',
    file_size: 24700000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'or',
    company: 'Kinross / Tasiast',
    author: 'Ingénieur des Mines',
    download_count: 1190,
    year: 2023,
    created_at: '2023-12-05',
  },
  {
    id: 'rech-5',
    title:
      'Étude des enjeux opérationnels et environnementaux de la nouvelle usine d’or de MCM (Akjoujt)',
    title_ar:
      'دراسة الرهانات التشغيلية والبيئية لمصنع معالجة الذهب الجديد بشركة نحاس موريتانيا (MCM)',
    description:
      'Analyse du procédé de flottation et lixiviation au cyanure avec dispositif de gestion des résidus et remblaiement.',
    file_type: 'application/pdf',
    file_size: 27800000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'cuivre',
    company: 'MCM',
    author: 'Mémoire Master FST',
    download_count: 890,
    year: 2022,
    created_at: '2023-10-18',
  },
  {
    id: 'rech-6',
    title: 'L’efficacité du système Smart Tag pour le suivi du minerai d’or à Tasiast',
    title_ar: 'فاعلية نظام Smart Tag في التتبع الذكي لمسار خام الذهب في منجم تازيازت',
    description:
      'Traçabilité du minerai depuis l’abattage à l’explosif jusqu’au concasseur primaire pour minimiser la dilution minière.',
    file_type: 'application/pdf',
    file_size: 19600000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'or',
    company: 'Kinross / Tasiast',
    author: 'Ingénieur Exploitation',
    download_count: 940,
    year: 2023,
    created_at: '2024-01-28',
  },
  {
    id: 'rech-7',
    title: 'Potentiel minier en Uranium de la province du Tiris et dorsale Reguibat',
    title_ar: 'المقدرات المنجمية لليورانيوم في إقليم تيرس وسلسلة الركيبات',
    description:
      'Synthèse des anomalies radiométriques aéroportées et minéralisations calcrètes en carnotite.',
    file_type: 'application/pdf',
    file_size: 33800000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'uranium',
    company: 'Université',
    author: 'Chercheur Géologue',
    download_count: 670,
    year: 2022,
    created_at: '2023-09-12',
  },
  {
    id: 'rech-8',
    title: 'Production d’Hydrogène Vert en Mauritanie : Potentiel géologique et énergétique',
    title_ar: 'إنتاج الهيدروجين الأخضر في موريتانيا : الإمكانات الجيولوجية والطاقوية',
    description:
      'Étude d’opportunité sur le stockage souterrain en cavités salines et ressources en eau déminéralisée pour les méga-projets NOUR et AMAN.',
    file_type: 'application/pdf',
    file_size: 22400000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'hydrogene',
    company: 'Université / Ministère',
    author: 'Équipe de Recherche FST',
    download_count: 1340,
    year: 2024,
    created_at: '2024-03-01',
  },
  {
    id: 'rech-9',
    title: 'Dessalement d’eau de mer par osmose inverse pour l’alimentation de Nouadhibou',
    title_ar: 'تحلية مياه البحر بالتناضح العكسي لتزويد مدينة نواذيبو بالمياه الصالحة للشرب',
    description:
      'Diplôme Ingénieur d’État par Sidi Mouhamed EHMEYADA : étude de faisabilité technique et impact hydrogéologique.',
    file_type: 'application/pdf',
    file_size: 31200000,
    category_id: 'recherches',
    category_name: 'Recherches & Thèses',
    commodity: 'eau',
    company: 'SNDE / FST',
    author: 'Sidi Mouhamed EHMEYADA',
    download_count: 1120,
    year: 2023,
    created_at: '2023-12-20',
  },
]

export default function RecherchesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [searchTerm, setSearchTerm] = React.useState('')
  const [selectedCommodity, setSelectedCommodity] = React.useState('all')

  const filteredRecherches = React.useMemo(() => {
    return RECHERCHES_DATA.filter((item) => {
      const q = searchTerm.toLowerCase().trim()
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.title_ar && item.title_ar.toLowerCase().includes(q)) ||
        item.description.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q)

      const matchesCommodity =
        selectedCommodity === 'all' || item.commodity === selectedCommodity

      return matchesSearch && matchesCommodity
    })
  }, [searchTerm, selectedCommodity])

  const handleReset = () => {
    setSearchTerm('')
    setSelectedCommodity('all')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-geo-950 via-slate-900 to-mineral-950 border border-border/80 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 max-w-3xl space-y-3">
          <Badge variant="geo" className="font-mono text-xs uppercase">
            {isAr ? 'الأطروحات والمذكرات' : 'Fonds Thèses & PFE'}
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {isAr ? 'البحوث والرسائل الأكاديمية والمنجمية' : 'Mémoires, Thèses & Rapports Miniers'}
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            {isAr
              ? 'مجموعة تضم أطروحات دكتوراه ومذكرات تخرج مهندسين ودراسات ميدانية من كبرى المنشآت المنجمية الوطنية (SNIM, Kinross Tasiast, MCM).'
              : 'Accédez aux travaux de recherche de pointe sur l’or, le fer, le cuivre, le lithium, l’uranium et l’hydrogène vert en Mauritanie.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label={isAr ? 'ابحث في المذكرات' : 'Rechercher une thèse'}
            placeholder={
              isAr
                ? 'ابحث في المذكرات (مثال: تازيازت، سنيم، ليثيوم)...'
                : 'Rechercher une thèse, auteur ou gisement...'
            }
            className="ps-10 h-10 rounded-xl text-start"
          />
          <Search
            className="absolute start-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {[
            { id: 'all', fr: 'Tous', ar: 'الكل' },
            { id: 'or', fr: 'Or (Au)', ar: 'الذهب' },
            { id: 'fer', fr: 'Fer (Fe)', ar: 'الحديد' },
            { id: 'cuivre', fr: 'Cuivre (Cu)', ar: 'النحاس' },
            { id: 'lithium', fr: 'Lithium (Li)', ar: 'الليثيوم' },
            { id: 'uranium', fr: 'Uranium (U)', ar: 'اليورانيوم' },
            { id: 'hydrogene', fr: 'Hydrogène', ar: 'الهيدروجين' },
            { id: 'eau', fr: 'Eau & Dessalement', ar: 'المياه' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCommodity(c.id)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
                selectedCommodity === c.id
                  ? 'bg-geo-700 text-white dark:bg-geo-600 shadow-sm'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {isAr ? c.ar : c.fr}
            </button>
          ))}
        </div>
      </div>

      {filteredRecherches.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRecherches.map((doc) => (
            <DocumentCard key={doc.id} document={doc} locale={locale} />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-border p-12 text-center space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted mx-auto text-muted-foreground">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'لا توجد أبحاث مطابقة للبحث' : 'Aucune thèse ou mémoire trouvé'}
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={handleReset} className="rounded-xl">
            {isAr ? 'إعادة ضبط الفلاتر' : 'Réinitialiser'}
          </Button>
        </div>
      )}
    </div>
  )
}
