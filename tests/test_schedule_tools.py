"""Pure helper tests."""

from custom_components.nle_schedule.schedule_tools import (
    build_put_body,
    day_key_for_weekday,
    preview_roundtrip,
    strict_diff,
    weekly_setpoints,
)

from .common import SCHEDULE


def test_roundtrip_of_unchanged_schedule_is_identical():
    result = preview_roundtrip(SCHEDULE, SCHEDULE)
    assert result["identical"] and result["differences"] == []
    assert result["current_sha256"] == result["would_send_sha256"]


def test_body_is_documented_wrapper():
    assert build_put_body({"a": 1}) == b'{"schedule": {"a": 1}}'


def test_strict_diff_catches_types_order_and_missing():
    assert strict_diff({"a": 1}, {"a": 1.0}) == ["$.a: type int != float"]
    assert strict_diff({"a": 1, "b": 2}, {"b": 2, "a": 1}) == ["$: same keys, different order"]
    assert strict_diff({"a": 1}, {}) == ["$.a: missing on right"]
    assert strict_diff([1, 2], [1]) == ["$: length 2 != 1"]


def test_day_mapping():
    assert [day_key_for_weekday(w, "monday") for w in range(7)] == list("0123456")
    assert [day_key_for_weekday(w, "sunday") for w in range(7)] == list("1234560")


def test_continuations_skipped_and_lists_accepted():
    points = weekly_setpoints(SCHEDULE, "monday")
    assert [(p["offset"], p["temp"]) for p in points] == [(25200, 21.0), (79200, 17), (86400 + 23400, 20.0)]
    as_lists = {"days": {"0": [{"time": 3600, "type": "HEAT", "temp": 18}]}}
    assert weekly_setpoints(as_lists, "monday")[0]["offset"] == 3600


def test_labels_use_device_display_precision():
    # Live data 2026-12-08: device showed 19 for 18.89972, 21 for 20.75, 19 for 19.25.
    from custom_components.nle_schedule.schedule_tools import describe, display_temp

    assert [display_temp(t) for t in (18.89972, 20.75, 19.25, 22.40625, 21.83307)] == [19, 21, 19, 22.5, 22]
    assert describe({"type": "HEAT", "temp": 18.89972}) == "19 °C"
    assert describe({"type": "RANGE", "temp_min": 18.2, "temp_max": 23.9}) == "18–24 °C"
