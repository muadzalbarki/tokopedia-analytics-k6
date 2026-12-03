"""Derived numeric features shared by the Spark pipeline and API layer."""

from __future__ import annotations


def harga_asli(harga: float, diskon: float) -> float:
    """Reconstruct the pre-discount price, guarding against invalid discounts."""
    try:
        price = float(harga)
        discount = float(diskon)
    except (TypeError, ValueError):
        return 0.0
    if discount < 0 or discount >= 100:
        return price
    return price / (1 - discount / 100.0)


def rasio_ulasan(ulasan: int, terjual: int) -> float:
    """Return reviews per sale, with a Laplace-style denominator of ``+1``."""
    try:
        review_count = float(ulasan)
        sold_count = float(terjual)
    except (TypeError, ValueError):
        return 0.0
    return review_count / (sold_count + 1)
