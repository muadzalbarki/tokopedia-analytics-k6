const idrFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const decimalFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })

export function formatIDR(value: number): string {
  return `Rp${idrFormatter.format(Number.isFinite(value) ? Math.round(value) : 0)}`
}

export function formatCompactIDR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0
  const absolute = Math.abs(safe)
  if (absolute >= 1_000_000_000_000) return `Rp${decimalFormatter.format(safe / 1_000_000_000_000)} T`
  if (absolute >= 1_000_000_000) return `Rp${decimalFormatter.format(safe / 1_000_000_000)} M`
  if (absolute >= 1_000_000) return `Rp${decimalFormatter.format(safe / 1_000_000)} Jt`
  return formatIDR(safe)
}

export function formatPercent(value: number, digits = 1): string {
  const safe = Number.isFinite(value) ? value : 0
  return `${safe.toFixed(digits).replace('.', ',')}%`
}

export function formatNumber(value: number): string {
  return idrFormatter.format(Number.isFinite(value) ? Math.round(value) : 0)
}
