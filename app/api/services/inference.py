"""Lazy PySpark inference used only by ``POST /api/simulate``.

A SparkSession and the saved PipelineModel are created on first prediction and
reused afterwards. No ``fit`` call exists in this module.
"""

from __future__ import annotations

import os
import threading
from pathlib import Path

from app.api.schemas import SimulateRequest
from app.api.services import data_store
from scripts.etl.prescriptive import prescribe
from scripts.etl.runtime import configure_spark_env

PROJECT_ROOT = Path(__file__).resolve().parents[3]

_spark_session = None
_pipeline_model = None
_lock = threading.Lock()


def _get_predictor():
    """Create or reuse the SparkSession + PipelineModel exactly once."""
    global _spark_session, _pipeline_model

    with _lock:
        if _spark_session is None:
            from pyspark.sql import SparkSession

            configure_spark_env(os.getenv("PROJECT_ROOT", str(PROJECT_ROOT)))
            _spark_session = (
                SparkSession.builder.master("local[2]")
                .appName("TokopediaInference")
                .config("spark.ui.enabled", "false")
                .config("spark.sql.shuffle.partitions", "2")
                .getOrCreate()
            )
            _spark_session.sparkContext.setLogLevel("ERROR")

        if _pipeline_model is None:
            from pyspark.ml import PipelineModel

            model_dir = data_store.get_model_dir()
            if not model_dir.exists():
                raise FileNotFoundError(f"Model tidak ditemukan: {model_dir}")
            _pipeline_model = PipelineModel.load(str(model_dir))

        return _spark_session, _pipeline_model


def predict(payload: SimulateRequest) -> dict:
    """Score one simulated listing with the saved Spark PipelineModel."""
    from pyspark.sql.types import (
        DoubleType,
        IntegerType,
        StringType,
        StructField,
        StructType,
    )

    session, model = _get_predictor()
    schema = StructType(
        [
            StructField("Harga (IDR)", DoubleType(), False),
            StructField("Diskon (%)", DoubleType(), False),
            StructField("Rating", DoubleType(), False),
            StructField("Jumlah_Ulasan_Num", IntegerType(), False),
            StructField("Kategori_Produk", StringType(), False),
            StructField("Lokasi_Toko_Model", StringType(), False),
        ]
    )
    row = [
        (
            float(payload.harga),
            float(payload.diskon),
            float(payload.rating),
            int(payload.jumlah_ulasan),
            payload.kategori,
            payload.lokasi_toko,
        )
    ]
    scored = model.transform(session.createDataFrame(row, schema)).first()
    probability = scored["probability"]
    prob_laris = float(probability[1]) if probability is not None and len(probability) > 1 else 0.0
    recommendation, priority = prescribe(prob_laris, payload.diskon, payload.rating)
    return {
        "prob_laris": round(prob_laris, 6),
        "prediksi": int(prob_laris >= 0.5),
        "rekomendasi_aksi": recommendation,
        "prioritas_aksi": priority,
    }
