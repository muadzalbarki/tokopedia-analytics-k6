import json

import pandas as pd

from scripts.etl.categories import CATEGORIES
from scripts.etl.spark_pipeline import run_pipeline
from tests.fixtures import write_fixture_csv


def test_cleaning_rules_on_fixture(tmp_path):
    csv_path = write_fixture_csv(tmp_path / "fixture.csv")
    out_dir = tmp_path / "project"

    metrics = run_pipeline(str(csv_path), str(out_dir))

    parquet_path = out_dir / "data" / "processed_tokopedia.parquet"
    metrics_path = out_dir / "data" / "model_metrics.json"
    model_path = out_dir / "models" / "best_seller_model"
    assert parquet_path.exists()
    assert metrics_path.exists()
    assert model_path.exists()

    df = pd.read_parquet(parquet_path)
    assert len(df) == 10
    assert df["Produk URL"].is_unique
    assert (df["Harga (IDR)"] > 0).all()
    assert "Unknown Store" in set(df["Nama Toko"])
    assert "Unknown" in set(df["Lokasi Toko"])

    by_name = df.set_index("Nama Produk")
    assert int(by_name.loc["P2 Laptop", "Terjual_Num"]) == 1000
    assert int(by_name.loc["P2 Laptop", "Jumlah_Ulasan_Num"]) == 1200
    assert int(by_name.loc["P3 Meja", "Terjual_Num"]) == 1400
    assert int(by_name.loc["P7 HP", "Terjual_Num"]) == 1000
    assert int(by_name.loc["P8 Dog Food", "Terjual_Num"]) == 4000
    assert int(by_name.loc["P6 Serum", "Terjual_Num"]) == 0
    assert int(by_name.loc["P6 Serum", "Jumlah_Ulasan_Num"]) == 0

    assert set(df["Kategori_Produk"]).issubset(set(CATEGORIES))
    assert df["Prob_Laris"].between(0.0, 1.0).all()
    assert df["Rekomendasi_Aksi"].notna().all()

    recorded = json.loads(metrics_path.read_text(encoding="utf-8"))
    assert set(["auc_roc", "accuracy", "f1", "rows", "positive_rate"]).issubset(recorded)
    assert recorded["rows"] == 10
    assert metrics == recorded
