# Tokopedia Big Data & Prescriptive Analytics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the offline PySpark ETL/ML pipeline, FastAPI service, and React dashboard for Kelompok 6's Proyek Big Data & Analitik using `produk_tokopedia.csv`.

**Architecture:** Offline Spark job cleans, engineers features, trains a RandomForest classifier, applies prescriptive rules, and writes parquet + metrics + PipelineModel. FastAPI caches the parquet in memory and serves aggregate/table endpoints; a lazy SparkSession is created only for `/api/simulate`. React/TypeScript consumes the API with Recharts and TanStack Table.

**Tech Stack:** Python 3.12 (`.venv` via `uv`), PySpark 4.0.1, Java 17 (`.tools/jdk17`), pandas/pyarrow, FastAPI + Pydantic, pytest/httpx, Node 22 (`.tools/node`), React 19 + TypeScript + Vite + Tailwind + Recharts + TanStack Query/Table + Vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-tokopedia-analitik-design.md`

## Global Constraints

- Dataset: `../produk_tokopedia.csv` copied to `data/raw/produk_tokopedia.csv`; 29.519 rows, 9 columns.
- Source credit (verbatim in README/footer): Kaggle `pandaa12/indonesia-e-commerce-dataset-tokopedia-listings`, Apache 2.0, https://www.kaggle.com/datasets/pandaa12/indonesia-e-commerce-dataset-tokopedia-listings
- Target: `Is_Best_Seller = 1` iff `Terjual_Num >= 100`.
- Never train a model inside the web app. Filter endpoints must not create a SparkSession.
- Outputs: `data/processed_tokopedia.parquet`, `data/model_metrics.json`, `models/best_seller_model/`.
- Prescriptions and priorities use the five exact Indonesian strings from the design doc.
- Ports: API `http://localhost:8000`, Vite `http://localhost:5173`.
- Java 17 must be used via `JAVA_HOME=$PWD/.tools/jdk17`; Node via `PATH=$PWD/.tools/node/bin:$PATH`.

## Review Focus

1. A `Terjual`/`Jumlah Ulasan` string like `"1,4rb"`, `"1.000+ terjual"`, `"4 rb+ Terjual"`, `""` must parse to `1400`, `1000`, `4000`, `0` — never `1` or `NaN`. Test: `tests/test_parsing.py::test_parse_count_variants`.
2. `Diskon (%) >= 100` must not divide by zero or produce infinity; `Harga_Asli` falls back to `Harga (IDR)`. Test: `tests/test_features.py::test_harga_asli_extreme_discount`.
3. Duplicate `Produk URL`, identical rows, and `Harga == 0` must be removed; nulls become `"Unknown Store"`, `"Unknown"`, `"0"` before parsing. Test: `tests/test_pipeline.py::test_cleaning_rules_on_fixture`.
4. Invalid simulation input (`harga<=0`, `diskon>=100`, `rating>5`, unknown kategori/lokasi) must return HTTP 422 with the error envelope, and must not create a SparkSession. Test: `tests/test_api.py::test_simulate_validation`.
5. Changing filters must update KPI/grafik/tabel without retraining or re-reading parquet from disk. Test: `tests/test_api.py::test_summary_reuses_cached_frame`.

---

## File Structure

```text
tokopedia-analytics-k6/
├── data/{raw/, processed_tokopedia.parquet, model_metrics.json}
├── models/best_seller_model/
├── scripts/
│   ├── 01_etl_ml_pipeline.py
│   └── etl/{parsing.py, categories.py, features.py, prescriptive.py, spark_pipeline.py}
├── app/api/{main.py, schemas.py, deps.py, services/{data_store.py, analytics.py, inference.py}, routes/{meta.py, summary.py, products.py, simulate.py, health.py}}
├── app/web/src/{features/{overview,exploration,recommendation,simulation}, components/ui, hooks, lib, App.tsx, main.tsx}
├── tests/{test_parsing.py, test_features.py, test_pipeline.py, test_api.py, fixtures.py}
├── requirements.txt, pytest.ini, package.json, vite.config.ts, tailwind.config.js, tsconfig.json, index.html
└── README.md
```

