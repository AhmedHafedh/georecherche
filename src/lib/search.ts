import { sanitizePostgrestSearch } from '@/lib/security'

const MAX_QUERY_LENGTH = 120
const MAX_WORDS = 8

/** Letters that readers type, or that titles contain, one for the other */
const VARIANTS = ['aàáâãä', 'cç', 'eèéêë', 'iìíîï', 'nñ', 'oòóôõö', 'uùúûü', 'yýÿ', 'اأإآٱ', 'يىئ', 'ةه', 'وؤ']
const VARIANTS_BY_LETTER = new Map(VARIANTS.flatMap((set) => [...set].map((letter) => [letter, set] as const)))

/** Accents stored as separate characters, and Arabic vowel marks */
const MARKS = '[\u0300-\u036f\u064b-\u0652]*'

/**
 * Regular expression that finds a word whatever its accents: « geologie » finds « géologie ».
 * Every letter is followed by optional marks, so decomposed Unicode is found too.
 */
export function wordPattern(word: string): string {
  const letters = word
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]/gu, '')
  return [...letters]
    .map((letter) => {
      const variants = VARIANTS_BY_LETTER.get(letter)
      return variants ? `[${variants}]${MARKS}` : letter
    })
    .join('')
}

/** Start of a Latin word. PostgreSQL's own `\m` treats the « _ » of file names as a letter */
const WORD_START = '(^|[^a-zà-ÿ])'

/** A short word must begin a word: « fer » would otherwise find every « référence » */
function searchPattern(word: string): string {
  const pattern = wordPattern(word)
  return /^[a-zà-ÿ]{1,3}$/i.test(word.normalize('NFC')) ? WORD_START + pattern : pattern
}

/**
 * PostgREST `.or()` filters for a text search, one per word: a document must contain every word,
 * in any order and in any of the columns.
 * shortcut: PostgreSQL reads every published row, move to an `unaccent` + `pg_trgm` index past ~10 000 documents.
 */
export function buildTextFilters(query: string, columns: readonly string[]): string[] {
  return query
    .slice(0, MAX_QUERY_LENGTH)
    .split(/[^\p{L}\p{N}\p{M}]+/u)
    .map(searchPattern)
    .filter(Boolean)
    .slice(0, MAX_WORDS)
    .map((pattern) => columns.map((column) => `${column}.imatch."${pattern}"`).join(','))
}

const like = (type: string[], extensions: string[]) =>
  [...type.map((t) => `file_type.ilike.${t}`), ...extensions.map((e) => `file_name.ilike.%.${e}`)].join(',')

/** PostgREST `.or()` filter for a file format, or null when the format is empty */
export function buildFormatFilter(rawFormat: string): string | null {
  const format = sanitizePostgrestSearch(rawFormat.toLowerCase().replace(/^\./, ''), 30)
  if (!format) return null

  switch (format) {
    case 'pdf':
      return like(['%pdf%'], ['pdf'])
    case 'image':
    case 'images':
    case 'jpg':
    case 'jpeg':
      return like(['image/%'], ['jpg', 'jpeg', 'png', 'webp'])
    case 'png':
    case 'webp':
    case 'zip':
      return like([`%${format}%`], [format])
    case 'ppt':
    case 'pptx':
    case 'presentation':
      return like(['%powerpoint%', '%presentation%', '%ppt%'], ['ppt', 'pptx'])
    case 'doc':
    case 'docx':
    case 'word':
      return like(['%word%', '%msword%'], ['doc', 'docx'])
    case 'xls':
    case 'xlsx':
    case 'excel':
    case 'spreadsheet':
      return like(['%excel%', '%spreadsheet%'], ['xls', 'xlsx'])
    default:
      return like([`%${format}%`], [`${format}%`])
  }
}
