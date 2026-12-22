import { staticPageMetadata } from '@/lib/seo'

export const generateMetadata = staticPageMetadata('/faq')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
