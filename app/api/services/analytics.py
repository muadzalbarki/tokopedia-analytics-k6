"""Server-side filtering, aggregation, and serialization for the dashboard."""

from __future__ import annotations

import json

import pandas as pd

from app.api.schemas import FilterParams

LOCATION_COLUMN = "Lokasi_Toko_Model"
CATEGORY_COLUMN = "Kategori_Produk"
RECOMMENDATION_COLUMN = "Rekomendasi_Aksi"
PRICE_COLUMN = "Harga (IDR)"

SORT_COLUMNS = {
    "nama": "Nama Produk",
    "harga": PRICE_COLUMN,
    "prob": "Prob_Laris",
    "omzet": "Estimasi_Omzet",
    "rating": "Rating",
    "terjual": "Terjual_Num",
}

PRODUCT_RENAME = {
    "Nama Produk": "nama_produk",
    "Nama Toko": "nama_toko",
    LOCATION_COLUMN: "lokasi_toko",
    CATEGORY_COLUMN: "kategori_produk",
    PRICE_COLUMN: "harga",
    "Diskon (%)": "diskon",
    "Rating": "rating",
    "Terjual_Num": "terjual",
    "Prob_Laris": "prob_laris",
    "Estimasi_Omzet": "estimasi_omzet",
    RECOMMENDATION_COLUMN: "rekomendasi_aksi",
    "Prioritas_Aksi": "prioritas_aksi",
    "Produk URL": "produk_url",
}


def _records(frame: pd.DataFrame) -> list[dict]:
    """Convert a DataFrame to JSON-safe records (NaN becomes ``null``)."""
    return json.loads(frame.to_json(orient="records", date_format="iso"))


def _unique_options(frame: pd.DataFrame, column: str) -> list[str]:
    values = frame[column].dropna().astype(str).str.strip()
    values = values[values.ne("")]
    return sorted(values.unique().tolist())


def apply_filters(frame: pd.DataFrame, filters: FilterParams) -> pd.DataFrame:
    """Combine all filters with AND semantics."""
    mask = pd.Series(True, index=frame.index)
    if filters.lokasi:
        mask &= frame[LOCATION_COLUMN].isin(filters.lokasi)
    if filters.kategori:
        mask &= frame[CATEGORY_COLUMN].isin(filters.kategori)
    if filters.rekomendasi:
        mask &= frame[RECOMMENDATION_COLUMN].isin(filters.rekomendasi)
    if filters.harga_min is not None:
        mask &= frame[PRICE_COLUMN] >= filters.harga_min
    if filters.harga_max is not None:
        mask &= frame[PRICE_COLUMN] <= filters.harga_max
    return frame.loc[mask].copy()


def build_meta(frame: pd.DataFrame, metrics: dict) -> dict:
    """Build filter allowlists and model metrics for the frontend."""
    prices = pd.to_numeric(frame[PRICE_COLUMN], errors="coerce").dropna()
    return {
        "lokasi": _unique_options(frame, LOCATION_COLUMN),
        "kategori": _unique_options(frame, CATEGORY_COLUMN),
        "rekomendasi": _unique_options(frame, RECOMMENDATION_COLUMN),
        "harga_min": float(prices.min()) if not prices.empty else 0.0,
        "harga_max": float(prices.max()) if not prices.empty else 0.0,
        "model_metrics": {
            key: metrics.get(key)
            for key in ("auc_roc", "accuracy", "f1", "rows", "positive_rate")
        },
    }


