import pytest

from scripts.etl.parsing import normalize_location, parse_count, parse_rating


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("1rb+ terjual", 1000),
        ("4 rb+ Terjual", 4000),
        ("26 terjual", 26),
        ("1.2rb ulasan", 1200),
        ("1,4rb", 1400),
        ("1.000+ terjual", 1000),
        (None, 0),
        ("", 0),
    ],
)
def test_parse_count_variants(value, expected):
    assert parse_count(value) == expected


def test_parse_rating():
    assert parse_rating("4.9") == 4.9


def test_normalize_location_missing():
    assert normalize_location(None) == "Unknown"
