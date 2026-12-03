import type { DashboardFilters } from './filters'
import type {
  MetaResponse,
  ProductsResponse,
  SimulatePayload,
  SimulateResponse,
  SummaryResponse,
} from './types'

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000'

export class ApiRequestError extends Error {
  code: string
  status: number

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}

function filterSearch(filters: DashboardFilters): URLSearchParams {
  const search = new URLSearchParams()
  filters.lokasi.forEach((value) => search.append('lokasi', value))
  filters.kategori.forEach((value) => search.append('kategori', value))
  filters.rekomendasi.forEach((value) => search.append('rekomendasi', value))
  search.set('harga_min', String(filters.harga[0]))
  search.set('harga_max', String(filters.harga[1]))
  return search
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init)
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const error = payload as { error?: { code?: string; message?: string } } | null
    throw new ApiRequestError(
      response.status,
      error?.error?.code ?? 'HTTP_ERROR',
      error?.error?.message ?? 'Permintaan gagal.',
    )
  }
  return payload as T
}

export const api = {
  getMeta: () => request<MetaResponse>('/api/meta'),

  getSummary: (filters: DashboardFilters) =>
    request<SummaryResponse>(`/api/summary?${filterSearch(filters).toString()}`),

  getProducts: (
    filters: DashboardFilters,
    params: { q: string; sort_by: string; order: string; page: number; page_size: number },
  ) => {
    const search = filterSearch(filters)
    search.set('q', params.q)
    search.set('sort_by', params.sort_by)
    search.set('order', params.order)
    search.set('page', String(params.page))
    search.set('page_size', String(params.page_size))
    return request<ProductsResponse>(`/api/products?${search.toString()}`)
  },

  exportCsvUrl: (filters: DashboardFilters, q: string) => {
    const search = filterSearch(filters)
    search.set('q', q)
    return `${API_BASE}/api/products/export?${search.toString()}`
  },

  simulate: (payload: SimulatePayload) =>
    request<SimulateResponse>('/api/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
}
