import { permanentRedirect } from 'next/navigation'
import { localizedPath } from '@/lib/seo'

/** Former address of the page */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  permanentRedirect(localizedPath((await params).locale, '/manara-al-muqawama'))
}
