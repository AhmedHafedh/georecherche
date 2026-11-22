import { getRequestConfig } from 'next-intl/server'

const SUPPORTED_LOCALES = ['fr', 'ar'] as const

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const currentLocale =
    requested && (SUPPORTED_LOCALES as readonly string[]).includes(requested)
      ? requested
      : 'fr'

  return {
    locale: currentLocale,
    messages: (await import(`./messages/${currentLocale}.json`)).default,
  }
})
