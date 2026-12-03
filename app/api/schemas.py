"""Request/response models for the analytics API."""

from __future__ import annotations

from dataclasses import dataclass, field

from pydantic import BaseModel, Field


@dataclass
class FilterParams:
    """Normalized query filters shared by summary and products endpoints."""

    lokasi: list[str] = field(default_factory=list)
    kategori: list[str] = field(default_factory=list)
    rekomendasi: list[str] = field(default_factory=list)
    harga_min: float | None = None
    harga_max: float | None = None


class SimulateRequest(BaseModel):
    """Seven user-editable inputs for the real-time simulation form."""

    nama_produk: str = Field(min_length=1, max_length=500)
    kategori: str = Field(min_length=1)
    lokasi_toko: str = Field(min_length=1)
    harga: float = Field(gt=0)
    diskon: float = Field(ge=0, lt=100)
    rating: float = Field(ge=0, le=5)
    jumlah_ulasan: int = Field(ge=0)


class SimulateResponse(BaseModel):
    """Inference result returned by ``POST /api/simulate``."""

    prob_laris: float
    prediksi: int
    rekomendasi_aksi: str
    prioritas_aksi: str
