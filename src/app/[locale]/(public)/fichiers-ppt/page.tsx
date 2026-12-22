import { dedicatedCategoryPage } from '@/components/documents/CategoryPage'

const { Page, generateMetadata } = dedicatedCategoryPage({
  slug: 'fichiers-ppt',
  fallbackTitle: { fr: 'Fichiers PPT', ar: 'عروض تقديمية PPT' },
  palette: 'terracotta',
})

export { generateMetadata }
export default Page
