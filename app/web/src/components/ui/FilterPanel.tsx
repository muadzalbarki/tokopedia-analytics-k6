import { useId, useState } from 'react'

import { defaultFilters, type DashboardFilters } from '../../lib/filters'
import { formatIDR } from '../../lib/format'
import type { MetaResponse } from '../../lib/types'

interface FilterPanelProps {
  meta?: MetaResponse
  filters: DashboardFilters
  bounds: { min: number; max: number }
  isPending: boolean
  onChange: (filters: DashboardFilters) => void
}

interface MultiSelectProps {
  label: string
  options: string[]
  selected: string[]
  onChange: (values: string[]) => void
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function MultiSelect({ label, options, selected, onChange }: MultiSelectProps) {
  const [open, setOpen] = useState(false)
  const listId = useId()

  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    )
  }

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false)
      }}
    >
      <span className="label">{label}</span>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        className="input flex items-center justify-between gap-2 text-left"
      >
        <span className="truncate text-sm">
          {selected.length ? `${selected.length} dipilih` : 'Semua'}
        </span>
        <ChevronIcon open={open} />
      </button>
      {open ? (
        <div
          id={listId}
          className="absolute z-30 mt-1 w-full rounded-control border border-line bg-surface p-1 shadow-float"
        >
          <div className="max-h-56 overflow-y-auto">
            {options.map((option) => (
              <label
                key={option}
                className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-ink hover:bg-subtle"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 shrink-0 accent-primary"
                  checked={selected.includes(option)}
                  onChange={() => toggle(option)}
                />
                <span className="line-clamp-2" title={option}>
                  {option}
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function FilterPanel({
  meta,
  filters,
  bounds,
  isPending,
  onChange,
}: FilterPanelProps) {
  const [min, max] = filters.harga
  const hasFilters =
    filters.lokasi.length > 0 ||
    filters.kategori.length > 0 ||
    filters.rekomendasi.length > 0 ||
    min !== bounds.min ||
    max !== bounds.max

  return (
    <aside className="card sticky top-4 flex max-h-[calc(100vh-2rem)] flex-col overflow-hidden" aria-label="Filter dashboard">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="font-heading text-sm font-semibold text-ink">Filter Data</h2>
          <p className="text-[11px] text-muted">Berlaku untuk semua KPI, grafik, dan tabel.</p>
        </div>
        {isPending ? (
          <span className="rounded-full bg-primary-tint px-2 py-1 text-[10px] font-semibold text-primary" aria-live="polite">
            Memuat
          </span>
        ) : null}
      </div>

      <div className="space-y-4 overflow-y-auto p-4">
        <MultiSelect
          label="Lokasi Toko"
          options={meta?.lokasi ?? []}
          selected={filters.lokasi}
          onChange={(lokasi) => onChange({ ...filters, lokasi })}
        />
        <MultiSelect
          label="Kategori Produk"
          options={meta?.kategori ?? []}
          selected={filters.kategori}
          onChange={(kategori) => onChange({ ...filters, kategori })}
        />
        <MultiSelect
          label="Rekomendasi Aksi"
          options={meta?.rekomendasi ?? []}
          selected={filters.rekomendasi}
          onChange={(rekomendasi) => onChange({ ...filters, rekomendasi })}
        />

        <div>
          <span className="label">Rentang Harga</span>
          <div className="space-y-3 rounded-control border border-line bg-canvas p-3">
            <div>
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>Harga minimum</span>
                <span className="tabular font-mono text-ink">{formatIDR(min)}</span>
              </div>
              <input
                type="range"
                className="mt-1 h-6 w-full accent-primary"
                min={bounds.min}
                max={bounds.max}
                step="any"
                value={min}
                aria-label="Harga minimum"
                onChange={(event) =>
                  onChange({
                    ...filters,
                    harga: [Math.min(Number(event.target.value), max), max],
                  })
                }
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>Harga maksimum</span>
                <span className="tabular font-mono text-ink">{formatIDR(max)}</span>
              </div>
              <input
                type="range"
                className="mt-1 h-6 w-full accent-primary"
                min={bounds.min}
                max={bounds.max}
                step="any"
                value={max}
                aria-label="Harga maksimum"
                onChange={(event) =>
                  onChange({
                    ...filters,
                    harga: [min, Math.max(Number(event.target.value), min)],
                  })
                }
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn-secondary w-full"
          disabled={!hasFilters}
          onClick={() => onChange(defaultFilters(bounds))}
        >
          Reset filter
        </button>
      </div>
    </aside>
  )
}
