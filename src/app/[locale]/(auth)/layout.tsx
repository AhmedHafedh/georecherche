import * as React from 'react'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main
      id="main-content"
      className="min-h-screen bg-background antialiased flex flex-col justify-center selection:bg-geo-500 selection:text-white"
    >
      {children}
    </main>
  )
}
