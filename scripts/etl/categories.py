"""Keyword-based product categorization for Tokopedia listing names."""

from __future__ import annotations

import re

CATEGORY_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "Elektronik & Gadget",
        re.compile(
            r"\b(laptop|hp|smartphone|handphone|kamera|tv|televisi|headphone|"
            r"headset|earphone|charger|gadget|elektronik|tablet|mouse|keyboard|"
            r"printer|speaker|powerbank)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "Makanan & Hewan",
        re.compile(
            r"\b(makanan|dog\s*food|cat\s*food|raw\s*food|daging|ayam|sosis|"
            r"pakan|minuman|kopi|teh|camilan|makan\s*anjing|makan\s*kucing)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "Fashion & Aksesoris",
        re.compile(
            r"\b(kemeja|baju|kaos|jaket|sepatu|tas|celana|dress|aksesoris|"
            r"jam\s*tangan|topi|sandal|hoodie|sweater|sarung\s*tangan)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "Rumah Tangga & Furnitur",
        re.compile(
            r"\b(meja|kursi|sofa|lemari|kasur|dapur|perkakas|furnitur|home|"
            r"decor|dekorasi|tempat\s*tidur|rak|notebook|alat\s*rumah)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "Kesehatan & Kecantikan",
        re.compile(
            r"\b(skincare|serum|krim|sabun|shampoo|kosmetik|makeup|vitamin|"
            r"kesehatan|lotion|lipstik|masker|parfum|obat|perawatan)\b",
            re.IGNORECASE,
        ),
    ),
)

CATEGORIES: tuple[str, ...] = tuple(name for name, _ in CATEGORY_PATTERNS) + ("Lainnya",)


def categorize_product(name: str | None) -> str:
    """Return one of the six agreed product categories for a listing name."""
    if not name:
        return "Lainnya"
    text = str(name)
    for category, pattern in CATEGORY_PATTERNS:
        if pattern.search(text):
            return category
    return "Lainnya"
