import { dedicatedCategoryPage } from '@/components/documents/CategoryPage'

const { Page, generateMetadata } = dedicatedCategoryPage({
  slug: 'manara-al-muqawama',
  fallbackTitle: { fr: 'منارة المقاومة', ar: 'منارة المقاومة' },
  palette: 'earth',
})

export { generateMetadata }
export default Page
