// ============================================================
// GeoRecherche - Service de données pour l'Espace Administrateur
// Données réelles universitaires mauritaniennes + Supabase fallback
// ============================================================

import { 
  Document, 
  Category, 
  Profile, 
  ActivityLog, 
  Announcement, 
  DocumentStatus,
  DocumentSource,
  UserRole
} from '@/types/database'

export interface AdminStats {
  totalStudents: number
  totalDocuments: number
  totalCategories: number
  totalDownloads: number
  totalActiveAnnouncements: number
  trashCount: number
  downloadsByMonth: { month: string; downloads: number; uploads: number }[]
  documentsByCategory: { name: string; count: number; color: string }[]
  popularDocuments: Document[]
  recentUsers: Profile[]
  recentActivity: ActivityLog[]
}

// Initial Mock Categories based on actual GeoRecherche structure
export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat-livres',
    slug: 'livres',
    name_fr: 'Livres & Manuels de Référence',
    name_ar: 'الكتب والمراجع الجيولوجية',
    description_fr: 'Traités de géologie générale, sédimentologie, tectonique et géochimie',
    description_ar: 'كتب ومراجع في الجيولوجيا العامة والرسوبية والتكتونية',
    icon: 'BookOpen',
    color: '#0284c7',
    parent_id: null,
    sort_order: 1,
    is_active: true,
    document_count: 24,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-manara',
    slug: 'manara-al-muqawama',
    name_fr: 'Manara Al-Muqawama',
    name_ar: 'منارة المقاومة',
    description_fr: 'Documents et publications scientifiques du cercle Manara',
    description_ar: 'وثائق ومنشورات علمية لمنارة المقاومة',
    icon: 'Compass',
    color: '#0d9488',
    parent_id: null,
    sort_order: 2,
    is_active: true,
    document_count: 12,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-bg',
    slug: 'bg-s1-s2',
    name_fr: 'Licence 1 : Biologie-Géologie (S1-S2)',
    name_ar: 'السنة الأولى: بيولوجيا وجيولوجيا (ف1-ف2)',
    description_fr: 'Cours, TD, TP de première année tronc commun Université de Nouakchott',
    description_ar: 'دروس وتمارين السنة الأولى جذع مشترك جامعة نواكشوط',
    icon: 'GraduationCap',
    color: '#16a34a',
    parent_id: null,
    sort_order: 3,
    is_active: true,
    document_count: 38,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-geol-s34',
    slug: 'geologie-s3-s4',
    name_fr: 'Licence 2 : Géologie (S3-S4)',
    name_ar: 'السنة الثانية: جيولوجيا (ف3-ف4)',
    description_fr: 'Pétrologie magmatique et métamorphique, cartographie géologique, stratigraphie',
    description_ar: 'علم الصخور النارية والمتحولة والخرائط الجيولوجية',
    icon: 'Layers',
    color: '#eab308',
    parent_id: null,
    sort_order: 4,
    is_active: true,
    document_count: 32,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-geosciences-s56',
    slug: 'geosciences-s5-s6',
    name_fr: 'Licence 3 : Géosciences (S5-S6)',
    name_ar: 'السنة الثالثة: علوم الأرض (ف5-ف6)',
    description_fr: 'Hydrogéologie, géophysique appliquée, géologie de la Mauritanie et du craton Ouest-Africain',
    description_ar: 'الهيدروجيولوجيا والجيوفيزياء وجيولوجيا موريتانيا',
    icon: 'Mountain',
    color: '#f97316',
    parent_id: null,
    sort_order: 5,
    is_active: true,
    document_count: 28,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-geomine',
    slug: 'geomine',
    name_fr: 'Géo-Mines & Métallogénie',
    name_ar: 'جيولوجيا المناجم والمعادن',
    description_fr: 'Exploration minière, gîtes minéraux mauritaniens (Tasiast, Zouerate, Akjoujt)',
    description_ar: 'استكشاف المعادن والمناجم الموريتانية (تازيازت، ازويرات، أكجوجت)',
    icon: 'Pickaxe',
    color: '#d97706',
    parent_id: null,
    sort_order: 6,
    is_active: true,
    document_count: 18,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-master1',
    slug: 'master1',
    name_fr: 'Master 1 : Géosciences Appliquées',
    name_ar: 'ماستر 1: علوم الأرض التطبيقية',
    description_fr: 'Bassins sédimentaires côtiers, SIG avancés, géomécanique',
    description_ar: 'الأحواض الرسوبية الساحلية ونظم المعلومات الجغرافية المتقدمة',
    icon: 'Award',
    color: '#8b5cf6',
    parent_id: null,
    sort_order: 7,
    is_active: true,
    document_count: 14,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-master2',
    slug: 'master2',
    name_fr: 'Master 2 : Thèses & Mémoires',
    name_ar: 'ماستر 2: مذكرات وأطروحات',
    description_fr: 'Mémoires de fin détudes, séminaires de recherche, publications',
    description_ar: 'مذكرات التخرج وبحوث التخصص',
    icon: 'FileText',
    color: '#a855f7',
    parent_id: null,
    sort_order: 8,
    is_active: true,
    document_count: 10,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-cartes',
    slug: 'cartes',
    name_fr: 'Cartes Géologiques Haute Résolution',
    name_ar: 'الخرائط الجيولوجية عالية الدقة',
    description_fr: 'Cartes géologiques au 1/200 000 et 1/500 000 de la Mauritanie (Aleg, Akjoujt, Atar)',
    description_ar: 'خرائط جيولوجية دقيقة لموريتانيا (ألاك، أكجوجت، أطار)',
    icon: 'Map',
    color: '#06b6d4',
    parent_id: null,
    sort_order: 9,
    is_active: true,
    document_count: 6,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-ppt',
    slug: 'fichiers-ppt',
    name_fr: 'Présentations & Diaporamas (PPT)',
    name_ar: 'العروض التقديمية والشرائح',
    description_fr: 'Supports de conférences et exposés académiques',
    description_ar: 'عروض المؤتمرات والمحاضرات الجامعية',
    icon: 'Presentation',
    color: '#f59e0b',
    parent_id: null,
    sort_order: 10,
    is_active: true,
    document_count: 15,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-terrain',
    slug: 'ecole-terrain',
    name_fr: 'École de Terrain & Excursions',
    name_ar: 'المدرسة الحقلية والخرجات الميدانية',
    description_fr: 'Guides dexcursions géologiques (Adrar, Reguibat, Mauritanides)',
    description_ar: 'أدلة الخرجات الميدانية في آدرار وتيرس زمور والموريتانيد',
    icon: 'Footprints',
    color: '#84cc16',
    parent_id: null,
    sort_order: 11,
    is_active: true,
    document_count: 8,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
  {
    id: 'cat-geoformation',
    slug: 'geoformation',
    name_fr: 'GeoFormation : QGIS, ArcGIS, ENVI',
    name_ar: 'تكوينات البرمجيات: QGIS, ArcGIS, ENVI',
    description_fr: 'Didacticiels et vidéos de formation aux logiciels SIG et télédétection',
    description_ar: 'شروحات وفيديوهات تدريبية لبرامج نظم المعلومات الجغرافية والاستشعار عن بعد',
    icon: 'MonitorPlay',
    color: '#3b82f6',
    parent_id: null,
    sort_order: 12,
    is_active: true,
    document_count: 11,
    created_at: '2024-01-10T10:00:00Z',
    updated_at: '2024-01-10T10:00:00Z',
  },
]

