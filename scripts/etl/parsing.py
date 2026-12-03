"""Parsing helpers for mixed-format Tokopedia listing counts and ratings."""

from __future__ import annotations

import re

_NUMBER_RE = re.compile(r"(\d+(?:\.\d+)?)")
_THOUSANDS_DOT_RE = re.compile(r"(?<=\d)\.(?=\d{3}(?!\d))")
_UNIT_RE = re.compile(r"(rb|ribu|k|jt|juta)", re.IGNORECASE)


def _normalize_decimal(value: str | None) -> str:
    """Normalize Indonesian numeric separators before extracting a number."""
    if value is None:
        return ""
    text = str(value).strip().lower()
    text = _THOUSANDS_DOT_RE.sub("", text)
    return text.replace(",", ".")


def parse_count(value: str | None) -> int:
    """Convert strings such as ``"1rb+ terjual"`` or ``"1.000+"`` to integers.

    Returns ``0`` for missing, empty, or unparseable values.
    """
    text = _normalize_decimal(value)
    match = _NUMBER_RE.search(text)
    if not match:
        return 0

    number = float(match.group(1))
    unit_match = _UNIT_RE.search(text, match.end())
    unit = unit_match.group(1).lower() if unit_match else ""
    if unit in {"jt", "juta"}:
        number *= 1_000_000
    elif unit:
        number *= 1_000
    return int(round(number))


def parse_rating(value: str | None) -> float:
    """Convert a rating string to ``float``, returning ``0.0`` when invalid."""
    match = _NUMBER_RE.search(_normalize_decimal(value))
    return float(match.group(1)) if match else 0.0


def normalize_location(value: str | None) -> str:
    """Return a clean location label, using ``Unknown`` for missing values."""
    if value is None:
        return "Unknown"
    text = str(value).strip()
    if not text or text.lower() in {"nan", "none", "null", "unknown", "-"}:
        return "Unknown"
    return text
