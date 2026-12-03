const TEAM_MEMBERS = [
  'AHMAD PUTRA RAMADANI',
  "MU'ADZ AL BARKI",
  'ZAKY RENALD PUTRA PERMANA',
]

const DATASET_URL =
  'https://www.kaggle.com/datasets/pandaa12/indonesia-e-commerce-dataset-tokopedia-listings'

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-5 lg:px-6">
        <div className="flex flex-wrap justify-between gap-x-10 gap-y-4 text-xs leading-5 text-muted">
          <div>
            <p className="font-heading text-sm font-semibold text-ink">
              Kelompok 6 — Proyek Big Data &amp; Analitik
            </p>
            <p>TI FST UIN Salatiga</p>
            <p className="mt-1">{TEAM_MEMBERS.join(' • ')}</p>
          </div>
          <div className="max-w-xl">
            <p className="font-semibold text-ink">Sumber dataset</p>
            <a
              href={DATASET_URL}
              target="_blank"
              rel="noreferrer"
              className="break-all text-primary hover:underline"
            >
              Kaggle pandaa12/indonesia-e-commerce-dataset-tokopedia-listings
            </a>
            <p>Lisensi Apache 2.0.</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
