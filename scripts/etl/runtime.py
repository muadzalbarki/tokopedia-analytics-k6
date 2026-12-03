"""Shared environment bootstrap for every PySpark entry point."""

from __future__ import annotations

import os
from pathlib import Path


def configure_spark_env(project_root: Path | str) -> None:
    """Point Spark at the bundled Java 17 and Python 3.12 interpreters."""
    root = Path(project_root)
    bundled_jdk = root / ".tools" / "jdk17"
    venv_python = root / ".venv" / "bin" / "python"

    if bundled_jdk.exists():
        os.environ.setdefault("JAVA_HOME", str(bundled_jdk))
    if venv_python.exists():
        os.environ.setdefault("PYSPARK_PYTHON", str(venv_python))
        os.environ.setdefault("PYSPARK_DRIVER_PYTHON", str(venv_python))
    os.environ.setdefault("SPARK_LOCAL_IP", "127.0.0.1")
