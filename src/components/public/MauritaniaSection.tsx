'use client'

import * as React from 'react'
import Link from 'next/link'
import { AGE, DOMAINS, type DomainId } from '@/components/public/mauritania-domains'
import { cn } from '@/lib/utils'

// Fetched when a reader comes near the drawing, not with the page
const loadGsap = () => import('gsap').then((module) => module.gsap)
type Gsap = Awaited<ReturnType<typeof loadGsap>>

const WIDTH = 1440
const HEIGHT = 400

type Point = [number, number]

/** Catmull-Rom spline through the points, as an SVG path fragment without its first move */
function curve(points: Point[]): string {
  return points
    .slice(0, -1)
    .map((p1, i) => {
      const p0 = points[i - 1] ?? p1
      const p2 = points[i + 1]
      const p3 = points[i + 2] ?? p2
      const c1 = [p1[0] + (p2[0] - p0[0]) / 7, p1[1] + (p2[1] - p0[1]) / 7]
      const c2 = [p2[0] - (p3[0] - p1[0]) / 7, p2[1] - (p3[1] - p1[1]) / 7]
      return `C${[...c1, ...c2, ...p2].map((n) => n.toFixed(1)).join(' ')}`
    })
    .join('')
}

const line = (points: Point[]) => `M${points[0].join(' ')}${curve(points)}`

/** Everything lying above a bed base, up to the top of the drawing */
const above = (points: Point[]) =>
  `${line(points)}V-20H${points[0][0]}Z`

// South-west to north-east: Atlantic, Nouakchott, Akjoujt, Atar and the Adrar plateau, Zouérate
const SURFACE: Point[] = [
  [-10, 196], [50, 178], [96, 152], [130, 146], [170, 149], [210, 143], [255, 147], [300, 141],
  [345, 145], [390, 139], [430, 140], [468, 126], [500, 137], [545, 116], [580, 131], [618, 112],
  [652, 128], [690, 125], [728, 122], [742, 86], [756, 80], [860, 77], [985, 74], [1000, 80],
  [1012, 98], [1070, 100], [1084, 112], [1150, 119], [1220, 122], [1272, 117], [1302, 98],
  [1326, 60], [1346, 52], [1368, 68], [1396, 108], [1450, 118],
]
const GROUND = `${line(SURFACE)}V${HEIGHT + 10}H-10Z`

// Beds of the Taoudéni basin rise towards the shield and are cut by erosion
const TAOUDENI = [
  { fill: AGE.neoproterozoic, pattern: 'limestone', base: [[-10, 470], [230, 436], [540, 352], [760, 262], [960, 172], [1120, 108], [1200, 70]] },
  { fill: AGE.cambrian, pattern: 'sandstone', base: [[540, 282], [760, 196], [940, 122], [1050, 78], [1100, 50]] },
  { fill: AGE.ordovician, pattern: 'sandstone', base: [[540, 232], [760, 150], [900, 96], [990, 60], [1030, 40]] },
  { fill: AGE.devonian, pattern: null, base: [[540, 190], [740, 112], [850, 72], [900, 50], [940, 30]] },
] as { fill: string; pattern: string | null; base: Point[] }[]

// Nappes of the Mauritanides, pushed eastwards over the basin margin
const NAPPES = [
  { fill: AGE.neoproterozoic, sole: [[-10, 420], [120, 402], [360, 372], [520, 318], [640, 226], [722, 100]] },
  { fill: AGE.cambrian, sole: [[-10, 384], [120, 368], [340, 334], [480, 282], [585, 198], [652, 96]] },
  { fill: '#E58B2A', sole: [[-10, 352], [120, 336], [320, 300], [440, 250], [530, 176], [592, 96]] },
  { fill: AGE.neoproterozoic, sole: [[-10, 322], [120, 306], [300, 268], [400, 220], [470, 160], [512, 96]] },
] as { fill: string; sole: Point[] }[]

