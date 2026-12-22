import React from 'react'
import { redirect } from 'next/navigation'
import { getAuthContext } from '@/lib/auth'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { AdminHeader } from '@/components/admin/AdminHeader'

// Every request checks the session again
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Espace Administrateur',
  description: "Console de gestion des ressources géoscientifiques de l'Université de Nouakchott",
}

interface AdminLayoutProps {
  children: React.ReactNode
  params: Promise<{
    locale: string
  }>
}

export default async function AdminLayout({ children, params }: AdminLayoutProps) {
  const { locale } = await params
  const safeLocale = locale === 'ar' ? 'ar' : 'fr'

  // Server-side fail-closed authorization check (never wrap redirect() in try/catch)
  const ctx = await getAuthContext()

  if (!ctx.isAuthenticated) {
    redirect(`/${safeLocale}/login?redirect=/dashboard`)
  }

  if (!ctx.isAdmin) {
    redirect(`/${safeLocale}?error=unauthorized`)
  }

  const isRtl = safeLocale === 'ar'

  return (
    <div className={`dark min-h-screen bg-slate-950 text-slate-100 flex flex-col ${isRtl ? 'font-arabic' : ''}`}>
      <div className="flex flex-1">
        {/* Fixed Admin Sidebar */}
        <AdminSidebar locale={safeLocale} />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 lg:ps-64">
          <AdminHeader locale={safeLocale} />
          <main id="main-content" className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
