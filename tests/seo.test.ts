import { afterEach, describe, expect, test, vi } from 'vitest'
import { publicMetadata, siteUrl } from '@/lib/seo'

afterEach(() => vi.unstubAllEnvs())

describe('publicMetadata', () => {
  test('gives each language its own canonical address and links both', () => {
    const meta = publicMetadata({ locale: 'ar', path: '/cartes', title: 'خرائط' })
    expect(meta.alternates).toEqual({
      canonical: '/ar/cartes',
      languages: { fr: '/cartes', ar: '/ar/cartes', 'x-default': '/cartes' },
    })
  })

  test('names the site in the title', () => {
    expect(publicMetadata({ locale: 'fr', path: '/faq', title: 'FAQ' }).title).toEqual({ absolute: 'FAQ | GeoRecherche' })
  })

  test('has no trailing slash on the Arabic home page', () => {
    expect(publicMetadata({ locale: 'ar', path: '/', title: 'x' }).alternates?.canonical).toBe('/ar')
  })
})

describe('siteUrl', () => {
  test('uses the configured address', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://geo.example/')
    expect(siteUrl()).toBe('https://geo.example')
  })

  test('ignores a localhost address left in a Vercel deployment', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000')
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'geo.vercel.app')
    expect(siteUrl()).toBe('https://geo.vercel.app')
  })
})