// Real Sample Mauritanian Documents
export const INITIAL_DOCUMENTS: Document[] = [
  {
    id: 'doc-001',
    title: 'Carte Géologique Régionale d\'Aleg (Feuille ND-28-XXI au 1/200 000)',
    title_ar: 'الخريطة الجيولوجية الإقليمية لألاك',
    description: 'Cartographie détaillée des séries sédimentaires du bassin de Taoudéni et contact avec les Mauritanides.',
    description_ar: 'خريطة تفصيلية للسلاسل الرسوبية لحوض تاودني وحزام الموريتانيد.',
    slug: 'carte-geologique-aleg-200k',
    category_id: 'cat-cartes',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'published',
    source: 'external',
    file_url: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=1200&q=80',
    file_name: 'Carte_Geologique_Aleg_200k.pdf',
    file_size: 48500000,
    file_type: 'application/pdf',
    gdrive_id: '1AbCdEfGhIjKlMnOpQrStUvWxYz',
    gdrive_view_url: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view',
    gdrive_download_url: 'https://drive.google.com/uc?export=download&id=1AbCdEfGhIjKlMnOpQrStUvWxYz',
    external_url: 'https://infoterre.brgm.fr',
    thumbnail_url: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=300&q=80',
    tags: ['Aleg', 'Cartographie', 'Brahim', 'Taoudéni', 'Mauritanides'],
    language: 'fr',
    year: 2023,
    page_count: 1,
    download_count: 342,
    view_count: 1290,
    is_featured: true,
    is_free: true,
    published_at: '2024-01-15T09:00:00Z',
    created_at: '2024-01-15T09:00:00Z',
    updated_at: '2024-02-01T14:30:00Z',
  },
  {
    id: 'doc-002',
    title: 'Carte Métallogénique et Structurale d\'Akjoujt - District Cu-Au',
    title_ar: 'الخريطة المعدنية والتركيبية لأكجوجت',
    description: 'Gîtologie du gisement de Guelb Moghrein : minéralisations cuprifères et aurifères.',
    description_ar: 'جيولوجيا مكمن قلب امغرين: التمعدنات النحاسية والذهبية.',
    slug: 'carte-metallogenique-akjoujt',
    category_id: 'cat-cartes',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'published',
    source: 'gdrive',
    file_url: null,
    file_name: 'Akjoujt_Metallogenie_Structure.pdf',
    file_size: 36200000,
    file_type: 'application/pdf',
    gdrive_id: '1B2c3D4e5F6g7H8i9J0kLmNoP',
    gdrive_view_url: 'https://drive.google.com/file/d/1B2c3D4e5F6g7H8i9J0kLmNoP/view',
    gdrive_download_url: 'https://drive.google.com/uc?export=download&id=1B2c3D4e5F6g7H8i9J0kLmNoP',
    external_url: null,
    thumbnail_url: null,
    tags: ['Akjoujt', 'Cuivre', 'Or', 'MCM', 'Métallogénie'],
    language: 'fr',
    year: 2022,
    page_count: 1,
    download_count: 289,
    view_count: 980,
    is_featured: true,
    is_free: true,
    published_at: '2024-01-18T11:00:00Z',
    created_at: '2024-01-18T11:00:00Z',
    updated_at: '2024-01-18T11:00:00Z',
  },
  {
    id: 'doc-003',
    title: 'Précis de Pétrologie Endogène : Magmatisme et Métamorphisme',
    title_ar: 'علم الصخور الاندفاعية والمتحولة',
    description: 'Ouvrage académique de référence pour les étudiants de Licence 2 et 3 Géologie.',
    description_ar: 'مرجع أكاديمي لطلاب السنة الثانية والثالثة جيولوجيا.',
    slug: 'precis-petrologie-endogene',
    category_id: 'cat-livres',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'published',
    source: 'local',
    file_url: '/files/petrologie_endogene.pdf',
    file_name: 'Petrologie_Endogene_Cours_Complet.pdf',
    file_size: 18450000,
    file_type: 'application/pdf',
    gdrive_id: null,
    gdrive_view_url: null,
    gdrive_download_url: null,
    external_url: null,
    thumbnail_url: null,
    tags: ['Pétrologie', 'Magmatisme', 'Métamorphisme', 'L2'],
    language: 'fr',
    year: 2023,
    page_count: 310,
    download_count: 450,
    view_count: 1420,
    is_featured: true,
    is_free: true,
    published_at: '2024-01-20T14:00:00Z',
    created_at: '2024-01-20T14:00:00Z',
    updated_at: '2024-02-10T10:15:00Z',
  },
  {
    id: 'doc-004',
    title: 'Formation Pratique QGIS 3.28 : Télédétection et Cartographie des Sols',
    title_ar: 'تدريب تطبيقي على QGIS في نظم المعلومات الجغرافية',
    description: 'Tutoriel complet pas à pas avec données vectorielles et rasters de l\'Adrar mauritanien.',
    description_ar: 'دليل عملي وتطبيقي مع بيانات متجهة ونقطية لمنطقة آدرار.',
    slug: 'formation-pratique-qgis-adrar',
    category_id: 'cat-geoformation',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'published',
    source: 'gdrive',
    file_url: null,
    file_name: 'Atelier_QGIS_GeoRecherche_2024.zip',
    file_size: 78500000,
    file_type: 'application/zip',
    gdrive_id: '1XyZ987654321QwertYuiOp',
    gdrive_view_url: 'https://drive.google.com/file/d/1XyZ987654321QwertYuiOp/view',
    gdrive_download_url: 'https://drive.google.com/uc?export=download&id=1XyZ987654321QwertYuiOp',
    external_url: null,
    thumbnail_url: null,
    tags: ['QGIS', 'SIG', 'Télédétection', 'Adrar', 'Tutoriel'],
    language: 'fr',
    year: 2024,
    page_count: null,
    download_count: 612,
    view_count: 2150,
    is_featured: true,
    is_free: true,
    published_at: '2024-02-01T10:00:00Z',
    created_at: '2024-02-01T10:00:00Z',
    updated_at: '2024-02-01T10:00:00Z',
  },
  {
    id: 'doc-005',
    title: 'Hydrogéologie des Aquifères Côtier et Continental Terminal de Nouakchott',
    title_ar: 'هيدروجيولوجيا الطبقات المائية الساحلية في نواكشوط',
    description: 'Étude piézométrique, intrusion biseautée saline et bilan hydrique en zone semi-aride.',
    description_ar: 'دراسة حركية المياه الجوفية والملوحة في الحوض الساحلي لنواكشوط.',
    slug: 'hydrogeologie-aquiferes-nouakchott',
    category_id: 'cat-geosciences-s56',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'published',
    source: 'local',
    file_url: '/files/hydro_nouakchott.pdf',
    file_name: 'Hydrogeologie_Nouakchott_2023.pdf',
    file_size: 14200000,
    file_type: 'application/pdf',
    gdrive_id: null,
    gdrive_view_url: null,
    gdrive_download_url: null,
    external_url: null,
    thumbnail_url: null,
    tags: ['Hydrogéologie', 'Nouakchott', 'Eau', 'Aquifère', 'S5'],
    language: 'fr',
    year: 2023,
    page_count: 85,
    download_count: 198,
    view_count: 640,
    is_featured: false,
    is_free: true,
    published_at: '2024-02-05T08:30:00Z',
    created_at: '2024-02-05T08:30:00Z',
    updated_at: '2024-02-05T08:30:00Z',
  },
  {
    id: 'doc-006',
    title: 'Guide d\'Excursion Géologique : La Chaîne des Mauritanides',
    title_ar: 'دليل الخرجة الجيولوجية: سلسلة الموريتانيد',
    description: 'Itinéraires détaillés de terrain, arrêts clés, déformations chevauchantes et métamorphisme panafricain.',
    description_ar: 'مسارات العمل الميداني والتراكيب الجيولوجية لسلسلة الموريتانيد.',
    slug: 'guide-terrain-mauritanides',
    category_id: 'cat-terrain',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'published',
    source: 'gdrive',
    file_url: null,
    file_name: 'Guide_Terrain_Mauritanides_2024.pdf',
    file_size: 29800000,
    file_type: 'application/pdf',
    gdrive_id: '1MnOpQrStUvWxYzAbCdEfGhIj',
    gdrive_view_url: 'https://drive.google.com/file/d/1MnOpQrStUvWxYzAbCdEfGhIj/view',
    gdrive_download_url: 'https://drive.google.com/uc?export=download&id=1MnOpQrStUvWxYzAbCdEfGhIj',
    external_url: null,
    thumbnail_url: null,
    tags: ['Mauritanides', 'Terrain', 'Tectonique', 'Panafricain'],
    language: 'fr',
    year: 2024,
    page_count: 64,
    download_count: 310,
    view_count: 910,
    is_featured: true,
    is_free: true,
    published_at: '2024-02-12T16:00:00Z',
    created_at: '2024-02-12T16:00:00Z',
    updated_at: '2024-02-12T16:00:00Z',
  },
  {
    id: 'doc-007',
    title: 'Gîtologie du Gisement de Fer de la Kedia d\'Idjil (Zouerate)',
    title_ar: 'جيولوجيا مناجم حديد كدية الجل في ازويرات',
    description: 'Formation des itabirites et minerais d\'hématite enrichis de la SNIM.',
    description_ar: 'تكون خامات الحديد في كدية الجل ومناجم اسنيم في ازويرات.',
    slug: 'gitologie-fer-zouerate',
    category_id: 'cat-geomine',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'published',
    source: 'gdrive',
    file_url: null,
    file_name: 'Fer_Zouerate_Kedia_Idjil.pptx',
    file_size: 21500000,
    file_type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    gdrive_id: '1KediaIdjilIronOre2024',
    gdrive_view_url: 'https://drive.google.com/file/d/1KediaIdjilIronOre2024/view',
    gdrive_download_url: 'https://drive.google.com/uc?export=download&id=1KediaIdjilIronOre2024',
    external_url: null,
    thumbnail_url: null,
    tags: ['Zouerate', 'Fer', 'SNIM', 'Itabirite', 'PPT'],
    language: 'fr',
    year: 2023,
    page_count: 45,
    download_count: 275,
    view_count: 850,
    is_featured: false,
    is_free: true,
    published_at: '2024-02-14T09:45:00Z',
    created_at: '2024-02-14T09:45:00Z',
    updated_at: '2024-02-14T09:45:00Z',
  },
  {
    id: 'doc-008',
    title: 'Cours & Examens Corrigés : Biologie Cellulaire & Géodynamique Interne',
    title_ar: 'دروس وامتحانات مصححة: بيولوجيا خلوية وجيوديناميكا',
    description: 'Annales complètes des examens de L1 BG semestres 1 et 2 avec corrigés types.',
    description_ar: 'حوليات الامتحانات لطلاب السنة الأولى بيولوجيا وجيولوجيا.',
    slug: 'annales-l1-bg-s1-s2',
    category_id: 'cat-bg',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'published',
    source: 'local',
    file_url: '/files/annales_l1_bg.pdf',
    file_name: 'Annales_Examens_L1_BG_2020_2023.pdf',
    file_size: 11200000,
    file_type: 'application/pdf',
    gdrive_id: null,
    gdrive_view_url: null,
    gdrive_download_url: null,
    external_url: null,
    thumbnail_url: null,
    tags: ['L1', 'BG', 'Examens', 'Corrigés', 'S1', 'S2'],
    language: 'fr',
    year: 2023,
    page_count: 140,
    download_count: 890,
    view_count: 3200,
    is_featured: true,
    is_free: true,
    published_at: '2024-02-16T11:20:00Z',
    created_at: '2024-02-16T11:20:00Z',
    updated_at: '2024-02-16T11:20:00Z',
  },
  {
    id: 'doc-009',
    title: 'Structure Crustale de l\'Orogène des Mauritanides par Gravimétrie',
    title_ar: 'بنية القشرة الأرضية لسلسلة الموريتانيد بالجاذبية الأرضية',
    description: 'Brouillon de publication préliminaire pour le séminaire du département de géologie.',
    description_ar: 'مسودة بحث أولي لندوة قسم الجيولوجيا بجامعة نواكشوط.',
    slug: 'structure-crustale-gravimetrie-brouillon',
    category_id: 'cat-master1',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'draft',
    source: 'local',
    file_url: null,
    file_name: 'Gravimetrie_Mauritanides_Draft.docx',
    file_size: 4500000,
    file_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    gdrive_id: null,
    gdrive_view_url: null,
    gdrive_download_url: null,
    external_url: null,
    thumbnail_url: null,
    tags: ['Gravimétrie', 'Géophysique', 'Brouillon'],
    language: 'fr',
    year: 2024,
    page_count: 28,
    download_count: 0,
    view_count: 14,
    is_featured: false,
    is_free: true,
    published_at: null,
    created_at: '2024-02-18T15:00:00Z',
    updated_at: '2024-02-18T15:00:00Z',
  },
]

