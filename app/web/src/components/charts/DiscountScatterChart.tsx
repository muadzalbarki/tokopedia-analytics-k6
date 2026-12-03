import {
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'

import { recommendationColor, TOOLTIP_STYLE } from '../../lib/colors'
import type { ScatterRow } from '../../lib/types'

interface Point {
  x: number
  y: number
  nama_produk: string
}

export function DiscountScatterChart({ data }: { data: ScatterRow[] }) {
  const grouped = data.reduce<Record<string, Point[]>>((accumulator, item) => {
    const group = accumulator[item.rekomendasi] ?? []
    group.push({
      x: item.diskon,
      y: Number((item.prob_laris * 100).toFixed(1)),
      nama_produk: item.nama_produk,
    })
    accumulator[item.rekomendasi] = group
    return accumulator
  }, {})

  const series = Object.entries(grouped).map(([name, points]) => ({ name, points }))

  if (series.length === 0) {
    return <p className="py-16 text-center text-sm text-muted">Tidak ada data scatter untuk filter ini.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <ScatterChart margin={{ top: 8, right: 16, bottom: 16, left: 0 }}>
        <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
        <XAxis
          type="number"
          dataKey="x"
          name="Diskon"
          unit="%"
          domain={[0, 100]}
          tick={{ fill: '#475569', fontSize: 11 }}
          label={{ value: 'Diskon (%)', position: 'insideBottom', offset: -12, fontSize: 11, fill: '#475569' }}
        />
        <YAxis
          type="number"
          dataKey="y"
          name="Probabilitas Laris"
          unit="%"
          domain={[0, 100]}
          tick={{ fill: '#475569', fontSize: 11 }}
        />
        <ZAxis range={[30, 60]} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: '#FFFFFF' }}
          itemStyle={{ color: '#FFFFFF' }}
          cursor={{ strokeDasharray: '3 3' }}
        />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {series.map((item) => (
          <Scatter
            key={item.name}
            name={item.name}
            data={item.points}
            fill={recommendationColor(item.name)}
            fillOpacity={0.75}
          />
        ))}
      </ScatterChart>
    </ResponsiveContainer>
  )
}
