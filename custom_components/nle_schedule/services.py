"""Read-only schedule services. Nothing here writes to the thermostat.

- ``get_schedule``: a fresh GET of the schedule, returned verbatim.
- ``preview_set_schedule``: a fresh GET, then the exact body a schedule PUT
  would send and a strict diff against what GET returned. Sends nothing.
"""

from __future__ import annotations

import voluptuous as vol

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
import homeassistant.helpers.config_validation as cv
from homeassistant.util import dt as dt_util

from .api import NLEError
from .const import DOMAIN
from .coordinator import NLEScheduleCoordinator
from .schedule_tools import preview_roundtrip, sha256_json

ATTR_ENTRY = "config_entry_id"
ATTR_SCHEDULE = "schedule"

GET_SCHEMA = vol.Schema({vol.Optional(ATTR_ENTRY): cv.string})
PREVIEW_SCHEMA = vol.Schema({vol.Optional(ATTR_ENTRY): cv.string, vol.Optional(ATTR_SCHEDULE): dict})


def _coordinator(hass: HomeAssistant, entry_id: str | None) -> NLEScheduleCoordinator:
    entries = [
        e
        for e in hass.config_entries.async_entries(DOMAIN)
        if e.state is ConfigEntryState.LOADED and (entry_id is None or e.entry_id == entry_id)
    ]
    if not entries:
        raise ServiceValidationError("No loaded NLE Schedule entry matches")
    if len(entries) > 1:
        raise ServiceValidationError("Several thermostats are set up; pass config_entry_id")
    return entries[0].runtime_data


async def _fetch_schedule(coordinator: NLEScheduleCoordinator):
    try:
        response = await coordinator.client.get_schedule(coordinator.device_id)
    except NLEError as err:
        raise HomeAssistantError(f"Could not read the schedule: {err}") from err
    if "schedule" not in response:
        raise HomeAssistantError("The schedule response has no 'schedule' field")
    return response


async def _get_schedule(call: ServiceCall) -> ServiceResponse:
    coordinator = _coordinator(call.hass, call.data.get(ATTR_ENTRY))
    response = await _fetch_schedule(coordinator)
    return {
        "device_id": coordinator.device_id,
        "fetched_at": dt_util.utcnow().isoformat(),
        "response_keys": list(response.keys()),
        "schedule_sha256": sha256_json(response["schedule"]),
        "schedule": response["schedule"],
    }


async def _preview_set_schedule(call: ServiceCall) -> ServiceResponse:
    coordinator = _coordinator(call.hass, call.data.get(ATTR_ENTRY))
    current = (await _fetch_schedule(coordinator))["schedule"]
    if current is None:
        raise HomeAssistantError("The device has no schedule to compare against")
    result = preview_roundtrip(current, call.data.get(ATTR_SCHEDULE, current))
    return {
        "device_id": coordinator.device_id,
        "fetched_at": dt_util.utcnow().isoformat(),
        "sent": False,
        "would_send": {
            "method": "PUT",
            "path": f"/thermostat/{coordinator.device_id}/schedule",
            "body": result.pop("would_send_body"),
        },
        **result,
    }


def async_register_services(hass: HomeAssistant) -> None:
    if hass.services.has_service(DOMAIN, "get_schedule"):
        return
    hass.services.async_register(
        DOMAIN, "get_schedule", _get_schedule, schema=GET_SCHEMA, supports_response=SupportsResponse.ONLY
    )
    hass.services.async_register(
        DOMAIN,
        "preview_set_schedule",
        _preview_set_schedule,
        schema=PREVIEW_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
