import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBytes(bytes: number, decimals = 2) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 o'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['o', 'Ko', 'Mo', 'Go', 'To']
  const i = Math.min(
    sizes.length - 1,
    Math.max(0, Math.floor(Math.log(bytes) / Math.log(k)))
  )
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

export function formatDate(date: string | Date | null | undefined, locale = 'fr') {
  if (!date) return '—'
  const parsed = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(parsed.getTime())) return '—'
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MR' : 'fr-FR', {
    dateStyle: 'medium',
  }).format(parsed)
}
