"""Entry point for Tahap 1: offline PySpark ETL + ML pipeline.

Usage:
    JAVA_HOME=.tools/jdk17 SPARK_LOCAL_IP=127.0.0.1 \
        .venv/bin/python scripts/01_etl_ml_pipeline.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from scripts.etl.runtime import configure_spark_env  # noqa: E402

configure_spark_env(PROJECT_ROOT)

from scripts.etl.spark_pipeline import run_pipeline  # noqa: E402


def main() -> None:
    input_csv = PROJECT_ROOT / "data" / "raw" / "produk_tokopedia.csv"
    metrics = run_pipeline(str(input_csv), str(PROJECT_ROOT))
    print(json.dumps(metrics, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
