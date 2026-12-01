# Design — Tokopedia Big Data & Prescriptive Analytics Dashboard (Kelompok 6)

Tanggal: 2026-12-01
Status: Disetujui oleh partner (approach + keputusan teknis)

## Intent & mengapa

Membangun proyek akhir mata kuliah **Proyek Big Data & Analitik** (Kelas 7A TI FST UIN Salatiga, Kelompok 6: Ahmad Putra Ramadani, Mu'adz Al Barki, Zaky Renaldo Putra Permana) yang memenuhi seluruh kriteria tugas: alur analitik end-to-end, pipeline PySpark, model prediktif, aturan preskriptif, dan web dashboard dinamis yang didemo di localhost.

Dataset yang dipakai bukan dataset pelanggan di PRD awal, melainkan data listing produk Tokopedia yang memang tersedia dan sumbernya dapat dibuktikan. Ini disepakati setelah membandingkan beberapa dataset publik.

## Goals

- Tahap 1 (offline): PySpark membersihkan dan menyiapkan data, melatih `RandomForestClassifier`, mengevaluasi (AUC-ROC, Accuracy, F1), menerapkan business rules, menyimpan `data/processed_tokopedia.parquet`, `data/model_metrics.json`, dan `models/best_seller_model/`.
- Tahap 2 (online): FastAPI menyajikan data olahan + inference; React/TypeScript menampilkan KPI, 3 grafik interaktif, tabel search/sort/filter, dan simulasi.
- Tidak ada training PySpark di dalam aplikasi web saat filter diubah.
- Semua KPI, grafik, dan tabel reaktif terhadap minimal 3 filter.
- README, kredit tim, dan sumber dataset tercantum jelas (notebook/skrip + footer web).

## Non-goals

- Tidak mengganti dataset dengan data pelanggan `Umur/Gaji/Beli_Produk` dari PRD (file tidak tersedia).
- Tidak scrape Tokopedia saat runtime (ToS/anti-bot, reproducibility buruk).
- Tidak memasukkan live reportDummyJSON pada scope awal (opsional, dapat ditambah setelah kriteria wajib terpenuhi).
- Tidak membangun autentikasi, multi-tenant, atau deployment produksi.

## Anti-goals (yang membuat proyek gagal meski berjalan)

- Dashboard statis / hanya screenshot.
- Model dilatih ulang tiap klik filter.
- Angka KPI tidak berubah saat filter diubah.
- Tidak ada bukti cleaning dan feature engineering di skrip.

## Constraints

| Constraint | Nilai |
|---|---|
| Dataset | `produk_tokopedia.csv`, 29.519 baris, 9 kolom |
| Sumber | Kaggle `pandaa12/indonesia-e-commerce-dataset-tokopedia-listings`, Apache 2.0, https://www.kaggle.com/datasets/pandaa12/indonesia-e-commerce-dataset-tokopedia-listings |
| Kotoran data | 416 duplikat penuh, 781 duplikat URL, 35 harga 0, null: toko 50 / lokasi 140 / terjual 229 / ulasan 1.259; format `1rb+`, `1.2rb`, `ribu` |
| Target | `Is_Best_Seller = 1` jika `Terjual_Num >= 100` (41,3% kelas positif) |
| Environment saat ini | Python 3.14, Java 27, `uv` tersedia; pip dan Node belum ada → bootstrap via `uv` |
| Demo | localhost; live deployment opsional |
| Waktu | 3 anggota,presentasi 10–15 menit |

## Approaches yang dipertimbangkan

| Pendekatan | Trade-off | Keputusan |
|---|---|---|
| Streamlit (PRD awal) | Paling cepat, tapi sulit menunjukkan pembagian peran full-stack dan UI tidak semirip referensi Stitch | Ditolak |
| **FastAPI + React/TS** | Migrasi lebih berat, tapi sesuai peran tim, UI mengikuti referensi, API dapat diuji terpisah | **Dipilih** |
| PySpark + pandas + sklearn langsung | Ringan, tapi tidak memenuhi kewajiban PySpark MLlib | Ditolak |

Keputusan teknis yang sudah disetujui partner:

1. **Model serving:** `PipelineModel` PySpark tidak bisa dibaca FastAPI biasa. Gunakan satu `SparkSession` singleton dengan `master=local[2]`, `spark.ui.enabled=false`, `SPARK_LOCAL_IP=127.0.0.1`, dibuat **malas hanya saat `/api/simulate` pertama**. Tidak ada training di web.
2. **Data serving:** parquet dibaca sekali saat startup API ke singleton DataFrame; agregasi KPI/grafik di server; tabel server-side pagination.
3. **Chart library:** Recharts (bundle ringan, tooltip mudah), bukan Plotly.js.

## Arsitektur & bagian-bagian yang diputuskan

```
CSV → [Spark ETL + RF + rules] → parquet + metrics + PipelineModel
                                        ↓
                     FastAPI (cache df, 5 endpoint)
                                        ↓
              React + TS + Tailwind + Recharts + TanStack Table
```

### Kontrak API

| Endpoint | Response |
|---|---|
| `GET /api/meta` | opsi filter (lokasi, kategori, rekomendasi, min/max harga) + metrik model |
| `GET /api/summary` | 4 KPI + 3 datasets grafik; query: `lokasi,kategori,rekomendasi,harga_min,harga_max` |
| `GET /api/products` | paginated rows + total; tambahan `q,sort_by,order,page,page_size` |
| `POST /api/simulate` | `prob_laris`, `prediksi`, `rekomendasi_aksi`, `prioritas_aksi` |
| `GET /health` | status parquet & model |

Error envelope: `{ "error": { "code", "message", "details", "requestId" } }`.
Validasi Pydantic: `harga>0`, `0<=diskon<100`, `0<=rating<=5`, `ulasan>=0`, kategori/lokasi dari allowlist `/api/meta`.
CORS dibatasi ke origin Vite `http://localhost:5173`.

### Pipeline Tahap 1

1. Cleaning: drop duplikat penuh & `Produk URL`, filter `Harga>0`, imputasi null (`Unknown Store`, `Unknown`, `0`).
2. Parsing `Terjual`/`Jumlah Ulasan` (`rb/k/ribu→×1000`, `jt/juta→×1.000.000`, koma→titik, `+` diabaikan).
3. Fitur: `Terjual_Num`, `Jumlah_Ulasan_Num`, `Estimasi_Omzet`, `Harga_Asli` (diskon ≥100 → pakai harga asli), `Rasio_Ulasan`, `Kategori_Produk` (6 kategori via regex).
4. Model: top 20 `Lokasi_Toko` + kategori → `StringIndexer` + `OneHotEncoder`, numerik → `VectorAssembler`, `RandomForestClassifier`, split 80/20, evaluasi AUC/Accuracy/F1; `Prob_Laris` dari probabilitas kelas 1 (dihitung untuk semua baris).
5. Aturan preskriptif 5 aturan persis seperti spesifikasi partner → `Rekomendasi_Aksi`, `Prioritas_Aksi`.

### Frontend

- Route/halaman 5 tab mengikuti referensi Stitch; sidebar 240px, token indigo `#4F46E5`, kartu putih border `#E2E8F0`, angka `tabular-nums`.
- Filter di URL query params; TanStack Query untuk server state; debounce search 300 ms; `useTransition` saat ganti filter.
- Komponen: `KpiCard`, `FilterPanel`, `ChartCard`, `DataTable`; features per halaman.
- A11y: label, focus ring, `aria-live` pada KPI, target sentuh ≥44 px, responsif 12/8/4 kolom.

## Pembagian peran tim

| Anggota | Peran | Fokus |
|---|---|---|
| Ahmad Putra Ramadani | Data & ML Engineer | pipeline PySpark, model, metrik, parquet |
| Mu'adz Al Barki | Dashboard Engineer | FastAPI + React, grafik, tabel, simulasi |
| Zaky Renaldo Putra Permana | Business Analyst / Presenter | aturan preskriptif, insight, README, demo |

## Deliverables & pemetaan penilaian

- Skrip `scripts/01_etl_ml_pipeline.py` + artefak → Pipeline Data & Model (30%).
- Business rules + insight → Preskriptif (25%).
- Dashboard dinamis → Interaktivitas (25%).
- Presentasi, sumber data, README, kontribusi tim → 20%.

## Yang diserahkan ke builder

Struktur folder, penamaan file internal, detail implementasi, versi dependensi, dan perbaikan kecil yang tidak mengubah keputusan di atas menjadi keputusan builder. Wajib menjalankan verifikasi sebelum menyatakan selesai.
