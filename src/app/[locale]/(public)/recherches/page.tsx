import { dedicatedCategoryPage } from '@/components/documents/CategoryPage'

const { Page, generateMetadata } = dedicatedCategoryPage({
  slug: 'recherches',
  fallbackTitle: { fr: 'Travaux de Recherche', ar: 'أبحاث وأطروحات' },
  palette: 'rock',
})

export { generateMetadata }
export default Page
