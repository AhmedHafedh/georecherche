'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, notFound } from 'next/navigation'
import { Search, ArrowLeft, ArrowRight, BookOpen } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { DocumentCard } from '@/components/documents/DocumentCard'

interface FormationInfo {
  title: string
  title_ar: string
  level: string
  level_ar: string
  semesters: { id: string; name: string; name_ar: string }[]
  desc: string
  desc_ar: string
  color: string
  documents: {
    id: string
    title: string
    title_ar?: string
    description: string
    file_type: string
    file_size: number
    semester_id: string
    semester_name: string
    category_name: string
    download_count: number
    created_at: string
  }[]
}

const FORMATIONS_DATABASE: Record<string, FormationInfo> = {
  'bg-s1-s2': {
    title: 'Licence 1 — Biologie Géologie (Tronc Commun BG)',
    title_ar: 'ليسانس 1 — بيولوجيا وجيولوجيا (الجذع المشترك)',
    level: 'Licence 1 LMD',
    level_ar: 'السنة الأولى جامعية',
    semesters: [
      { id: 'all', name: 'Tous les semestres', name_ar: 'كل الفصول' },
      { id: 's1', name: 'Semestre 1', name_ar: 'الفصل الأول (S1)' },
      { id: 's2', name: 'Semestre 2', name_ar: 'الفصل الثاني (S2)' },
    ],
    desc: 'Formation de base pluridisciplinaire : géodynamique interne et externe du globe, cristallographie, minéralogie optique et chimie minérale.',
    desc_ar:
      'التكوين الأساسي متعدد التخصصات : الديناميكا الباطنية والسطحية للأرض، علم البلورات، المعادن والكيمياء.',
    color: 'from-emerald-950 via-slate-900 to-geo-950',
    documents: [
      {
        id: 'bg-1',
        title: 'Géodynamique Interne du Globe : Tectonique des plaques et sismicité',
        title_ar: 'الديناميكا الباطنية للكرة الأرضية : تكتونية الصفائح والزلازل',
        description:
          'Polycopié complet du cours magistral S1 dispensé à la Faculté des Sciences de Nouakchott.',
        file_type: 'application/pdf',
        file_size: 14200000,
        semester_id: 's1',
        semester_name: 'Semestre 1',
        category_name: 'BG (S1)',
        download_count: 780,
        created_at: '2024-01-10',
      },
      {
        id: 'bg-2',
        title: 'Cristallographie géométrique : Réseaux de Bravais et symétries',
        title_ar: 'علم البلورات الهندسي : شبكات برافيه ومستويات التناظر',
        description:
          'Fascicule de travaux dirigés avec exercices types résolus et fiches de projection stéréographique.',
        file_type: 'application/pdf',
        file_size: 9800000,
        semester_id: 's1',
        semester_name: 'Semestre 1',
        category_name: 'BG (S1)',
        download_count: 650,
        created_at: '2024-01-15',
      },
      {
        id: 'bg-3',
        title: 'Géodynamique Externe : Altération météorique, érosion et sédimentogenèse',
        title_ar: 'الديناميكا السطحية : التجوية، التعرية وتشكل الرواسب',
        description:
          'Cours officiel du second semestre sur les processus de transport éolien et fluvial en milieu aride.',
        file_type: 'application/pdf',
        file_size: 16100000,
        semester_id: 's2',
        semester_name: 'Semestre 2',
        category_name: 'BG (S2)',
        download_count: 590,
        created_at: '2024-02-05',
      },
      {
        id: 'bg-4',
        title: 'Fascicule TP S2 : Reconnaissance macroscopique des minéraux et roches',
        title_ar: 'دفتر الأعمال التطبيقية S2 : التعرف العياني على المعادن والصخور',
        description:
          'Guide pratique pour l’identification des quartz, feldspaths, micas, pyroxènes et carbonates.',
        file_type: 'application/pdf',
        file_size: 11500000,
        semester_id: 's2',
        semester_name: 'Semestre 2',
        category_name: 'BG (S2)',
        download_count: 830,
        created_at: '2024-02-20',
      },
    ],
  },
  'geologie-s3-s4': {
    title: 'Licence 2 — Géologie Fondamentale & Pétrologie',
    title_ar: 'ليسانس 2 — الجيولوجيا الأساسية وعلم الصخور',
    level: 'Licence 2 LMD',
    level_ar: 'السنة الثانية جامعية',
    semesters: [
      { id: 'all', name: 'Tous les semestres', name_ar: 'كل الفصول' },
      { id: 's3', name: 'Semestre 3', name_ar: 'الفصل الثالث (S3)' },
      { id: 's4', name: 'Semestre 4', name_ar: 'الفصل الرابع (S4)' },
    ],
    desc: 'Approfondissement en pétrologie magmatique, sédimentaire et métamorphique, stratigraphie séquentielle et géophysique appliquée.',
    desc_ar:
      'تعميق المعارف في صخور الصهارة، الرسوب والتحول، والطبقات التتابعية والجيوفيزياء.',
    color: 'from-geo-950 via-slate-900 to-mineral-950',
    documents: [
      {
        id: 'geo-1',
        title: 'Pétrologie Magmatique S3 : Genèse et évolution des magmas',
        title_ar: 'علم الصخور الصهارية S3 : نشأة وتطور الصهارة',
        description:
          'Diagrammes TAS, classification de Streckeisen et géochimie des éléments en trace.',
        file_type: 'application/pdf',
        file_size: 21400000,
        semester_id: 's3',
        semester_name: 'Semestre 3',
        category_name: 'Géologie (S3)',
        download_count: 940,
        created_at: '2024-01-18',
      },
      {
        id: 'geo-2',
        title: 'Géophysique Appliquée S4 : Méthodes électriques et gravimétriques',
        title_ar: 'الجيوفيزياء التطبيقية S4 : المسوحات الكهربائية والجاذبية',
        description:
          'Sondages électriques verticaux (SEV) et traînés pour la prospection de nappes phréatiques.',
        file_type: 'application/pdf',
        file_size: 17800000,
        semester_id: 's4',
        semester_name: 'Semestre 4',
        category_name: 'Géologie (S4)',
        download_count: 820,
        created_at: '2024-03-02',
      },
    ],
  },
  'geosciences-s5-s6': {
    title: 'Licence 3 — Géosciences & Environnement',
    title_ar: 'ليسانس 3 — الجيوعلوم والبيئة',
    level: 'Licence 3 LMD',
    level_ar: 'السنة الثالثة جامعية',
    semesters: [
      { id: 'all', name: 'Tous les semestres', name_ar: 'كل الفصول' },
      { id: 's5', name: 'Semestre 5', name_ar: 'الفصل الخامس (S5)' },
      { id: 's6', name: 'Semestre 6', name_ar: 'الفصل السادس (S6)' },
    ],
    desc: 'Hydrogéologie quantitative, géologie structurale avancée de la Mauritanie, SIG environnemental et risques naturels.',
    desc_ar:
      'الهيدروجيولوجيا الكمية، جيولوجيا موريتانيا البنيوية المتقدمة ونظم المعلومات البيئية.',
    color: 'from-cyan-950 via-slate-900 to-geo-950',
    documents: [
      {
        id: 'geosc-1',
        title: 'Hydrogéologie du Sahara et des bassins sédimentaires mauritaniens',
        title_ar: 'هيدروجيولوجيا الصحراء والأحواض الرسوبية الموريتانية',
        description: 'Évaluation des réserves aquifères du Trarza, Gorgol et couloir d’Aftout.',
        file_type: 'application/pdf',
        file_size: 26800000,
        semester_id: 's5',
        semester_name: 'Semestre 5',
        category_name: 'Géosciences S5',
        download_count: 670,
        created_at: '2024-02-12',
      },
    ],
  },
  geomine: {
    title: 'Licence 3 — Géomine (Génie Minier)',
    title_ar: 'ليسانس 3 — جيولوجيا المناجم والمعادن',
    level: 'Licence 3 Professionnelle / Fondamentale',
    level_ar: 'السنة الثالثة ليسانس مهني / أساسي',
    semesters: [
      { id: 'all', name: 'Tous les semestres', name_ar: 'كل الفصول' },
      { id: 's5', name: 'Semestre 5', name_ar: 'الفصل الخامس (S5)' },
      { id: 's6', name: 'Semestre 6', name_ar: 'الفصل السادس (S6)' },
    ],
    desc: 'Gîtologie métallifère, exploration minière (or, fer, cuivre, pegmatites), diagraphies de sondage et valorisation des minerais.',
    desc_ar: 'دراسة المكامن والخامات المعدنية، تقنيات التنقيب المتقدمة ومعالجة المعادن.',
    color: 'from-orange-950 via-slate-900 to-amber-950',
    documents: [
      {
        id: 'gm-1',
        title: 'Gîtologie des Gisements de Fer BIF de la région de Zouerate (SNIM)',
        title_ar: 'دراسة مكامن خام الحديد BIF في منطقة ازويرات (سنيم)',
        description:
          'Caractérisation métallogénique des magnétites et hématites de la Kedia d’Idjill et Guelb El Rhein.',
        file_type: 'application/pdf',
        file_size: 34100000,
        semester_id: 's5',
        semester_name: 'Semestre 5',
        category_name: 'Géomine',
        download_count: 1420,
        created_at: '2024-01-25',
      },
      {
        id: 'gm-2',
        title: 'Techniques d’Exploration Aurifère : Sondages RC, DD et échantillonnage',
        title_ar: 'تقنيات التنقيب عن الذهب : حفر RC والحفر اللبي وأخذ العينات',
        description:
          'Manuel opérationnel des forages miniers appliqués aux mines d’or de Tasiast et Tijirit.',
        file_type: 'application/pdf',
        file_size: 28900000,
        semester_id: 's6',
        semester_name: 'Semestre 6',
        category_name: 'Géomine',
        download_count: 1250,
        created_at: '2024-02-18',
      },
    ],
  },
  master1: {
    title: 'Master 1 — Géologie Appliquée & Bassins Sédimentaires',
    title_ar: 'ماستر 1 — الجيولوجيا التطبيقية والأحواض الرسوبية',
    level: 'Master 1 Universitaire',
    level_ar: 'السنة الأولى ماستر',
    semesters: [
      { id: 'all', name: 'Tous les semestres', name_ar: 'كل الفصول' },
      { id: 's1', name: 'Semestre 1', name_ar: 'الفصل الأول' },
      { id: 's2', name: 'Semestre 2', name_ar: 'الفصل الثاني' },
    ],
    desc: 'Analyse séquentielle des bassins pétroliers, géochimie isotopique, métallogénie avancée et préparation aux projets de recherche.',
    desc_ar: 'التحليل التتابعي للأحواض النفطية، الجيوكيمياء النظائرية والتعدين المتقدم.',
    color: 'from-purple-950 via-slate-900 to-indigo-950',
    documents: [
      {
        id: 'm1-1',
        title: 'Modélisation des Systèmes Pétroliers du Bassin Côtier Mauritanien',
        title_ar: 'نمذجة الأنظمة النفطية للحوض الساحلي الموريتاني',
        description:
          'Maturation thermique de la matière organique, roche mère crétacée et pièges structuraux offshore.',
        file_type: 'application/pdf',
        file_size: 38200000,
        semester_id: 's1',
        semester_name: 'Semestre 1',
        category_name: 'Master 1',
        download_count: 510,
        created_at: '2024-02-10',
      },
    ],
  },
  master2: {
    title: 'Master 2 — Recherche & Métallogénie',
    title_ar: 'ماستر 2 — بحوث وميتالوجينيا متقدمة',
    level: 'Master 2 Recherche',
    level_ar: 'السنة الثانية ماستر بحوث',
    semesters: [
      { id: 'all', name: 'Tous les semestres', name_ar: 'كل الفصول' },
      { id: 's3', name: 'Semestre 3', name_ar: 'الفصل الثالث' },
      { id: 's4', name: 'Semestre 4', name_ar: 'الفصل الرابع (PFE / Thèse)' },
    ],
    desc: 'Préparation doctorale, séminaires de métallogénie des cratons précambriens et encadrement des mémoires de fin d’études.',
    desc_ar: 'التحضير لشهادة الدكتوراه، ندوات ميتالوجينيا الدروع القديمة وتأطير أطروحات التخرج.',
    color: 'from-rose-950 via-slate-900 to-purple-950',
    documents: [
      {
        id: 'm2-1',
        title:
          'Séminaire Doctoral : Les provinces à terres rares et carbonatites en Afrique de l’Ouest',
        title_ar: 'ندوة دكتوراه : أقاليم العناصر الأرضية النادرة وصخور الكاربوناتايت',
        description:
          'Synthèse bibliographique et modélisation géotectonique des minéralisations néoprotérozoïques.',
        file_type: 'application/pdf',
        file_size: 42100000,
        semester_id: 's3',
        semester_name: 'Semestre 3',
        category_name: 'Master 2',
        download_count: 480,
        created_at: '2024-03-01',
      },
    ],
  },
}

