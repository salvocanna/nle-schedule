"""Polls the schedule every 5 minutes.

NLE occasionally answers a valid key with a one-off 401. Asking for
re-authentication on the first one stops polling (HA does that after an auth
failure) and raises a misleading repair. So once running, a 401 only counts as
a failed update until AUTH_FAILURES_BEFORE_REAUTH happen in a row, and a later
success withdraws any re-authentication request that is still open.
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.config_entries import SOURCE_REAUTH, ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import NLEAuthError, NLEError, NLEScheduleClient
from .const import CONF_DAY_ZERO, CONF_DEVICE_ID, CONF_FIRST_DAY, DOMAIN, SCAN_INTERVAL
from .schedule_tools import MONDAY

_LOGGER = logging.getLogger(__name__)

AUTH_FAILURES_BEFORE_REAUTH = 3  # 3 polls = 10 minutes of consecutive 401s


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
        self._auth_failures = 0
        self.writer: Any = None  # writer.ScheduleWriter, set at setup

    async def _async_update_data(self) -> dict[str, Any]:
        try:
            data = await self.client.get_schedule(self.device_id)
        except NLEAuthError as err:
            self._auth_failures += 1
            # At setup there is no data to keep showing, and a rejected key is the likely cause.
            if self.data is None or self._auth_failures >= AUTH_FAILURES_BEFORE_REAUTH:
                raise ConfigEntryAuthFailed("NLE API key rejected") from err
            raise UpdateFailed(
                f"NLE rejected the API key ({self._auth_failures}/{AUTH_FAILURES_BEFORE_REAUTH} in a row); "
                "retrying in case it is transient"
            ) from err
        except NLEError as err:
            raise UpdateFailed(f"Could not read the schedule: {err}") from err
        self._auth_failures = 0
        self._withdraw_reauth()
        return data

    def _withdraw_reauth(self) -> None:
        """The key works again: drop open re-authentication requests (this also removes their repair)."""
        for flow in self.config_entry.async_get_active_flows(self.hass, {SOURCE_REAUTH}):
            _LOGGER.info("NLE accepted the API key again; withdrawing the re-authentication request")
            self.hass.config_entries.flow.async_abort(flow["flow_id"])

    @property
    def day_zero(self) -> str:
        """Weekday of the API's day key "0" (a fact; default Monday)."""
        return self.config_entry.options.get(CONF_DAY_ZERO, MONDAY)

    @property
    def first_day(self) -> str:
        """First day of the week on screen (display order only)."""
        return self.config_entry.options.get(CONF_FIRST_DAY, MONDAY)

    @property
    def schedule(self) -> dict[str, Any] | None:
        data = self.data or {}
        schedule = data.get("schedule")
        return schedule if isinstance(schedule, dict) else None
