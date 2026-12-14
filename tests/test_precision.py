"""Q1, temperature precision: the scenarios from docs/OPEN_QUESTIONS.md as tests.

Each scenario records the input, the request, the PUT body and the diff the
next GET would show. The "device" here stores the body verbatim (what the
hosted API's server does with a full-replace PUT; to be confirmed by the
first live write, see SCHEDULE_PLAN.md). Hard requirement throughout: entries
the request didn't target go back byte for byte as they came.
"""

from __future__ import annotations

import copy
import json

import pytest
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.nle_schedule.const import DOMAIN
from custom_components.nle_schedule.schedule_tools import (
    apply_edits,
    build_put_body,
    display_temp,
    precision_warnings,
    sha256_json,
    strict_diff,
    touched_paths,
)

from .common import DEVICE_ID, FAKE_KEY, mock_api, non_get_calls

# Raw dial floats, a °F-origin pair (70 °F, 65 °F), an int and an integral float.
TEXT = (
    '{"device": {"id": "%s"}, "schedule": {"ver": 2, "days": {'
    '"0": {"0": {"temp": 18.333333333333332, "time": 0, "type": "HEAT", "entry_type": "continuation", "touched_at": 1, "touched_by": 1, "touched_tzo": 0},'
    ' "1": {"temp": 21.83307, "time": 25200, "type": "HEAT", "entry_type": "setpoint", "touched_at": 2, "touched_by": 2, "touched_tzo": 0},'
    ' "2": {"temp": 18.0, "time": 32400, "type": "HEAT", "entry_type": "setpoint", "touched_at": 3, "touched_by": 1, "touched_tzo": 0},'
    ' "3": {"temp": 21.11111111111111, "time": 61200, "type": "HEAT", "entry_type": "setpoint", "touched_at": 4, "touched_by": 2, "touched_tzo": 0},'
    ' "4": {"temp": 19, "time": 79200, "type": "HEAT", "entry_type": "setpoint", "touched_at": 5, "touched_by": 6, "touched_tzo": 0}},'
    '"1": {"0": {"temp": 19, "time": 0, "type": "HEAT", "entry_type": "continuation"},'
    ' "1": {"temp": 18.89972, "time": 23400, "type": "HEAT", "entry_type": "setpoint"},'
    ' "2": {"temp": 18.333333333333332, "time": 79200, "type": "HEAT", "entry_type": "setpoint"}},'
    '"2": {}, "3": {}, "4": {}, "5": {}, "6": {}},'
    ' "name": "Current Schedule", "schedule_mode": "HEAT"}}'
) % DEVICE_ID
RAW = json.loads(TEXT)["schedule"]
RAW_BODY = build_put_body(RAW)
TOUCH = {"touched_at": 1800000000, "touched_by": 1, "touched_tzo": 0}


def device_after(body: bytes) -> dict:
    """What the next GET returns if the server stores the PUT verbatim."""
    return json.loads(body)["schedule"]


def untouched_entries_identical(before: dict, after: dict, targeted: set[str]) -> None:
    for d, day in before["days"].items():
        for k, entry in day.items():
            if f"{d}/{k}" in targeted:
                continue
            assert json.dumps(entry) == json.dumps(after["days"][d][k]), f"{d}/{k} drifted"
        kept = [k for k in day if k in after["days"][d]]
        assert kept == [k for k in after["days"][d] if k in day], f"day {d} key order changed"


def run(ops: list[dict]) -> tuple[bytes, dict, set[str]]:
    proposed = apply_edits(RAW, ops, TOUCH)
    body = build_put_body(proposed)
    got = device_after(body)
    return body, got, touched_paths(RAW, got)


def test_s1_round_trip_without_edit_is_byte_identical():
    body, got, changed = run([])
    assert body == RAW_BODY and strict_diff(RAW, got) == [] and changed == set()
    # Spot-check the tricky literals survive as written.
    for literal in ('"temp": 18.0,', '"temp": 19,', '"temp": 18.333333333333332,', '"temp": 21.11111111111111,'):
        assert literal in body.decode()


def test_s2_edit_one_temp_touches_only_that_entry():
    body, got, changed = run([{"op": "set_temp", "day": "0", "key": "1", "temp": 22.4}])
    assert changed == {"0/1"}
    assert got["days"]["0"]["1"] == {**RAW["days"]["0"]["1"], "temp": 22.5, **TOUCH}
    untouched_entries_identical(RAW, got, changed)
    assert all(d.startswith("$.days.0.1.") for d in strict_diff(RAW, got))


def test_s3_move_keeps_raw_temp():
    body, got, changed = run([{"op": "move", "day": "1", "key": "1", "time": 24300}])
    assert changed == {"1/1"}
    moved = got["days"]["1"]["1"]
    assert repr(moved["temp"]) == "18.89972" and moved["time"] == 24300
    assert sorted(strict_diff(RAW["days"]["1"]["1"], moved)) == ["$.time: 23400 != 24300", "$.touched_at: missing on left", "$.touched_by: missing on left", "$.touched_tzo: missing on left"]
    untouched_entries_identical(RAW, got, changed)


@pytest.mark.parametrize(("asked", "stored"), [(19.3, 19.5), (19, 19.0), (19.25, 19.0), (19.75, 20.0), (40, 32.0), (2, 9.0)])
def test_s4_added_value_snaps_to_half_degree_as_float(asked, stored):
    body, got, changed = run([{"op": "add", "day": "2", "time": 3600, "temp": asked}])
    assert changed == {"2/0"}
    new = got["days"]["2"]["0"]
    assert new["temp"] == stored and type(new["temp"]) is float
    assert display_temp(new["temp"]) == new["temp"]  # what's stored is what the device shows
    untouched_entries_identical(RAW, got, changed)


