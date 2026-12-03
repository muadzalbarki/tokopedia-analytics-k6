import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type OnChangeFn,
  type SortingState,
} from '@tanstack/react-table'

import { formatIDR, formatNumber, formatPercent } from '../../lib/format'
import type { ProductRow } from '../../lib/types'
import { StatusBadge } from './StatusBadge'

interface DataTableProps {
  rows: ProductRow[]
  total: number
  page: number
  pageSize: number
  loading: boolean
  isSearching: boolean
  q: string
  sorting: SortingState
  exportUrl: string
  onQChange: (value: string) => void
  onSortingChange: OnChangeFn<SortingState>
  onPageChange: (page: number) => void
}

const rightAligned = new Set([
  'harga',
  'diskon',
  'rating',
  'terjual',
  'prob_laris',
  'estimasi_omzet',
])

const columns: ColumnDef<ProductRow>[] = [
  {
    accessorKey: 'nama_produk',
    header: 'Produk',
    cell: ({ row }) => (
      <div className="max-w-[280px]">
        {row.original.produk_url ? (
          <a
            href={row.original.produk_url}
            target="_blank"
            rel="noreferrer"
            className="block truncate font-medium text-primary hover:underline"
            title={row.original.nama_produk}
          >
            {row.original.nama_produk}
          </a>
        ) : (
          <span className="block truncate font-medium text-ink" title={row.original.nama_produk}>
            {row.original.nama_produk}
          </span>
        )}
        <span className="block truncate text-[11px] text-muted">{row.original.nama_toko}</span>
      </div>
    ),
  },
  { accessorKey: 'lokasi_toko', header: 'Lokasi' },
  { accessorKey: 'kategori_produk', header: 'Kategori' },
  {
    accessorKey: 'harga',
    header: 'Harga',
    cell: ({ getValue }) => (
      <span className="tabular font-mono text-xs">{formatIDR(getValue<number>())}</span>
    ),
  },
  {
    accessorKey: 'diskon',
    header: 'Diskon',
    cell: ({ getValue }) => <span className="tabular font-mono text-xs">{getValue<number>()}%</span>,
  },
  {
    accessorKey: 'rating',
    header: 'Rating',
    cell: ({ getValue }) => (
      <span className="tabular font-mono text-xs">{getValue<number>().toFixed(1)}</span>
    ),
  },
  {
    accessorKey: 'terjual',
    header: 'Terjual',
    cell: ({ getValue }) => <span className="tabular font-mono text-xs">{formatNumber(getValue<number>())}</span>,
  },
  {
    accessorKey: 'prob_laris',
    header: 'Prob. Laris',
    cell: ({ getValue }) => {
      const value = getValue<number>()
      return (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
            />
          </div>
          <span className="tabular font-mono text-xs">{formatPercent(value * 100)}</span>
        </div>
      )
    },
  },
  {
    accessorKey: 'prioritas_aksi',
    header: 'Prioritas',
    enableSorting: false,
    cell: ({ getValue }) => <StatusBadge priority={getValue<string>()} />,
  },
  {
    accessorKey: 'rekomendasi_aksi',
    header: 'Rekomendasi Aksi',
    enableSorting: false,
    cell: ({ getValue }) => (
      <span className="block max-w-[300px] truncate text-xs" title={getValue<string>()}>
        {getValue<string>()}
      </span>
    ),
  },
]

export function DataTable({
  rows,
  total,
  page,
  pageSize,
  loading,
  isSearching,
  q,
  sorting,
  exportUrl,
  onQChange,
  onSortingChange,
  onPageChange,
}: DataTableProps) {
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, pagination: { pageIndex: page - 1, pageSize } },
    manualSorting: true,
    manualPagination: true,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    getCoreRowModel: getCoreRowModel(),
    onSortingChange,
    getRowId: (row, index) => row.produk_url || `${row.nama_produk}-${index}`,
  })

  const start = total === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  return (
    <section className="card overflow-hidden" aria-label="Tabel prediksi dan rekomendasi">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div>
          <h2 className="font-heading text-base font-semibold text-ink">Prediksi & Rekomendasi</h2>
          <p className="text-xs text-muted">
            {isSearching ? 'Mencari…' : `${formatNumber(total)} produk sesuai filter`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="product-search">
            Cari produk atau toko
          </label>
          <input
            id="product-search"
            className="input w-64"
            placeholder="Cari produk atau toko…"
            value={q}
            onChange={(event) => onQChange(event.target.value)}
          />
          <a className="btn-secondary" href={exportUrl}>
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 3v9m0 0 3.5-3.5M10 12 6.5 8.5M4 15h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Export CSV
          </a>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-collapse text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-line bg-canvas">
                {headerGroup.headers.map((header) => {
                  const direction = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        direction === 'asc'
                          ? 'ascending'
                          : direction === 'desc'
                            ? 'descending'
                            : 'none'
                      }
                      className={`whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-muted ${
                        rightAligned.has(header.column.id) ? 'text-right' : 'text-left'
                      }`}
                    >
                      {header.column.getCanSort() ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span aria-hidden="true" className="text-[10px]">
                            {direction === 'asc' ? '▲' : direction === 'desc' ? '▼' : ''}
                          </span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading && rows.length === 0
              ? Array.from({ length: 6 }, (_, index) => (
                  <tr key={`skeleton-${index}`} className="border-b border-subtle">
                    {columns.map((column) => (
                      <td key={column.id as string} className="px-4 py-4">
                        <div className="h-3 w-full animate-pulse rounded bg-subtle" />
                      </td>
                    ))}
                  </tr>
                ))
              : table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-subtle transition-colors hover:bg-canvas"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={`px-4 py-3 align-middle ${
                          rightAligned.has(cell.column.id) ? 'text-right' : 'text-left'
                        }`}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {!loading && rows.length === 0 ? (
        <div className="p-10 text-center">
          <p className="font-medium text-ink">Tidak ada produk yang cocok.</p>
          <p className="mt-1 text-sm text-muted">Coba longgarkan filter atau kata kunci pencarian.</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className="tabular text-xs text-muted">
          Menampilkan {formatNumber(start)}–{formatNumber(end)} dari {formatNumber(total)}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary px-3"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Sebelumnya
          </button>
          <span className="tabular px-2 font-mono text-xs text-muted">
            {page} / {table.getPageCount()}
          </span>
          <button
            type="button"
            className="btn-secondary px-3"
            disabled={page >= table.getPageCount()}
            onClick={() => onPageChange(page + 1)}
          >
            Berikutnya
          </button>
        </div>
      </div>
    </section>
  )
}
