import { lazy, Suspense, useMemo, useState, type ComponentProps } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import type { OnChangeFn, SortingState } from '@tanstack/react-table'

import { AppShell, NAV_ITEMS } from './components/layout/AppShell'
import { DataTable } from './components/ui/DataTable'
import { FilterPanel } from './components/ui/FilterPanel'
import {
  useDashboardFilters,
  useMeta,
  useProducts,
  useSummary,
  type TableState,
} from './hooks/useDashboardData'
import { api } from './lib/api'
import type { DashboardFilters } from './lib/filters'

const OverviewPage = lazy(async () => ({
  default: (await import('./features/overview/OverviewPage')).OverviewPage,
}))
const DataExplorationPage = lazy(async () => ({
  default: (await import('./features/exploration/DataExplorationPage')).DataExplorationPage,
}))
const PredictionPage = lazy(async () => ({
  default: (await import('./features/prediction/PredictionPage')).PredictionPage,
}))
const RecommendationPage = lazy(async () => ({
  default: (await import('./features/recommendation/RecommendationPage')).RecommendationPage,
}))
const SimulationPage = lazy(async () => ({
  default: (await import('./features/simulation/SimulationPage')).SimulationPage,
}))

type DataTableProps = ComponentProps<typeof DataTable>

const SORT_TO_API: Record<string, string> = {
  nama_produk: 'nama',
  harga: 'harga',
  prob_laris: 'prob',
  rating: 'rating',
  terjual: 'terjual',
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Terjadi kesalahan saat memuat data.'
}

function PageFallback() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="card h-[132px] animate-pulse" />
        ))}
      </div>
      <div className="card h-[420px] animate-pulse" />
    </div>
  )
}

export default function App() {
  const location = useLocation()
  const metaQuery = useMeta()
  const meta = metaQuery.data
  const { bounds, filters, updateFilters, isPending } = useDashboardFilters(meta)
  const summaryQuery = useSummary(filters)

  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'prob_laris', desc: true }])
  const pageSize = 25

  const tableState: TableState = useMemo(() => {
    const primary = sorting[0]
    return {
      q,
      sort_by: primary ? SORT_TO_API[primary.id] ?? 'prob' : 'prob',
      order: primary?.desc ? 'desc' : 'asc',
      page,
      page_size: pageSize,
    }
  }, [q, sorting, page])

  const productsQuery = useProducts(filters, tableState)

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSorting((current) => (typeof updater === 'function' ? updater(current) : updater))
    setPage(1)
  }

  const handleQChange = (value: string) => {
    setQ(value)
    setPage(1)
  }

  const handleFiltersChange = (next: DashboardFilters) => {
    setPage(1)
    updateFilters(next)
  }

  const tableProps: DataTableProps = {
    rows: productsQuery.data?.rows ?? [],
    total: productsQuery.data?.total ?? 0,
    page: tableState.page,
    pageSize: tableState.page_size,
    loading: productsQuery.isPending,
    isSearching: productsQuery.isSearching,
    q,
    sorting,
    exportUrl: api.exportCsvUrl(filters, productsQuery.debouncedQuery),
    onQChange: handleQChange,
    onSortingChange: handleSortingChange,
    onPageChange: setPage,
  }

  const current = NAV_ITEMS.find((item) => item.to === location.pathname) ?? NAV_ITEMS[0]
  const showFilters = location.pathname !== '/simulation'

  if (metaQuery.isLoading) {
    return (
      <AppShell title="Memuat dashboard" subtitle="Menyiapkan metadata dan rentang harga…">
        <div className="card h-64 animate-pulse" />
      </AppShell>
    )
  }

  if (metaQuery.isError || !meta) {
    return (
      <AppShell title="Dashboard tidak dapat dimuat" subtitle="Periksa koneksi ke API di localhost:8000">
        <div className="card border-negative bg-negative-bg p-5 text-sm text-negative-text" role="alert">
          {errorMessage(metaQuery.error)}
        </div>
      </AppShell>
    )
  }

  const activeError = summaryQuery.error ?? productsQuery.error

  const pageContent = (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route
          path="/"
          element={<OverviewPage summary={summaryQuery.data} loading={summaryQuery.isFetching} />}
        />
        <Route path="/exploration" element={<DataExplorationPage summary={summaryQuery.data} />} />
        <Route path="/prediction" element={<PredictionPage summary={summaryQuery.data} />} />
        <Route
          path="/recommendation"
          element={<RecommendationPage summary={summaryQuery.data} table={tableProps} />}
        />
        <Route path="/simulation" element={<SimulationPage meta={meta} />} />
        <Route
          path="*"
          element={
            <div className="card p-8 text-center">
              <p className="font-heading text-base font-semibold text-ink">Halaman tidak ditemukan.</p>
              <p className="mt-1 text-sm text-muted">Gunakan menu di samping untuk berpindah halaman.</p>
            </div>
          }
        />
      </Routes>
    </Suspense>
  )

  return (
    <AppShell title={current.label} subtitle={current.description}>
      {activeError ? (
        <div className="mb-5 rounded-card border border-red-200 bg-negative-bg p-4 text-sm text-negative-text" role="alert">
          {errorMessage(activeError)}
        </div>
      ) : null}

      {showFilters ? (
        <div className="grid gap-5 xl:grid-cols-[260px_minmax(0,1fr)]">
          <FilterPanel
            meta={meta}
            filters={filters}
            bounds={bounds}
            isPending={isPending}
            onChange={handleFiltersChange}
          />
          <div className="min-w-0 space-y-5">{pageContent}</div>
        </div>
      ) : (
        pageContent
      )}
    </AppShell>
  )
}
