"""Edit ops through preview_set_schedule: byte-identity, rules, stale detection, read-only."""

from __future__ import annotations

import json
import logging
import random

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.nle_schedule.const import DOMAIN
from custom_components.nle_schedule.schedule_tools import (
    EditError,
    apply_edits,
    build_put_body,
    sha256_json,
    strict_diff,
    touched_paths,
)

from .common import DEVICE_ID, FAKE_KEY, mock_api, non_get_calls

# Integral floats (18.0), ints, raw floats and integer-like keys out of order:
# everything a JS round trip would disturb.
TEXT = (
    '{"device": {"id": "%s"}, "schedule": {"ver": 2, "days": {'
    '"0": {"0": {"temp": 18.0, "time": 0, "type": "HEAT", "entry_type": "continuation", "touched_at": 1, "touched_by": 1, "touched_tzo": 0},'
    ' "10": {"temp": 21.83307, "time": 63900, "type": "HEAT", "entry_type": "setpoint", "touched_at": 2, "touched_by": 2, "touched_tzo": 0},'
    ' "2": {"temp": 18.0, "time": 25200, "type": "HEAT", "entry_type": "setpoint", "touched_at": 3, "touched_by": 2, "touched_tzo": 3600},'
    ' "1": {"temp": 19, "time": 7200, "type": "HEAT", "entry_type": "setpoint", "touched_at": 4, "touched_by": 6, "touched_tzo": 0}},'
    '"1": {"0": {"temp": 21.83307, "time": 0, "type": "HEAT", "entry_type": "continuation"},'
    ' "1": {"temp": 18.89972, "time": 79200, "type": "HEAT", "entry_type": "setpoint"}},'
    '"2": {}, "3": {}, "4": {}, "5": {}, "6": {}},'
    ' "name": "Current Schedule", "schedule_mode": "HEAT"}}'
) % DEVICE_ID
RAW = json.loads(TEXT)["schedule"]
TOUCH = {"touched_at": 1800000000, "touched_by": 1, "touched_tzo": 0}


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


async def test_no_changes_is_identical_even_with_tricky_json(hass, entry):
    r = await _preview(hass, changes=[], base_sha256=sha256_json(RAW))
    assert r["identical"] and r["differences"] == [] and r["stale"] is False and r["sent"] is False
    assert r["would_send"]["body"] == build_put_body(RAW).decode()
    assert '"temp": 18.0' in r["would_send"]["body"] and '"10": {' in r["would_send"]["body"].split('"0": {"temp": 18.0')[1][:200]


async def test_one_change_touches_only_that_entry(hass, entry, aioclient_mock, caplog):
    caplog.set_level(logging.INFO, logger="custom_components.nle_schedule")
    r = await _preview(hass, changes=[{"op": "set_temp", "day": "0", "key": "10", "temp": 22.4}], base_sha256=sha256_json(RAW))
    assert r["changed_entries"] == ["0/10"]
    assert all(d.startswith("$.days.0.10.") for d in r["differences"]), r["differences"]
    sent = json.loads(r["would_send"]["body"])["schedule"]
    assert sent["days"]["0"]["10"]["temp"] == 22.5
    assert sent["days"]["0"]["10"]["touched_by"] == 1
    assert sent["days"]["0"]["10"]["touched_tzo"] == 0  # London in December
    # Every other entry is byte-identical to the GET, 18.0 stays 18.0, key order kept.
    assert build_put_body({**RAW, "days": {**RAW["days"], "0": {**RAW["days"]["0"], "10": sent["days"]["0"]["10"]}}}).decode() == r["would_send"]["body"]
    assert non_get_calls(aioclient_mock) == []
    assert "NOT sent" in caplog.text and "0/10" in caplog.text and FAKE_KEY not in caplog.text and FAKE_KEY not in json.dumps(r)


async def test_stale_base_applies_nothing(hass, entry):
    r = await _preview(hass, changes=[{"op": "delete", "day": "0", "key": "1"}], base_sha256="0" * 64)
    assert r["stale"] is True and r["sent"] is False and "would_send" not in r
    assert r["current_sha256"] == sha256_json(RAW)


@pytest.mark.parametrize(
    ("op", "match"),
    [
        ({"op": "delete", "day": "0", "key": "0"}, "continuation"),
        ({"op": "add", "day": "0", "time": 7200, "temp": 20}, "already exists"),
        ({"op": "add", "day": "0", "time": 1000, "temp": 20}, "15-minute"),
        ({"op": "move", "day": "0", "key": "2", "time": 63900}, "between"),
        ({"op": "set_temp", "day": "9", "key": "1", "temp": 20}, "unknown day"),
        ({"op": "frobnicate", "day": "0", "key": "1"}, "unknown op"),
        ({"op": "set_temp", "day": "0", "key": "1"}, "malformed"),
    ],
)
async def test_rules_rejected_by_service(hass, entry, op, match):
    with pytest.raises(ServiceValidationError, match=match):
        await _preview(hass, changes=[op])


async def test_schedule_and_changes_are_exclusive(hass, entry):
    with pytest.raises(Exception):
        await _preview(hass, changes=[], schedule=RAW)


async def test_schedule_sensor_exposes_entry_and_hash(hass, entry):
    state = hass.states.get("sensor.thermostat_schedule_schedule_version")
    assert state.attributes["config_entry_id"] == entry.entry_id
    assert state.attributes["sha256"] == sha256_json(RAW)


def test_add_uses_max_plus_one_and_snaps():
    out = apply_edits(RAW, [{"op": "add", "day": "0", "time": 900, "temp": 19.3}], TOUCH)
    assert out["days"]["0"]["11"] == {"entry_type": "setpoint", "temp": 19.5, "time": 900, "type": "HEAT", **TOUCH}


def test_random_edits_never_change_untargeted_entries():
    rng = random.Random(42)
    for _ in range(600):
        cur, targeted = RAW, set()
        for _ in range(6):
            day = str(rng.randrange(2))
            sps = sorted(((k, e) for k, e in cur["days"][day].items() if e["entry_type"] != "continuation"), key=lambda kv: kv[1]["time"])
            key = rng.choice(sps)[0] if sps else "0"
            op = rng.choice(
                [
                    {"op": "set_temp", "day": day, "key": key, "temp": rng.uniform(10, 30)},
                    {"op": "move", "day": day, "key": key, "time": 900 * rng.randrange(96)},
                    {"op": "add", "day": day, "time": 900 * rng.randrange(96), "temp": 20},
                    {"op": "delete", "day": day, "key": key},
                ]
            )
            try:
                nxt = apply_edits(cur, [op], TOUCH)
            except EditError:
                continue
            targeted |= touched_paths(cur, nxt)
            cur = nxt
        assert touched_paths(RAW, cur) <= targeted
        for d, day in RAW["days"].items():
            for k, e in day.items():
                if f"{d}/{k}" not in targeted:
                    assert strict_diff(e, cur["days"][d][k]) == []
                    assert json.dumps(e) == json.dumps(cur["days"][d][k])
