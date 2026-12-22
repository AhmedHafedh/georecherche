import { dedicatedCategoryPage } from '@/components/documents/CategoryPage'

const { Page, generateMetadata } = dedicatedCategoryPage({
  slug: 'livres',
  fallbackTitle: { fr: 'Livres & Manuels', ar: 'كتب ومراجع علمية' },
  palette: 'geo',
})

export { generateMetadata }
export default Page
