import { ChartCard } from '../../components/ui/ChartCard'
import { CategoryChart } from '../../components/charts/CategoryChart'
import { LocationChart } from '../../components/charts/LocationChart'
import { formatCompactIDR, formatNumber, formatPercent } from '../../lib/format'
import type { SummaryResponse } from '../../lib/types'

export function DataExplorationPage({ summary }: { summary?: SummaryResponse }) {
  const categories = summary?.charts.per_kategori ?? []

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Distribusi Omzet per Lokasi"
          subtitle="Sepuluh lokasi dengan estimasi omzet tertinggi"
        >
          <LocationChart data={summary?.charts.top_lokasi ?? []} />
        </ChartCard>
        <ChartCard
          title="Perbandingan Kategori Produk"
          subtitle="Probabilitas laris dan rata-rata omzet per kategori"
        >
          <CategoryChart data={categories} />
        </ChartCard>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-heading text-base font-semibold text-ink">Ringkasan Kategori</h2>
          <p className="text-xs text-muted">Ikut berubah saat lokasi, kategori, atau harga difilter.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-canvas text-left text-[11px] uppercase tracking-[0.04em] text-muted">
              <tr>
                <th className="px-5 py-3">Kategori</th>
                <th className="px-5 py-3 text-right">Produk</th>
                <th className="px-5 py-3 text-right">Rata-rata Prob.</th>
                <th className="px-5 py-3 text-right">Rata-rata Omzet</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.kategori} className="border-t border-subtle hover:bg-canvas">
                  <td className="px-5 py-3 font-medium">{category.kategori}</td>
                  <td className="tabular px-5 py-3 text-right font-mono text-xs">
                    {formatNumber(category.jumlah_produk)}
                  </td>
                  <td className="tabular px-5 py-3 text-right font-mono text-xs">
                    {formatPercent(category.rata_prob_laris * 100)}
                  </td>
                  <td className="tabular px-5 py-3 text-right font-mono text-xs">
                    {formatCompactIDR(category.rata_omzet)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
