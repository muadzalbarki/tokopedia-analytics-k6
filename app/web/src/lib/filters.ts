export interface PriceBounds {
  min: number
  max: number
}

export interface DashboardFilters {
  lokasi: string[]
  kategori: string[]
  rekomendasi: string[]
  harga: [number, number]
}

export const defaultFilters = (bounds: PriceBounds): DashboardFilters => ({
  lokasi: [],
  kategori: [],
  rekomendasi: [],
  harga: [bounds.min, bounds.max],
})

export function parseFilters(params: URLSearchParams, bounds: PriceBounds): DashboardFilters {
  const rawMin = Number(params.get('harga_min'))
  const rawMax = Number(params.get('harga_max'))
  const min = params.has('harga_min') && Number.isFinite(rawMin) ? rawMin : bounds.min
  const max = params.has('harga_max') && Number.isFinite(rawMax) ? rawMax : bounds.max
  return {
    lokasi: params.getAll('lokasi'),
    kategori: params.getAll('kategori'),
    rekomendasi: params.getAll('rekomendasi'),
    harga: [Math.min(min, max), Math.max(min, max)],
  }
}

export function buildQuery(filters: DashboardFilters): string {
  const params = new URLSearchParams()
  filters.lokasi.forEach((value) => params.append('lokasi', value))
  filters.kategori.forEach((value) => params.append('kategori', value))
  filters.rekomendasi.forEach((value) => params.append('rekomendasi', value))
  params.set('harga_min', String(filters.harga[0]))
  params.set('harga_max', String(filters.harga[1]))
  const query = params.toString()
  return query ? `?${query}` : ''
}
