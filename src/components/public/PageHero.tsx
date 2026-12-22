import * as React from 'react'
import { StrataCover, type StrataPalette } from '@/components/documents/StrataCover'

interface PageHeroProps {
  title: React.ReactNode
  description?: React.ReactNode
  /** Short fact shown under the description, such as the number of documents */
  meta?: React.ReactNode
  /** Drives the cross-section drawing: the same page always gets the same one */
  seed: string
  palette?: StrataPalette
  children?: React.ReactNode
}

export function PageHero({ title, description, meta, seed, palette = 'geo', children }: PageHeroProps) {
  return (
    <header className="grid overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-[minmax(0,1fr)_36%]">
      <div className="flex flex-col justify-center gap-3 p-6 sm:p-10">
        <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="max-w-prose text-base leading-relaxed text-muted-foreground">{description}</p>
        )}
        {meta && <p className="text-sm font-semibold text-foreground">{meta}</p>}
        {children}
      </div>
      <div className="order-first h-20 md:order-none md:h-auto md:min-h-[200px]">
        <StrataCover seed={seed} palette={palette} />
      </div>
    </header>
  )
}
