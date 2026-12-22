import * as React from 'react'
import { cn } from '@/lib/utils'
import type { DocumentKind } from '@/lib/document-format'

const WIDTH = 400
const HEIGHT = 144
const STEP = 20

/** Sky, then beds from the youngest to the oldest */
const PALETTES = {
  geo: {
    sky: 'fill-geo-50 dark:fill-geo-950',
    beds: [
      'fill-geo-100 dark:fill-geo-900',
      'fill-geo-200 dark:fill-geo-800',
      'fill-geo-300 dark:fill-geo-900',
      'fill-geo-400 dark:fill-geo-700',
      'fill-geo-600 dark:fill-geo-800',
    ],
    grain: 'stroke-geo-700/40 dark:stroke-geo-200/30',
  },
  mineral: {
    sky: 'fill-mineral-50 dark:fill-mineral-950',
    beds: [
      'fill-mineral-100 dark:fill-mineral-900',
      'fill-mineral-200 dark:fill-mineral-800',
      'fill-mineral-300 dark:fill-mineral-900',
      'fill-mineral-400 dark:fill-mineral-700',
      'fill-mineral-600 dark:fill-mineral-800',
    ],
    grain: 'stroke-mineral-800/40 dark:stroke-mineral-200/30',
  },
  terracotta: {
    sky: 'fill-terracotta-50 dark:fill-terracotta-950',
    beds: [
      'fill-terracotta-100 dark:fill-terracotta-900',
      'fill-terracotta-200 dark:fill-terracotta-800',
      'fill-terracotta-300 dark:fill-terracotta-900',
      'fill-terracotta-400 dark:fill-terracotta-700',
      'fill-terracotta-600 dark:fill-terracotta-800',
    ],
    grain: 'stroke-terracotta-800/40 dark:stroke-terracotta-200/30',
  },
  earth: {
    sky: 'fill-earth-50 dark:fill-earth-950',
    beds: [
      'fill-earth-100 dark:fill-earth-900',
      'fill-earth-200 dark:fill-earth-800',
      'fill-earth-300 dark:fill-earth-900',
      'fill-earth-400 dark:fill-earth-700',
      'fill-earth-600 dark:fill-earth-800',
    ],
    grain: 'stroke-earth-800/40 dark:stroke-earth-200/30',
  },
  rock: {
    sky: 'fill-rock-50 dark:fill-rock-950',
    beds: [
      'fill-rock-100 dark:fill-rock-900',
      'fill-rock-200 dark:fill-rock-800',
      'fill-rock-300 dark:fill-rock-900',
      'fill-rock-400 dark:fill-rock-700',
      'fill-rock-600 dark:fill-rock-800',
    ],
    grain: 'stroke-rock-800/40 dark:stroke-rock-200/30',
  },
}

export type StrataPalette = keyof typeof PALETTES

const PALETTE_BY_KIND: Record<DocumentKind, keyof typeof PALETTES> = {
  pdf: 'geo',
  word: 'rock',
  slides: 'terracotta',
  sheet: 'mineral',
  map: 'mineral',
  image: 'mineral',
  video: 'earth',
  archive: 'earth',
  link: 'rock',
  other: 'geo',
}

/** Dots for sandstone, short dashes for clay, long dashes for limestone */
const GRAINS = ['0 9', '5 8', '16 6']

function createRandom(seed: string) {
  let state = 2166136261
  for (let i = 0; i < seed.length; i++) {
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildSection(seed: string) {
  const random = createRandom(seed)
  const amplitude = 5 + random() * 9
  const wavelength = 190 + random() * 230
  const phase = random() * Math.PI * 2
  const dip = (random() - 0.5) * 34

  let depth = 38 + random() * 14
  const beds = Array.from({ length: 5 }, (_, index) => {
    const top = depth
    const thickness = 13 + random() * 13
    depth += thickness
    const line = (offset: number) => {
      const points: string[] = []
      for (let x = -STEP; x <= WIDTH + STEP; x += STEP) {
        const fold = Math.sin((x / wavelength) * Math.PI * 2 + phase) * amplitude
        const y = top + offset + fold + dip * (x / WIDTH - 0.5)
        points.push(`${x},${y.toFixed(1)}`)
      }
      return `M${points.join('L')}`
    }
    return {
      area: `${line(0)}L${WIDTH + STEP},${HEIGHT * 2}L${-STEP},${HEIGHT * 2}Z`,
      grain: line(thickness / 2),
      dash: GRAINS[(index + Math.floor(random() * GRAINS.length)) % GRAINS.length],
    }
  })

  const hasFault = random() > 0.35
  const faultX = 130 + random() * 150
  return {
    beds,
    fault: hasFault
      ? { top: faultX, bottom: faultX + 34 * (random() > 0.5 ? 1 : -1), shift: 12 + random() * 12 }
      : null,
  }
}

/**
 * Geological cross-section drawn from the document id: each document without a picture
 * keeps its own recognisable cover, coloured by file format.
 */
export function StrataCover({
  seed,
  kind = 'other',
  palette: paletteName,
  className,
}: {
  seed: string
  kind?: DocumentKind
  /** Replaces the colour derived from the file format */
  palette?: StrataPalette
  className?: string
}) {
  const clipId = `strata-${React.useId().replace(/:/g, '')}`
  const { beds, fault } = React.useMemo(() => buildSection(seed), [seed])
  const palette = PALETTES[paletteName ?? PALETTE_BY_KIND[kind]]

  const block = beds.map((bed, index) => (
    <React.Fragment key={index}>
      <path d={bed.area} className={palette.beds[index]} />
      <path
        d={bed.grain}
        className={palette.grain}
        fill="none"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeDasharray={bed.dash}
      />
    </React.Fragment>
  ))

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn('block h-full w-full', className)}
    >
      <rect width={WIDTH} height={HEIGHT} className={palette.sky} />
      {block}
      {fault && (
        <>
          <clipPath id={clipId}>
            <path d={`M${fault.top},0H${WIDTH}V${HEIGHT}H${fault.bottom}Z`} />
          </clipPath>
          <g clipPath={`url(#${clipId})`}>
            <rect width={WIDTH} height={HEIGHT} className={palette.sky} />
            <g transform={`translate(0 ${fault.shift.toFixed(1)})`}>{block}</g>
          </g>
          <path
            d={`M${fault.top},0L${fault.bottom},${HEIGHT}`}
            className={palette.grain}
            strokeWidth={1.2}
          />
        </>
      )}
    </svg>
  )
}
