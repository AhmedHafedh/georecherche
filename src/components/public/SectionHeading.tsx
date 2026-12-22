import * as React from 'react'
import Link from 'next/link'

interface SectionHeadingProps {
  title: string
  description?: string
  link?: { href: string; label: string }
}

export function SectionHeading({ title, description, link }: SectionHeadingProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-8">
      <div className="max-w-2xl">
        <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h2>
        {description && <p className="mt-2 text-base text-muted-foreground">{description}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="rounded-sm text-sm font-semibold text-geo-700 underline decoration-geo-700/30 underline-offset-4 hover:decoration-geo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-geo-300 dark:decoration-geo-300/40 dark:hover:decoration-geo-300"
        >
          {link.label}
        </Link>
      )}
    </div>
  )
}
