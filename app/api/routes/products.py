"""Paginated prediction and recommendation table endpoint."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query, Response

from app.api.deps import get_filters
from app.api.schemas import FilterParams
from app.api.services import analytics, data_store

router = APIRouter(prefix="/api", tags=["products"])


@router.get("/products")
def get_products(
    filters: FilterParams = Depends(get_filters),
    q: str = Query(default=""),
    sort_by: Literal["nama", "harga", "prob", "omzet", "rating", "terjual"] = Query(default="prob"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
) -> dict:
    return analytics.query_products(
        data_store.get_frame(),
        filters,
        q=q,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/products/export")
def export_products(q: str = Query(default=""), filters: FilterParams = Depends(get_filters)):
    csv_text = analytics.export_products_csv(data_store.get_frame(), filters, q=q)
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="rekomendasi-tokopedia.csv"'},
    )
