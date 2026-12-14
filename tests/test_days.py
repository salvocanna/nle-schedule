"""Day key "0" is a fact (day_zero); display order is a preference (first_day).

They used to be one option (week_start). Changing the display order must never
change which day key is read or written, and old entries must keep behaving
exactly as before after migration.
"""

from __future__ import annotations

import pytest
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.nle_schedule.const import DOMAIN
from custom_components.nle_schedule.schedule_tools import day_key_names, display_order

from .common import DEVICE_ID, FAKE_KEY, mock_api, non_get_calls

TARGET = "sensor.thermostat_schedule_scheduled_target"
SCHEDULE_SENSOR = "sensor.thermostat_schedule_schedule_version"


@pytest.fixture
async def setup(hass: HomeAssistant, aioclient_mock, freezer):
    await hass.config.async_set_time_zone("Europe/London")
    freezer.move_to("2026-12-07 10:40:00+00:00")  # a Monday
    mock_api(aioclient_mock)

    async def _setup(options=None, minor_version=2):
        entry = MockConfigEntry(
            domain=DOMAIN,
            data={"api_key": FAKE_KEY, "device_id": DEVICE_ID},
            options=options or {},
            unique_id=DEVICE_ID,
            title="Thermostat",
            version=1,
            minor_version=minor_version,
        )
        entry.add_to_hass(hass)
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        return entry

    return _setup


def test_default_mapping_is_monday():
    assert day_key_names("monday") == {
        "0": "monday", "1": "tuesday", "2": "wednesday", "3": "thursday",
        "4": "friday", "5": "saturday", "6": "sunday",
    }
    assert day_key_names("sunday")["0"] == "sunday"


def test_display_order_reorders_without_remapping():
    assert display_order("monday", "monday") == ["0", "1", "2", "3", "4", "5", "6"]
    assert display_order("monday", "sunday") == ["6", "0", "1", "2", "3", "4", "5"]
    # Same keys, same weekday per key: only the order moves.
    for first in ("monday", "sunday"):
        order = display_order("monday", first)
        assert sorted(order) == [str(i) for i in range(7)]
        assert [day_key_names("monday")[k] for k in order][0] == first


@pytest.mark.parametrize(
    ("legacy", "expected", "target"),
    [
        (None, {}, 21.0),
        ("monday", {"day_zero": "monday", "first_day": "monday"}, 21.0),
        ("sunday", {"day_zero": "sunday", "first_day": "sunday"}, 20.0),
    ],
)
async def test_migration_keeps_behaviour(hass, setup, legacy, expected, target):
    entry = await setup({"week_start": legacy} if legacy else {}, minor_version=1)
    assert entry.minor_version == 2
    assert dict(entry.options) == expected
    assert float(hass.states.get(TARGET).state) == target


async def test_migration_keeps_unrelated_options(hass, setup):
    entry = await setup({"week_start": "monday", "something_else": 1}, minor_version=1)
    assert entry.options["something_else"] == 1 and "week_start" not in entry.options


async def test_first_day_changes_display_only(hass, setup, aioclient_mock):
    entry = await setup({"day_zero": "monday", "first_day": "monday"})
    attrs = hass.states.get(SCHEDULE_SENSOR).attributes
    assert attrs["day_keys"]["0"] == "monday" and attrs["display_order"][0] == "0"
    ops = [{"op": "set_temp", "day": "0", "key": "1", "temp": 20.5}]
    before = await hass.services.async_call(DOMAIN, "preview_set_schedule", {"changes": ops}, blocking=True, return_response=True)

    hass.config_entries.async_update_entry(entry, options={"day_zero": "monday", "first_day": "sunday"})
    await hass.async_block_till_done()
    attrs = hass.states.get(SCHEDULE_SENSOR).attributes
    assert attrs["display_order"][0] == "6" and attrs["day_keys"]["6"] == "sunday"
    assert float(hass.states.get(TARGET).state) == 21.0  # still reads Monday from key "0"
    after = await hass.services.async_call(DOMAIN, "preview_set_schedule", {"changes": ops}, blocking=True, return_response=True)
    # The PUT body (which keys, which values) is the same whatever the display order.
    assert before["would_send"] == after["would_send"]
    assert before["changed_entries"] == after["changed_entries"] == ["0/1"]
    assert non_get_calls(aioclient_mock) == []


async def test_options_flow_sets_both(hass, setup):
    entry = await setup()
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"day_zero": "monday", "first_day": "sunday"}
    )
    await hass.async_block_till_done()
    assert dict(entry.options) == {"day_zero": "monday", "first_day": "sunday", "allow_writes": False}
