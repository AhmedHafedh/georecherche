import { notFound } from 'next/navigation'

/** Sends every unknown address to the site's own « not found » page */
export default function UnknownPage() {
  notFound()
}
