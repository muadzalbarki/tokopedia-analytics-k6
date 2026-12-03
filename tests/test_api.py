import json

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.api import main
from app.api.services import data_store, inference
from scripts.etl.prescriptive import (
    FLASH_SALE_ACTION,
    MONITOR_ACTION,
    TRIM_DISCOUNT_ACTION,
)


def _fixture_frame() -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                "Nama Produk": "Sepatu Pria",
                "Nama Toko": "Toko A",
                "Lokasi Toko": "Jakarta",
                "Lokasi_Toko_Model": "Jakarta",
                "Terjual_Num": 120,
                "Jumlah_Ulasan_Num": 20,
                "Rating": 4.8,
                "Harga (IDR)": 100000.0,
                "Diskon (%)": 10.0,
                "Estimasi_Omzet": 12_000_000.0,
                "Kategori_Produk": "Fashion & Aksesoris",
                "Is_Best_Seller": 1,
                "Prob_Laris": 0.80,
                "Rekomendasi_Aksi": MONITOR_ACTION,
                "Prioritas_Aksi": "Normal",
                "Produk URL": "http://example.com/1",
            },
            {
                "Nama Produk": "Laptop ASUS",
                "Nama Toko": "Toko B",
                "Lokasi Toko": "Jakarta Selatan",
                "Lokasi_Toko_Model": "Jakarta Selatan",
                "Terjual_Num": 10,
                "Jumlah_Ulasan_Num": 5,
                "Rating": 4.9,
                "Harga (IDR)": 500000.0,
                "Diskon (%)": 25.0,
                "Estimasi_Omzet": 5_000_000.0,
                "Kategori_Produk": "Elektronik & Gadget",
                "Is_Best_Seller": 0,
                "Prob_Laris": 0.90,
                "Rekomendasi_Aksi": TRIM_DISCOUNT_ACTION,
                "Prioritas_Aksi": "Tinggi",
                "Produk URL": "http://example.com/2",
            },
            {
                "Nama Produk": "Meja Makan Kayu",
                "Nama Toko": "Toko C",
                "Lokasi Toko": "Bandung",
                "Lokasi_Toko_Model": "Bandung",
                "Terjual_Num": 5,
                "Jumlah_Ulasan_Num": 2,
                "Rating": 4.9,
                "Harga (IDR)": 200000.0,
                "Diskon (%)": 5.0,
                "Estimasi_Omzet": 1_000_000.0,
                "Kategori_Produk": "Rumah Tangga & Furnitur",
                "Is_Best_Seller": 0,
                "Prob_Laris": 0.20,
                "Rekomendasi_Aksi": FLASH_SALE_ACTION,
                "Prioritas_Aksi": "Sedang",
                "Produk URL": "http://example.com/3",
            },
        ]
    )


def _write_artifacts(tmp_path):
    data_dir = tmp_path / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    _fixture_frame().to_parquet(data_dir / "processed_tokopedia.parquet", index=False)
    (data_dir / "model_metrics.json").write_text(
        json.dumps({"auc_roc": 0.89, "accuracy": 0.82, "f1": 0.76}),
        encoding="utf-8",
    )
    return data_dir


@pytest.fixture
def client(tmp_path, monkeypatch):
    data_dir = _write_artifacts(tmp_path)
    monkeypatch.setenv("DATA_DIR", str(data_dir))
    monkeypatch.setenv("MODEL_DIR", str(tmp_path / "models"))
    data_store.reset()
    with TestClient(main.app) as test_client:
        yield test_client
    data_store.reset()


def test_meta_returns_filter_options(client):
    response = client.get("/api/meta")
    assert response.status_code == 200
    body = response.json()
    assert "Jakarta" in body["lokasi"]
    assert "Fashion & Aksesoris" in body["kategori"]
    assert MONITOR_ACTION in body["rekomendasi"]
    assert body["harga_min"] == 100000.0
    assert body["harga_max"] == 500000.0
    assert body["model_metrics"]["auc_roc"] == 0.89


