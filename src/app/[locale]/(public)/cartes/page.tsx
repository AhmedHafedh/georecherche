import { dedicatedCategoryPage } from '@/components/documents/CategoryPage'

const { Page, generateMetadata } = dedicatedCategoryPage({
  slug: 'cartes',
  fallbackTitle: { fr: 'Cartes Géologiques', ar: 'خرائط جيولوجية' },
  palette: 'mineral',
})

export { generateMetadata }
export default Page
