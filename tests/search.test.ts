import { describe, expect, test } from 'vitest'
import { buildFormatFilter, buildTextFilters, wordPattern } from '@/lib/search'

/** PostgreSQL `~*` and a JavaScript `i` regex agree on the simple patterns produced here */
const matches = (word: string, text: string) => new RegExp(wordPattern(word), 'i').test(text)

describe('wordPattern', () => {
  test.each([
    ['geologie', 'Géologie structurale'],
    ['géologie', 'hydrogeologie'],
    ['GEOLOGIE', 'géologie'],
    ['francais', 'Français'],
  ])('%s finds « %s »', (word, text) => {
    expect(matches(word, text)).toBe(true)
  })

  test.each([
    ['الاثار', 'علم الآثار'],
    ['جيولوجيه', 'خرائط جيولوجية'],
    ['مستوي', 'مستوى'],
  ])('%s finds « %s » despite Arabic spelling variants', (word, text) => {
    expect(matches(word, text)).toBe(true)
  })

  test('finds a title stored in decomposed Unicode', () => {
    expect(matches('géologie', 'géologie'.normalize('NFD'))).toBe(true)
  })

  test('does not match another word', () => {
    expect(matches('geologie', 'géographie')).toBe(false)
  })
})

describe('buildTextFilters', () => {
  test('gives one filter per word, so that word order does not matter', () => {
    expect(buildTextFilters('cours géologie', ['title', 'title_ar'])).toHaveLength(2)
  })

  test('looks in every column', () => {
    const [filter] = buildTextFilters('carte', ['title', 'title_ar'])
    expect(filter).toBe(`title.imatch."${wordPattern('carte')}",title_ar.imatch."${wordPattern('carte')}"`)
  })

  test.each([
    'geologie,id.not.is.null',
    'test),status.eq.draft,(title.ilike.%a',
    'a"b',
    '(((((.*)+)+)+',
    '\\',
    '[a-z',
  ])('lets no filter or regex syntax through: %s', (payload) => {
    for (const filter of buildTextFilters(payload, ['title'])) {
      expect(filter.replace('(^|[^a-zà-ÿ])', '')).toMatch(/^title\.imatch\."[\p{L}\p{N}\p{M}[\]*-]+"$/u)
      expect(() => new RegExp(filter.slice('title.imatch."'.length, -1))).not.toThrow()
    }
  })

  test('returns nothing for a query without letters or digits', () => {
    expect(buildTextFilters(' ,.()% ', ['title'])).toEqual([])
  })

  test('caps the number of words', () => {
    expect(buildTextFilters('a b c d e f g h i j k l m n', ['title'])).toHaveLength(8)
  })
})

describe('buildFormatFilter', () => {
  test('knows the format families', () => {
    expect(buildFormatFilter('pdf')).toBe('file_type.ilike.%pdf%,file_name.ilike.%.pdf')
    expect(buildFormatFilter('PPTX')).toBe(buildFormatFilter('presentation'))
  })

  test('strips filter syntax from an unknown format', () => {
    expect(buildFormatFilter('x),status.eq.draft')).not.toMatch(/[()]|status\.eq/)
  })

  test('ignores an empty format', () => {
    expect(buildFormatFilter(' ')).toBeNull()
  })
})

describe('short words', () => {
  const finds = (query: string, title: string) => {
    const pattern = buildTextFilters(query, ['title'])[0].slice('title.imatch."'.length, -1)
    return new RegExp(pattern, 'i').test(title)
  }

  test.each([
    ['fer', 'Minerai de fer', true],
    ['fer', 'Fer et manganèse', true],
    ['fer', 'TP_fer', true],
    ['fer', 'Manuel, référence 28', false],
    ['tp', 'https cours', false],
    ['سنة', 'السنة الأولى', true],
    ['géologie', 'Hydrogéologie', true],
  ])('« %s » in « %s »: %s', (query, title, expected) => {
    expect(finds(query, title)).toBe(expected)
  })
})