// The coastal basin thickens towards the ocean
const COASTAL = [
  { fill: AGE.jurassic, pattern: 'limestone', base: [[-10, 372], [120, 318], [250, 240], [360, 176], [446, 120]] },
  { fill: AGE.cretaceous, pattern: 'clay', base: [[-10, 330], [120, 282], [250, 216], [350, 166], [424, 120]] },
  { fill: AGE.paleogene, pattern: null, base: [[-10, 268], [120, 232], [250, 186], [340, 154], [396, 126]] },
  { fill: AGE.neogene, pattern: null, base: [[-10, 232], [120, 202], [250, 170], [330, 149], [372, 130]] },
  { fill: AGE.quaternary, pattern: null, base: [[-10, 206], [96, 172], [210, 158], [320, 146], [350, 134]] },
] as { fill: string; pattern: string | null; base: Point[] }[]

const TOWNS = [
  { fr: 'Nouakchott', ar: 'نواكشوط', x: 128, y: 146 },
  { fr: 'Akjoujt', ar: 'أكجوجت', x: 545, y: 116 },
  { fr: 'Atar', ar: 'أطار', x: 712, y: 124 },
  { fr: 'Zouérate', ar: 'ازويرات', x: 1262, y: 119, before: true },
]

/** How the rocks of a domain came into place, played when a reader selects it */
function playFormation(gsap: Gsap, domain: DomainId, parts: Element[]) {
  switch (domain) {
    case 'mauritanides': // Nappes slide in from the west, one over the other
      return gsap.from(parts, { x: -110, opacity: 0, duration: 0.7, stagger: 0.16, ease: 'power3.out' })
    case 'reguibat': // Dykes and iron formation rise through the basement
      return gsap.from(parts, { y: 60, opacity: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out' })
    default: // Beds settle from the oldest to the youngest
      return gsap.from(parts, { y: -26, opacity: 0, duration: 0.55, stagger: 0.14, ease: 'power3.out' })
  }
}

/**
 * Schematic geological cross-section of Mauritania, from the Atlantic coast to the Reguibat shield.
 * Pointing at a domain sets it apart, selecting it replays its formation and tells its story.
 */
export function MauritaniaSection({ isAr, className }: { isAr: boolean; className?: string }) {
  const id = React.useId().replace(/:/g, '')
  const url = (name: string) => `url(#${id}-${name})`
  const [selected, setSelected] = React.useState<DomainId | null>(null)
  const [hovered, setHovered] = React.useState<DomainId | null>(null)
  const active = hovered ?? selected
  const drawing = React.useRef<SVGSVGElement>(null)

  React.useEffect(() => {
    if (!selected) return
    let stopped = false
    let media: gsap.MatchMedia | undefined
    loadGsap()
      .then((gsap) => {
        if (stopped) return
        media = gsap.matchMedia(drawing)
        media.add('(prefers-reduced-motion: no-preference)', () => {
          playFormation(gsap, selected, gsap.utils.toArray<Element>(`[data-domain="${selected}"] [data-part]`))
        })
      })
      .catch(() => {
        // The drawing and its text do not need the animation
      })
    return () => {
      stopped = true
      media?.revert()
    }
  }, [selected])

  const toggle = (domain: DomainId) => setSelected((current) => (current === domain ? null : domain))
  const pointing = (domain: DomainId) => ({
    // A finger also « enters » what it touches: only a mouse previews
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === 'mouse' && setHovered(domain),
    onPointerLeave: () => setHovered(null),
  })
  const domainGroup = (domain: DomainId) => ({
    'data-domain': domain,
    className: 'cursor-pointer',
    onClick: () => toggle(domain),
    ...pointing(domain),
  })
  /** Fades a domain while the reader looks at another one */
  const veil = (domain: DomainId, d: string) => (
    <path
      d={d}
      fill="hsl(var(--background))"
      className="pointer-events-none transition-opacity duration-300 ease-out"
      style={{ opacity: active && active !== domain ? 0.78 : 0 }}
    />
  )

  return (
    // West stays on the left in both languages, as on a map
    <figure
      dir="ltr"
      className={cn('w-full', className)}
      onPointerEnter={() => void loadGsap().catch(() => {})}
      onFocus={() => void loadGsap().catch(() => {})}
    >
      <div className="relative h-[190px] sm:h-[250px] lg:h-[310px]">
        <svg
          ref={drawing}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full dark:brightness-[.7] motion-safe:animate-section-reveal dark:saturate-[.85]"
        >
          <defs>
            <clipPath id={`${id}-ground`}>
              <path d={GROUND} />
            </clipPath>
            <pattern id={`${id}-granite`} width="46" height="34" patternUnits="userSpaceOnUse">
              <path d="M8 10h8M12 6v8M31 27h8M35 23v8" stroke="#6d0a34" strokeOpacity=".5" strokeWidth="1.4" />
            </pattern>
            <pattern id={`${id}-sandstone`} width="16" height="12" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="3" r="1.1" fill="#10352a" fillOpacity=".5" />
              <circle cx="12" cy="9" r="1.1" fill="#10352a" fillOpacity=".5" />
            </pattern>
            <pattern id={`${id}-limestone`} width="36" height="20" patternUnits="userSpaceOnUse">
              <path d="M0 .5H36M0 10.5H36M9 0V10M27 10V20" stroke="#5a3200" strokeOpacity=".32" fill="none" />
            </pattern>
            <pattern id={`${id}-clay`} width="26" height="12" patternUnits="userSpaceOnUse">
              <path d="M2 3h10M15 9h10" stroke="#1e4a10" strokeOpacity=".5" strokeWidth="1.2" />
            </pattern>
          </defs>

          <path d="M-10 151H98L50 178L-10 196Z" fill="#8ecbe6" />

          <g clipPath={url('ground')}>
            <g {...domainGroup('reguibat')}>
              <rect x="-10" width={WIDTH + 20} height={HEIGHT} fill={AGE.neoarchean} />
              <path d="M1010 420C1060 300 1120 190 1190 90V0H1460V420Z" fill={AGE.mesoarchean} fillOpacity=".45" />
              <rect x="-10" width={WIDTH + 20} height={HEIGHT} fill={url('granite')} />
              {/* Dolerite dykes */}
              <path
                data-part
                d="M1105 420L1172 90M1228 420L1246 90M1420 420L1405 90"
                stroke="#5b1236"
                strokeWidth="3"
              />
              {/* Banded iron formation of the Kediet ej Jill */}
              <g data-part>
                <path d="M1292 0V90C1300 170 1322 214 1348 216S1396 168 1408 90V0Z" fill={AGE.paleoproterozoic} />
                <g fill="none" stroke="#6b1220" strokeWidth="9">
                  <path d="M1292 90C1300 170 1322 214 1348 216S1396 168 1408 90" />
                  <path d="M1312 60C1318 144 1332 180 1349 181S1378 142 1388 60" />
                  <path d="M1332 30C1335 116 1341 146 1350 147S1364 116 1368 30" />
                </g>
              </g>
              {veil('reguibat', `M-10 -20H${WIDTH + 10}V${HEIGHT + 20}H-10Z`)}
            </g>

            <g {...domainGroup('taoudeni')}>
              {TAOUDENI.map((bed, i) => (
                <g key={i} data-part>
                  <path d={above(bed.base)} fill={bed.fill} stroke="#1f2a37" strokeOpacity=".35" />
                  {bed.pattern && <path d={above(bed.base)} fill={url(bed.pattern)} />}
                </g>
              ))}
              {veil('taoudeni', above(TAOUDENI[0].base))}
            </g>

            <g {...domainGroup('mauritanides')}>
              {NAPPES.map((nappe, i) => (
                <g key={i} data-part>
                  <path d={above(nappe.sole)} fill={nappe.fill} />
                  <path d={line(nappe.sole)} fill="none" stroke="#1f2a37" strokeWidth="2.6" />
                </g>
              ))}
              {veil('mauritanides', above(NAPPES[0].sole))}
            </g>

            <g {...domainGroup('coastal')}>
              {COASTAL.map((bed, i) => (
                <g key={i} data-part>
                  <path d={above(bed.base)} fill={bed.fill} stroke="#1f2a37" strokeOpacity=".3" />
                  {bed.pattern && <path d={above(bed.base)} fill={url(bed.pattern)} />}
                </g>
              ))}
              {veil('coastal', above(COASTAL[0].base))}
            </g>
          </g>

          <path d={line(SURFACE)} fill="none" stroke="#1f2a37" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>

        {TOWNS.map((town) => (
          <span
            key={town.fr}
            className={cn(
              'pointer-events-none absolute flex flex-col text-xs font-medium text-foreground sm:text-sm',
              // Zouérate sits at the foot of the Kediet: its label stays clear of the summit
              town.before ? '-translate-x-full items-end' : '-translate-x-1/2 items-center'
            )}
            style={{ left: `${(town.x / WIDTH) * 100}%`, bottom: `${(1 - town.y / HEIGHT) * 100}%` }}
          >
            {isAr ? town.ar : town.fr}
            <span className="mt-0.5 h-4 w-px bg-foreground/60 sm:h-6" aria-hidden="true" />
          </span>
        ))}
      </div>

      <figcaption className="border-y border-border bg-card">
        <div className="grid grid-cols-2 lg:grid-cols-[30fr_20fr_30fr_20fr]">
          {DOMAINS.map((domain) => (
            <button
              key={domain.id}
              type="button"
              dir={isAr ? 'rtl' : 'ltr'}
              aria-expanded={selected === domain.id}
              aria-controls={`${id}-${domain.id}`}
              onClick={() => toggle(domain.id)}
              {...pointing(domain.id)}
              className={cn(
                'border-border px-4 py-3 text-start transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6 lg:border-s lg:first:border-s-0',
                active === domain.id && 'bg-accent'
              )}
            >
              <span className="flex flex-col items-start gap-x-2.5 gap-y-1.5 text-sm font-semibold text-foreground sm:flex-row sm:items-center">
                <span className="flex overflow-hidden rounded-[3px] dark:brightness-[.8]" aria-hidden="true">
                  {domain.colors.map((color) => (
                    <span key={color} className="h-3 w-2" style={{ backgroundColor: color }} />
                  ))}
                </span>
                {isAr ? domain.ar : domain.fr}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{isAr ? domain.ageAr : domain.ageFr}</span>
            </button>
          ))}
        </div>
        {/* Every text shares one cell, so that the page does not move when the reader changes domain */}
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="grid border-t border-border px-4 py-3 text-sm sm:px-6 [&>p]:col-start-1 [&>p]:row-start-1"
        >
          <p className={cn('text-muted-foreground', selected && 'invisible')}>
            {isAr
              ? 'مقطع تخطيطي من الجنوب الغربي إلى الشمال الشرقي، دون مقياس. اختر نطاقاً لاكتشاف قصته.'
              : 'Coupe schématique du sud-ouest au nord-est, sans échelle. Choisissez un domaine pour découvrir son histoire.'}
          </p>
          {DOMAINS.map((domain) => (
            <p
              key={domain.id}
              id={`${id}-${domain.id}`}
              className={cn(
                'max-w-[75ch] leading-relaxed text-foreground transition-opacity duration-200 ease-out',
                selected !== domain.id && 'invisible opacity-0'
              )}
            >
              {isAr ? domain.textAr : domain.textFr}{' '}
              <Link
                href={`${isAr ? '/ar' : ''}/recherche?q=${encodeURIComponent(domain.query)}`}
                prefetch={false}
                className="font-semibold text-geo-700 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-geo-300"
              >
                {isAr ? domain.linkAr : domain.linkFr}
              </Link>
            </p>
          ))}
        </div>
      </figcaption>
    </figure>
  )
}
