export const CHART_COLORS = {
  primary: '#4F46E5',
  positive: '#10B981',
  caution: '#F59E0B',
  negative: '#EF4444',
  muted: '#94A3B8',
}

export const TOOLTIP_STYLE = {
  backgroundColor: '#0F172A',
  border: '1px solid #334155',
  borderRadius: 8,
  color: '#FFFFFF',
  fontFamily: 'JetBrains Mono, monospace',
  fontSize: 12,
  padding: '8px 10px',
} as const

export function recommendationColor(recommendation: string): string {
  if (recommendation.includes('Jaga Margin')) return CHART_COLORS.positive
  if (recommendation.includes('Kurangi Diskon')) return CHART_COLORS.primary
  if (recommendation.includes('Flash Sale')) return CHART_COLORS.caution
  if (recommendation.includes('Evaluasi Kualitas')) return CHART_COLORS.negative
  return CHART_COLORS.muted
}