---

### Task 1: Project scaffold + environment

**Files:** Create directory tree above; copy `../produk_tokopedia.csv` → `data/raw/produk_tokopedia.csv`; create `requirements.txt`, `pytest.ini`, `.gitignore`.

**Interfaces:**
- Consumes: existing CSV at parent directory.
- Produces: importable package path `app.api`, script path `scripts/01_etl_ml_pipeline.py`, working `.venv` and portable toolchains.

- [ ] **Step 1: Create directories and copy raw data** — verify `data/raw/produk_tokopedia.csv` has 29.519 data rows via `wc -l`.
- [ ] **Step 2: Install Python test dependency** — `uv pip install --python .venv/bin/python pytest`; verify `.venv/bin/pytest --version`.
- [ ] **Step 3: Verify Spark smoke with Java 17** — `JAVA_HOME=$PWD/.tools/jdk17 SPARK_LOCAL_IP=127.0.0.1 .venv/bin/python -c "from pyspark.sql import SparkSession; ..."`; expect version `4.0.1`.
- [ ] **Step 4: Verify Node toolchain** — `PATH=$PWD/.tools/node/bin:$PATH npm --version`; expect 10.x.
- [ ] **Step 5: No commit** (project is not a git repo; skip all commit steps in later tasks).

### Task 2: Parsing helpers (TDD)

**Files:** Create `scripts/etl/parsing.py`, `tests/test_parsing.py`.

**Interfaces:**
- Produces: `parse_count(value: str | None) -> int`, `parse_rating(value: str | None) -> float`, `normalize_location(value: str | None) -> str`.

- [ ] **Step 1: Write failing tests** in `tests/test_parsing.py` with exact assertions:
  `parse_count("1rb+ terjual") == 1000`, `parse_count("4 rb+ Terjual") == 4000`, `parse_count("26 terjual") == 26`, `parse_count("1.2rb ulasan") == 1200`, `parse_count("1,4rb") == 1400`, `parse_count("1.000+ terjual") == 1000`, `parse_count(None) == 0`, `parse_count("") == 0`; `parse_rating("4.9") == 4.9`; `normalize_location(None) == "Unknown"`.
- [ ] **Step 2: Run `pytest tests/test_parsing.py -v`** — expect FAIL (module missing).
- [ ] **Step 3: Implement parsing** — dot-as-thousands when followed by exactly 3 digits, comma-as-decimal, `rb|k|ribu` ×1000, `jt|juta` ×1.000.000, strip `+`/words, invalid → 0.
- [ ] **Step 4: Run `pytest tests/test_parsing.py -v`** — expect PASS.

### Task 3: Feature + prescription helpers (TDD)

**Files:** Create `scripts/etl/categories.py`, `scripts/etl/features.py`, `scripts/etl/prescriptive.py`, `tests/test_features.py`.

**Interfaces:**
- Produces: `categorize_product(name: str) -> str` returning one of the six exact category strings; `harga_asli(harga: float, diskon: float) -> float`; `rasio_ulasan(ulasan: int, terjual: int) -> float`; `prescribe(prob: float, diskon: float, rating: float) -> tuple[str, str]` returning `(Rekomendasi_Aksi, Prioritas_Aksi)`.

