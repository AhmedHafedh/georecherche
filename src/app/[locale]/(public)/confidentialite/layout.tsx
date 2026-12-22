import { staticPageMetadata } from '@/lib/seo'

export const generateMetadata = staticPageMetadata('/confidentialite')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