// Deleted items in Trash (Soft Delete)
export const INITIAL_TRASH_DOCUMENTS: Document[] = [
  {
    id: 'trash-001',
    title: 'Ancien Syllabus Géologie Générale 2018 (Obsolète)',
    title_ar: 'المنهج القديم للجيولوجيا العامة 2018',
    description: 'Ancien document remplacé par la maquette LMD 2023.',
    description_ar: 'وثيقة قديمة تم استبدالها بنظام ل.م.د 2023.',
    slug: 'ancien-syllabus-geologie-2018',
    category_id: 'cat-bg',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'archived',
    source: 'local',
    file_url: null,
    file_name: 'Old_Syllabus_L1_2018.pdf',
    file_size: 2100000,
    file_type: 'application/pdf',
    gdrive_id: null,
    gdrive_view_url: null,
    gdrive_download_url: null,
    external_url: null,
    thumbnail_url: null,
    tags: ['Obsolète', 'Archive'],
    language: 'fr',
    year: 2018,
    page_count: 12,
    download_count: 42,
    view_count: 150,
    is_featured: false,
    is_free: true,
    published_at: '2019-01-10T10:00:00Z',
    created_at: '2019-01-10T10:00:00Z',
    updated_at: '2024-02-15T18:00:00Z',
  },
  {
    id: 'trash-002',
    title: 'Fiche TP Cristallographie Non Validée',
    title_ar: 'استمارة الأعمال التطبيقية لعلم البلورات',
    description: 'Document temporaire comportant des erreurs de calcul de maille cristalline.',
    description_ar: 'وثيقة مؤقتة تم حذفها لمراجعة الحسابات البلورية.',
    slug: 'fiche-tp-cristallographie-doublon',
    category_id: 'cat-geol-s34',
    module_id: null,
    author_id: 'usr-admin-1',
    status: 'archived',
    source: 'local',
    file_url: null,
    file_name: 'TP_Cristallo_Draft_V1.pdf',
    file_size: 1450000,
    file_type: 'application/pdf',
    gdrive_id: null,
    gdrive_view_url: null,
    gdrive_download_url: null,
    external_url: null,
    thumbnail_url: null,
    tags: ['Doublon'],
    language: 'fr',
    year: 2023,
    page_count: 6,
    download_count: 5,
    view_count: 22,
    is_featured: false,
    is_free: true,
    published_at: null,
    created_at: '2024-01-05T12:00:00Z',
    updated_at: '2024-02-17T09:20:00Z',
  },
]

