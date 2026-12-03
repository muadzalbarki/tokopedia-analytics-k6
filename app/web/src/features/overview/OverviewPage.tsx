import { ChartCard } from '../../components/ui/ChartCard'
import { KpiCard } from '../../components/ui/KpiCard'
import { CategoryChart } from '../../components/charts/CategoryChart'
import { DiscountScatterChart } from '../../components/charts/DiscountScatterChart'
import { LocationChart } from '../../components/charts/LocationChart'
import { formatCompactIDR, formatNumber, formatPercent } from '../../lib/format'
import type { SummaryResponse } from '../../lib/types'

interface OverviewPageProps {
  summary?: SummaryResponse
  loading: boolean
}

export function OverviewPage({ summary, loading }: OverviewPageProps) {
  const kpis = summary?.kpis
  const model = summary?.model

  return (
    <div className="space-y-5">
      <div aria-live="polite" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Produk Teranalisis"
          value={formatNumber(kpis?.total_produk ?? 0)}
          detail="Sesuai filter aktif"
          loading={loading && !summary}
        />
        <KpiCard
          label="Total Estimasi Omzet"
          value={formatCompactIDR(kpis?.total_omzet ?? 0)}
          detail="Harga × jumlah terjual"
          accent="positive"
          loading={loading && !summary}
        />
        <KpiCard
          label="Rata-rata Probabilitas Laris"
          value={formatPercent((kpis?.rata_prob_laris ?? 0) * 100)}
          detail="Model Random Forest"
          loading={loading && !summary}
        />
        <KpiCard
          label="Produk Best Seller"
          value={formatPercent(kpis?.persentase_best_seller ?? 0)}
          detail="Terjual ≥ 100 unit"
          accent="caution"
          loading={loading && !summary}
        />
      </div>

      <section className="card flex flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4" aria-label="Ringkasan evaluasi model">
        <div className="mr-auto">
          <h2 className="font-heading text-sm font-semibold text-ink">Kinerja Model Prediktif</h2>
          <p className="text-xs text-muted">Evaluasi pada 20% data uji; tidak dihitung ulang saat filter berubah.</p>
        </div>
        {[
          { label: 'AUC-ROC', value: model?.auc_roc },
          { label: 'Akurasi', value: model?.accuracy },
          { label: 'F1-Score', value: model?.f1 },
        ].map((metric) => (
          <div key={metric.label} className="min-w-[110px]">
            <p className="eyebrow">{metric.label}</p>
            <p className="tabular font-mono text-lg font-semibold text-ink">
              {metric.value == null ? '—' : metric.value.toFixed(3)}
            </p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-8">
        <ChartCard
          className="xl:col-span-5"
          title="Top 10 Lokasi Toko"
          subtitle="Total estimasi omzet dan jumlah produk laris"
        >
          <LocationChart data={summary?.charts.top_lokasi ?? []} />
        </ChartCard>
        <ChartCard
          className="xl:col-span-3"
          title="Profil per Kategori"
          subtitle="Rata-rata probabilitas laris dan omzet"
        >
          <CategoryChart data={summary?.charts.per_kategori ?? []} />
        </ChartCard>
      </div>

      <ChartCard
        title="Diskon vs Probabilitas Laris"
        subtitle="Warna titik mengikuti rekomendasi aksi hasil lima aturan bisnis"
      >
        <DiscountScatterChart data={summary?.charts.sebaran_diskon ?? []} />
      </ChartCard>
    </div>
  )
}
