"""The integration ships its own icons (HA 2026.3+ reads custom_components/<domain>/brand/)."""

import struct
from pathlib import Path

import pytest

BRAND = Path(__file__).parent.parent / "custom_components" / "nle_schedule" / "brand"


@pytest.mark.parametrize(
    ("name", "size"),
    [(f"{dark}{kind}{x2}.png", 512 if x2 else 256) for dark in ("", "dark_") for kind in ("icon", "logo") for x2 in ("", "@2x")],
)
def test_brand_image(name: str, size: int) -> None:
    data = (BRAND / name).read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    assert struct.unpack(">II", data[16:24]) == (size, size)