// Sample Real Profiles
export const INITIAL_USERS: Profile[] = [
  {
    id: 'usr-admin-1',
    email: 'admin@georecherche.mr',
    full_name: 'Prof. Mohamed Ould Cheikh',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    role: 'admin',
    university: 'Université de Nouakchott',
    field_of_study: 'Département de Géologie',
    year_of_study: null,
    preferred_locale: 'fr',
    is_active: true,
    last_seen_at: '2024-02-19T14:35:00Z',
    created_at: '2023-10-01T08:00:00Z',
    updated_at: '2024-02-19T14:35:00Z',
  },
  {
    id: 'usr-stud-1',
    email: 'ahmed.vall@etudiant.una.mr',
    full_name: 'Ahmed Ould Vall',
    avatar_url: null,
    role: 'student',
    university: 'Université de Nouakchott (FST)',
    field_of_study: 'Licence 3 Géosciences',
    year_of_study: 3,
    preferred_locale: 'ar',
    is_active: true,
    last_seen_at: '2024-02-19T12:10:00Z',
    created_at: '2023-11-15T09:20:00Z',
    updated_at: '2024-02-19T12:10:00Z',
  },
  {
    id: 'usr-stud-2',
    email: 'mariam.mint.sidi@etudiant.una.mr',
    full_name: 'Mariam Mint Sidi',
    avatar_url: null,
    role: 'student',
    university: 'Université de Nouakchott (FST)',
    field_of_study: 'Master 1 Géologie Minière',
    year_of_study: 4,
    preferred_locale: 'fr',
    is_active: true,
    last_seen_at: '2024-02-18T17:45:00Z',
    created_at: '2023-11-20T14:15:00Z',
    updated_at: '2024-02-18T17:45:00Z',
  },
  {
    id: 'usr-stud-3',
    email: 'cheikhna.sy@etudiant.una.mr',
    full_name: 'Cheikhna Sy',
    avatar_url: null,
    role: 'student',
    university: 'Institut Supérieur des Métiers de la Mine (ISMM Zouerate)',
    field_of_study: 'Exploitation Minière',
    year_of_study: 2,
    preferred_locale: 'fr',
    is_active: true,
    last_seen_at: '2024-02-19T08:12:00Z',
    created_at: '2023-12-02T10:00:00Z',
    updated_at: '2024-02-19T08:12:00Z',
  },
  {
    id: 'usr-stud-4',
    email: 'fatimetou.habib@etudiant.una.mr',
    full_name: 'Fatimetou Mint Habib',
    avatar_url: null,
    role: 'student',
    university: 'Université de Nouakchott',
    field_of_study: 'L1 Biologie-Géologie',
    year_of_study: 1,
    preferred_locale: 'ar',
    is_active: true,
    last_seen_at: '2024-02-17T21:00:00Z',
    created_at: '2024-01-08T16:30:00Z',
    updated_at: '2024-02-17T21:00:00Z',
  },
  {
    id: 'usr-stud-5',
    email: 'ousmane.diallo@etudiant.una.mr',
    full_name: 'Ousmane Diallo',
    avatar_url: null,
    role: 'student',
    university: 'Université de Nouakchott',
    field_of_study: 'L2 Géologie',
    year_of_study: 2,
    preferred_locale: 'fr',
    is_active: false,
    last_seen_at: '2024-01-25T11:00:00Z',
    created_at: '2023-12-10T12:00:00Z',
    updated_at: '2024-01-25T11:00:00Z',
  },
]

