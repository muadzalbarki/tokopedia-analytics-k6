"""Real-time simulation endpoint (the only route that loads Spark)."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.api.schemas import SimulateRequest, SimulateResponse
from app.api.services import analytics, data_store, inference

router = APIRouter(prefix="/api", tags=["simulation"])


@router.post("/simulate", response_model=SimulateResponse)
def simulate(payload: SimulateRequest) -> dict:
    options = analytics.build_meta(data_store.get_frame(), data_store.get_metrics())
    invalid = []
    if payload.kategori not in options["kategori"]:
        invalid.append("kategori")
    if payload.lokasi_toko not in options["lokasi"]:
        invalid.append("lokasi_toko")
    if invalid:
        raise HTTPException(
            status_code=422,
            detail={
                "code": "INVALID_CHOICE",
                "message": "Nilai kategori/lokasi tidak dikenal.",
                "details": {"fields": invalid},
            },
        )
    return inference.predict(payload)
