"""Ordered prescriptive business rules for listing recommendations."""

from __future__ import annotations

HIGH_MARGIN_ACTION = "Pertahankan Harga Normal (Jaga Margin) & Jadikan Produk Unggulan"
TRIM_DISCOUNT_ACTION = "Kurangi Diskon Bertahap 5%-10% untuk Optimasi Profit"
FLASH_SALE_ACTION = "Berikan Promo Diskon 15%-20% / Ikutkan Flash Sale"
QUALITY_CHECK_ACTION = "Evaluasi Kualitas Produk, Foto & Deskripsi Sebelum Iklan"
MONITOR_ACTION = "Pertahankan Performa & Pantau Kompetitor Berkala"


def prescribe(prob: float, diskon: float, rating: float) -> tuple[str, str]:
    """Return ``(Rekomendasi_Aksi, Prioritas_Aksi)`` using the agreed five rules."""
    probability = float(prob)
    discount = float(diskon)
    product_rating = float(rating)

    if probability >= 0.75 and discount == 0:
        return HIGH_MARGIN_ACTION, "Tinggi"
    if probability >= 0.75 and discount > 20:
        return TRIM_DISCOUNT_ACTION, "Tinggi"
    if probability < 0.45 and product_rating >= 4.7 and discount < 10:
        return FLASH_SALE_ACTION, "Sedang"
    if probability < 0.45 and product_rating < 4.2:
        return QUALITY_CHECK_ACTION, "Kritis"
    return MONITOR_ACTION, "Normal"
