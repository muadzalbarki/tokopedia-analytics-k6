"""Metadata endpoint: filter allowlists and cached model metrics."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.services import analytics, data_store

router = APIRouter(prefix="/api", tags=["meta"])


@router.get("/meta")
def get_meta() -> dict:
    return analytics.build_meta(data_store.get_frame(), data_store.get_metrics())
