import * as React from 'react'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { CategoriesProvider } from '@/components/providers/CategoriesProvider'
import { getCategories } from '@/lib/public-data'

// Public pages are cached and rebuilt at most every 5 minutes. Admin changes refresh them at once.
export const revalidate = 300

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const categories = await getCategories()

  return (
    <CategoriesProvider
      value={{ categories: categories?.tree ?? [], flatCategories: categories?.flat ?? [] }}
    >
      <div className="flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-geo-500 selection:text-white">
        <Header />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
      </div>
    </CategoriesProvider>
  )
}