def test_s5_delete_leaves_continuations_and_neighbours():
    body, got, changed = run([{"op": "delete", "day": "0", "key": "4"}])
    assert changed == {"0/4"} and "4" not in got["days"]["0"]
    # Day 1's continuation still carries the deleted entry's value: like NLE's own
    # editor, we leave continuations to the device (see SCHEDULE_PLAN.md).
    assert got["days"]["1"]["0"] == RAW["days"]["1"]["0"]
    untouched_entries_identical(RAW, got, changed)


def test_s7_fahrenheit_origin_floats_survive_untouched_and_alongside_edits():
    body, got, changed = run([{"op": "set_temp", "day": "1", "key": "1", "temp": 20}])
    assert changed == {"1/1"}
    assert repr(got["days"]["0"]["3"]["temp"]) == "21.11111111111111"
    assert repr(got["days"]["1"]["2"]["temp"]) == "18.333333333333332"
    untouched_entries_identical(RAW, got, changed)


def test_s8_int_float_never_drift_through_edits():
    body, got, _ = run([{"op": "move", "day": "1", "key": "1", "time": 24300}])
    assert type(got["days"]["0"]["2"]["temp"]) is float and type(got["days"]["0"]["4"]["temp"]) is int
    assert type(got["days"]["1"]["0"]["temp"]) is int


def test_s8_int_float_drift_in_whole_schedule_is_flagged():
    proposed = copy.deepcopy(RAW)
    proposed["days"]["0"]["2"]["temp"] = 18  # was 18.0
    proposed["days"]["0"]["4"]["temp"] = 19.0  # was 19
    assert precision_warnings(RAW, proposed) == [
        "0/2 temp: 18.0 -> 18 (same value, JSON type changed)",
        "0/4 temp: 19 -> 19.0 (same value, JSON type changed)",
    ]
    assert strict_diff(RAW, proposed) == ["$.days.0.2.temp: type float != int", "$.days.0.4.temp: type int != float"]


def test_s9_schedule_rebuilt_from_labels_is_flagged():
    proposed = copy.deepcopy(RAW)
    for d, day in proposed["days"].items():
        for e in day.values():
            e["temp"] = display_temp(e["temp"])  # what an agent reading labels would send
    warnings = precision_warnings(RAW, proposed)
    assert len(warnings) == 7  # every entry but 18.0, which is already on the grid as a float
    assert "0/1 temp: 21.83307 -> 22.0 (same 22 °C label, raw value changed)" in warnings
    assert "0/4 temp: 19 -> 19.0 (same value, JSON type changed)" in warnings


def test_s9_label_value_as_an_explicit_edit_is_allowed():
    # Through an op the entry is named on purpose, so snapping it is the edit, not drift.
    body, got, changed = run([{"op": "set_temp", "day": "0", "key": "1", "temp": 22}])
    assert changed == {"0/1"} and got["days"]["0"]["1"]["temp"] == 22.0
    untouched_entries_identical(RAW, got, changed)


def test_option_c_normalising_everything_rewrites_untouched_entries():
    """Why (c) is rejected: one save would rewrite every off-grid entry on the device."""
    normalised = copy.deepcopy(RAW)
    for day in normalised["days"].values():
        for e in day.values():
            e["temp"] = round(e["temp"] * 2) / 2
    assert len(touched_paths(RAW, normalised)) == 7  # all but 0/2 (18.0)


def test_labels_do_not_reach_the_body():
    """(a) vs (b): label precision is display only; the body is the same either way."""
    assert f"{display_temp(18.89972):g}" == "19" and f"{round(18.89972, 1):g}" == "18.9"
    assert run([])[0] == RAW_BODY


# --- Through the service (preview only; nothing is sent) --------------------


@pytest.fixture
async def entry(hass: HomeAssistant, aioclient_mock, freezer):
    await hass.config.async_set_time_zone("Europe/London")
    freezer.move_to("2026-12-07 10:40:00+00:00")
    mock_api(aioclient_mock, text=TEXT)
    entry = MockConfigEntry(domain=DOMAIN, data={"api_key": FAKE_KEY, "device_id": DEVICE_ID}, unique_id=DEVICE_ID, title="Thermostat")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def _preview(hass, **data):
    return await hass.services.async_call(DOMAIN, "preview_set_schedule", data, blocking=True, return_response=True)


async def test_service_flags_label_built_schedule(hass, entry, aioclient_mock):
    proposed = copy.deepcopy(RAW)
    proposed["days"]["1"]["1"]["temp"] = 19
    r = await _preview(hass, schedule=proposed)
    assert r["precision_warnings"] == ["1/1 temp: 18.89972 -> 19 (same 19 °C label, raw value changed)"]
    assert non_get_calls(aioclient_mock) == []


async def test_service_ops_have_no_precision_warnings(hass, entry):
    r = await _preview(hass, changes=[{"op": "set_temp", "day": "1", "key": "1", "temp": 19}])
    assert r["precision_warnings"] == [] and r["changed_entries"] == ["1/1"]


async def test_s6_concurrent_change_is_reported_stale(hass, entry):
    """A dial edit after the caller's read: the preview refuses (the write guard re-checks too)."""
    r = await _preview(hass, changes=[{"op": "set_temp", "day": "1", "key": "1", "temp": 19}], base_sha256="f" * 64)
    assert r["stale"] is True and "would_send" not in r
    assert r["current_sha256"] == sha256_json(RAW)
