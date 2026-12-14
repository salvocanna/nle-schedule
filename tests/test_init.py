"""Integration-level tests: setup, entities, calendar, services."""

from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.nle_schedule.const import DOMAIN
from custom_components.nle_schedule.schedule_tools import build_put_body, strict_diff

from .common import BASE, DEVICE_ID, FAKE_KEY, SCHEDULE, SCHEDULE_TEXT, mock_api, non_get_calls

# Monday 2026-12-07 10:40 London (GMT).
NOW = "2026-12-07 10:40:00+00:00"


@pytest.fixture
async def entry(hass: HomeAssistant, aioclient_mock, freezer):
    await hass.config.async_set_time_zone("Europe/London")
    freezer.move_to(NOW)
    mock_api(aioclient_mock)
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={"api_key": FAKE_KEY, "device_id": DEVICE_ID},
        unique_id=DEVICE_ID,
        title="Thermostat",
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def _state(hass, entity_id):
    state = hass.states.get(entity_id)
    assert state is not None, f"{entity_id} missing; have {hass.states.async_entity_ids()}"
    return state


async def test_entities(hass, entry):
    sched = _state(hass, "sensor.thermostat_schedule_schedule_version")
    assert sched.attributes["days"] == SCHEDULE["days"]
    assert sched.attributes["schedule_mode"] == "HEAT"
    target = _state(hass, "sensor.thermostat_schedule_scheduled_target")
    assert float(target.state) == 21.0
    nxt = _state(hass, "sensor.thermostat_schedule_next_schedule_change")
    assert dt_util.parse_datetime(nxt.state) == datetime.fromisoformat("2026-12-07 22:00:00+00:00")
    assert nxt.attributes["temp"] == 17
    cal = _state(hass, "calendar.thermostat_schedule_calendar")
    assert cal.attributes["message"] == "21 °C"


async def test_day_zero_option_moves_days(hass, entry):
    hass.config_entries.async_update_entry(entry, options={"day_zero": "sunday"})
    await hass.async_block_till_done()
    # "0" is now Sunday, so Monday reads day "1": 06:30 20.0 is current.
    assert float(_state(hass, "sensor.thermostat_schedule_scheduled_target").state) == 20.0


async def test_calendar_events_cover_week(hass, entry, hass_client):
    client = await hass_client()
    start = "2026-12-07T00:00:00+00:00"
    end = "2026-12-14T00:00:00+00:00"
    resp = await client.get(
        "/api/calendars/calendar.thermostat_schedule_calendar",
        params={"start": start, "end": end},
    )
    assert resp.status == 200, await resp.text()
    events = await resp.json()
    got = [(e["start"]["dateTime"], e["end"]["dateTime"], e["summary"]) for e in events]
    assert got == [
        ("2026-12-01T06:30:00+00:00", "2026-12-07T07:00:00+00:00", "20 °C"),
        ("2026-12-07T07:00:00+00:00", "2026-12-07T22:00:00+00:00", "21 °C"),
        ("2026-12-07T22:00:00+00:00", "2026-12-08T06:30:00+00:00", "17 °C"),
        ("2026-12-08T06:30:00+00:00", "2026-12-14T07:00:00+00:00", "20 °C"),
    ]


async def test_get_and_preview_identical_and_read_only(hass, entry, aioclient_mock, caplog):
    caplog.set_level(logging.DEBUG)
    got = await hass.services.async_call(DOMAIN, "get_schedule", {}, blocking=True, return_response=True)
    prev = await hass.services.async_call(
        DOMAIN, "preview_set_schedule", {}, blocking=True, return_response=True
    )
    assert strict_diff(SCHEDULE, got["schedule"]) == []
    assert prev["sent"] is False
    assert prev["identical"] is True and prev["differences"] == []
    assert got["schedule_sha256"] == prev["current_sha256"] == prev["would_send_sha256"]
    assert prev["would_send"]["body"] == build_put_body(SCHEDULE).decode()
    assert non_get_calls(aioclient_mock) == []
    assert FAKE_KEY not in caplog.text
    assert FAKE_KEY[4:12] not in json.dumps([got, prev])
    # Every request went to the fixed https host.
    assert all(str(c[1]).startswith(BASE) for c in aioclient_mock.mock_calls)


async def test_preview_reports_change(hass, entry):
    changed = json.loads(SCHEDULE_TEXT)["schedule"]
    changed["days"]["0"]["1"]["temp"] = 20.5
    changed["days"]["0"]["2"]["temp"] = 17.0
    prev = await hass.services.async_call(
        DOMAIN, "preview_set_schedule", {"schedule": changed}, blocking=True, return_response=True
    )
    assert prev["identical"] is False
    assert prev["differences"] == [
        "$.days.0.1.temp: 21.0 != 20.5",
        "$.days.0.2.temp: type int != float",
    ]


async def test_api_error_retries_setup(hass, aioclient_mock):
    aioclient_mock.get(f"{BASE}/thermostat/{DEVICE_ID}/schedule", status=503)
    entry = MockConfigEntry(domain=DOMAIN, data={"api_key": FAKE_KEY, "device_id": DEVICE_ID}, unique_id=DEVICE_ID)
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_RETRY


async def test_bad_key_starts_reauth(hass, aioclient_mock):
    aioclient_mock.get(f"{BASE}/thermostat/{DEVICE_ID}/schedule", status=401)
    entry = MockConfigEntry(domain=DOMAIN, data={"api_key": FAKE_KEY, "device_id": DEVICE_ID}, unique_id=DEVICE_ID)
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert any(f["context"]["source"] == "reauth" for f in hass.config_entries.flow.async_progress())


async def test_transient_401_keeps_polling_and_reauths_only_when_persistent(hass, entry, aioclient_mock, freezer):
    from homeassistant.helpers import issue_registry as ir
    from pytest_homeassistant_custom_component.common import async_fire_time_changed

    from custom_components.nle_schedule.const import SCAN_INTERVAL

    sensor = "sensor.thermostat_schedule_schedule_version"
    reauths = lambda: [f for f in hass.config_entries.flow.async_progress() if f["context"]["source"] == "reauth"]

    async def poll(status):
        aioclient_mock.clear_requests()
        mock_api(aioclient_mock, schedule_status=status)
        freezer.tick(SCAN_INTERVAL + timedelta(seconds=5))
        async_fire_time_changed(hass)
        await hass.async_block_till_done()

    # Two 401s: entities unavailable, polling continues, no reauth.
    await poll(401)
    await poll(401)
    assert hass.states.get(sensor).state == "unavailable"
    assert reauths() == []
    # Recovery resets the count.
    await poll(200)
    assert hass.states.get(sensor).state != "unavailable"
    # Three in a row: reauth (and its repair).
    for _ in range(3):
        await poll(401)
    assert len(reauths()) == 1
    issue = f"config_entry_reauth_{DOMAIN}_{entry.entry_id}"
    assert ir.async_get(hass).async_get_issue("homeassistant", issue)
    # The key works again (e.g. after a reload): the stale request and repair go away.
    aioclient_mock.clear_requests()
    mock_api(aioclient_mock)
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert reauths() == []
    assert ir.async_get(hass).async_get_issue("homeassistant", issue) is None
    assert non_get_calls(aioclient_mock) == []
