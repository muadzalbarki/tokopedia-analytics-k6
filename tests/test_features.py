import pytest

from scripts.etl.categories import categorize_product
from scripts.etl.features import harga_asli, rasio_ulasan
from scripts.etl.prescriptive import prescribe


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("Laptop ASUS ROG", "Elektronik & Gadget"),
        ("Makanan Anjing Raw Food", "Makanan & Hewan"),
        ("Kemeja Pria Katun", "Fashion & Aksesoris"),
        ("Meja Makan Kayu", "Rumah Tangga & Furnitur"),
        ("Skincare Serum Wajah", "Kesehatan & Kecantikan"),
        ("abc", "Lainnya"),
    ],
)
def test_categorize_product(name, expected):
    assert categorize_product(name) == expected


@pytest.mark.parametrize(
    ("harga", "diskon", "expected"),
    [
        (100000, 20, 125000),
        (100000, 100, 100000),
        (100000, 120, 100000),
    ],
)
def test_harga_asli_extreme_discount(harga, diskon, expected):
    assert harga_asli(harga, diskon) == expected


def test_rasio_ulasan_zero_sales():
    assert rasio_ulasan(10, 0) == 10.0


@pytest.mark.parametrize(
    ("prob", "diskon", "rating", "expected_action", "expected_priority"),
    [
        (
            0.75,
            0,
            4.5,
            "Pertahankan Harga Normal (Jaga Margin) & Jadikan Produk Unggulan",
            "Tinggi",
        ),
        (
            0.75,
            21,
            4.5,
            "Kurangi Diskon Bertahap 5%-10% untuk Optimasi Profit",
            "Tinggi",
        ),
        (
            0.44,
            9,
            4.7,
            "Berikan Promo Diskon 15%-20% / Ikutkan Flash Sale",
            "Sedang",
        ),
        (
            0.44,
            0,
            4.1,
            "Evaluasi Kualitas Produk, Foto & Deskripsi Sebelum Iklan",
            "Kritis",
        ),
        (0.6, 0, 4.5, "Pertahankan Performa & Pantau Kompetitor Berkala", "Normal"),
    ],
)
def test_prescribe_boundaries(prob, diskon, rating, expected_action, expected_priority):
    assert prescribe(prob, diskon, rating) == (expected_action, expected_priority)