- [ ] **Step 1: Write failing tests** — categories: `"Laptop ASUS ROG"`→`Elektronik & Gadget`, `"Makanan Anjing Raw Food"`→`Makanan & Hewan`, `"Kemeja Pria Katun"`→`Fashion & Aksesoris`, `"Meja Makan Kayu"`→`Rumah Tangga & Furnitur`, `"Skincare Serum Wajah"`→`Kesehatan & Kecantikan`, `"abc"`→`Lainnya`; `harga_asli(100000, 20)==125000`, `harga_asli(100000, 100)==100000`, `harga_asli(100000, 120)==100000`; `rasio_ulasan(10, 0)==10.0`; prescription boundary cases exactly matching the five rules (including `prob=0.75, diskon=0`, `prob=0.75, diskon=21`, `prob=0.44, rating=4.7, diskon=9`, `prob=0.44, rating=4.1`, default `prob=0.6`).
- [ ] **Step 2: Run `pytest tests/test_features.py -v`** — expect FAIL.
- [ ] **Step 3: Implement** keyword regex lists (≥6 categories), discount guard `diskon < 100`, and ordered rule evaluation.
- [ ] **Step 4: Run `pytest tests/test_features.py -v`** — expect PASS.

### Task 4: Spark ETL/ML pipeline

**Files:** Create `scripts/etl/spark_pipeline.py`, `scripts/01_etl_ml_pipeline.py`, `tests/test_pipeline.py`, `tests/fixtures.py`.

**Interfaces:**
- Consumes: `parse_count`, `categorize_product`, `prescribe` from Tasks 2–3; `data/raw/produk_tokopedia.csv`.
- Produces: `run_pipeline(input_csv: str, output_dir: str) -> dict` writing the three artifacts and returning metrics dict `{"auc_roc": float, "accuracy": float, "f1": float, "rows": int, "positive_rate": float}`.

- [ ] **Step 1: Write failing fixture test** — build a 12-row CSV in `tests/fixtures.py` containing one duplicate URL, one identical row, one `Harga=0`, empty toko/lokasi/terjual/ulasan, and mixed `Terjual` strings; assert cleaned row count and that imputation happened.
- [ ] **Step 2: Run `pytest tests/test_pipeline.py -v`** — expect FAIL.
- [ ] **Step 3: Implement Spark pipeline** — dropDuplicates + dropDuplicates(["Produk URL"]), filter Harga>0, fill nulls, UDF parsing, feature columns, top-20 location grouping, StringIndexer+OneHotEncoder+VectorAssembler, RandomForestClassifier(numTrees=100, seed=42), 80/20 split, BinaryClassificationEvaluator + MulticlassMetrics for accuracy/F1, `Prob_Laris` via vector index 1 for all rows, apply prescriptions, write parquet/metrics/model.
- [ ] **Step 4: Run `pytest tests/test_pipeline.py -v`** — expect PASS.
- [ ] **Step 5: Run full pipeline on real CSV** — `JAVA_HOME=... .venv/bin/python scripts/01_etl_ml_pipeline.py`; verify artifacts exist, print `data/model_metrics.json`, and assert rows ≈ 29.000 after cleaning.

### Task 5: FastAPI service

**Files:** Create `app/api/{main.py,schemas.py,deps.py}`, `app/api/services/{data_store.py,analytics.py,inference.py}`, `app/api/routes/{meta.py,summary.py,products.py,simulate.py,health.py}`, `tests/test_api.py`.

**Interfaces:**
- Consumes: parquet + metrics + PipelineModel from Task 4; `prescribe` from Task 3.
- Produces: endpoints `/api/meta`, `/api/summary`, `/api/products`, `/api/simulate`, `/health`; `get_frame() -> pandas.DataFrame`, `get_metrics() -> dict`.

