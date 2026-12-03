"""KPI and chart aggregation endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import get_filters
from app.api.schemas import FilterParams
from app.api.services import analytics, data_store

router = APIRouter(prefix="/api", tags=["summary"])


@router.get("/summary")
def get_summary(filters: FilterParams = Depends(get_filters)) -> dict:
    return analytics.build_summary(
        data_store.get_frame(), filters, data_store.get_metrics()
    )
