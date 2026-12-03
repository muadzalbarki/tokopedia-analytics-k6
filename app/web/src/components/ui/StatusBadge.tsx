type Priority = 'Kritis' | 'Tinggi' | 'Sedang' | 'Normal' | string

const styles: Record<string, string> = {
  Kritis: 'bg-negative-bg text-negative-text',
  Tinggi: 'bg-positive-bg text-positive-text',
  Sedang: 'bg-caution-bg text-caution-text',
  Normal: 'bg-subtle text-muted',
}

const dots: Record<string, string> = {
  Kritis: 'bg-negative',
  Tinggi: 'bg-positive',
  Sedang: 'bg-caution',
  Normal: 'bg-placeholder',
}

export function StatusBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-4 tracking-[0.04em] ${styles[priority] ?? styles.Normal}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[priority] ?? dots.Normal}`} aria-hidden="true" />
      {priority}
    </span>
  )
}
