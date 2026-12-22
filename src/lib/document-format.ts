import type { BadgeProps } from '@/components/ui/badge'

export type DocumentKind =
  | 'pdf'
  | 'slides'
  | 'word'
  | 'sheet'
  | 'map'
  | 'image'
  | 'video'
  | 'archive'
  | 'link'
  | 'other'

export interface DocumentFormat {
  kind: DocumentKind
  /** Badge text, a few characters long */
  short: string
  /** Full name, for detail views */
  label: string
  badge: NonNullable<BadgeProps['variant']>
}

interface FormatSource {
  file_type?: string | null
  file_name?: string | null
  source?: string | null
  external_url?: string | null
  category?: { slug?: string | null } | null
}

const FORMATS: Record<
  DocumentKind,
  { short: [fr: string, ar: string]; label: [fr: string, ar: string]; badge: DocumentFormat['badge'] }
> = {
  pdf: { short: ['PDF', 'PDF'], label: ['Document PDF', 'مستند PDF'], badge: 'pdf' },
  slides: { short: ['PPT', 'PPT'], label: ['Présentation PowerPoint', 'عرض PowerPoint'], badge: 'ppt' },
  word: { short: ['Word', 'Word'], label: ['Document Word', 'مستند Word'], badge: 'doc' },
  sheet: { short: ['Excel', 'Excel'], label: ['Classeur Excel', 'جدول Excel'], badge: 'xls' },
  map: { short: ['Carte', 'خريطة'], label: ['Carte (image)', 'خريطة (صورة)'], badge: 'mineral' },
  image: { short: ['Image', 'صورة'], label: ['Image', 'صورة'], badge: 'mineral' },
  video: { short: ['Vidéo', 'فيديو'], label: ['Vidéo', 'فيديو'], badge: 'earth' },
  archive: { short: ['ZIP', 'ZIP'], label: ['Archive ZIP', 'ملف مضغوط ZIP'], badge: 'earth' },
  link: { short: ['Lien', 'رابط'], label: ['Lien externe', 'رابط خارجي'], badge: 'geo' },
  other: { short: ['Fichier', 'ملف'], label: ['Fichier', 'ملف'], badge: 'geo' },
}

function getDocumentKind(doc: FormatSource): DocumentKind {
  const type = (doc.file_type || '').toLowerCase()
  const extension = (doc.file_name || '').toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? ''
  const is = (typePattern: RegExp, extensions: string[]) =>
    typePattern.test(type) || (!type && extensions.includes(extension))

  // Every modern Office type contains "officedocument": match the precise family, never "doc"
  if (is(/pdf/, ['pdf'])) return 'pdf'
  if (is(/presentation|powerpoint|^pptx?$/, ['ppt', 'pptx'])) return 'slides'
  if (is(/spreadsheet|excel|^xlsx?$/, ['xls', 'xlsx'])) return 'sheet'
  if (is(/word|^docx?$/, ['doc', 'docx'])) return 'word'
  if (is(/^image|^(jpe?g|png|webp)$/, ['jpg', 'jpeg', 'png', 'webp'])) {
    return doc.category?.slug === 'cartes' ? 'map' : 'image'
  }
  if (is(/video|youtube/, ['mp4', 'webm'])) return 'video'
  if (is(/zip/, ['zip'])) return 'archive'
  if (doc.source === 'external' || doc.external_url) return 'link'
  return 'other'
}

export function getDocumentFormat(doc: FormatSource, locale = 'fr'): DocumentFormat {
  const kind = getDocumentKind(doc)
  const { short, label, badge } = FORMATS[kind]
  const index = locale === 'ar' ? 1 : 0
  return { kind, short: short[index], label: label[index], badge }
}
