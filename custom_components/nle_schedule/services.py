"""Schedule services.

Read-only:
- ``get_schedule``: a fresh GET of the schedule, returned verbatim.
- ``preview_set_schedule``: a fresh GET, then the exact body a schedule PUT
  would send and a strict diff against what GET returned. Sends nothing.
  Input is ``changes`` (edit ops, applied here on top of the raw GET so
  untouched entries stay byte-identical; what the card uses), a whole
  ``schedule`` (for agents) or ``restore_backup`` (a stored backup's id).
  ``base_sha256`` makes it report ``stale`` if the schedule changed since the
  caller read it. When writes are enabled and the body passes every check, it
  also returns a single-use ``write_token`` for exactly that body.
- ``list_backups``: the schedule backups kept before each write.

Write (off unless the entry's ``allow_writes`` option is on; see writer.py):
- ``set_schedule``: sends the body of the latest preview, named by its
  ``write_token``. Nothing else can be sent.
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
from .schedule_tools import (
    EditError,
    apply_edits,
    build_put_body,
    day_key_names,
    precision_warnings,
    preview_roundtrip,
    sha256_json,
    touched_paths,
    write_problems,
)

_LOGGER = logging.getLogger(__name__)

ATTR_ENTRY = "config_entry_id"
ATTR_SCHEDULE = "schedule"
ATTR_CHANGES = "changes"
ATTR_BASE = "base_sha256"
ATTR_RESTORE = "restore_backup"
ATTR_TOKEN = "write_token"
MAX_CHANGES = 500

GET_SCHEMA = vol.Schema({vol.Optional(ATTR_ENTRY): cv.string})
PREVIEW_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Exclusive(ATTR_SCHEDULE, "input"): dict,
        vol.Exclusive(ATTR_CHANGES, "input"): vol.All([dict], vol.Length(max=MAX_CHANGES)),
        vol.Exclusive(ATTR_RESTORE, "input"): cv.string,
        vol.Optional(ATTR_BASE): vol.All(cv.string, vol.Match(r"^[0-9a-f]{64}$")),
    }
)
SET_SCHEMA = vol.Schema({vol.Optional(ATTR_ENTRY): cv.string, vol.Required(ATTR_TOKEN): cv.string})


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
        "day_keys": day_key_names(coordinator.day_zero),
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
        _LOGGER.info("Schedule preview: stale (current sha256 %s, caller's base %s); nothing applied", current_sha, wanted)
        return {**base, "stale": True, "current_sha256": current_sha, "base_sha256": wanted}

    changes = call.data.get(ATTR_CHANGES)
    restore_of = call.data.get(ATTR_RESTORE)
    if changes is not None:
        try:
            proposed = apply_edits(current, changes, _touch())
        except EditError as err:
            raise ServiceValidationError(f"Invalid change: {err}") from err
    elif restore_of is not None:
        proposed = await coordinator.writer.get_backup(restore_of)
    else:
        proposed = call.data.get(ATTR_SCHEDULE, current)

    result = preview_roundtrip(current, proposed)
    path = f"/thermostat/{coordinator.device_id}/schedule"
    changed = sorted(touched_paths(current, proposed)) if isinstance(proposed, dict) and "days" in proposed else []
    # Edit ops name the entries they change and a backup is a verbatim copy; a whole
    # schedule from a caller is neither, so check it for accidental rewrites.
    from_caller = changes is None and restore_of is None
    warnings = precision_warnings(current, proposed) if from_caller and isinstance(proposed, dict) else []

    writer = coordinator.writer
    blocked = [*write_problems(current, proposed), *(f"precision: {w}" for w in warnings)]
    if not writer.enabled:
        blocked.insert(0, "schedule writes are off in this integration's options")
    token = None
    if not blocked:
        token = writer.issue_token(current, build_put_body(proposed), changed, restore_of)
    else:
        _LOGGER.info("Schedule preview: no write token: %s", "; ".join(blocked))
    _LOGGER.info(
        "Schedule preview (NOT sent): PUT %s, %d bytes, sha256 %s, %d entr%s changed: %s",
        path,
        result["would_send_bytes"],
        result["would_send_sha256"],
        len(changed),
        "y" if len(changed) == 1 else "ies",
        ", ".join(changed) or "none",
    )
    _LOGGER.debug("Schedule preview body: %s", result["would_send_body"])
    return {
        **base,
        "stale": False,
        "changed_entries": changed,
        "precision_warnings": warnings,
        "restore_of": restore_of,
        "would_send": {"method": "PUT", "path": path, "body": result.pop("would_send_body")},
        **result,
        "writes_enabled": writer.enabled,
        # Pass to set_schedule only after a person has reviewed this preview.
        "write_token": token,
        "write_blocked": blocked,
    }


async def _set_schedule(call: ServiceCall) -> ServiceResponse:
    coordinator = _coordinator(call.hass, call.data.get(ATTR_ENTRY))
    result = await coordinator.writer.write(call.data[ATTR_TOKEN])
    await coordinator.async_request_refresh()
    return {"device_id": coordinator.device_id, **result}


async def _list_backups(call: ServiceCall) -> ServiceResponse:
    coordinator = _coordinator(call.hass, call.data.get(ATTR_ENTRY))
    return {"device_id": coordinator.device_id, "backups": await coordinator.writer.backups()}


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
    hass.services.async_register(
        DOMAIN, "list_backups", _list_backups, schema=GET_SCHEMA, supports_response=SupportsResponse.ONLY
    )
    hass.services.async_register(
        DOMAIN, "set_schedule", _set_schedule, schema=SET_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
