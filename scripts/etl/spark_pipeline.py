"""Offline Spark ETL + ML pipeline for the Tokopedia listing dataset.

This module is intentionally the only place where a model is fitted. The web
application consumes the artifacts produced here and never trains a model.
"""

from __future__ import annotations

import json
from pathlib import Path

from pyspark.ml import Pipeline
from pyspark.ml.classification import RandomForestClassifier
from pyspark.ml.evaluation import BinaryClassificationEvaluator
from pyspark.ml.feature import OneHotEncoder, StringIndexer, VectorAssembler
from pyspark.sql import DataFrame, SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import DoubleType, IntegerType, StringType

from .categories import categorize_product
from .features import harga_asli, rasio_ulasan
from .parsing import normalize_location, parse_count, parse_rating
from .prescriptive import prescribe

RAW_COLUMNS = [
    "Nama Produk",
    "Nama Toko",
    "Lokasi Toko",
    "Terjual",
    "Jumlah Ulasan",
    "Rating",
    "Harga (IDR)",
    "Diskon (%)",
    "Produk URL",
]

OUTPUT_COLUMNS = [
    "Nama Produk",
    "Nama Toko",
    "Lokasi Toko",
    "Lokasi_Toko_Model",
    "Terjual",
    "Terjual_Num",
    "Jumlah Ulasan",
    "Jumlah_Ulasan_Num",
    "Rating",
    "Harga (IDR)",
    "Diskon (%)",
    "Harga_Asli",
    "Estimasi_Omzet",
    "Rasio_Ulasan",
    "Kategori_Produk",
    "Is_Best_Seller",
    "Prob_Laris",
    "Rekomendasi_Aksi",
    "Prioritas_Aksi",
    "Produk URL",
]


def _create_spark() -> SparkSession:
    return (
        SparkSession.builder.master("local[2]")
        .appName("TokopediaETLML")
        .config("spark.ui.enabled", "false")
        .config("spark.sql.shuffle.partitions", "8")
        .config("spark.sql.session.timeZone", "UTC")
        .getOrCreate()
    )


def _clean_text(value: str | None, default: str) -> str:
    if value is None:
        return default
    text = str(value).strip()
    if not text or text.lower() in {"nan", "none", "null", "-"}:
        return default
    return text


def _parse_price(value: str | None) -> float:
    return float(parse_count(value))


def _recommendation(prob: float, diskon: float, rating: float) -> str:
    return prescribe(prob, diskon, rating)[0]


def _priority(prob: float, diskon: float, rating: float) -> str:
    return prescribe(prob, diskon, rating)[1]


def _score_probability(vector) -> float:
    if vector is None or len(vector) < 2:
        return 0.0
    return float(vector[1])


def _read_and_clean(spark: SparkSession, input_csv: str) -> DataFrame:
    frame = (
        spark.read.option("header", "true")
        .option("inferSchema", "false")
        .option("mode", "PERMISSIVE")
        .csv(str(input_csv))
    )

    for column in RAW_COLUMNS:
        if column not in frame.columns:
            frame = frame.withColumn(column, F.lit(None).cast("string"))
    frame = frame.select(*(F.col(column).cast("string").alias(column) for column in RAW_COLUMNS))

    frame = frame.dropDuplicates().dropDuplicates(["Produk URL"])

    price_udf = F.udf(_parse_price, DoubleType())
    frame = frame.withColumn("Harga (IDR)", price_udf(F.col("Harga (IDR)")))
    frame = frame.filter(F.col("Harga (IDR)").isNotNull() & (F.col("Harga (IDR)") > 0))

    text_udf = F.udf(_clean_text, StringType())
    location_udf = F.udf(normalize_location, StringType())
    frame = (
        frame.withColumn("Nama Produk", text_udf(F.col("Nama Produk"), F.lit("Unknown Product")))
        .withColumn("Nama Toko", text_udf(F.col("Nama Toko"), F.lit("Unknown Store")))
        .withColumn("Lokasi Toko", location_udf(F.col("Lokasi Toko")))
        .withColumn("Terjual", text_udf(F.col("Terjual"), F.lit("0")))
        .withColumn("Jumlah Ulasan", text_udf(F.col("Jumlah Ulasan"), F.lit("0")))
        .withColumn("Produk URL", text_udf(F.col("Produk URL"), F.lit("")))
    )
    return frame


def _add_features(frame: DataFrame) -> DataFrame:
    count_udf = F.udf(parse_count, IntegerType())
    rating_udf = F.udf(parse_rating, DoubleType())
    category_udf = F.udf(categorize_product, StringType())
    original_price_udf = F.udf(harga_asli, DoubleType())
    review_ratio_udf = F.udf(rasio_ulasan, DoubleType())

    return (
        frame.withColumn("Terjual_Num", count_udf(F.col("Terjual")))
        .withColumn("Jumlah_Ulasan_Num", count_udf(F.col("Jumlah Ulasan")))
        .withColumn("Rating", rating_udf(F.col("Rating")))
        .withColumn("Diskon (%)", rating_udf(F.col("Diskon (%)")))
        .withColumn("Harga_Asli", original_price_udf(F.col("Harga (IDR)"), F.col("Diskon (%)")))
        .withColumn("Estimasi_Omzet", F.col("Harga (IDR)") * F.col("Terjual_Num"))
        .withColumn("Rasio_Ulasan", review_ratio_udf(F.col("Jumlah_Ulasan_Num"), F.col("Terjual_Num")))
        .withColumn("Kategori_Produk", category_udf(F.col("Nama Produk")))
        .withColumn(
            "Is_Best_Seller",
            F.when(F.col("Terjual_Num") >= 100, F.lit(1)).otherwise(F.lit(0)).cast("int"),
        )
    )


