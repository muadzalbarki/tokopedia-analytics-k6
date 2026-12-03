interface KpiCardProps {
  label: string
  value: string
  detail?: string
  accent?: 'primary' | 'positive' | 'caution'
  loading?: boolean
}

const accentClass = {
  primary: 'text-primary',
  positive: 'text-positive-text',
  caution: 'text-caution-text',
}

export function KpiCard({
  label,
  value,
  detail,
  accent = 'primary',
  loading = false,
}: KpiCardProps) {
  return (
    <div className="card flex min-h-[132px] flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[13px] font-medium leading-[18px] text-muted">{label}</span>
        <span className={`h-2 w-2 rounded-full bg-current ${accentClass[accent]}`} aria-hidden="true" />
      </div>
      {loading ? (
        <div className="h-8 w-2/3 animate-pulse rounded bg-subtle" aria-hidden="true" />
      ) : (
        <p className={`tabular font-mono text-[26px] font-semibold leading-8 tracking-[-0.02em] text-ink`}>
          {value}
        </p>
      )}
      {detail ? <p className="text-xs leading-4 text-muted">{detail}</p> : null}
    </div>
  )
}
