"""In-memory cache for the parquet artifact and model metrics.

The parquet file is read exactly once per application lifetime. Filter
requests only slice this cached DataFrame; they never touch Spark or disk.
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd

_frame: pd.DataFrame | None = None
_metrics: dict = {}
_parquet_path: Path | None = None
_model_dir: Path | None = None


def load_data(data_dir: Path | str, model_dir: Path | str) -> None:
    """Load artifacts into module-level caches (called once from lifespan)."""
    global _frame, _metrics, _parquet_path, _model_dir

    data_path = Path(data_dir)
    parquet_path = data_path / "processed_tokopedia.parquet"
    metrics_path = data_path / "model_metrics.json"

    if not parquet_path.exists():
        raise FileNotFoundError(f"Parquet tidak ditemukan: {parquet_path}")
    if not metrics_path.exists():
        raise FileNotFoundError(f"Metrics tidak ditemukan: {metrics_path}")

    _frame = pd.read_parquet(parquet_path)
    _metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    _parquet_path = parquet_path
    _model_dir = Path(model_dir)


def reset() -> None:
    """Clear caches, primarily for tests and clean shutdown."""
    global _frame, _metrics, _parquet_path, _model_dir
    _frame = None
    _metrics = {}
    _parquet_path = None
    _model_dir = None


def get_frame() -> pd.DataFrame:
    if _frame is None:
        raise RuntimeError("Data belum dimuat. Jalankan aplikasi melalui lifespan FastAPI.")
    return _frame


def get_metrics() -> dict:
    return _metrics


def get_parquet_path() -> Path | None:
    return _parquet_path


def get_model_dir() -> Path:
    if _model_dir is None:
        raise RuntimeError("Lokasi model belum dikonfigurasi.")
    return _model_dir
