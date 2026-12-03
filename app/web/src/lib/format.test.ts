import { describe, expect, it } from 'vitest'

import { buildQuery, type DashboardFilters } from './filters'
import { formatIDR } from './format'

describe('formatIDR', () => {
  it('formats IDR with Indonesian thousand separators', () => {
    expect(formatIDR(125000)).toBe('Rp125.000')
  })
})

describe('buildQuery', () => {
  it('serializes multi-select filters and price range in a stable order', () => {
    const filters: DashboardFilters = {
      lokasi: ['Jakarta'],
      kategori: [],
      rekomendasi: [],
      harga: [1000, 5000],
    }
    expect(buildQuery(filters)).toBe('?lokasi=Jakarta&harga_min=1000&harga_max=5000')
  })
})
