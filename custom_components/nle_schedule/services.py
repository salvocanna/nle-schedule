"""Read-only schedule services. Nothing here writes to the thermostat.

- ``get_schedule``: a fresh GET of the schedule, returned verbatim.
- ``preview_set_schedule``: a fresh GET, then the exact body a schedule PUT
  would send and a strict diff against what GET returned. Sends nothing.
  Input is either ``changes`` (edit ops, applied here on top of the raw GET so
  untouched entries stay byte-identical; what the card uses) or a whole
  ``schedule`` (for agents). ``base_sha256`` makes it report ``stale`` if the
  schedule changed since the caller read it.
"""

from __future__ import annotations

import logging

import voluptuous as vol

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
import homeassistant.helpers.config_validation as cv
from homeassistant.util import dt as dt_util

from .api import NLEError
from .const import DOMAIN
from .coordinator import NLEScheduleCoordinator
from .schedule_tools import EditError, apply_edits, precision_warnings, preview_roundtrip, sha256_json, touched_paths

_LOGGER = logging.getLogger(__name__)

ATTR_ENTRY = "config_entry_id"
ATTR_SCHEDULE = "schedule"
ATTR_CHANGES = "changes"
ATTR_BASE = "base_sha256"
MAX_CHANGES = 500

GET_SCHEMA = vol.Schema({vol.Optional(ATTR_ENTRY): cv.string})
PREVIEW_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Exclusive(ATTR_SCHEDULE, "input"): dict,
        vol.Exclusive(ATTR_CHANGES, "input"): vol.All([dict], vol.Length(max=MAX_CHANGES)),
        vol.Optional(ATTR_BASE): vol.All(cv.string, vol.Match(r"^[0-9a-f]{64}$")),
    }
)


def _touch() -> dict:
    """Stamp for edited entries: now, by "1" (as NLE's editor writes), HA's current UTC offset."""
    now = dt_util.now()
    offset = now.utcoffset()
    return {
        "touched_at": int(now.timestamp()),
        "touched_by": 1,
        "touched_tzo": int(offset.total_seconds()) if offset else 0,
    }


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
    base = {
        "device_id": coordinator.device_id,
        "fetched_at": dt_util.utcnow().isoformat(),
        "sent": False,
    }
    current_sha = sha256_json(current)
    if (wanted := call.data.get(ATTR_BASE)) and wanted != current_sha:
        return {**base, "stale": True, "current_sha256": current_sha, "base_sha256": wanted}

    changes = call.data.get(ATTR_CHANGES)
    if changes is not None:
        try:
            proposed = apply_edits(current, changes, _touch())
        except EditError as err:
            raise ServiceValidationError(f"Invalid change: {err}") from err
    else:
        proposed = call.data.get(ATTR_SCHEDULE, current)

    result = preview_roundtrip(current, proposed)
    path = f"/thermostat/{coordinator.device_id}/schedule"
    changed = sorted(touched_paths(current, proposed)) if isinstance(proposed, dict) and "days" in proposed else []
    # Edit ops name the entries they change; a whole schedule doesn't, so check it for accidental rewrites.
    warnings = precision_warnings(current, proposed) if changes is None and isinstance(proposed, dict) else []
    _LOGGER.info(
        "Schedule preview (NOT sent): PUT %s, %d bytes, sha256 %s, %d entr%s changed: %s",
        path,
        result["would_send_bytes"],
        result["would_send_sha256"],
        len(changed),
        "y" if len(changed) == 1 else "ies",
        ", ".join(changed) or "none",
    )
    return {
        **base,
        "stale": False,
        "changed_entries": changed,
        "precision_warnings": warnings,
        "would_send": {"method": "PUT", "path": path, "body": result.pop("would_send_body")},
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
