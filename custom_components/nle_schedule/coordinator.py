"""Polls the schedule every 5 minutes."""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import NLEAuthError, NLEError, NLEScheduleClient
from .const import CONF_DEVICE_ID, DOMAIN, SCAN_INTERVAL

_LOGGER = logging.getLogger(__name__)


class NLEScheduleCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Holds the latest GET /schedule response."""

    config_entry: ConfigEntry

    def __init__(
        self, hass: HomeAssistant, entry: ConfigEntry, client: NLEScheduleClient
    ) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=SCAN_INTERVAL,
        )
        self.client = client
        self.device_id: str = entry.data[CONF_DEVICE_ID]

    async def _async_update_data(self) -> dict[str, Any]:
        try:
            return await self.client.get_schedule(self.device_id)
        except NLEAuthError as err:
            raise ConfigEntryAuthFailed("NLE API key rejected") from err
        except NLEError as err:
            raise UpdateFailed(f"Could not read the schedule: {err}") from err

    @property
    def schedule(self) -> dict[str, Any] | None:
        data = self.data or {}
        schedule = data.get("schedule")
        return schedule if isinstance(schedule, dict) else None
