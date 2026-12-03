"""FastAPI application for Tahap 2 (interactive dashboard service)."""

from __future__ import annotations

import os
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.services import data_store
from scripts.etl.runtime import configure_spark_env

PROJECT_ROOT = Path(os.getenv("PROJECT_ROOT", str(Path(__file__).resolve().parents[2])))
configure_spark_env(PROJECT_ROOT)


def _artifact_paths() -> tuple[Path, Path]:
    data_dir = Path(os.getenv("DATA_DIR", str(PROJECT_ROOT / "data")))
    model_dir = Path(os.getenv("MODEL_DIR", str(PROJECT_ROOT / "models" / "best_seller_model")))
    return data_dir, model_dir


@asynccontextmanager
async def lifespan(app: FastAPI):
    data_dir, model_dir = _artifact_paths()
    data_store.load_data(data_dir, model_dir)
    yield
    data_store.reset()


app = FastAPI(
    title="Tokopedia Prescriptive Analytics API",
    version="1.0.0",
    description="Kelompok 6 — Proyek Big Data & Analitik, UIN Salatiga",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def _envelope(
    request: Request, code: str, message: str, details: Any = None
) -> dict:
    return {
        "error": {
            "code": code,
            "message": message,
            "details": details,
            "requestId": getattr(request.state, "request_id", None),
        }
    }


@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = request.headers.get("x-request-id", str(uuid.uuid4()))
    request.state.request_id = request_id
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    details = [
        {
            "loc": list(error.get("loc", [])),
            "msg": error.get("msg", ""),
            "type": error.get("type", ""),
        }
        for error in exc.errors()
    ]
    return JSONResponse(
        status_code=422,
        content=_envelope(request, "VALIDATION_ERROR", "Input tidak valid.", details),
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    detail = exc.detail
    if isinstance(detail, dict):
        code = str(detail.get("code", "HTTP_ERROR"))
        message = str(detail.get("message", "Permintaan gagal."))
        details = detail.get("details")
    else:
        code = "HTTP_ERROR" if exc.status_code < 500 else "SERVER_ERROR"
        message = str(detail)
        details = None
    return JSONResponse(
        status_code=exc.status_code,
        content=_envelope(request, code, message, details),
    )


@app.exception_handler(Exception)
async def unexpected_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content=_envelope(
            request,
            "INTERNAL_ERROR",
            "Terjadi kesalahan internal.",
            {"type": type(exc).__name__},
        ),
    )


from app.api.routes import health, meta, products, simulate, summary  # noqa: E402

app.include_router(meta.router)
app.include_router(summary.router)
app.include_router(products.router)
app.include_router(simulate.router)
app.include_router(health.router)