- [ ] **Step 1: Write failing API tests** with `TestClient` and a small parquet fixture: `/api/meta` 200 with option arrays; `/api/summary?lokasi=Jakarta` returns KPI whose `total_produk` equals filtered count and `top_lokasi` length ≤10; `/api/products?q=sepatu&sort_by=harga&order=desc&page=1&page_size=2` returns 2 rows + total; invalid simulate → 422 with `error.code`; valid simulate → 200 with key `prob_laris`; assert `inference._spark_session is None` after all non-simulate tests.
- [ ] **Step 2: Run `pytest tests/test_api.py -v`** — expect FAIL.
- [ ] **Step 3: Implement schemas** — Pydantic models with `Field` constraints and allowlists injected from meta; error envelope handler.
- [ ] **Step 4: Implement data_store** — module-level cached DataFrame + metrics loaded via lifespan; `get_frame()` never reads parquet after first call.
- [ ] **Step 5: Implement analytics + routes** — server-side aggregation for KPI/grafik, paginated products, CORS `http://localhost:5173`.
- [ ] **Step 6: Implement inference** — lazy singleton SparkSession (`local[2]`, `spark.ui.enabled=false`, `SPARK_LOCAL_IP=127.0.0.1`), `PipelineModel.load()`, one-row DataFrame → `Prob_Laris` → `prescribe()`; no `fit` call anywhere.
- [ ] **Step 7: Run `pytest tests/test_api.py -v`** — expect PASS.
- [ ] **Step 8: Run live smoke** — start `uvicorn app.api.main:app --port 8000`, `curl localhost:8000/health` and `curl localhost:8000/api/summary`; expect 200 JSON.

### Task 6: React dashboard

**Files:** Create `app/web/{package.json,vite.config.ts,tsconfig.json,tailwind.config.js,index.html}`, `src/{main.tsx,App.tsx,index.css,lib/api.ts,lib/format.ts,lib/filters.ts,hooks/useDashboardData.ts,components/ui/*,features/*}`, `src/lib/format.test.ts`.

**Interfaces:**
- Consumes: API endpoints from Task 5; design tokens from `stitch.../DESIGN.md`.
- Produces: runnable Vite app with 5 pages and reusable `KpiCard`, `FilterPanel`, `ChartCard`, `DataTable`.

- [ ] **Step 1: Write failing Vitest tests** for `formatIDR(125000) == "Rp125.000"` and `buildQuery({lokasi:["Jakarta"], harga:[1000,5000]})` producing exact query string `?lokasi=Jakarta&harga_min=1000&harga_max=5000`.
- [ ] **Step 2: Run `npm test -- --run`** — expect FAIL.
- [ ] **Step 3: Scaffold Vite + Tailwind + deps** (`npm install react react-dom recharts @tanstack/react-query @tanstack/react-table react-router-dom`; dev: `typescript vite @vitejs/plugin-react tailwindcss vitest @testing-library/react`).
- [ ] **Step 4: Implement format/filters helpers** — make tests pass.
- [ ] **Step 5: Implement API client + query hooks** — filters stored in URL query params; TanStack Query with 300 ms debounce on search; `useTransition` for filter changes.
- [ ] **Step 6: Implement layout** — 240px sidebar, 5 routes, indigo tokens, responsive 12/8/4 grid, `aria-live` KPI region.
- [ ] **Step 7: Implement Overview** — 4 KPI cards + AUC/akurasi ringkasan + 3 chart cards using Recharts with `<Tooltip>`.
- [ ] **Step 8: Implement Exploration + Recommendation** — chart 1 top-10 lokasi (omzet + laris), chart 2 kategori (prob & omzet), chart 3 scatter diskon vs prob; TanStack Table with search/sort/page + CSV export.
- [ ] **Step 9: Implement Simulation tab** — form fields from spec, POST `/api/simulate`, show prob/rekomendasi/prioritas.
- [ ] **Step 10: Implement footer** — Kelompok 6 names + Kaggle source link.
- [ ] **Step 11: Verify** — `npm test -- --run`, `npx tsc --noEmit`, `npm run build`; expect all pass.

### Task 7: README + end-to-end verification

**Files:** Create `README.md`.

**Interfaces:**
- Consumes: all tasks.
- Produces: documented run instructions for localhost.

- [ ] **Step 1: Write README** — architecture diagram (text), two-stage flow, setup with bundled `.venv`/`.tools` or recreation via `uv`, dataset source/license, roles table, commands for pipeline/API/frontend, troubleshooting Java 27 note.
- [ ] **Step 2: Full verification** — run pipeline, API, frontend build, and `curl` the 5 endpoints; capture outputs.
- [ ] **Step 3: Completion gate** — invoke `verification-before-completion` and report evidence, not claims.
