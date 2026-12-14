"""Pure helpers for the schedule services.

No Home Assistant imports, so these can be tested on their own.

Nothing here sends anything (writes live in ``writer.py``): ``build_put_body`` only produces the exact bytes a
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
# Which weekday "0" means (``day_zero``) is a fact about the API's data. NLE's
# docs disagree, live data says Monday, so Monday is the default. It is kept
# apart from the display order (first day of the week on screen), which never
# changes a day key.

MONDAY = "monday"
SUNDAY = "sunday"
WEEKDAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
SECONDS_PER_DAY = 86400


def day_key_for_weekday(weekday: int, day_zero: str) -> str:
    """Map Python's weekday (Monday=0) to the schedule's day key."""
    if day_zero == SUNDAY:
        return str((weekday + 1) % 7)
    return str(weekday)


def day_key_names(day_zero: str) -> dict[str, str]:
    """``{"0": "monday", ...}``: which weekday each API day key holds."""
    return {day_key_for_weekday(w, day_zero): WEEKDAYS[w] for w in range(7)}


def display_order(day_zero: str, first_day: str) -> list[str]:
    """Day keys in on-screen order. ``first_day`` reorders; it never remaps."""
    start = WEEKDAYS.index(first_day) if first_day in WEEKDAYS else 0
    return [day_key_for_weekday((start + i) % 7, day_zero) for i in range(7)]


def _entries(day: Any) -> list[dict[str, Any]]:
    if isinstance(day, dict):
        return [day[k] for k in sorted(day, key=int)]
    if isinstance(day, list):
        return list(day)
    return []


def weekly_setpoints(schedule: dict[str, Any], day_zero: str) -> list[dict[str, Any]]:
    """Return the real setpoints as offsets from Monday 00:00, sorted.

    Each item: ``offset`` (seconds from Monday 00:00), ``type``, ``temp``,
    ``temp_min``, ``temp_max``.
    """
    days = schedule.get("days") or {}
    points: list[dict[str, Any]] = []
    for weekday in range(7):
        for entry in _entries(days.get(day_key_for_weekday(weekday, day_zero))):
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


# ---------------------------------------------------------------------------
# Edits (mirrors frontend/src/model.ts; this side is authoritative).
#
# The card sends a list of edit ops, not a whole schedule. They are applied on
# top of the raw schedule fetched here, so entries the ops don't target are the
# exact objects the API returned and serialize byte-identically (no float/int
# drift from a browser round trip).
# ---------------------------------------------------------------------------

DAY_SECONDS = 86400
TIME_STEP = 900
TEMP_STEP = 0.5
TEMP_MIN = 9.0
TEMP_MAX = 32.0


class EditError(ValueError):
    """An edit op is invalid against the current schedule."""


def _is_setpoint(entry: Any) -> bool:
    return isinstance(entry, dict) and entry.get("entry_type") != "continuation"


def _snap_temp(value: float) -> float:
    return min(TEMP_MAX, max(TEMP_MIN, round(float(value) / TEMP_STEP) * TEMP_STEP))


def _day_setpoints(day: dict) -> list[tuple[str, dict]]:
    return sorted(((k, e) for k, e in day.items() if _is_setpoint(e)), key=lambda kv: kv[1]["time"])


def _validate_day(day: dict) -> None:
    seen: set[int] = set()
    for key, entry in day.items():
        if not _is_setpoint(entry):
            continue
        t = entry.get("time")
        if not isinstance(t, int) or t % TIME_STEP or not 0 <= t < DAY_SECONDS:
            raise EditError(f"entry {key}: time {t!r} is not a 15-minute step within the day")
        if t in seen:
            raise EditError(f"entry {key}: duplicate time {t}")
        seen.add(t)


def _check_time(value: Any) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value % TIME_STEP or not 0 <= value < DAY_SECONDS:
        raise EditError(f"time {value!r} must be a 15-minute step in [0, 86400)")
    return value


def apply_edit(schedule: dict, op: dict, touch: dict) -> dict:
    """Return a new schedule with one op applied; untouched days/entries are the same objects."""
    days = schedule.get("days")
    day_key = op.get("day")
    if not isinstance(days, dict) or day_key not in {str(d) for d in range(7)} or day_key not in days:
        raise EditError(f"unknown day {day_key!r}")
    day = days[day_key]
    kind = op.get("op")
    if kind == "add":
        time = _check_time(op.get("time"))
        if any(e["time"] == time for _, e in _day_setpoints(day)):
            raise EditError(f"a setpoint already exists at {time}")
        numeric = [int(k) for k in day if str(k).lstrip("-").isdigit()]
        key = str(max(numeric) + 1 if numeric else 0)
        mode = "COOL" if schedule.get("schedule_mode") == "COOL" else "HEAT"
        new_day = {**day, key: {"entry_type": "setpoint", "temp": _snap_temp(op["temp"]), "time": time, "type": mode, **touch}}
    elif kind in ("set_temp", "move", "delete"):
        key = op.get("key")
        entry = day.get(key)
        if entry is None:
            raise EditError(f"no entry {key!r} on day {day_key}")
        if not _is_setpoint(entry):
            raise EditError("continuation entries cannot be edited")
        if kind == "delete":
            new_day = {k: v for k, v in day.items() if k != key}
        elif kind == "move":
            time = _check_time(op.get("time"))
            sps = _day_setpoints(day)
            i = next(n for n, (k, _) in enumerate(sps) if k == key)
            lo = sps[i - 1][1]["time"] + TIME_STEP if i > 0 else 0
            hi = sps[i + 1][1]["time"] - TIME_STEP if i < len(sps) - 1 else DAY_SECONDS - TIME_STEP
            if not lo <= time <= hi:
                raise EditError(f"time must stay between {lo} and {hi}")
            new_day = {**day, key: {**entry, "time": time, **touch}}
        else:
            if entry.get("type") == "RANGE":
                raise EditError("editing RANGE setpoints is not supported yet")
            new_day = {**day, key: {**entry, "temp": _snap_temp(op["temp"]), **touch}}
    else:
        raise EditError(f"unknown op {kind!r}")
    _validate_day(new_day)
    return {**schedule, "days": {**days, day_key: new_day}}


def apply_edits(schedule: dict, ops: list[dict], touch: dict) -> dict:
    for index, op in enumerate(ops):
        try:
            schedule = apply_edit(schedule, op, touch)
        except (KeyError, TypeError, StopIteration) as err:
            raise EditError(f"edit {index}: malformed op") from err
        except EditError as err:
            raise EditError(f"edit {index}: {err}") from err
    return schedule


TEMP_FIELDS = ("temp", "temp-min", "temp-max")


def precision_warnings(before: dict, after: dict) -> list[str]:
    """Temperature changes that look like accidents, not edits.

    For whole-schedule input, where nothing says which entries the caller
    meant to change. Flags a temperature whose value is equal but whose JSON
    type changed (18 vs 18.0), and one whose raw value changed while its
    0.5 °C label stayed the same (a request rebuilt from displayed labels).
    Either would silently rewrite an entry on the device.
    """
    out: list[str] = []
    days_a, days_b = before.get("days") or {}, after.get("days") or {}
    if not isinstance(days_a, dict) or not isinstance(days_b, dict):
        return out
    for d in sorted(set(days_a) & set(days_b), key=str):
        a_day, b_day = days_a[d], days_b[d]
        if not isinstance(a_day, dict) or not isinstance(b_day, dict):
            continue
        for k in sorted(set(a_day) & set(b_day), key=str):
            a, b = a_day[k], b_day[k]
            if not isinstance(a, dict) or not isinstance(b, dict):
                continue
            for field in TEMP_FIELDS:
                x, y = a.get(field), b.get(field)
                if not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in (x, y)):
                    continue
                if not strict_diff(x, y):
                    continue
                if x == y:
                    out.append(f"{d}/{k} {field}: {x!r} -> {y!r} (same value, JSON type changed)")
                elif display_temp(x) == display_temp(y):
                    out.append(f"{d}/{k} {field}: {x!r} -> {y!r} (same {display_temp(x):g} °C label, raw value changed)")
    return out


def write_problems(current: Any, proposed: Any) -> list[str]:
    """Reasons a proposed whole schedule must not be written (empty = writable).

    Same day keys as now, every day valid (15-minute steps, no duplicates),
    and ``schedule_mode`` unchanged (the device ignores a mismatched schedule).
    """
    if not isinstance(proposed, dict) or not isinstance(proposed.get("days"), dict):
        return ["the schedule must be an object with a 'days' object"]
    problems: list[str] = []
    days = proposed["days"]
    if isinstance(current, dict) and isinstance(current.get("days"), dict) and set(days) != set(current["days"]):
        problems.append(f"day keys {sorted(days)} differ from the current {sorted(current['days'])}")
    for key, day in days.items():
        if key not in {str(d) for d in range(7)}:
            problems.append(f"unknown day key {key!r}")
        elif not isinstance(day, dict):
            problems.append(f"day {key} is not an object")
        else:
            try:
                _validate_day(day)
            except EditError as err:
                problems.append(f"day {key}: {err}")
    if isinstance(current, dict) and proposed.get("schedule_mode") != current.get("schedule_mode"):
        problems.append(
            f"schedule_mode {proposed.get('schedule_mode')!r} differs from the current {current.get('schedule_mode')!r}"
        )
    return problems


def touched_paths(before: dict, after: dict) -> set[str]:
    """`day/key` of every entry that differs (added, removed or changed)."""
    out: set[str] = set()
    for d in set(before.get("days", {})) | set(after.get("days", {})):
        a, b = before["days"].get(d, {}), after["days"].get(d, {})
        for k in set(a) | set(b):
            if k not in a or k not in b or strict_diff(a[k], b[k]):
                out.add(f"{d}/{k}")
    return out
