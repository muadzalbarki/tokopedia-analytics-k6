import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'

import { StatusBadge } from '../../components/ui/StatusBadge'
import { ApiRequestError, api } from '../../lib/api'
import { formatPercent } from '../../lib/format'
import type { MetaResponse, SimulatePayload, SimulateResponse } from '../../lib/types'

interface FormState {
  nama_produk: string
  kategori: string
  lokasi_toko: string
  harga: string
  diskon: string
  rating: string
  jumlah_ulasan: string
}

const INITIAL_FORM: FormState = {
  nama_produk: 'Sepatu Lari Premium',
  kategori: '',
  lokasi_toko: '',
  harga: '150000',
  diskon: '10',
  rating: '4.8',
  jumlah_ulasan: '25',
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-placeholder">{hint}</span> : null}
    </label>
  )
}

export function SimulationPage({ meta }: { meta?: MetaResponse }) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM)

  useEffect(() => {
    if (!meta) return
    setForm((current) => ({
      ...current,
      kategori: current.kategori || meta.kategori[0] || '',
      lokasi_toko: current.lokasi_toko || meta.lokasi[0] || '',
    }))
  }, [meta])

  const mutation = useMutation<SimulateResponse, Error, SimulatePayload>({
    mutationFn: api.simulate,
  })

  const setField = (key: keyof FormState) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = event.target.value
      setForm((current) => ({ ...current, [key]: value }))
    }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    mutation.mutate({
      nama_produk: form.nama_produk.trim(),
      kategori: form.kategori,
      lokasi_toko: form.lokasi_toko,
      harga: Number(form.harga),
      diskon: Number(form.diskon),
      rating: Number(form.rating),
      jumlah_ulasan: Number.parseInt(form.jumlah_ulasan, 10) || 0,
    })
  }

  const result = mutation.data
  const errorMessage = mutation.error
    ? mutation.error instanceof ApiRequestError
      ? mutation.error.message
      : mutation.error.message
    : null

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <section className="card p-5 sm:p-6">
        <p className="eyebrow">Input produk baru</p>
        <h2 className="mt-1 font-heading text-lg font-semibold text-ink">Simulasi Peluang Laris</h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          Tujuh field ini dikirim ke model Random Forest yang sudah tersimpan. Halaman ini
          menjalankan Spark session hanya untuk inference — tidak melatih ulang model.
        </p>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <Field label="Nama Produk">
            <input
              className="input"
              required
              maxLength={500}
              value={form.nama_produk}
              onChange={setField('nama_produk')}
              placeholder="Contoh: Sepatu Lari Premium Pria"
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Kategori Produk">
              <select
                className="input"
                required
                value={form.kategori}
                onChange={setField('kategori')}
              >
                {(meta?.kategori ?? []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Lokasi Toko">
              <select
                className="input"
                required
                value={form.lokasi_toko}
                onChange={setField('lokasi_toko')}
              >
                {(meta?.lokasi ?? []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Harga (IDR)" hint="Harus lebih besar dari 0.">
              <input
                className="input tabular font-mono"
                type="number"
                required
                min={1}
                step={1}
                value={form.harga}
                onChange={setField('harga')}
              />
            </Field>
            <Field label="Diskon (%)" hint="Rentang 0–99%.">
              <input
                className="input tabular font-mono"
                type="number"
                required
                min={0}
                max={99}
                step={0.1}
                value={form.diskon}
                onChange={setField('diskon')}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Rating" hint="Rentang 0–5.">
              <input
                className="input tabular font-mono"
                type="number"
                required
                min={0}
                max={5}
                step={0.1}
                value={form.rating}
                onChange={setField('rating')}
              />
            </Field>
            <Field label="Jumlah Ulasan" hint="Bilangan bulat ≥ 0.">
              <input
                className="input tabular font-mono"
                type="number"
                required
                min={0}
                step={1}
                value={form.jumlah_ulasan}
                onChange={setField('jumlah_ulasan')}
              />
            </Field>
          </div>

          {errorMessage ? (
            <p className="rounded-control border border-red-200 bg-negative-bg px-3 py-2 text-sm text-negative-text" role="alert">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button className="btn-primary" type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Memproses…' : 'Jalankan Prediksi'}
            </button>
            <button
              className="btn-secondary"
              type="button"
              disabled={mutation.isPending || !result}
              onClick={() => mutation.reset()}
            >
              Hapus hasil
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-5" aria-live="polite">
        <div className="card flex min-h-[360px] flex-col justify-between p-5 sm:p-6">
          {mutation.isPending ? (
            <div className="space-y-4">
              <div className="h-4 w-40 animate-pulse rounded bg-subtle" />
              <div className="h-16 w-2/3 animate-pulse rounded bg-subtle" />
              <div className="h-4 w-full animate-pulse rounded bg-subtle" />
              <p className="text-sm text-muted">Menjalankan model tersimpan di Spark…</p>
            </div>
          ) : result ? (
            <>
              <div>
                <p className="eyebrow">Hasil simulasi</p>
                <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                  <p className="tabular font-mono text-5xl font-semibold tracking-[-0.03em] text-ink">
                    {formatPercent(result.prob_laris * 100)}
                  </p>
                  <StatusBadge priority={result.prioritas_aksi} />
                </div>
                <p className="mt-1 text-sm text-muted">Probabilitas produk mencapai minimal 100 penjualan.</p>
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-subtle" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(0, Math.min(1, result.prob_laris)) * 100}%` }}
                  />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-control border border-line bg-canvas p-3">
                  <p className="eyebrow">Prediksi</p>
                  <p className="mt-1 font-heading text-base font-semibold text-ink">
                    {result.prediksi === 1 ? 'Best Seller' : 'Belum Best Seller'}
                  </p>
                </div>
                <div className="rounded-control border border-line bg-canvas p-3">
                  <p className="eyebrow">Prioritas</p>
                  <p className="mt-1 font-heading text-base font-semibold text-ink">
                    {result.prioritas_aksi}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-control border border-primary-ring bg-primary-tint p-4">
                <p className="eyebrow">Rekomendasi aksi</p>
                <p className="mt-1 text-sm font-medium leading-6 text-ink">{result.rekomendasi_aksi}</p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-tint">
                <svg className="h-7 w-7 text-primary" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M5 19 19 5M7 5h12v12"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="mt-4 font-heading text-base font-semibold text-ink">Belum ada hasil</p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                Isi formulir lalu klik “Jalankan Prediksi” untuk melihat probabilitas dan rekomendasi.
              </p>
            </div>
          )}
        </div>

        <aside className="card p-5">
          <h3 className="font-heading text-sm font-semibold text-ink">Catatan evaluasi model</h3>
          <dl className="mt-3 grid grid-cols-3 gap-3">
            {[
              { label: 'AUC-ROC', value: meta?.model_metrics.auc_roc },
              { label: 'Akurasi', value: meta?.model_metrics.accuracy },
              { label: 'F1-Score', value: meta?.model_metrics.f1 },
            ].map((metric) => (
              <div key={metric.label}>
                <dt className="eyebrow">{metric.label}</dt>
                <dd className="tabular mt-1 font-mono text-lg font-semibold text-ink">
                  {metric.value == null ? '—' : metric.value.toFixed(3)}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs leading-5 text-muted">
            Metrik di atas tetap sama berapa pun filter dashboard karena berasal dari evaluasi offline
            pada data uji.
          </p>
        </aside>
      </section>
    </div>
  )
}
