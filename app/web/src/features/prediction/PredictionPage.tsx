import { ChartCard } from '../../components/ui/ChartCard'
import { DiscountScatterChart } from '../../components/charts/DiscountScatterChart'
import { formatNumber, formatPercent } from '../../lib/format'
import type { SummaryResponse } from '../../lib/types'

export function PredictionPage({ summary }: { summary?: SummaryResponse }) {
  const model = summary?.model
  const points = summary?.charts.sebaran_diskon.length ?? 0

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'AUC-ROC', value: model?.auc_roc == null ? '—' : model.auc_roc.toFixed(3) },
          { label: 'Akurasi', value: model?.accuracy == null ? '—' : formatPercent(model.accuracy * 100) },
          { label: 'F1-Score', value: model?.f1 == null ? '—' : model.f1.toFixed(3) },
        ].map((metric) => (
          <div key={metric.label} className="card p-5">
            <p className="eyebrow">{metric.label}</p>
            <p className="tabular mt-2 font-mono text-2xl font-semibold text-ink">{metric.value}</p>
          </div>
        ))}
      </div>

      <ChartCard
        title="Diskon vs Probabilitas Laris"
        subtitle={`${formatNumber(points)} sampel terfilter · warna menunjukkan rekomendasi preskriptif`}
      >
        <DiscountScatterChart data={summary?.charts.sebaran_diskon ?? []} />
      </ChartCard>

      <section className="card p-5" aria-label="Penjelasan model">
        <h2 className="font-heading text-base font-semibold text-ink">Cara membaca prediksi</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 text-sm leading-6 text-muted md:grid-cols-3">
          <p>
            <span className="font-semibold text-ink">Probabilitas</span> adalah peluang produk mencapai minimal 100 penjualan.
          </p>
          <p>
            <span className="font-semibold text-ink">Prediksi akhir</span> menggunakan ambang 0,5 pada probabilitas tersebut.
          </p>
          <p>
            <span className="font-semibold text-ink">Rekomendasi</span> dihitung dari probabilitas, diskon, dan rating melalui lima aturan bisnis.
          </p>
        </div>
      </section>
    </div>
  )
}
