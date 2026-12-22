import { staticPageMetadata } from '@/lib/seo'

export const generateMetadata = staticPageMetadata('/cgu')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
