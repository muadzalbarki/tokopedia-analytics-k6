import os
from pathlib import Path

from scripts.etl.runtime import configure_spark_env


def test_configure_spark_env_points_worker_and_driver_to_bundled_python(tmp_path, monkeypatch):
    for key in ("JAVA_HOME", "PYSPARK_PYTHON", "PYSPARK_DRIVER_PYTHON", "SPARK_LOCAL_IP"):
        monkeypatch.delenv(key, raising=False)

    jdk = tmp_path / ".tools" / "jdk17"
    python = tmp_path / ".venv" / "bin" / "python"
    jdk.mkdir(parents=True)
    python.parent.mkdir(parents=True)
    python.touch()

    configure_spark_env(tmp_path)

    assert os.environ["JAVA_HOME"] == str(jdk)
    assert os.environ["PYSPARK_PYTHON"] == str(python)
    assert os.environ["PYSPARK_DRIVER_PYTHON"] == str(python)
    assert os.environ["SPARK_LOCAL_IP"] == "127.0.0.1"
