export interface MetaResponse {
  lokasi: string[]
  kategori: string[]
  rekomendasi: string[]
  harga_min: number
  harga_max: number
  model_metrics: Record<string, number | null>
}

export interface Kpis {
  total_produk: number
  total_omzet: number
  rata_prob_laris: number
  persentase_best_seller: number
}

export interface TopLokasiRow {
  lokasi: string
  total_omzet: number
  jumlah_laris: number
  jumlah_produk: number
}

export interface KategoriRow {
  kategori: string
  rata_prob_laris: number
  rata_omzet: number
  jumlah_produk: number
}

export interface ScatterRow {
  diskon: number
  prob_laris: number
  rekomendasi: string
  nama_produk: string
  kategori: string
}

export interface SummaryResponse {
  kpis: Kpis
  model: {
    auc_roc: number | null
    accuracy: number | null
    f1: number | null
  }
  charts: {
    top_lokasi: TopLokasiRow[]
    per_kategori: KategoriRow[]
    sebaran_diskon: ScatterRow[]
  }
}

export interface ProductRow {
  nama_produk: string
  nama_toko: string
  lokasi_toko: string
  kategori_produk: string
  harga: number
  diskon: number
  rating: number
  terjual: number
  prob_laris: number
  estimasi_omzet: number
  rekomendasi_aksi: string
  prioritas_aksi: string
  produk_url: string
}

export interface ProductsResponse {
  rows: ProductRow[]
  total: number
  page: number
  page_size: number
}

export interface SimulatePayload {
  nama_produk: string
  kategori: string
  lokasi_toko: string
  harga: number
  diskon: number
  rating: number
  jumlah_ulasan: number
}

export interface SimulateResponse {
  prob_laris: number
  prediksi: number
  rekomendasi_aksi: string
  prioritas_aksi: string
}
