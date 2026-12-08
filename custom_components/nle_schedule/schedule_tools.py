"""Pure helpers for the read-only schedule services.

No Home Assistant imports, so these can be tested on their own.

Nothing here sends anything: ``build_put_body`` only produces the exact bytes a
schedule PUT would carry, so callers can compare them with what GET returned.
"""

from __future__ import annotations

import hashlib
import json
from typing import Any

# The PUT body the hosted API documents: {"schedule": {...}}.
PUT_WRAPPER_KEY = "schedule"


def build_put_body(schedule: Any) -> bytes:
    """Return the exact bytes a PUT of ``schedule`` would send.

    Serialized the way aiohttp's ``json=`` argument does it (``json.dumps``
    with default settings), so this is what would go on the wire.
    """
    return json.dumps({PUT_WRAPPER_KEY: schedule}).encode("utf-8")


def strict_diff(a: Any, b: Any, path: str = "$") -> list[str]:
    """List every difference between two parsed JSON values.

    Stricter than ``==``: ``22`` vs ``22.0`` and ``True`` vs ``1`` count as
    differences, and so does a different key order.
    """
    if type(a) is not type(b):
        return [f"{path}: type {type(a).__name__} != {type(b).__name__}"]
    if isinstance(a, dict):
        diffs: list[str] = []
        if list(a.keys()) != list(b.keys()):
            if set(a.keys()) == set(b.keys()):
                diffs.append(f"{path}: same keys, different order")
            else:
                for key in a.keys() - b.keys():
                    diffs.append(f"{path}.{key}: missing on right")
                for key in b.keys() - a.keys():
                    diffs.append(f"{path}.{key}: missing on left")
        for key in a.keys() & b.keys():
            diffs.extend(strict_diff(a[key], b[key], f"{path}.{key}"))
        return sorted(diffs)
    if isinstance(a, list):
        if len(a) != len(b):
            return [f"{path}: length {len(a)} != {len(b)}"]
        diffs = []
        for i, (x, y) in enumerate(zip(a, b)):
            diffs.extend(strict_diff(x, y, f"{path}[{i}]"))
        return diffs
    if a != b:
        return [f"{path}: {a!r} != {b!r}"]
    return []


def sha256_json(value: Any) -> str:
    """Hash of the canonical form, for comparing captures across runs."""
    canonical = json.dumps(value, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def preview_roundtrip(current: Any, proposed: Any) -> dict[str, Any]:
    """Compare a fetched schedule with what a PUT of ``proposed`` would carry.

    ``proposed`` goes through the real serializer and is parsed back, so the
    comparison sees the actual wire content, not the in-memory object.
    """
    body = build_put_body(proposed)
    on_wire = json.loads(body)[PUT_WRAPPER_KEY]
    diffs = strict_diff(current, on_wire)
    return {
        "identical": not diffs,
        "differences": diffs,
        "current_sha256": sha256_json(current),
        "would_send_sha256": sha256_json(on_wire),
        "would_send_bytes": len(body),
        "would_send_body": body.decode("utf-8"),
    }


# --- Weekly timeline -------------------------------------------------------
#
# A schedule's ``days`` maps a day key ("0".."6") to its entries, either as a
# dict keyed "0","1",... (device-native) or as a list. Each entry has ``time``
# (seconds since local midnight), ``type`` and ``temp`` (or temp-min/temp-max
# for RANGE). "continuation" entries are filler the device adds at 00:00 to
# carry the previous day's setpoint over midnight, so they start no new period.
#
# Which weekday "0" means is disputed in NLE's docs (Sunday vs Monday), so it
# is a parameter here and an option in the integration.

WEEK_START_MONDAY = "monday"
WEEK_START_SUNDAY = "sunday"
SECONDS_PER_DAY = 86400


def day_key_for_weekday(weekday: int, week_start: str) -> str:
    """Map Python's weekday (Monday=0) to the schedule's day key."""
    if week_start == WEEK_START_SUNDAY:
        return str((weekday + 1) % 7)
    return str(weekday)


def _entries(day: Any) -> list[dict[str, Any]]:
    if isinstance(day, dict):
        return [day[k] for k in sorted(day, key=int)]
    if isinstance(day, list):
        return list(day)
    return []


def weekly_setpoints(schedule: dict[str, Any], week_start: str) -> list[dict[str, Any]]:
    """Return the real setpoints as offsets from Monday 00:00, sorted.

    Each item: ``offset`` (seconds from Monday 00:00), ``type``, ``temp``,
    ``temp_min``, ``temp_max``.
    """
    days = schedule.get("days") or {}
    points: list[dict[str, Any]] = []
    for weekday in range(7):
        for entry in _entries(days.get(day_key_for_weekday(weekday, week_start))):
            if entry.get("entry_type") == "continuation":
                continue
            points.append(
                {
                    "offset": weekday * SECONDS_PER_DAY + int(entry["time"]),
                    "type": entry.get("type"),
                    "temp": entry.get("temp"),
                    "temp_min": entry.get("temp-min"),
                    "temp_max": entry.get("temp-max"),
                }
            )
    return sorted(points, key=lambda p: p["offset"])


def display_temp(value: float) -> float:
    """Round to the 0.5 °C step the thermostat (and HA climate entity) shows.

    Round-half-to-even, which matched the device on live data (20.75 -> 21,
    19.25 -> 19). The raw value is still exposed wherever exactness matters.
    """
    return round(value * 2) / 2


def describe(point: dict[str, Any]) -> str:
    """Short human label at display precision, e.g. '19.5 °C' or '18–24 °C'."""
    if point.get("type") == "RANGE":
        return f"{display_temp(point['temp_min']):g}–{display_temp(point['temp_max']):g} °C"
    return f"{display_temp(point['temp']):g} °C"
