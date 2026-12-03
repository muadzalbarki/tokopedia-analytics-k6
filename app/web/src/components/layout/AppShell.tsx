import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

import { Footer } from './Footer'

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', description: 'KPI dan kinerja model' },
  { to: '/exploration', label: 'Data Exploration', description: 'Karakteristik produk' },
  { to: '/prediction', label: 'Prediction', description: 'Distribusi dan evaluasi' },
  { to: '/recommendation', label: 'Recommendation', description: 'Aksi preskriptif' },
  { to: '/simulation', label: 'Simulation', description: 'Prediksi inputs baru' },
] as const

interface AppShellProps {
  title: string
  subtitle?: string
  children: ReactNode
}

function navClass(active: boolean, mobile = false): string {
  const base = mobile
    ? 'flex shrink-0 items-center gap-2 rounded-control px-3 py-2 text-xs font-medium'
    : 'flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium'
  return `${base} ${
    active
      ? 'bg-primary-tint text-primary'
      : 'text-muted transition-colors hover:bg-subtle hover:text-ink'
  }`
}

export function AppShell({ title, subtitle, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[240px] flex-col border-r border-line bg-surface lg:flex">
        <div className="flex items-center gap-3 border-b border-line px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-control bg-primary font-heading text-sm font-bold text-white">
            K6
          </div>
          <div className="min-w-0">
            <p className="truncate font-heading text-sm font-semibold text-ink">Tokopedia Analytics</p>
            <p className="text-[11px] text-muted">Big Data & Analitik</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item, index) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => navClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold ${
                      isActive ? 'bg-primary text-white' : 'bg-subtle text-muted'
                    }`}
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">{item.label}</span>
                    <span className="block truncate text-[11px] font-normal text-placeholder">
                      {item.description}
                    </span>
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-line p-4">
          <p className="text-[11px] leading-4 text-muted">
            Pipeline offline: PySpark → parquet → FastAPI. Model tidak dilatih ulang oleh dashboard.
          </p>
        </div>
      </aside>

      <div className="lg:pl-[240px]">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5 lg:px-6">
            <div className="min-w-0">
              <h1 className="truncate font-heading text-xl font-semibold tracking-[-0.02em] text-ink">
                {title}
              </h1>
              {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5 text-[11px] font-medium text-muted sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-positive" aria-hidden="true" />
              PySpark · FastAPI · React
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto border-t border-line px-3 py-2 lg:hidden" aria-label="Navigasi seluler">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => navClass(isActive, true)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-5 lg:px-6">{children}</main>
        <Footer />
      </div>
    </div>
  )
}
