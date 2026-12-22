import { staticPageMetadata } from '@/lib/seo'

export const generateMetadata = staticPageMetadata('/geoformation/envi')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