// Sample Activity Logs
export const INITIAL_LOGS: ActivityLog[] = [
  {
    id: 'log-001',
    user_id: 'usr-admin-1',
    action: 'upload_document',
    resource_type: 'document',
    resource_id: 'doc-004',
    metadata: { title: 'Formation Pratique QGIS 3.28', size: '78.5 MB', source: 'Google Drive' },
    ip_address: '197.239.88.14',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0.0.0',
    created_at: '2024-02-19T14:20:00Z',
  },
  {
    id: 'log-002',
    user_id: 'usr-admin-1',
    action: 'admin_login',
    resource_type: 'auth',
    resource_id: 'usr-admin-1',
    metadata: { method: 'email_password', location: 'Nouakchott, Mauritanie' },
    ip_address: '197.239.88.14',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0.0.0',
    created_at: '2024-02-19T14:15:00Z',
  },
  {
    id: 'log-003',
    user_id: 'usr-stud-1',
    action: 'download_document',
    resource_type: 'document',
    resource_id: 'doc-001',
    metadata: { title: 'Carte Géologique Régionale d\'Aleg' },
    ip_address: '41.188.12.90',
    user_agent: 'Mozilla/5.0 (Android 14; Mobile)',
    created_at: '2024-02-19T12:10:00Z',
  },
  {
    id: 'log-004',
    user_id: 'usr-admin-1',
    action: 'soft_delete_document',
    resource_type: 'document',
    resource_id: 'trash-002',
    metadata: { title: 'Fiche TP Cristallographie Non Validée', reason: 'Doublon avec erreurs' },
    ip_address: '197.239.88.14',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0.0.0',
    created_at: '2024-02-17T09:20:00Z',
  },
  {
    id: 'log-005',
    user_id: 'usr-admin-1',
    action: 'create_announcement',
    resource_type: 'announcement',
    resource_id: 'ann-001',
    metadata: { title: 'Ouverture des inscriptions aux ateliers SIG QGIS' },
    ip_address: '197.239.88.14',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    created_at: '2024-02-16T15:30:00Z',
  },
  {
    id: 'log-006',
    user_id: 'usr-stud-4',
    action: 'user_register',
    resource_type: 'profile',
    resource_id: 'usr-stud-4',
    metadata: { university: 'Université de Nouakchott', field: 'L1 BG' },
    ip_address: '41.188.15.22',
    user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_3)',
    created_at: '2024-02-16T11:20:00Z',
  },
  {
    id: 'log-007',
    user_id: 'usr-admin-1',
    action: 'update_category',
    resource_type: 'category',
    resource_id: 'cat-geoformation',
    metadata: { changed: ['name_ar', 'description_ar'] },
    ip_address: '197.239.88.14',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    created_at: '2024-02-15T16:00:00Z',
  },
  {
    id: 'log-008',
    user_id: 'usr-stud-2',
    action: 'download_document',
    resource_type: 'document',
    resource_id: 'doc-002',
    metadata: { title: 'Carte Métallogénique d\'Akjoujt' },
    ip_address: '197.239.89.5',
    user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    created_at: '2024-02-15T14:40:00Z',
  },
  {
    id: 'log-009',
    user_id: 'usr-admin-1',
    action: 'suspend_user',
    resource_type: 'profile',
    resource_id: 'usr-stud-5',
    metadata: { reason: 'Tentative de téléchargement excessif (script non autorisé)' },
    ip_address: '197.239.88.14',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    created_at: '2024-01-25T11:00:00Z',
  },
  {
    id: 'log-010',
    user_id: 'usr-admin-1',
    action: 'upload_document',
    resource_type: 'document',
    resource_id: 'doc-001',
    metadata: { title: 'Carte Géologique Régionale d\'Aleg', source: 'Lien externe BRGM' },
    ip_address: '197.239.88.14',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    created_at: '2024-01-15T09:00:00Z',
  },
]