export default function DynamicFormationPage() {
  const params = useParams()
  const slug = params?.slug as string
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const prefix = isAr ? '/ar' : ''

  // All hooks MUST be called unconditionally before any early return / notFound()
  const [selectedSemester, setSelectedSemester] = React.useState('all')
  const [search, setSearch] = React.useState('')

  const formation = FORMATIONS_DATABASE[slug]

  if (!formation) {
    notFound()
  }

  const filteredDocs = formation.documents.filter((doc) => {
    const matchesSemester =
      selectedSemester === 'all' || doc.semester_id === selectedSemester
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      doc.title.toLowerCase().includes(q) ||
      (doc.title_ar && doc.title_ar.toLowerCase().includes(q)) ||
      doc.description.toLowerCase().includes(q)
    return matchesSemester && matchesSearch
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <Link
        href={prefix || '/'}
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
      >
        {isAr ? (
          <>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة إلى الصفحة الرئيسية</span>
          </>
        ) : (
          <>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Retour à l’accueil</span>
          </>
        )}
      </Link>

      {/* Hero Header */}
      <div
        className={cn(
          'relative overflow-hidden rounded-3xl bg-gradient-to-br border border-border/80 p-8 sm:p-12 text-white shadow-xl',
          formation.color
        )}
      >
        <div className="relative z-10 max-w-3xl space-y-3">
          <Badge variant="outline" className="border-white/30 text-white font-mono text-xs">
            {isAr ? formation.level_ar : formation.level}
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {isAr ? formation.title_ar : formation.title}
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            {isAr ? formation.desc_ar : formation.desc}
          </p>
        </div>
      </div>

      {/* Semester Tabs & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {formation.semesters.map((sem) => (
            <button
              key={sem.id}
              type="button"
              onClick={() => setSelectedSemester(sem.id)}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-semibold transition-all',
                selectedSemester === sem.id
                  ? 'bg-geo-700 text-white dark:bg-geo-600 shadow-sm'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {isAr ? sem.name_ar : sem.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={isAr ? 'بحث في مقررات الفصل' : 'Filtrer les cours'}
            placeholder={isAr ? 'بحث في مقررات الفصل...' : 'Filtrer les cours...'}
            className="ps-10 h-9 rounded-xl text-xs"
          />
          <Search
            className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Documents Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-foreground">
            {isAr ? 'المقررات والدروس المتاحة' : 'Ressources et Polycopiés du Cursus'}
          </h2>
          <span className="text-xs text-muted-foreground font-medium">
            {filteredDocs.length} {isAr ? 'مستند متوفر' : 'document(s)'}
          </span>
        </div>

        {filteredDocs.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDocs.map((doc) => (
              <DocumentCard key={doc.id} document={doc} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-border p-12 text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted mx-auto text-muted-foreground">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm text-muted-foreground">
              {isAr ? 'لا توجد مستندات مطابقة للفصل المختار' : 'Aucun cours trouvé pour ce filtre.'}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedSemester('all')
                setSearch('')
              }}
              className="rounded-xl"
            >
              {isAr ? 'إعادة ضبط الفلاتر' : 'Réinitialiser les filtres'}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
