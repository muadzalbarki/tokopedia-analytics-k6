import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { formatCompactIDR, formatPercent } from '../../lib/format'
import { CHART_COLORS, TOOLTIP_STYLE } from '../../lib/colors'
import type { KategoriRow } from '../../lib/types'

export function CategoryChart({ data }: { data: KategoriRow[] }) {
  if (data.length === 0) {
    return <p className="py-16 text-center text-sm text-muted">Tidak ada data kategori untuk filter ini.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 56, left: 0 }} barGap={4}>
        <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="kategori"
          angle={-28}
          textAnchor="end"
          interval={0}
          height={56}
          tick={{ fill: '#475569', fontSize: 10 }}
        />
        <YAxis
          yAxisId="prob"
          domain={[0, 1]}
          tickFormatter={(value: number) => formatPercent(Number(value) * 100, 0)}
          tick={{ fill: '#475569', fontSize: 11 }}
        />
        <YAxis
          yAxisId="omzet"
          orientation="right"
          tickFormatter={(value: number) => formatCompactIDR(Number(value))}
          tick={{ fill: '#475569', fontSize: 10 }}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: '#FFFFFF', marginBottom: 4 }}
          itemStyle={{ color: '#FFFFFF' }}
          formatter={(value, name) => [
            name === 'Rata-rata Probabilitas'
              ? formatPercent(Number(value) * 100)
              : formatCompactIDR(Number(value)),
            name,
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar
          yAxisId="prob"
          dataKey="rata_prob_laris"
          name="Rata-rata Probabilitas"
          fill={CHART_COLORS.primary}
          radius={[4, 4, 0, 0]}
          maxBarSize={22}
        />
        <Bar
          yAxisId="omzet"
          dataKey="rata_omzet"
          name="Rata-rata Omzet"
          fill={CHART_COLORS.caution}
          radius={[4, 4, 0, 0]}
          maxBarSize={22}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