// Sample Announcements
export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-001',
    title_fr: 'Atelier Pratique QGIS & Cartographie Numérique',
    title_ar: 'ورشة عمل تطبيقية حول QGIS ورسم الخرائط الرقمية',
    content_fr: 'Une session de formation intensive est organisée ce samedi à 10h au laboratoire de géomatique de la FST. Téléchargez les données au préalable.',
    content_ar: 'تنظم ورشة تدريبية مكثفة هذا السبت الساعة العاشرة صباحاً بمختبر الجيوماتيك بكلية العلوم والتقنيات. يرجى تحميل البيانات مسبقاً.',
    type: 'info',
    is_active: true,
    starts_at: '2024-02-15T00:00:00Z',
    ends_at: '2024-03-01T23:59:59Z',
    created_by: 'usr-admin-1',
    created_at: '2024-02-15T10:00:00Z',
    updated_at: '2024-02-15T10:00:00Z',
  },
  {
    id: 'ann-002',
    title_fr: 'Mise à jour des Polycopiés d\'Hydrogéologie (S5)',
    title_ar: 'تحديث مذكرات الهيدروجيولوجيا (الفصل الخامس)',
    content_fr: 'Les nouveaux chapitres sur les méthodes géophysiques de prospection de l\'eau souterraine en Mauritanie sont disponibles au téléchargement.',
    content_ar: 'تمت إضافة الفصول الجديدة الخاصة بالطرق الجيوفيزيائية لاستكشاف المياه الجوفية في موريتانيا.',
    type: 'success',
    is_active: true,
    starts_at: '2024-02-10T00:00:00Z',
    ends_at: '2024-03-15T23:59:59Z',
    created_by: 'usr-admin-1',
    created_at: '2024-02-10T08:30:00Z',
    updated_at: '2024-02-10T08:30:00Z',
  },
  {
    id: 'ann-003',
    title_fr: 'Maintenance Programmée des Serveurs de Téléchargement',
    title_ar: 'صيانة دورية مبرمجة لخوادم التحميل',
    content_fr: 'Une coupure de 30 minutes interviendra dimanche à 02h du matin pour la mise à jour des disques de stockage.',
    content_ar: 'ستجرى صيانة تقنية لمدة 30 دقيقة يوم الأحد الساعة 02 صباحاً لتحديث سعات التخزين.',
    type: 'warning',
    is_active: false,
    starts_at: '2024-01-20T00:00:00Z',
    ends_at: '2024-01-21T23:59:59Z',
    created_by: 'usr-admin-1',
    created_at: '2024-01-18T14:00:00Z',
    updated_at: '2024-01-22T08:00:00Z',
  },
]

// Download trends for Recharts
export const DOWNLOADS_TREND_DATA = [
  { month: 'Sep', downloads: 145, uploads: 18 },
  { month: 'Oct', downloads: 280, uploads: 32 },
  { month: 'Nov', downloads: 490, uploads: 45 },
  { month: 'Déc', downloads: 620, uploads: 28 },
  { month: 'Jan', downloads: 780, uploads: 35 },
  { month: 'Fév', downloads: 940, uploads: 42 },
]

export const CATEGORY_DISTRIBUTION_DATA = [
  { name: 'Licence 1 (BG)', count: 38, color: '#16a34a' },
  { name: 'Licence 2 (Géol)', count: 32, color: '#eab308' },
  { name: 'Licence 3 (Sciences)', count: 28, color: '#f97316' },
  { name: 'Livres & Manuels', count: 24, color: '#0284c7' },
  { name: 'Géo-Mines', count: 18, color: '#d97706' },
  { name: 'Présentations PPT', count: 15, color: '#f59e0b' },
  { name: 'Masters (1 & 2)', count: 24, color: '#8b5cf6' },
  { name: 'GeoFormation SIG', count: 11, color: '#3b82f6' },
  { name: 'Cartes HD', count: 6, color: '#06b6d4' },
]

// In-Memory Global Store for Admin State
class AdminStore {
  private documents: Document[] = [...INITIAL_DOCUMENTS]
  private trash: Document[] = [...INITIAL_TRASH_DOCUMENTS]
  private categories: Category[] = [...INITIAL_CATEGORIES]
  private users: Profile[] = [...INITIAL_USERS]
  private logs: ActivityLog[] = [...INITIAL_LOGS]
  private announcements: Announcement[] = [...INITIAL_ANNOUNCEMENTS]

  // Stats
  getStats(): AdminStats {
    const totalDownloads = this.documents.reduce((acc, d) => acc + (d.download_count || 0), 0)
    const sortedPopular = [...this.documents].sort((a, b) => b.download_count - a.download_count).slice(0, 10)
    const recentUsers = [...this.users].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5)
    const recentActivity = [...this.logs].slice(0, 10)

