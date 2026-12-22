import { describe, expect, test } from 'vitest'
import { buildCategoryTree, hideFileLinks } from '@/lib/catalogue'
import type { Category } from '@/types/database'

const category = (id: string, parent_id: string | null = null) => ({ id, parent_id, name_fr: id }) as Category

describe('buildCategoryTree', () => {
  const rows = [category('sig'), category('qgis', 'sig'), category('livres')]
  const { tree, flat } = buildCategoryTree(rows, ['sig', 'qgis', 'qgis', 'livres', null])

  test('nests children under their parent', () => {
    expect(tree.map((c) => c.id)).toEqual(['sig', 'livres'])
    expect(tree[0].children?.map((c) => c.id)).toEqual(['qgis'])
  })

  test('counts the documents of the children in their parent', () => {
    expect(flat.map((c) => [c.id, c.document_count])).toEqual([['sig', 3], ['qgis', 2], ['livres', 1]])
  })

  test('keeps at the root a child whose parent is missing', () => {
    expect(buildCategoryTree([category('qgis', 'sig')], []).tree.map((c) => c.id)).toEqual(['qgis'])
  })
})

test('hideFileLinks removes what only members may open', () => {
  expect(hideFileLinks({ title: 'a', file_url: 'x', gdrive_download_url: 'y' })).toEqual({
    title: 'a',
    file_url: null,
    gdrive_download_url: null,
  })
})
