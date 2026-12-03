import type { ComponentProps } from 'react'

import { DiscountScatterChart } from '../../components/charts/DiscountScatterChart'
import { DataTable } from '../../components/ui/DataTable'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ChartCard } from '../../components/ui/ChartCard'
import { formatNumber } from '../../lib/format'
import type { SummaryResponse } from '../../lib/types'

type TableProps = ComponentProps<typeof DataTable>

interface RecommendationPageProps {
  summary?: SummaryResponse
  table: TableProps
}

const RULES = [
  {
    step: 1,
    condition: 'Probabilitas ≥ 75% dan diskon 0%',
    action: 'Pertahankan Harga Normal (Jaga Margin) & Jadikan Produk Unggulan',
    priority: 'Tinggi',
  },
  {
    step: 2,
    condition: 'Probabilitas ≥ 75% dan diskon > 20%',
    action: 'Kurangi Diskon Bertahap 5%-10% untuk Optimasi Profit',
    priority: 'Tinggi',
  },
  {
    step: 3,
    condition: 'Probabilitas < 45%, rating ≥ 4,7, diskon < 10%',
    action: 'Berikan Promo Diskon 15%-20% / Ikutkan Flash Sale',
    priority: 'Sedang',
  },
  {
    step: 4,
    condition: 'Probabilitas < 45% dan rating < 4,2',
    action: 'Evaluasi Kualitas Produk, Foto & Deskripsi Sebelum Iklan',
    priority: 'Kritis',
  },
  {
    step: 5,
    condition: 'Semua kondisi lain',
    action: 'Pertahankan Performa & Pantau Kompetitor Berkala',
    priority: 'Normal',
  },
] as const

export function RecommendationPage({ summary, table }: RecommendationPageProps) {
  return (
    <div className="space-y-5">
      <section className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="eyebrow">Rekomendasi preskriptif</p>
          <p className="mt-1 text-sm text-muted">
            {formatNumber(summary?.kpis.total_produk ?? 0)} produk teranalisis pada filter aktif.
            Aturan dievaluasi berurutan; aturan pertama yang cocok dipakai.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge priority="Kritis" />
          <StatusBadge priority="Sedang" />
          <StatusBadge priority="Normal" />
        </div>
      </section>

      <ChartCard
        title="Diskon vs Probabilitas Laris"
        subtitle="Warna titik mengikuti rekomendasi aksi hasil lima aturan bisnis"
      >
        <DiscountScatterChart data={summary?.charts.sebaran_diskon ?? []} />
      </ChartCard>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Aturan preskriptif">
        {RULES.map((rule) => (
          <article key={rule.step} className="card flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-tint font-mono text-xs font-semibold text-primary">
                {rule.step}
              </span>
              <StatusBadge priority={rule.priority} />
            </div>
            <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted">
              {rule.condition}
            </p>
            <p className="text-sm leading-5 text-ink">{rule.action}</p>
          </article>
        ))}
      </section>

      <DataTable {...table} />
    </div>
  )
}
