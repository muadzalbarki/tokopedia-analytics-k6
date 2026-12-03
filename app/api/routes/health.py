"""Health endpoint for demo reliability checks."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.services import data_store

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict:
    frame = data_store.get_frame()
    model_dir = data_store.get_model_dir()
    return {
        "status": "ok",
        "rows": int(len(frame)),
        "parquet": str(data_store.get_parquet_path()),
        "model_dir": str(model_dir),
        "model_present": model_dir.exists(),
    }
