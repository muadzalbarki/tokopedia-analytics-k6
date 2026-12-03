"""Test bootstrap: make the bundled Java/Python toolchains visible to PySpark."""

from __future__ import annotations

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from scripts.etl.runtime import configure_spark_env  # noqa: E402

configure_spark_env(PROJECT_ROOT)
