# Tokopedia Big Data & Analitik — Kelompok 6

**Proyek Big Data & Analitik untuk UIN Salatiga — Kelompok 6**

---

## 1. Overview Arsitektur

Proyek ini terdiri dari **dua tahap**:

### Tahap 1: Offline PySpark ETL/ML Pipeline
- Dieksekusi sekali saja di luar aplikasi web.
- Membaca `produk_tokopedia.csv` (29.519 baris mentah).
- Membersihkan data: menghapus duplikat, mengubah string harga/terjual (misal `1rb+ terjual` → `1000`), mengimputasi nilai null, dan melakukan feature engineering.
- Melatih `RandomForestClassifier` (100 pohon, seed 42) untuk klasifikasi `Is_Best_Seller` (threshold `Terjual >= 100`).
- Menpreskripsi **5 aturan bisnis Indonesia** untuk rekomendasi aksi dan prioritas.
- Menulis 3 artefak ke dalam `data/` dan `models/`:
  - `data/processed_tokopedia.parquet` — data bersih berbentuk 28.698 baris, 20 kolom.
  - `data/model_metrics.json` — metrik evaluasi: `auc_roc=0.895`, `accuracy=0.824`, `f1=0.760`, `positive_rate=0.407`.
  - `models/best_seller_model/` — `PipelineModel` yang sudah disimpan (hanya load untuk inference, tidak fit lagi).

### Tahap 2: FastAPI + React Dashboard (Online)
- **FastAPI** (localhost:8000) melayani parquet yang sudah di-cache di memori (`pandas`/`pyarrow`) dan model Spark hanya untuk inferensi real-time (`/api/simulate`).
- Endpoint utama:
  - `GET /health` — status layanan dan jumlah baris tercatat.
  - `GET /api/meta` — daftar opsi filter (`lokasi`, `kategori`, `rekomendasi`, rentang harga).
  - `GET /api/summary` — 4 KPI dan 3 dataset grafik (top-10 lokasi, per-kategori, scatter diskon vs probabilitas).
  - `GET /api/products` — produk terfilter, sortable/paginable, dengan search query; `/api/products/export` untuk CSV.
  - `POST /api/simulate` — menerima 7 field input pengguna dan mengembalikan `prob_laris`, `prediksi`, `rekomendasi_aksi`, `prioritas_aksi`.
- **React/TypeScript Vite** (localhost:5173) mengkonsumsi API di atas dengan TanStack Query, Recharts, dan TanStack Table. Dashboard tidak pernah melatih ulang model; filter hanya mengubah query server-side.

---

## 2. Persyaratan Sistem

| Komponen | Versi | Catatan |
|---|---|---|
| Python | 3.12.16 | melalui `.venv` |
| PySpark | 4.0.1 | membutuhkan Java 17 |
| Java | 17 | **wajib** menggunakan JDK dari `.tools/jdk17`; JDK 27 akan gagal |
| Node | 22 | melalui `.tools/node/bin` |
| npm | terbaru | untuk dependensi frontend |

---

## 3. Cara Menjalankan Secara Lokal

### 3.1 Pipeline PySpark (satu kali)
```bash
cd /path/to/tokopedia-analytics-k6
source .venv/bin/activate

JAVA_HOME=$PWD/.tools/jdk17 \
SPARK_LOCAL_IP=127.0.0.1 \
.venv/bin/python scripts/01_etl_ml_pipeline.py
```
Artefak akan ditulis ke `data/` dan `models/`.

### 3.2 FastAPI Backend
```bash
source .venv/bin/activate
JAVA_HOME=$PWD/.tools/jdk17 \
SPARK_LOCAL_IP=127.0.0.1 \
.venv/bin/python -m uvicorn app.api.main:app --host 127.0.0.1 --port 8000
```
Server memuat parquet ke memori saat startup; SparkSession dibuat lazy hanya saat `/api/simulate` dipanggil.

### 3.3 Frontend (React + Vite)
```bash
cd app/web
PATH="../../.tools/node/bin:$PATH" npm install
PATH="../../.tools/node/bin:$PATH" npm run dev
```
Frontend berjalan di `http://127.0.0.1:5173` dan terhubung ke API di `http://localhost:8000`.

### 3.4 Verifikasi Cepat (curl)
```bash
curl -sf http://127.0.0.1:8000/health

curl -sf http://127.0.0.1:8000/api/meta

curl -sf "http://127.0.0.1:8000/api/summary?lokasi=Jakarta"

curl -sf "http://127.0.0.1:8000/api/products?q=sepatu&page=1&page_size=2"

curl -sS -X POST http://127.0.0.1:8000/api/simulate \
  -H 'Content-Type: application/json' \
  -d '{"nama_produk":"Sepatu Demo","kategori":"Elektronik & Gadget","lokasi_toko":"Bandung","harga":150000,"diskon":10,"rating":4.8,"jumlah_ulasan":25}'
```

---

## 4. Daftar Anggota Tim

| Nama |
|---|
| **AHMAD PUTRA RAMADANI** |
| **MU'ADZ AL BARKI** |
| **ZAKY RENALD PUTRA PERMANA** |

**Program Studi:** Teknik Informatika, FST UIN Salatiga  
**Kelompok:** 6

---

## 5. Sumber Dataset & Lisensi

- **Sumber:** Kaggle `pandaa12/indonesia-e-commerce-dataset-tokopedia-listings`
- **URL:** https://www.kaggle.com/datasets/pandaa12/indonesia-e-commerce-dataset-tokopedia-listings
- **Lisensi:** Apache 2.0

File mentah `produk_tokopedia.csv` disimpan di root project (di luar `tokopedia-analytics-k6/`). Pastikan path sesuai jika clone ulang.

---

## 6. Troubleshooting JDK 27

Jika Anda menggunakan JDK 27, **Spark 4.0.1 tidak kompatibel** dan akan muncul error terkait `Subject.getSubject` atau `PYTHON_VERSION_MISMATCH`. Penyelesaian:

1. Gunakan **JDK 17** yang sudah disediakan di `.tools/jdk17`.
2. Set `JAVA_HOME` sebelum menjalankan perintah PySpark:
   ```bash
   export JAVA_HOME=$PWD/.tools/jdk17
   ```
3. Atur variabel Python untuk worker dan driver:
   ```bash
   export PYSPARK_PYTHON=$PWD/.venv/bin/python
   export PYSPARK_DRIVER_PYTHON=$PWD/.venv/bin/python
   ```
4. Jalankan ulang pipeline atau server FastAPI.

Jika tetap gagal, periksa versi Python dengan `python --version` dan pastikan `3.12.16`.

---

## 7. Perintah Development & Verifikasi

| Tujuan | Perintah |
|---|---|
| Menjalankan semua test Python | `.venv/bin/pytest -v` |
| Test frontend (vitest) | `PATH="$PWD/.tools/node/bin:$PATH" npm test --prefix app/web -- --run` |
| Build frontend | `PATH="$PWD/.tools/node/bin:$PATH" npm run build --prefix app/web` |
| Start API + frontend | Terminal 1: `uvicorn ... --port 8000`; Terminal 2: `npm run dev` di `app/web` |

---

## 8. Catatan Penting

- Semua perubahan harus tetap kompatibel dengan desain lampiran A (5 aturan preskriptif, 5 halaman dashboard, 4 KPI).
- Jangan memicu `model.fit()` di server; gunakan hanya `PipelineModel.load()` untuk inference.
- Filter tidak memicu training ulang model; endpoint agregasi membaca parquet yang sudah di-cache.