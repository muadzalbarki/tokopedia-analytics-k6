"""Common FastAPI dependencies."""

from __future__ import annotations

from fastapi import HTTPException, Query

from .schemas import FilterParams


def get_filters(
    lokasi: list[str] = Query(default=[]),
    kategori: list[str] = Query(default=[]),
    rekomendasi: list[str] = Query(default=[]),
    harga_min: float | None = Query(default=None),
    harga_max: float | None = Query(default=None),
) -> FilterParams:
    """Collect the four agreed filters from the query string."""
    if harga_min is not None and harga_max is not None and harga_min > harga_max:
        raise HTTPException(
            status_code=422,
            detail={
                "code": "INVALID_RANGE",
                "message": "harga_min tidak boleh lebih besar dari harga_max.",
            },
        )
    return FilterParams(
        lokasi=lokasi,
        kategori=kategori,
        rekomendasi=rekomendasi,
        harga_min=harga_min,
        harga_max=harga_max,
    )
