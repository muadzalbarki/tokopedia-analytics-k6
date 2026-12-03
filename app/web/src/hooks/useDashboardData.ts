import { useCallback, useMemo, useTransition } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'

import { api } from '../lib/api'
import { buildQuery, parseFilters, type DashboardFilters } from '../lib/filters'
import type { MetaResponse } from '../lib/types'
import { useDebouncedValue } from './useDebouncedValue'

export interface TableState {
  q: string
  sort_by: string
  order: 'asc' | 'desc'
  page: number
  page_size: number
}

export function useMeta() {
  return useQuery<MetaResponse>({
    queryKey: ['meta'],
    queryFn: api.getMeta,
    staleTime: 5 * 60_000,
    retry: 1,
  })
}

export function useDashboardFilters(meta: MetaResponse | undefined) {
  const bounds = useMemo(
    () => ({
      min: meta?.harga_min ?? 0,
      max: meta?.harga_max ?? 1_000_000,
    }),
    [meta?.harga_min, meta?.harga_max],
  )
  const [searchParams, setSearchParams] = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const filters = useMemo(
    () => parseFilters(new URLSearchParams(searchParams.toString()), bounds),
    [searchParams, bounds],
  )

  const updateFilters = useCallback(
    (next: DashboardFilters) => {
      startTransition(() => {
        setSearchParams(new URLSearchParams(buildQuery(next)), { replace: true })
      })
    },
    [setSearchParams],
  )

  return { bounds, filters, updateFilters, isPending }
}

export function useSummary(filters: DashboardFilters) {
  return useQuery({
    queryKey: ['summary', filters],
    queryFn: () => api.getSummary(filters),
    placeholderData: (previous) => previous,
  })
}

export function useProducts(filters: DashboardFilters, table: TableState) {
  const debouncedQuery = useDebouncedValue(table.q, 300)
  const isSearching = table.q !== debouncedQuery

  const query = useQuery({
    queryKey: [
      'products',
      filters,
      debouncedQuery,
      table.sort_by,
      table.order,
      table.page,
      table.page_size,
    ],
    queryFn: () =>
      api.getProducts(filters, {
        q: debouncedQuery,
        sort_by: table.sort_by,
        order: table.order,
        page: table.page,
        page_size: table.page_size,
      }),
    placeholderData: (previous) => previous,
  })

  return { ...query, debouncedQuery, isSearching }
}