def test_summary_filters_all_kpis_and_charts(client):
    response = client.get("/api/summary?lokasi=Jakarta")
    assert response.status_code == 200
    body = response.json()
    assert body["kpis"]["total_produk"] == 1
    assert body["kpis"]["total_omzet"] == 12_000_000.0
    assert len(body["charts"]["top_lokasi"]) <= 10
    assert body["charts"]["top_lokasi"][0]["lokasi"] == "Jakarta"
    assert body["model"]["auc_roc"] == 0.89


def test_products_search_sort_and_paginate(client):
    response = client.get(
        "/api/products?q=sepatu&sort_by=harga&order=desc&page=1&page_size=2"
    )
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert len(body["rows"]) == 1
    assert body["rows"][0]["nama_produk"] == "Sepatu Pria"

    all_response = client.get("/api/products?sort_by=harga&order=desc&page=1&page_size=2")
    all_body = all_response.json()
    assert all_body["total"] == 3
    assert len(all_body["rows"]) == 2
    assert all_body["rows"][0]["nama_produk"] == "Laptop ASUS"


def test_export_csv_returns_filtered_rows(client):
    response = client.get("/api/products/export?q=sepatu")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert "Sepatu Pria" in response.text
    assert "Laptop ASUS" not in response.text


def test_simulate_validation_returns_envelope(client, monkeypatch):
    def _unexpected_call(*args, **kwargs):
        raise AssertionError("inference must not run for invalid input")

    monkeypatch.setattr(inference, "predict", _unexpected_call)
    payload = {
        "nama_produk": "Sepatu Baru",
        "kategori": "Fashion & Aksesoris",
        "lokasi_toko": "Jakarta",
        "harga": 0,
        "diskon": 10,
        "rating": 4.8,
        "jumlah_ulasan": 20,
    }
    response = client.post("/api/simulate", json=payload)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"

    payload["harga"] = 100000
    payload["kategori"] = "Kategori Palsu"
    response = client.post("/api/simulate", json=payload)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_CHOICE"


def test_simulate_returns_prediction(client, monkeypatch):
    monkeypatch.setattr(
        inference,
        "predict",
        lambda payload: {
            "prob_laris": 0.87,
            "prediksi": 1,
            "rekomendasi_aksi": MONITOR_ACTION,
            "prioritas_aksi": "Normal",
        },
    )
    response = client.post(
        "/api/simulate",
        json={
            "nama_produk": "Sepatu Baru",
            "kategori": "Fashion & Aksesoris",
            "lokasi_toko": "Jakarta",
            "harga": 100000,
            "diskon": 10,
            "rating": 4.8,
            "jumlah_ulasan": 20,
        },
    )
    assert response.status_code == 200
    assert response.json()["prob_laris"] == 0.87


def test_non_simulation_endpoints_do_not_create_spark_session(client):
    for path in ("/health", "/api/meta", "/api/summary", "/api/products"):
        assert client.get(path).status_code == 200
    assert inference._spark_session is None


def test_summary_reuses_cached_frame(tmp_path, monkeypatch):
    data_dir = _write_artifacts(tmp_path)
    monkeypatch.setenv("DATA_DIR", str(data_dir))
    monkeypatch.setenv("MODEL_DIR", str(tmp_path / "models"))
    data_store.reset()

    real_read_parquet = pd.read_parquet
    calls = []

    def counting_read_parquet(*args, **kwargs):
        calls.append(args[0])
        return real_read_parquet(*args, **kwargs)

    monkeypatch.setattr(pd, "read_parquet", counting_read_parquet)
    with TestClient(main.app) as test_client:
        first = test_client.get("/api/summary").json()
        filtered = test_client.get("/api/summary?lokasi=Jakarta").json()

    assert len(calls) == 1
    assert first["kpis"]["total_produk"] == 3
    assert filtered["kpis"]["total_produk"] == 1
    data_store.reset()