def build_summary(frame: pd.DataFrame, filters: FilterParams, metrics: dict) -> dict:
    """Build the four KPIs, three chart datasets, and model summary."""
    filtered = apply_filters(frame, filters)
    total = len(filtered)
    if total:
        total_omzet = float(filtered["Estimasi_Omzet"].sum())
        average_probability = float(filtered["Prob_Laris"].mean())
        best_seller_rate = float(filtered["Is_Best_Seller"].mean() * 100)
    else:
        total_omzet = 0.0
        average_probability = 0.0
        best_seller_rate = 0.0

    top_locations = (
        filtered.groupby(LOCATION_COLUMN)
        .agg(
            total_omzet=("Estimasi_Omzet", "sum"),
            jumlah_laris=("Is_Best_Seller", "sum"),
            jumlah_produk=("Is_Best_Seller", "size"),
        )
        .reset_index()
        .rename(columns={LOCATION_COLUMN: "lokasi"})
        .sort_values("total_omzet", ascending=False)
        .head(10)
    )

    by_category = (
        filtered.groupby(CATEGORY_COLUMN)
        .agg(
            rata_prob_laris=("Prob_Laris", "mean"),
            rata_omzet=("Estimasi_Omzet", "mean"),
            jumlah_produk=("Prob_Laris", "size"),
        )
        .reset_index()
        .rename(columns={CATEGORY_COLUMN: "kategori"})
        .sort_values("rata_prob_laris", ascending=False)
    )

    scatter_columns = [
        "Diskon (%)",
        "Prob_Laris",
        RECOMMENDATION_COLUMN,
        "Nama Produk",
        CATEGORY_COLUMN,
    ]
    if total > 1500:
        scatter_frame = filtered[scatter_columns].sample(n=1500, random_state=42)
    else:
        scatter_frame = filtered[scatter_columns]
    scatter = scatter_frame.rename(
        columns={
            "Diskon (%)": "diskon",
            "Prob_Laris": "prob_laris",
            RECOMMENDATION_COLUMN: "rekomendasi",
            "Nama Produk": "nama_produk",
            CATEGORY_COLUMN: "kategori",
        }
    )

    return {
        "kpis": {
            "total_produk": int(total),
            "total_omzet": total_omzet,
            "rata_prob_laris": average_probability,
            "persentase_best_seller": best_seller_rate,
        },
        "model": {
            "auc_roc": metrics.get("auc_roc"),
            "accuracy": metrics.get("accuracy"),
            "f1": metrics.get("f1"),
        },
        "charts": {
            "top_lokasi": _records(top_locations),
            "per_kategori": _records(by_category),
            "sebaran_diskon": _records(scatter),
        },
    }


def _search_products(frame: pd.DataFrame, q: str) -> pd.DataFrame:
    search = (q or "").strip().lower()
    if not search:
        return frame
    name_match = frame["Nama Produk"].fillna("").str.lower().str.contains(
        search, regex=False
    )
    store_match = frame["Nama Toko"].fillna("").str.lower().str.contains(
        search, regex=False
    )
    return frame.loc[name_match | store_match].copy()


def export_products_csv(frame: pd.DataFrame, filters: FilterParams, q: str = "") -> str:
    """Serialize every filtered product row as CSV for the export button."""
    filtered = _search_products(apply_filters(frame, filters), q)
    selected = filtered[[column for column in PRODUCT_RENAME if column in filtered.columns]]
    renamed = selected.rename(columns=PRODUCT_RENAME)
    return "\ufeff" + renamed.to_csv(index=False)


def query_products(
    frame: pd.DataFrame,
    filters: FilterParams,
    q: str = "",
    sort_by: str = "prob",
    order: str = "desc",
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """Search, sort, paginate, and serialize the prediction table."""
    filtered = _search_products(apply_filters(frame, filters), q)

    sort_column = SORT_COLUMNS.get(sort_by, "Prob_Laris")
    filtered = filtered.sort_values(
        sort_column, ascending=(order != "desc"), na_position="last"
    )

    total = len(filtered)
    start = (page - 1) * page_size
    page_frame = filtered.iloc[start : start + page_size]
    selected = page_frame[[column for column in PRODUCT_RENAME if column in page_frame.columns]]
    rows = _records(selected.rename(columns=PRODUCT_RENAME))
    return {
        "rows": rows,
        "total": int(total),
        "page": page,
        "page_size": page_size,
    }