def _group_locations(frame: DataFrame) -> DataFrame:
    top_locations = [
        row["Lokasi Toko"]
        for row in (
            frame.groupBy("Lokasi Toko")
            .count()
            .orderBy(F.desc("count"), F.asc("Lokasi Toko"))
            .limit(20)
            .select("Lokasi Toko")
            .collect()
        )
    ]
    return frame.withColumn(
        "Lokasi_Toko_Model",
        F.when(F.col("Lokasi Toko").isin(top_locations), F.col("Lokasi Toko")).otherwise(F.lit("Lainnya")),
    )


def _build_pipeline():
    category_indexer = StringIndexer(
        inputCol="Kategori_Produk", outputCol="Kategori_Idx", handleInvalid="keep"
    )
    location_indexer = StringIndexer(
        inputCol="Lokasi_Toko_Model", outputCol="Lokasi_Idx", handleInvalid="keep"
    )
    category_encoder = OneHotEncoder(
        inputCols=["Kategori_Idx"], outputCols=["Kategori_OHE"], handleInvalid="keep"
    )
    location_encoder = OneHotEncoder(
        inputCols=["Lokasi_Idx"], outputCols=["Lokasi_OHE"], handleInvalid="keep"
    )
    assembler = VectorAssembler(
        inputCols=[
            "Harga (IDR)",
            "Diskon (%)",
            "Rating",
            "Jumlah_Ulasan_Num",
            "Kategori_OHE",
            "Lokasi_OHE",
        ],
        outputCol="features",
        handleInvalid="keep",
    )
    classifier = RandomForestClassifier(
        featuresCol="features",
        labelCol="Is_Best_Seller",
        numTrees=100,
        seed=42,
    )
    return Pipeline(
        stages=[
            category_indexer,
            location_indexer,
            category_encoder,
            location_encoder,
            assembler,
            classifier,
        ]
    )


def _evaluate(predictions: DataFrame) -> tuple[float, float, float]:
    if predictions.isEmpty():
        return 0.5, 0.0, 0.0

    auc = BinaryClassificationEvaluator(
        labelCol="Is_Best_Seller",
        rawPredictionCol="rawPrediction",
        metricName="areaUnderROC",
    ).evaluate(predictions)

    confusion = predictions.groupBy(
        F.col("Is_Best_Seller").alias("actual"), F.col("prediction").alias("predicted")
    ).count().collect()
    counts = {(int(row["actual"]), int(row["predicted"])): int(row["count"]) for row in confusion}
    true_positive = counts.get((1, 1), 0)
    false_positive = counts.get((0, 1), 0)
    true_negative = counts.get((0, 0), 0)
    false_negative = counts.get((1, 0), 0)
    total = sum(counts.values())
    accuracy = (true_positive + true_negative) / total if total else 0.0
    f1_denominator = 2 * true_positive + false_positive + false_negative
    f1 = (2 * true_positive / f1_denominator) if f1_denominator else 0.0
    return float(auc), float(accuracy), float(f1)


def run_pipeline(input_csv: str, output_dir: str) -> dict:
    """Run cleaning, feature engineering, RF training, scoring, and artifacts.

    ``output_dir`` is the project root; artifacts go to ``data/`` and
    ``models/best_seller_model/`` beneath it.
    """
    root = Path(output_dir)
    data_dir = root / "data"
    model_dir = root / "models" / "best_seller_model"
    data_dir.mkdir(parents=True, exist_ok=True)
    model_dir.parent.mkdir(parents=True, exist_ok=True)

    spark = _create_spark()
    try:
        frame = _add_features(_group_locations(_read_and_clean(spark, input_csv))).cache()
        row_count = frame.count()
        if row_count == 0:
            raise ValueError("Dataset kosong setelah cleaning; tidak ada data untuk dilatih.")

        train, test = frame.randomSplit([0.8, 0.2], seed=42)
        model = _build_pipeline().fit(train)
        auc, accuracy, f1 = _evaluate(model.transform(test))

        probability_udf = F.udf(_score_probability, DoubleType())
        recommendation_udf = F.udf(_recommendation, StringType())
        priority_udf = F.udf(_priority, StringType())
        scored = (
            model.transform(frame)
            .withColumn("Prob_Laris", probability_udf(F.col("probability")))
            .withColumn(
                "Rekomendasi_Aksi",
                recommendation_udf(F.col("Prob_Laris"), F.col("Diskon (%)"), F.col("Rating")),
            )
            .withColumn(
                "Prioritas_Aksi",
                priority_udf(F.col("Prob_Laris"), F.col("Diskon (%)"), F.col("Rating")),
            )
        )

        (
            scored.select(*(F.col(column) for column in OUTPUT_COLUMNS))
            .coalesce(1)
            .write.mode("overwrite")
            .parquet(str(data_dir / "processed_tokopedia.parquet"))
        )
        model.write().overwrite().save(str(model_dir))

        positive_count = frame.filter(F.col("Is_Best_Seller") == 1).count()
        metrics = {
            "auc_roc": round(auc, 6),
            "accuracy": round(accuracy, 6),
            "f1": round(f1, 6),
            "rows": row_count,
            "positive_rate": round(positive_count / row_count, 6),
            "model": "RandomForestClassifier",
            "features": ["Harga (IDR)", "Diskon (%)", "Rating", "Jumlah_Ulasan_Num", "Kategori_Produk", "Lokasi_Toko_Model"],
            "dataset_source": "https://www.kaggle.com/datasets/pandaa12/indonesia-e-commerce-dataset-tokopedia-listings",
        }
        (data_dir / "model_metrics.json").write_text(
            json.dumps(metrics, indent=2, ensure_ascii=False), encoding="utf-8"
        )
        return metrics
    finally:
        spark.stop()
