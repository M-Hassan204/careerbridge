import { messages, type Locale } from '@/i18n/messages'

function activeLocale(explicit?: Locale | string): Locale {
  if (explicit === 'en' || explicit === 'en-US') return 'en'
  if (explicit === 'ar' || explicit === 'ar-EG') return 'ar'
  return typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'ar'
}

export function formatMoney(minimum: number | null, maximum: number | null, currency = 'EGP', locale?: Locale | string): string {
  const lang = activeLocale(locale)
  const intlLocale = lang === 'en' ? 'en-US' : 'ar-EG'
  if (minimum === null && maximum === null) return messages[lang].salaryAtInterview
  const format = (value: number) => new Intl.NumberFormat(intlLocale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
  if (minimum !== null && maximum !== null) return `${format(minimum)} – ${format(maximum)}`
  return minimum !== null
    ? messages[lang].salaryFrom.replace('{amount}', format(minimum))
    : messages[lang].salaryUpTo.replace('{amount}', format(maximum!))
}

export function formatDate(value: string | null, locale?: Locale | string): string {
  const lang = activeLocale(locale)
  const intlLocale = lang === 'en' ? 'en-US' : 'ar-EG'
  if (!value) return messages[lang].unspecified
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? messages[lang].unspecified : new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium' }).format(date)
}

export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  URL.revokeObjectURL(url)
}

export function openBlob(blob: Blob): void {
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener,noreferrer')
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
