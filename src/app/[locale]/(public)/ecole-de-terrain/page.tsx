import { dedicatedCategoryPage } from '@/components/documents/CategoryPage'

const { Page, generateMetadata } = dedicatedCategoryPage({
  slug: 'ecole-terrain',
  fallbackTitle: { fr: 'École de Terrain', ar: 'المدرسة الميدانية' },
  palette: 'earth',
})

export { generateMetadata }
export default Page
