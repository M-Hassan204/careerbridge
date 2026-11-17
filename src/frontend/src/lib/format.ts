export function formatMoney(minimum: number | null, maximum: number | null, currency = 'EGP', locale = 'ar-EG'): string {
  if (minimum === null && maximum === null) return 'الراتب يحدد عند المقابلة'
  const format = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
  if (minimum !== null && maximum !== null) return `${format(minimum)} – ${format(maximum)}`
  return minimum !== null ? `ابتداءً من ${format(minimum)}` : `حتى ${format(maximum!)}`
}

export function formatDate(value: string | null, locale = 'ar-EG'): string {
  if (!value) return 'غير محدد'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'غير محدد' : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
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
