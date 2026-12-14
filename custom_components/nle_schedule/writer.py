"""Guarded schedule writes. The only code that calls ``put_schedule``.

A write can only send a body that ``preview_set_schedule`` produced, named by
the single-use token that preview returned (only the latest preview's token is
valid, for WRITE_TOKEN_TTL). Every write, restores included:

1. refuses unless the entry's ``allow_writes`` option is on;
2. refuses within MIN_WRITE_INTERVAL of the previous write;
3. GETs the schedule again and aborts if it differs in any way from the one
   the preview was built on (the hosted API has no revision or If-Match, so
   this is the only lost-update guard);
4. stores that fresh schedule as a backup (the last BACKUPS_KEPT, in HA
   storage, as the exact JSON text fetched) and aborts if that fails;
5. sends ``PUT`` with the previewed bytes, unchanged;
6. GETs again and reports what changed and whether it matches the body.
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
import hmac
import json
import logging
import secrets
import time
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .api import NLEError, NLEScheduleClient
from .const import BACKUPS_KEPT, CONF_ALLOW_WRITES, DOMAIN, MIN_WRITE_INTERVAL, WRITE_TOKEN_TTL
from .schedule_tools import PUT_WRAPPER_KEY, sha256_json, strict_diff

_LOGGER = logging.getLogger(__name__)

STORAGE_VERSION = 1


def backup_store(hass: HomeAssistant, entry_id: str) -> Store:
    return Store(hass, STORAGE_VERSION, f"{DOMAIN}.backups.{entry_id}", private=True)


@dataclass(frozen=True)
class PendingWrite:
    token: str
    body: bytes
    base: Any  # the schedule the preview was built on, as fetched
    changed: list[str]
    restore_of: str | None
    issued: float  # monotonic


def _summary(diffs: list[str], limit: int = 5) -> str:
    more = f" (+{len(diffs) - limit} more)" if len(diffs) > limit else ""
    return "; ".join(diffs[:limit]) + more


class ScheduleWriter:
    """Per config entry: tokens, backups and the guarded write."""

    def __init__(self, hass: HomeAssistant, entry, client: NLEScheduleClient, device_id: str) -> None:
        self._hass = hass
        self._entry = entry
        self._client = client
        self._device_id = device_id
        self._store = backup_store(hass, entry.entry_id)
        self._lock = asyncio.Lock()
        self._pending: PendingWrite | None = None
        self._last_write: float | None = None

    @property
    def enabled(self) -> bool:
        return bool(self._entry.options.get(CONF_ALLOW_WRITES, False))

    @property
    def path(self) -> str:
        return self._client.schedule_path(self._device_id)

    def issue_token(self, base: Any, body: bytes, changed: list[str], restore_of: str | None = None) -> str:
        """Remember a previewed body; returns its token. Replaces any earlier one."""
        token = secrets.token_urlsafe(24)
        self._pending = PendingWrite(token, body, base, changed, restore_of, time.monotonic())
        return token

    # --- Backups -----------------------------------------------------------

    async def _load(self) -> list[dict[str, Any]]:
        data = await self._store.async_load() or {}
        return list(data.get("backups") or [])

    async def backups(self) -> list[dict[str, Any]]:
        """Newest first, without the schedules themselves."""
        return [{k: v for k, v in b.items() if k != "schedule_json"} for b in reversed(await self._load())]

    async def get_backup(self, backup_id: str) -> Any:
        for item in await self._load():
            if item["id"] == backup_id:
                return json.loads(item["schedule_json"])
        raise ServiceValidationError(f"No backup {backup_id!r}; list_backups shows the ones kept")

    async def _backup(self, schedule: Any, reason: str) -> str:
        now = dt_util.utcnow()
        sha = sha256_json(schedule)
        backup_id = f"{now.strftime('%Y%m%dT%H%M%S%fZ')}-{sha[:12]}"
        items = await self._load()
        items.append(
            {
                "id": backup_id,
                "saved_at": now.isoformat(),
                "reason": reason,
                "sha256": sha,
                # Stored as text so the exact bytes survive whatever the store serializer does.
                "schedule_json": json.dumps(schedule),
            }
        )
        await self._store.async_save({"backups": items[-BACKUPS_KEPT:]})
        return backup_id

    # --- The write ---------------------------------------------------------

    async def _get(self, when: str) -> Any:
        try:
            response = await self._client.get_schedule(self._device_id)
        except NLEError as err:
            raise HomeAssistantError(f"Could not read the schedule {when}: {err}") from err
        if "schedule" not in response:
            raise HomeAssistantError(f"The schedule response {when} has no 'schedule' field")
        return response["schedule"]

    async def write(self, token: str) -> dict[str, Any]:
        if not self.enabled:
            raise ServiceValidationError(
                "Schedule writes are off. A person must turn on 'Allow schedule writes' in this "
                "integration's options first; nothing was sent."
            )
        async with self._lock:
            pending = self._pending
            if pending is None or not hmac.compare_digest(pending.token.encode(), str(token).encode()):
                raise ServiceValidationError(
                    "Unknown write token. Only the token from the latest preview_set_schedule call is "
                    "accepted, once; run a new preview and have a person review it. Nothing was sent."
                )
            if time.monotonic() - pending.issued > WRITE_TOKEN_TTL.total_seconds():
                self._pending = None
                raise ServiceValidationError("The write token has expired; run a new preview. Nothing was sent.")
            if self._last_write is not None and time.monotonic() - self._last_write < MIN_WRITE_INTERVAL.total_seconds():
                raise HomeAssistantError(
                    f"Another write happened less than {MIN_WRITE_INTERVAL.seconds} s ago and the device "
                    "would drop one of them; try again shortly. Nothing was sent."
                )
            self._pending = None  # single use from here on, whatever happens next

            before = await self._get("before writing")
            if drift := strict_diff(pending.base, before):
                raise HomeAssistantError(
                    "The schedule changed since the preview (e.g. on the dial or by Auto-Schedule): "
                    f"{_summary(drift)}. Nothing was sent; preview again."
                )
            reason = f"before restoring {pending.restore_of}" if pending.restore_of else "before write"
            try:
                backup_id = await self._backup(before, reason)
            except Exception as err:  # noqa: BLE001 - never write without a backup
                raise HomeAssistantError(f"Could not store a backup ({type(err).__name__}); nothing was sent") from err

            try:
                await self._client.put_schedule(self._device_id, pending.body)
            except NLEError as err:
                self._last_write = time.monotonic()
                raise HomeAssistantError(
                    f"The schedule write failed ({err}). The device may or may not have it; "
                    f"check with get_schedule. Backup {backup_id} holds the schedule from before."
                ) from err
            self._last_write = time.monotonic()
            _LOGGER.warning(
                "Schedule written: PUT %s, %d bytes, sha256 %s, entries %s, backup %s",
                self.path,
                len(pending.body),
                sha256_json(json.loads(pending.body)[PUT_WRAPPER_KEY]),
                ", ".join(pending.changed) or "none",
                backup_id,
            )

            intended = json.loads(pending.body)[PUT_WRAPPER_KEY]
            result: dict[str, Any] = {
                "sent": True,
                "method": "PUT",
                "path": self.path,
                "backup_id": backup_id,
                "restore_of": pending.restore_of,
                "changed_entries": pending.changed,
                "before_sha256": sha256_json(before),
                "sent_sha256": sha256_json(intended),
            }
            try:
                after = await self._get("after writing")
            except HomeAssistantError as err:
                return {**result, "verified": False, "verify_error": str(err)}
            mismatch = strict_diff(intended, after)
            result |= {
                "after_sha256": sha256_json(after),
                "verified": not mismatch,
                "differences_from_sent": mismatch,
                "differences_from_before": strict_diff(before, after),
            }
            if mismatch:
                _LOGGER.warning("Schedule after the write differs from what was sent: %s", _summary(mismatch))
                persistent_notification.async_create(
                    self._hass,
                    "The thermostat schedule read back after a write differs from what was sent: "
                    f"{_summary(mismatch)}. Backup {backup_id} holds the schedule from before. "
                    "Nothing was rewritten automatically.",
                    title="NLE Schedule: write not confirmed",
                    notification_id=f"{DOMAIN}_write_{self._entry.entry_id}",
                )
            return result
