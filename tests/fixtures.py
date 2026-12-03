"""Small deterministic CSV fixture covering every required cleaning case."""

from __future__ import annotations

import csv
from pathlib import Path

COLUMNS = [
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

ROWS = [
    ["P1 Kemeja", "Toko A", "Jakarta", "26 terjual", "5 ulasan", "4.9", "100000", "0", "http://x/1"],
    ["P2 Laptop", "Toko B", "Bandung", "1rb+ terjual", "1.2rb ulasan", "4.8", "50000", "10", "http://x/2"],
    ["P3 Meja", "Toko C", "Surabaya", "1,4rb", "0", "4.7", "75000", "25", "http://x/3"],
    ["P4 Jaket duplicate URL", "Toko A", "Jakarta", "26 terjual", "5 ulasan", "4.9", "100000", "0", "http://x/1"],
    ["P5 Sepatu", "Toko D", "Medan", "0", "0", "4.0", "30000", "0", "http://x/5"],
    ["P5 Sepatu", "Toko D", "Medan", "0", "0", "4.0", "30000", "0", "http://x/5"],
    ["P6 Serum", "", "", "", "", "4.5", "20000", "0", "http://x/7"],
    ["P7 HP", "Toko E", "Jakarta", "1.000+ terjual", "12 ulasan", "4.6", "120000", "30", "http://x/8"],
    ["P8 Dog Food", "Toko F", "Bandung", "4 rb+ Terjual", "20 ulasan", "4.9", "90000", "0", "http://x/9"],
    ["P9 Baju", "Toko G", "Surabaya", "99 terjual", "2 ulasan", "3.9", "15000", "5", "http://x/10"],
    ["P10 Sosis", "Toko H", "Medan", "100 terjual", "10 ulasan", "4.2", "25000", "15", "http://x/11"],
    ["P11 Kamera", "Toko I", "Jakarta", "1rb+ terjual", "50 ulasan", "4.8", "60000", "0", "http://x/12"],
    ["P12 Kopi", "Toko J", "Jakarta", "500 terjual", "10 ulasan", "4.5", "0", "0", "http://x/13"],
]


def write_fixture_csv(path: Path) -> Path:
    """Write the fixture CSV and return its path."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(COLUMNS)
        writer.writerows(ROWS)
    return path
