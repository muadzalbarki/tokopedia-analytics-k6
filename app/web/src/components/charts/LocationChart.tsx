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

import { formatCompactIDR, formatNumber } from '../../lib/format'
import { CHART_COLORS, TOOLTIP_STYLE } from '../../lib/colors'
import type { TopLokasiRow } from '../../lib/types'

export function LocationChart({ data }: { data: TopLokasiRow[] }) {
  if (data.length === 0) {
    return <p className="py-16 text-center text-sm text-muted">Tidak ada data lokasi untuk filter ini.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }} barGap={4}>
        <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
        <XAxis
          type="number"
          xAxisId="omzet"
          tickFormatter={(value: number) => formatCompactIDR(Number(value))}
          tick={{ fill: '#475569', fontSize: 11 }}
        />
        <XAxis type="number" xAxisId="laris" orientation="top" hide />
        <YAxis
          type="category"
          dataKey="lokasi"
          width={130}
          tick={{ fill: '#475569', fontSize: 11 }}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: '#FFFFFF', marginBottom: 4 }}
          itemStyle={{ color: '#FFFFFF' }}
          formatter={(value, name) => [
            name === 'Total Omzet'
              ? formatCompactIDR(Number(value))
              : formatNumber(Number(value)),
            name,
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar
          xAxisId="omzet"
          dataKey="total_omzet"
          name="Total Omzet"
          fill={CHART_COLORS.primary}
          radius={[0, 4, 4, 0]}
          maxBarSize={16}
        />
        <Bar
          xAxisId="laris"
          dataKey="jumlah_laris"
          name="Produk Laris"
          fill={CHART_COLORS.positive}
          radius={[0, 4, 4, 0]}
          maxBarSize={16}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