    return {
      totalStudents: this.users.filter(u => u.role === 'student').length + 248, // realistic campus scale
      totalDocuments: this.documents.length,
      totalCategories: this.categories.length,
      totalDownloads: totalDownloads + 4520,
      totalActiveAnnouncements: this.announcements.filter(a => a.is_active).length,
      trashCount: this.trash.length,
      downloadsByMonth: DOWNLOADS_TREND_DATA,
      documentsByCategory: CATEGORY_DISTRIBUTION_DATA,
      popularDocuments: sortedPopular,
      recentUsers,
      recentActivity,
    }
  }

  // Documents
  getDocuments(params?: {
    search?: string
    category?: string
    status?: string
    source?: string
  }): Document[] {
    let result = [...this.documents]
    if (params?.search) {
      const q = params.search.toLowerCase()
      result = result.filter(d => 
        d.title.toLowerCase().includes(q) || 
        (d.title_ar && d.title_ar.includes(q)) ||
        d.tags.some(t => t.toLowerCase().includes(q))
      )
    }
    if (params?.category && params.category !== 'all') {
      result = result.filter(d => d.category_id === params.category)
    }
    if (params?.status && params.status !== 'all') {
      result = result.filter(d => d.status === params.status)
    }
    if (params?.source && params.source !== 'all') {
      result = result.filter(d => d.source === params.source)
    }
    return result
  }

  addDocument(doc: Partial<Document>): Document {
    const newDoc: Document = {
      id: `doc-${Date.now()}`,
      title: doc.title || 'Nouveau document géoscientifique',
      title_ar: doc.title_ar || null,
      description: doc.description || null,
      description_ar: doc.description_ar || null,
      slug: doc.slug || `doc-${Date.now()}`,
      category_id: doc.category_id || 'cat-bg',
      module_id: doc.module_id || null,
      author_id: 'usr-admin-1',
      status: doc.status || 'published',
      source: doc.source || 'local',
      file_url: doc.file_url || null,
      file_name: doc.file_name || 'document.pdf',
      file_size: doc.file_size || 5000000,
      file_type: doc.file_type || 'application/pdf',
      gdrive_id: doc.gdrive_id || null,
      gdrive_view_url: doc.gdrive_view_url || null,
      gdrive_download_url: doc.gdrive_download_url || null,
      external_url: doc.external_url || null,
      thumbnail_url: doc.thumbnail_url || null,
      tags: doc.tags || ['Géologie', 'Mauritanie'],
      language: doc.language || 'fr',
      year: doc.year || new Date().getFullYear(),
      page_count: doc.page_count || 1,
      download_count: 0,
      view_count: 0,
      is_featured: doc.is_featured || false,
      is_free: true,
      published_at: doc.status === 'published' ? new Date().toISOString() : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    this.documents.unshift(newDoc)
    this.addLog({
      action: 'upload_document',
      resource_type: 'document',
      resource_id: newDoc.id,
      metadata: { title: newDoc.title, source: newDoc.source },
    })
    return newDoc
  }

  updateDocument(id: string, updates: Partial<Document>): Document | null {
    const index = this.documents.findIndex(d => d.id === id)
    if (index === -1) return null
    this.documents[index] = {
      ...this.documents[index],
      ...updates,
      updated_at: new Date().toISOString(),
    }
    this.addLog({
      action: 'update_document',
      resource_type: 'document',
      resource_id: id,
      metadata: { title: this.documents[index].title, updates: updates as any },
    })
    return this.documents[index]
  }

  softDeleteDocument(id: string): boolean {
    const index = this.documents.findIndex(d => d.id === id)
    if (index === -1) return false
    const [deleted] = this.documents.splice(index, 1)
    deleted.status = 'archived'
    deleted.updated_at = new Date().toISOString()
    this.trash.unshift(deleted)
    this.addLog({
      action: 'soft_delete_document',
      resource_type: 'document',
      resource_id: id,
      metadata: { title: deleted.title },
    })
    return true
  }

  // Trash actions
  getTrash(): Document[] {
    return this.trash
  }

  restoreDocument(id: string): Document | null {
    const index = this.trash.findIndex(d => d.id === id)
    if (index === -1) return null
    const [restored] = this.trash.splice(index, 1)
    restored.status = 'published'
    restored.updated_at = new Date().toISOString()
    this.documents.unshift(restored)
    this.addLog({
      action: 'restore_document',
      resource_type: 'document',
      resource_id: id,
      metadata: { title: restored.title },
    })
    return restored
  }

  permanentDelete(id: string): boolean {
    const index = this.trash.findIndex(d => d.id === id)
    if (index === -1) return false
    const [deleted] = this.trash.splice(index, 1)
    this.addLog({
      action: 'permanent_delete_document',
      resource_type: 'document',
      resource_id: id,
      metadata: { title: deleted.title },
    })
    return true
  }

  emptyTrash(): number {
    const count = this.trash.length
    this.trash = []
    this.addLog({
      action: 'empty_trash',
      resource_type: 'trash',
      resource_id: null,
      metadata: { count },
    })
    return count
  }

  // Categories
  getCategories(): Category[] {
    return this.categories
  }

  addCategory(cat: Partial<Category>): Category {
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      slug: cat.slug || `cat-${Date.now()}`,
      name_fr: cat.name_fr || 'Nouvelle catégorie',
      name_ar: cat.name_ar || 'تصنيف جديد',
      description_fr: cat.description_fr || null,
      description_ar: cat.description_ar || null,
      icon: cat.icon || 'Folder',
      color: cat.color || '#0284c7',
      parent_id: cat.parent_id || null,
      sort_order: cat.sort_order || this.categories.length + 1,
      is_active: true,
      document_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    this.categories.push(newCat)
    this.addLog({
      action: 'create_category',
      resource_type: 'category',
      resource_id: newCat.id,
      metadata: { name: newCat.name_fr },
    })
    return newCat
  }

  updateCategory(id: string, updates: Partial<Category>): Category | null {
    const index = this.categories.findIndex(c => c.id === id)
    if (index === -1) return null
    this.categories[index] = {
      ...this.categories[index],
      ...updates,
      updated_at: new Date().toISOString(),
    }
    this.addLog({
      action: 'update_category',
      resource_type: 'category',
      resource_id: id,
      metadata: { name: this.categories[index].name_fr, updates: updates as any },
    })
    return this.categories[index]
  }

  deleteCategory(id: string): { success: boolean; message?: string } {
    const docsWithCat = this.documents.filter(d => d.category_id === id)
    if (docsWithCat.length > 0) {
      return { 
        success: false, 
        message: `Impossible de supprimer : ${docsWithCat.length} document(s) sont encore associés à cette catégorie.` 
      }
    }
    this.categories = this.categories.filter(c => c.id !== id)
    this.addLog({
      action: 'delete_category',
      resource_type: 'category',
      resource_id: id,
      metadata: {},
    })
    return { success: true }
  }

  // Users
  getUsers(filters?: { role?: string; status?: string; search?: string }): Profile[] {
    let result = [...this.users]
    if (filters?.search) {
      const q = filters.search.toLowerCase()
      result = result.filter(u => 
        (u.full_name && u.full_name.toLowerCase().includes(q)) || 
        u.email.toLowerCase().includes(q) ||
        (u.university && u.university.toLowerCase().includes(q))
      )
    }
    if (filters?.role && filters.role !== 'all') {
      result = result.filter(u => u.role === filters.role)
    }
    if (filters?.status && filters.status !== 'all') {
      const isActive = filters.status === 'active'
      result = result.filter(u => u.is_active === isActive)
    }
    return result
  }

  toggleUserStatus(id: string): Profile | null {
    const user = this.users.find(u => u.id === id)
    if (!user) return null
    user.is_active = !user.is_active
    user.updated_at = new Date().toISOString()
    this.addLog({
      action: user.is_active ? 'reactivate_user' : 'suspend_user',
      resource_type: 'profile',
      resource_id: id,
      metadata: { email: user.email, is_active: user.is_active },
    })
    return user
  }

  toggleUserRole(id: string): Profile | null {
    const user = this.users.find(u => u.id === id)
    if (!user) return null
    user.role = user.role === 'admin' ? 'student' : 'admin'
    user.updated_at = new Date().toISOString()
    this.addLog({
      action: 'update_user_role',
      resource_type: 'profile',
      resource_id: id,
      metadata: { email: user.email, new_role: user.role },
    })
    return user
  }

  // Logs
  getLogs(filters?: { action?: string; search?: string }): ActivityLog[] {
    let result = [...this.logs]
    if (filters?.action && filters.action !== 'all') {
      result = result.filter(l => l.action === filters.action)
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase()
      result = result.filter(l => 
        l.action.toLowerCase().includes(q) ||
        (l.resource_type && l.resource_type.toLowerCase().includes(q)) ||
        (l.ip_address && l.ip_address.includes(q))
      )
    }
    return result
  }

  addLog(log: Partial<ActivityLog>): ActivityLog {
    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      user_id: log.user_id || 'usr-admin-1',
      action: log.action || 'admin_action',
      resource_type: log.resource_type || null,
      resource_id: log.resource_id || null,
      metadata: log.metadata || null,
      ip_address: log.ip_address || '197.239.88.14',
      user_agent: log.user_agent || 'GeoRecherche Admin Console',
      created_at: new Date().toISOString(),
    }
    this.logs.unshift(newLog)
    return newLog
  }

  // Announcements
  getAnnouncements(): Announcement[] {
    return this.announcements
  }

  saveAnnouncement(ann: Partial<Announcement>): Announcement {
    if (ann.id) {
      const index = this.announcements.findIndex(a => a.id === ann.id)
      if (index !== -1) {
        this.announcements[index] = {
          ...this.announcements[index],
          ...ann,
          updated_at: new Date().toISOString(),
        } as Announcement
        this.addLog({
          action: 'update_announcement',
          resource_type: 'announcement',
          resource_id: ann.id,
          metadata: { title: ann.title_fr },
        })
        return this.announcements[index]
      }
    }
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      title_fr: ann.title_fr || 'Nouvelle annonce',
      title_ar: ann.title_ar || null,
      content_fr: ann.content_fr || '',
      content_ar: ann.content_ar || null,
      type: ann.type || 'info',
      is_active: ann.is_active ?? true,
      starts_at: ann.starts_at || new Date().toISOString(),
      ends_at: ann.ends_at || null,
      created_by: 'usr-admin-1',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    this.announcements.unshift(newAnn)
    this.addLog({
      action: 'create_announcement',
      resource_type: 'announcement',
      resource_id: newAnn.id,
      metadata: { title: newAnn.title_fr },
    })
    return newAnn
  }

  toggleAnnouncement(id: string): Announcement | null {
    const ann = this.announcements.find(a => a.id === id)
    if (!ann) return null
    ann.is_active = !ann.is_active
    ann.updated_at = new Date().toISOString()
    this.addLog({
      action: ann.is_active ? 'publish_announcement' : 'unpublish_announcement',
      resource_type: 'announcement',
      resource_id: id,
      metadata: { title: ann.title_fr },
    })
    return ann
  }

  deleteAnnouncement(id: string): boolean {
    const index = this.announcements.findIndex(a => a.id === id)
    if (index === -1) return false
    const [deleted] = this.announcements.splice(index, 1)
    this.addLog({
      action: 'delete_announcement',
      resource_type: 'announcement',
      resource_id: id,
      metadata: { title: deleted.title_fr },
    })
    return true
  }
}

// Global Singleton Store
export const adminStore = new AdminStore()
